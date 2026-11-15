'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const SpiralModel = require('../SpiralModel.js');
const WhorlStrings = require('../WhorlStrings.js');

// Shape of Omarchy's menu JSONC, including fields WHORL must never keep.
const CORE_MENU_FIXTURE = `{
  // Root
  "install": {"icon":"I","label":"Install"},
  "install.package": {"icon":"P","label":"Package","action":"secret-opener-command"},
  "install.gaming": {"icon":"G","label":"Gaming"},
  "install.gaming.steam": {"icon":"S","label":"Steam","action":"secret-steam-command"},
  "install.windows": {"icon":"W","label":"Windows","when":"secret-when","action":"secret-vm"},
  "install.dock": {"icon":"D","label":"Dock","when":"secret-when"},
  "install.link": {"icon":"L","label":"Link","target":"install.gaming"},
  "install.preinstalls": {"icon":"X","label":"Preinstalls","action":"secret-preinstalls"},
  "system.shutdown": {"icon":"Q","label":"Shutdown","action":"secret-shutdown"},
}`;
const CORE_ITEMS = SpiralModel.parseCoreMenuText(CORE_MENU_FIXTURE);

function launcherFixture(options = {}) {
  const qml = fs.readFileSync(path.join(__dirname, '..', 'SpiralLauncher.qml'), 'utf8');
  const functions = [...qml.matchAll(/^  function (\w+)\([^\n]*\) \{[\s\S]*?^  \}/gm)];
  const body = name => {
    const found = functions.find(match => match[1] === name);
    assert.ok(found, `production QML function missing: ${name}`);
    return found[0];
  };
  const calls = [];
  const logs = [];
  const root = {
    config: SpiralModel.normalizeConfig({}),
    catalog: [{ id: 'alpha', name: 'Alpha' }, { id: 'beta', name: 'Beta' }],
    rows: [{ id: 'alpha', name: 'Alpha' }, { id: 'beta', name: 'Beta' }],
    filterText: '', selectedIndex: 0, catalogSourceReady: true,
    favoritesOnly: false, settingsPage: '', appearanceDraft: null, appearanceSaving: false,
    opened: true, launching: false, queuedLaunch: null, launchPulse: 0, altHeld: false, trailStrength: 0,
    catalogProviderFailed: false, actionConflictWarned: false, coreSection: '', animatedShift: 0,
    pointerArmed: false, lastPointer: null,
    strings: options.strings || WhorlStrings.buildStrings('en', {}, {}),
    appLibrary: options.appLibrary === undefined
      ? { launch(id) { calls.push(id); } }
      : options.appLibrary,
    snapShift() {}, hideFromHost() {},
  };
  Object.defineProperty(root, 'visualConfig', { get() {
    return root.appearanceDraft ? SpiralModel.mergeAppearance(root.config, root.appearanceDraft) : root.config;
  } });
  Object.defineProperty(root, 'motion', { get() { return SpiralModel.motionProfile(root.visualConfig); } });
  const sandbox = {
    root,
    SpiralModel: options.SpiralModel || SpiralModel,
    WhorlStrings,
    console: {
      info(message) { logs.push(['info', message]); },
      warn(message) { logs.push(['warn', message]); },
    },
    usageStore: { usage: {}, record() {} },
    configStore: { pendingConfig: null, save(config) { calls.push(config.pinned); return options.saveAccepted !== false; } },
    keyCatcher: { forceActiveFocus() {} },
    settingsPanel: { forceActiveFocus() {} },
    openAnimation: { stop() {} }, closeAnimation: { stop() {}, start() {} },
    launchPulseAnimation: { stop() {}, restart() { if (!options.deferLaunch) root.finishLaunch(); } },
    trailFade: { stop() {}, restart() {} },
    menuProcess: options.menuProcess || { running: false, command: [] },
    coreMenu: { items: options.coreItems || CORE_ITEMS },
    Qt: { callLater(callback) { callback(); } },
  };
  vm.createContext(sandbox);
  root.gateLabels = SpiralModel.coreGateLabels(root.strings);
  const names = ['notePointer', 'actionText', 'coreText', 'setFilter', 'rebuild', 'launchSelected', 'openCoreGate', 'enterCoreSection', 'exitCoreSection', 'unwindSpiral', 'queueLaunch', 'finishLaunch', 'cancelLaunch', 'launchFavorite', 'toggleInSelectedList'];
  if (options.navigation) names.push('selectIndex', 'trailFor', 'pointFor');
  if (options.settings) names.push('setView');
  if (options.appearance) names.push('openSettings', 'cancelSettings', 'previewPreset', 'previewAppearance');
  if (options.apply) names.push('applyAppearance', 'syncConfig');
  if (options.lifecycle) names.push('beginClose');
  vm.runInContext(names.map(body).join('\n'), sandbox);
  for (const name of names) root[name] = sandbox[name];
  return { root, calls, logs };
}

