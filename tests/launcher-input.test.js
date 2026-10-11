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
    catalogProviderFailed: false, actionConflictWarned: false,
    appLibrary: options.appLibrary === undefined
      ? { launch(id) { calls.push(id); } }
      : options.appLibrary,
    snapShift() {}, hideFromHost() {},
  };
  const sandbox = {
    root,
    SpiralModel: options.SpiralModel || SpiralModel,
    console: {
      info(message) { logs.push(['info', message]); },
      warn(message) { logs.push(['warn', message]); },
    },
    usageStore: { usage: {}, record() {} },
    configStore: { save(config) { calls.push(config.pinned); } },
    openAnimation: { stop() {} }, closeAnimation: { stop() {} },
    Qt: { callLater(callback) { callback(); } },
  };
  vm.createContext(sandbox);
  vm.runInContext(['setFilter', 'rebuild', 'launchSelected', 'toggleInSelectedList'].map(body).join('\n'), sandbox);
  for (const name of ['setFilter', 'rebuild', 'launchSelected', 'toggleInSelectedList']) root[name] = sandbox[name];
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
