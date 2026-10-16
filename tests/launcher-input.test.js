'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const SpiralModel = require('../SpiralModel.js');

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
    opened: true,
    catalogProviderFailed: false, actionConflictWarned: false,
    appLibrary: options.appLibrary === undefined
      ? { launch(id) { calls.push(id); } }
      : options.appLibrary,
    snapShift() {}, hideFromHost() {},
  };
  Object.defineProperty(root, 'visualConfig', { get() {
    return root.appearanceDraft ? SpiralModel.mergeAppearance(root.config, root.appearanceDraft) : root.config;
  } });
  const sandbox = {
    root,
    SpiralModel: options.SpiralModel || SpiralModel,
    console: {
      info(message) { logs.push(['info', message]); },
      warn(message) { logs.push(['warn', message]); },
    },
    usageStore: { usage: {}, record() {} },
    configStore: { pendingConfig: null, save(config) { calls.push(config.pinned); return options.saveAccepted !== false; } },
    keyCatcher: { forceActiveFocus() {} },
    settingsPanel: { forceActiveFocus() {} },
    openAnimation: { stop() {} }, closeAnimation: { stop() {}, start() {} },
    Qt: { callLater(callback) { callback(); } },
  };
  vm.createContext(sandbox);
  const names = ['setFilter', 'rebuild', 'launchSelected', 'toggleInSelectedList'];
  if (options.settings) names.push('setView');
  if (options.appearance) names.push('openSettings', 'cancelSettings', 'previewPreset', 'previewAppearance');
  if (options.apply) names.push('applyAppearance', 'syncConfig');
  if (options.lifecycle) names.push('beginClose');
  vm.runInContext(names.map(body).join('\n'), sandbox);
  for (const name of names) root[name] = sandbox[name];
  return { root, calls, logs };
}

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