test('navigation starts a bounded comet and ignores motion changes during a launch', () => {
  const { root } = launcherFixture({ navigation: true, deferLaunch: true });
  root.selectIndex(1);
  assert.equal(root.trailFromIndex, 0);
  assert.equal(root.trailToIndex, 1);
  assert.equal(root.trailStrength, 1);
  root.launchSelected();
  root.selectIndex(0);
  assert.equal(root.selectedIndex, 1);
});

test('launch pulse captures one target, blocks repeats and dispatches only after the panel hides', () => {
  const { root, calls } = launcherFixture({ deferLaunch: true });
  root.hideFromHost = () => assert.equal(root.panelVisible, false);
  root.selectedIndex = 1;
  root.launchSelected();
  assert.equal(root.launching, true);
  assert.deepEqual(calls, []);
  root.selectedIndex = 0;
  root.launchSelected();
  root.finishLaunch();
  root.finishLaunch();
  assert.deepEqual(calls, ['beta']);
});

test('closing cancels a queued launch, provider failure cancels, and Off dispatches without a pulse delay', () => {
  const { root, calls } = launcherFixture({ deferLaunch: true, lifecycle: true });
  root.launchSelected();
  root.beginClose(true);
  root.finishLaunch();
  assert.deepEqual(calls, []);
  root.opened = true;
  root.closing = false;
  root.launchSelected();
  root.catalogProviderFailed = true;
  root.finishLaunch();
  assert.deepEqual(calls, []);
  root.catalogProviderFailed = false;
  root.config = SpiralModel.setMotionMode(root.config, 'off');
  root.launchSelected();
  assert.deepEqual(calls, ['alpha']);
});

test('numbered favorite launches are local, query independent and disabled during editing or closing', () => {
  const { root, calls } = launcherFixture();
  root.config = SpiralModel.normalizeConfig({ pinned: ['missing', 'beta'], hidden: ['alpha'] });
  root.setFilter('Alpha');
  root.launchFavorite(1);
  assert.deepEqual(calls, []);
  root.settingsPage = 'appearance';
  root.launchFavorite(2);
  root.settingsPage = '';
  root.opened = false;
  root.launchFavorite(2);
  root.opened = true;
  root.closing = true;
  root.launchFavorite(2);
  assert.deepEqual(calls, []);
  root.closing = false;
  root.launchFavorite(2);
  assert.deepEqual(calls, ['beta']);
});

test('rapid search then Enter launches the new result, not the old first app', () => {
  const { root, calls } = launcherFixture();
  root.setFilter('Beta');
  root.launchSelected();
  assert.deepEqual(calls, ['beta']);
});

test('rapid search then pin changes the filtered app, not the old first app', () => {
  const { root, calls } = launcherFixture();
  root.setFilter('Beta');
  root.toggleInSelectedList('pinned');
  assert.equal(JSON.stringify(calls), JSON.stringify([['beta']]));
});

test('rapid no-match search cannot launch the previous selection', () => {
  const { root, calls } = launcherFixture();
  root.setFilter('no-such-application');
  root.launchSelected();
  assert.deepEqual(calls, []);
});

test('core gate hides WHORL first, then hands one fixed route to the Omarchy menu', () => {
  const menuProcess = { running: false, command: [] };
  const { root, calls } = launcherFixture({ menuProcess });
  let hiddenBeforeDispatch = false;
  root.hideFromHost = () => { hiddenBeforeDispatch = root.panelVisible === false && menuProcess.running === false; };
  root.openCoreGate('system');
  assert.equal(hiddenBeforeDispatch, true);
  assert.deepEqual([...menuProcess.command], ['omarchy', 'menu', 'summon', 'system']);
  assert.equal(menuProcess.running, true);
  assert.equal(root.coreSection, '');
  assert.deepEqual(calls, []);
});

