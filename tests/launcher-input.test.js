'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const SpiralModel = require('../SpiralModel.js');

function launcherFixture() {
  const qml = fs.readFileSync(path.join(__dirname, '..', 'SpiralLauncher.qml'), 'utf8');
  const functions = [...qml.matchAll(/^  function (\w+)\([^\n]*\) \{[\s\S]*?^  \}/gm)];
  const body = name => {
    const found = functions.find(match => match[1] === name);
    assert.ok(found, `production QML function missing: ${name}`);
    return found[0];
  };
  const calls = [];
  const root = {
    config: SpiralModel.normalizeConfig({}),
    catalog: [{ id: 'alpha', name: 'Alpha' }, { id: 'beta', name: 'Beta' }],
    rows: [{ id: 'alpha', name: 'Alpha' }, { id: 'beta', name: 'Beta' }],
    filterText: '', selectedIndex: 0, catalogSourceReady: true,
    catalogProviderFailed: false, actionConflictWarned: false,
    appLibrary: { launch(id) { calls.push(id); } },
    snapShift() {}, hideFromHost() {},
  };
  const sandbox = {
    root, SpiralModel, console,
    usageStore: { usage: {}, record() {} },
    configStore: { save(config) { calls.push(config.pinned); } },
    openAnimation: { stop() {} }, closeAnimation: { stop() {} },
    Qt: { callLater(callback) { callback(); } },
  };
  vm.createContext(sandbox);
  vm.runInContext(['setFilter', 'rebuild', 'launchSelected', 'toggleInSelectedList'].map(body).join('\n'), sandbox);
  for (const name of ['setFilter', 'rebuild', 'launchSelected', 'toggleInSelectedList']) root[name] = sandbox[name];
  return { root, calls };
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
