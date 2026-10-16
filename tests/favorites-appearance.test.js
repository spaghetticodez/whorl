'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Model = require('../SpiralModel.js');

const apps = [
  { id: 'alpha', name: 'Alpha' },
  { id: 'beta', name: 'Beta' },
  { id: 'gamma', name: 'Gamma' },
  { id: 'beta.desktop', name: 'Duplicate Beta' },
];

test('favorites view filters before ranking/count/cap and never duplicates an app', () => {
  const options = { favoritesOnly: true, pinned: ['gamma', 'beta', 'missing'], maxItems: 1 };
  assert.deepEqual(Model.filterAndRank(apps, '', {}, options).map(row => row.id), ['gamma']);
  assert.equal(Model.matchCount(apps, '', {}, options), 2);
  assert.deepEqual(Model.filterAndRank(apps, 'Alpha', {}, options), []);
  assert.deepEqual(Model.filterAndRank(apps, '', {}, { favoritesOnly: true }), []);
  assert.deepEqual(Model.filterAndRank(apps, '', {}, { ...options, hidden: ['gamma'] }).map(row => row.id), ['beta']);
  assert.deepEqual(Model.filterAndRank(apps, 'Gamma', {}, { ...options, hidden: ['gamma'] }).map(row => row.id), ['gamma']);
  assert.deepEqual(Model.filterAndRank(apps, '', {}, { pinned: ['gamma', 'beta'] }).map(row => row.id), ['gamma', 'beta', 'alpha']);
});

test('favorite manager preserves configured order and exposes stale IDs without losing settings', () => {
  const config = Model.normalizeConfig({ pinned: ['gamma', 'missing', 'beta'], hidden: ['alpha'], aliases: { beta: ['b'] } });
  assert.deepEqual(Model.favoriteRows(apps, config.pinned).map(row => [row.id, row.name, row.missing]), [
    ['gamma', 'Gamma', false], ['missing', 'missing', true], ['beta', 'Beta', false],
  ]);
  const moved = Model.moveFavorite(config, 'beta', -1);
  assert.deepEqual(moved.pinned, ['gamma', 'beta', 'missing']);
  assert.deepEqual(moved.hidden, ['alpha']);
  assert.deepEqual(moved.aliases, { beta: ['b'] });
  assert.deepEqual(config.pinned, ['gamma', 'missing', 'beta']);
  for (const [id, delta] of [['gamma', -1], ['beta', 1], ['absent', 1], ['gamma', 99]]) {
    assert.deepEqual(Model.moveFavorite(config, id, delta), config);
  }
});

test('visual presets change appearance only and reset preserves favorites/actions/behavior', () => {
  const original = Model.normalizeConfig({ pinned: ['beta'], hidden: ['alpha'], aliases: { beta: ['b'] },
    actions: [{ id: 'docs', label: 'Docs', kind: 'url', target: 'https://example.com' }],
    spiral: { maxItems: 12, direction: 'ccw', startAngleDeg: 90 }, behaviour: { monitor: 2 } });
  const variants = ['compact', 'comfortable', 'showcase'].map(name => Model.applyAppearancePreset(original, name));
  assert.ok(variants[0].appearance.iconSize < variants[1].appearance.iconSize);
  assert.ok(variants[1].appearance.iconSize < variants[2].appearance.iconSize);
  for (const next of variants) {
    for (const field of ['pinned', 'hidden', 'aliases', 'actions', 'behaviour']) assert.deepEqual(next[field], original[field]);
    for (const field of ['maxItems', 'direction', 'startAngleDeg']) assert.equal(next.spiral[field], original.spiral[field]);
    assert.deepEqual(Model.normalizeConfig(next), next);
  }
  assert.deepEqual(Model.applyAppearancePreset(original, 'unknown'), original);
  assert.deepEqual(Model.applyAppearancePreset(variants[2], 'comfortable').appearance, Model.DEFAULT_CONFIG.appearance);
  assert.deepEqual(original.pinned, ['beta']);
});

test('appearance controls are bounded and applying a draft rebases onto latest nonvisual settings', () => {
  const original = Model.normalizeConfig({ pinned: ['alpha'] });
  const preview = Model.updateAppearance(original, 'iconSize', 92);
  assert.equal(preview.appearance.iconSize, 92);
  assert.equal(original.appearance.iconSize, 64);
  for (const [key, value] of [['iconSize', 999], ['turns', NaN], ['dimOpacity', -1], ['command', 'anything']]) {
    assert.deepEqual(Model.updateAppearance(original, key, value), original);
  }
  const motion = Model.updateAppearance(preview, 'motionMs', 0);
  assert.deepEqual(motion.animation, { motion: 'subtle', openMs: 0, closeMs: 0, orbitMs: 0 });
  const latest = Model.normalizeConfig({ pinned: ['beta'], hidden: ['gamma'], spiral: { maxItems: 8, direction: 'ccw' } });
  const applied = Model.mergeAppearance(latest, preview);
  assert.equal(applied.appearance.iconSize, 92);
  assert.deepEqual(applied.pinned, ['beta']);
  assert.deepEqual(applied.hidden, ['gamma']);
  assert.equal(applied.spiral.maxItems, 8);
  assert.equal(applied.spiral.direction, 'ccw');
  assert.deepEqual(latest, Model.normalizeConfig({ pinned: ['beta'], hidden: ['gamma'], spiral: { maxItems: 8, direction: 'ccw' } }));
});

test('favorite labels and appearance control names remain inert, including prototype-like IDs', () => {
  const config = Model.normalizeConfig({ pinned: ['__proto__', 'constructor'] });
  assert.deepEqual(Model.favoriteRows([{ id: '__proto__', name: '<b>Not markup</b>' }], config.pinned), [
    { id: '__proto__', name: '<b>Not markup</b>', missing: false },
    { id: 'constructor', name: 'constructor', missing: true },
  ]);
  for (const name of ['constructor', '__proto__', 'custom-command', 'https://example.com']) {
    assert.deepEqual(Model.applyAppearancePreset(config, name), config);
    assert.deepEqual(Model.updateAppearance(config, name, 50), config);
  }
});