test('a section gate unwinds first and opens the whole Omarchy section on the second press', () => {
  const menuProcess = { running: false, command: [] };
  const { root } = launcherFixture({ menuProcess });
  root.openCoreGate('install');
  assert.equal(root.coreSection, 'install');
  assert.equal(menuProcess.running, false);
  assert.deepEqual(root.rows.map((row) => row.id), ['install.package', 'install.gaming', 'install']);
  assert.doesNotMatch(JSON.stringify(root.rows), /secret|when|action/);
  root.openCoreGate('install');
  assert.deepEqual([...menuProcess.command], ['omarchy', 'menu', 'summon', 'install']);
});

test('unwound rows dispatch submenus and reviewed openers; Esc path rewinds to apps', () => {
  for (const [index, route] of [[0, 'install.package'], [1, 'install.gaming'], [2, 'install']]) {
    const menuProcess = { running: false, command: [] };
    const { root, calls } = launcherFixture({ menuProcess });
    root.openCoreGate('install');
    root.selectedIndex = index;
    root.launchSelected();
    assert.deepEqual([...menuProcess.command], ['omarchy', 'menu', 'summon', route]);
    assert.deepEqual(calls, []);
  }
  const { root } = launcherFixture();
  root.openCoreGate('install');
  root.setFilter('gam');
  assert.deepEqual(root.rows.map((row) => row.id), ['install.gaming']);
  root.exitCoreSection();
  assert.equal(root.coreSection, '');
  assert.deepEqual(root.rows.map((row) => row.id), ['alpha', 'beta']);
});

test('nodes sliding under a still cursor never arm hover selection', () => {
  const { root } = launcherFixture();
  root.notePointer(500, 300);
  assert.equal(root.pointerArmed, false, 'first report only records the position');
  for (let i = 0; i < 5; i += 1) root.notePointer(500, 300);
  assert.equal(root.pointerArmed, false, 'same scene point: a node moved, not the pointer');
  root.notePointer(503, 301);
  assert.equal(root.pointerArmed, true, 'real pointer motion arms hover');
  root.openCoreGate('install');
  assert.equal(root.pointerArmed, false, 'unwinding disarms hover');
  assert.equal(root.selectedIndex, 0);
  root.notePointer(503, 301);
  assert.equal(root.pointerArmed, false);
  root.exitCoreSection();
  assert.equal(root.pointerArmed, false);
});

test('AppNode reports pointer motion in scene coordinates', () => {
  const node = fs.readFileSync(path.join(__dirname, '..', 'AppNode.qml'), 'utf8');
  assert.match(node, /signal pointerMoved\(real sceneX, real sceneY\)/);
  assert.match(node, /hoverArea\.mapToItem\(null, mouse\.x, mouse\.y\)/);
  const qml = fs.readFileSync(path.join(__dirname, '..', 'SpiralLauncher.qml'), 'utf8');
  assert.match(qml, /onPointerMoved: function\(sceneX, sceneY\) \{ root\.notePointer\(sceneX, sceneY\) \}/);
  assert.doesNotMatch(qml, /onPointerMoved: root\.pointerArmed = true/);
});

test('inside an unwound section a no-match Enter never jumps to another gate', () => {
  for (const query of ['power', 'shutdown', 'upd', 'uninstall']) {
    const menuProcess = { running: false, command: [] };
    const { root } = launcherFixture({ menuProcess });
    root.openCoreGate('install');
    root.setFilter(query);
    assert.equal(root.rows.length, 0, query);
    root.launchSelected();
    assert.equal(root.coreSection, 'install', query);
    assert.equal(root.launching, false, query);
    assert.equal(menuProcess.running, false, query);
  }
});

test('unwound view cannot pin, hide or app-launch menu rows', () => {
  const { root, calls } = launcherFixture();
  root.openCoreGate('install');
  root.toggleInSelectedList('pinned');
  root.toggleInSelectedList('hidden');
  root.selectedIndex = 1;
  root.launchSelected();
  assert.deepEqual(calls, []);
});

test('a forged unwound row cannot reach a leaf route', () => {
  for (const row of [
    { id: 'system.shutdown', route: 'system.shutdown', recordType: 'core', coreKind: 'menu' },
    { id: 'install.preinstalls', route: 'install.preinstalls', recordType: 'core', coreKind: 'opener' },
    { id: 'install.gaming.steam', route: 'install.gaming.steam', recordType: 'core', coreKind: 'menu' },
  ]) {
    const menuProcess = { running: false, command: [] };
    const { root } = launcherFixture({ menuProcess });
    root.openCoreGate('install');
    root.rows = [row];
    root.selectedIndex = 0;
    root.launchSelected();
    assert.equal(menuProcess.running, false, row.route);
  }
});

test('unknown or leaf core routes never start a process', () => {
  for (const id of ['system.shutdown', 'setup.reset', 'install; rm -rf ~', '', 'custom-command']) {
    const menuProcess = { running: false, command: [] };
    const { root } = launcherFixture({ menuProcess });
    root.openCoreGate(id);
    assert.equal(menuProcess.running, false, id);
    assert.equal(root.launching, false, id);
  }
});

test('no-match Enter unwinds the lit core gate; an app match still wins', () => {
  const menuProcess = { running: false, command: [] };
  const { root, calls } = launcherFixture({ menuProcess });
  root.setFilter('upd');
  assert.equal(root.rows.length, 0);
  root.launchSelected();
  assert.equal(root.coreSection, 'update');
  assert.equal(root.filterText, '');
  assert.equal(menuProcess.running, false);
  const apps = launcherFixture({ menuProcess });
  apps.root.setFilter('pow');
  apps.root.launchSelected();
  assert.deepEqual([...menuProcess.command], ['omarchy', 'menu', 'summon', 'system']);
  const second = launcherFixture();
  second.root.setFilter('Beta');
  second.root.launchSelected();
  assert.deepEqual(second.calls, ['beta']);
  assert.deepEqual(calls, []);
});

test('core gates work while the app catalog provider has failed but not while closing or editing', () => {
  const menuProcess = { running: false, command: [] };
  const { root } = launcherFixture({ menuProcess, deferLaunch: true });
  root.catalogProviderFailed = true;
  root.catalogSourceReady = false;
  root.settingsPage = 'appearance';
  root.openCoreGate('update');
  assert.equal(root.launching, false);
  root.settingsPage = '';
  root.closing = true;
  root.openCoreGate('update');
  assert.equal(root.launching, false);
  root.closing = false;
  root.openCoreGate('update');
  assert.equal(root.coreSection, 'update');
  root.openCoreGate('update');
  assert.equal(root.queuedLaunch.recordType, 'core');
  root.finishLaunch();
  assert.deepEqual([...menuProcess.command], ['omarchy', 'menu', 'summon', 'update']);
});

test('Alt+letter routes to core gates without stealing Alt+1-9 favorites', () => {
  const qml = fs.readFileSync(path.join(__dirname, '..', 'SpiralLauncher.qml'), 'utf8');
  const favorite = qml.indexOf('event.key >= Qt.Key_1 && event.key <= Qt.Key_9');
  const letters = qml.indexOf('event.key >= Qt.Key_A && event.key <= Qt.Key_Z');
  assert.ok(favorite > 0 && letters > favorite);
  assert.match(qml, /SpiralModel\.coreGateForKey\(String\.fromCharCode\(event\.key\)\)/);
  assert.match(qml, /CoreHub \{[\s\S]*?onPicked: function\(id\) \{ root\.openCoreGate\(id\) \}/);
});

test('launch reports only the bounded dispatch selector attempt', () => {
  for (const selector of ['host', 'fallback', 'none']) {
    const model = Object.assign({}, SpiralModel, {
      dispatchLaunch() { return selector; },
    });
    const { root, logs } = launcherFixture({ SpiralModel: model });
    root.rows[0] = {
      id: 'secret-id',
      name: 'secret-name',
      command: 'secret-command',
    };
    root.launchSelected();
    assert.deepEqual(logs, [['info', `WHORL: app dispatch selector attempt ${selector}`]]);
    assert.doesNotMatch(JSON.stringify(logs), /secret-id|secret-name|secret-command/);
  }
});

test('launch captures dispatch throws without leaking entry or arbitrary error text', () => {
  const model = Object.assign({}, SpiralModel, {
    dispatchLaunch() { throw new Error('secret-error'); },
  });
  const { root, logs } = launcherFixture({ SpiralModel: model });
  root.rows[0] = {
    id: 'secret-id',
    name: 'secret-name',
    command: 'secret-command',
  };
  root.launchSelected();
  assert.deepEqual(logs, [['warn', 'WHORL: app dispatch failed']]);
  assert.doesNotMatch(JSON.stringify(logs), /secret-id|secret-name|secret-command|secret-error/);
});

test('favorites scope stays active when searching/clearing and cannot launch nonfavorites', () => {
  const { root, calls } = launcherFixture({ settings: true });
  root.config = SpiralModel.normalizeConfig({ pinned: ['beta'] });
  root.setView(true);
  assert.equal(root.rows.length, 1);
  assert.equal(root.rows[0].id, 'beta');
  root.setFilter('Alpha');
  root.launchSelected();
  assert.deepEqual(calls, []);
  root.setFilter('');
  assert.equal(root.favoritesOnly, true);
  assert.equal(root.rows[0].id, 'beta');
});

test('appearance preview never writes, blocks launch while editing, and cancels cleanly', () => {
  const { root, calls } = launcherFixture({ appearance: true });
  const original = JSON.stringify(root.config);
  root.openSettings('appearance');
  root.previewPreset('showcase');
  root.previewAppearance('iconSize', 96);
  assert.equal(root.appearanceDraft.appearance.iconSize, 96);
  assert.equal(JSON.stringify(root.config), original);
  root.launchSelected();
  assert.deepEqual(calls, []);
  root.cancelSettings();
  assert.equal(root.appearanceDraft, null);
  assert.equal(root.settingsPage, '');
  assert.equal(JSON.stringify(root.config), original);
});

test('appearance apply waits for save confirmation, preserves concurrent favorites, and keeps failed drafts retryable', () => {
  const { root } = launcherFixture({ appearance: true, apply: true });
  root.openSettings('appearance');
  root.previewPreset('showcase');
  root.config = SpiralModel.normalizeConfig({ pinned: ['beta'] });
  root.applyAppearance();
  assert.equal(root.appearanceSaving, true);
  assert.equal(root.settingsPage, 'appearance');
  root.cancelSettings();
  assert.equal(root.settingsPage, 'appearance');
  const confirmed = SpiralModel.mergeAppearance(root.config, root.appearanceDraft);
  root.syncConfig(confirmed);
  assert.equal(root.appearanceSaving, false);
  assert.equal(root.appearanceDraft, null);
  assert.equal(root.settingsPage, '');
  assert.equal(root.config.appearance.iconSize, 80);
  assert.deepEqual(root.config.pinned, ['beta']);
  const failed = launcherFixture({ appearance: true, apply: true, saveAccepted: false }).root;
  failed.openSettings('appearance');
  failed.previewPreset('compact');
  failed.applyAppearance();
  assert.equal(failed.appearanceSaving, false);
  assert.equal(failed.settingsPage, 'appearance');
  assert.equal(failed.appearanceDraft.appearance.iconSize, 48);
  assert.equal(failed.config.appearance.iconSize, 64);
});

test('pending appearance apply is one write and cannot be mistaken for a confirmed save', () => {
  const { root, calls } = launcherFixture({ appearance: true, apply: true });
  root.openSettings('appearance');
  root.previewPreset('compact');
  root.applyAppearance();
  root.applyAppearance();
  assert.equal(calls.length, 1);
  assert.equal(root.config.appearance.iconSize, 64);
  assert.equal(root.appearanceDraft.appearance.iconSize, 48);
  assert.equal(root.appearanceSaving, true);
});

test('confirmed favorite reordering keeps the selected app identity stable', () => {
  const { root } = launcherFixture({ appearance: true, apply: true });
  root.selectedIndex = 1;
  root.syncConfig(SpiralModel.normalizeConfig({ pinned: ['beta'] }));
  assert.equal(root.rows[root.selectedIndex].id, 'beta');
});

test('closing the launcher discards an unapplied appearance draft without a config write', () => {
  const { root, calls } = launcherFixture({ appearance: true, lifecycle: true });
  root.openSettings('appearance');
  root.previewPreset('showcase');
  root.beginClose(true);
  assert.equal(root.appearanceDraft, null);
  assert.equal(root.settingsPage, '');
  assert.equal(root.config.appearance.iconSize, 64);
  assert.deepEqual(calls, []);
});
