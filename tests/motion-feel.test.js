'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Model = require('../SpiralModel.js');

test('a sparse two-app spiral still has a short comet rather than a whole-arm sweep', () => {
  assert.ok(Model.trailIndices(0, 1, 2, 'full')[0] > 0.9);
});

test('comet samples only the last spiral segment and disappears for Off, wraps and invalid input', () => {
  const indices = Model.trailIndices(1, 2, 10, 'full');
  assert.equal(indices.length, 25);
  assert.ok(indices[0] >= 1 && indices[0] < 2);
  assert.equal(indices.at(-1), 2);
  assert.ok(indices.every((value, i) => i === 0 || value > indices[i - 1]));
  const reverse = Model.trailIndices(4, 2, 10, 'subtle');
  assert.ok(reverse[0] > 2 && reverse[0] <= 3);
  assert.equal(reverse.at(-1), 2);
  for (const args of [[1, 2, 10, 'off'], [0, 9, 10, 'full'], [9, 0, 10, 'full'], [1, 1, 10, 'full'],
    [0, 1, 1, 'full'], [0, NaN, 10, 'full'], [-1, 1, 10, 'full']]) assert.deepEqual(Model.trailIndices(...args), []);
});

test('favorite shortcuts preserve configured slots and never redirect stale, hidden or conflicting entries', () => {
  const apps = [{ id: 'beta', name: 'Beta' }, { id: 'hidden', name: 'Hidden' },
    { id: 'beta', name: 'Not Beta', recordType: 'action', kind: 'url', target: 'https://example.com' }];
  const pinned = ['missing', 'hidden', 'beta'];
  assert.equal(Model.favoriteSlot(apps, pinned, ['hidden'], 1), null);
  assert.equal(Model.favoriteSlot(apps, pinned, ['hidden'], 2), null);
  assert.equal(Model.favoriteSlot(apps, pinned, ['hidden'], 3).name, 'Beta');
  assert.equal(Model.favoriteNumber('beta', pinned), 3);
  assert.equal(Model.favoriteNumber('other', pinned), 0);
  assert.equal(Model.favoriteNumber('10', Array.from({ length: 10 }, (_, i) => String(i + 1))), 0);
  for (const slot of [0, 10, -1, 1.2, NaN, '3']) assert.equal(Model.favoriteSlot(apps, pinned, [], slot), null);
});

test('motion modes are closed, backward compatible and Off stops every motion channel', () => {
  const original = Model.normalizeConfig({ pinned: ['alpha'] });
  assert.equal(original.animation.motion, 'subtle');
  const off = Model.setMotionMode(original, 'off');
  assert.deepEqual(Model.motionProfile(off), { mode: 'off', openMs: 0, closeMs: 0, orbitMs: 0, unwindMs: 0, trailMs: 0, pulseMs: 0, spin: false });
  assert.equal(original.animation.motion, 'subtle');
  assert.deepEqual(off.pinned, ['alpha']);
  for (const bad of ['constructor', '__proto__', 'custom-command', null, 9]) {
    assert.deepEqual(Model.setMotionMode(original, bad), original);
    assert.equal(Model.normalizeConfig({ animation: { motion: bad } }).animation.motion, 'subtle');
  }
  const full = Model.motionProfile(Model.applyAppearancePreset(original, 'showcase'));
  const subtle = Model.motionProfile(Model.applyAppearancePreset(original, 'compact'));
  assert.equal(full.mode, 'full');
  assert.equal(full.spin, true);
  assert.equal(subtle.mode, 'subtle');
  assert.equal(subtle.spin, false);
  assert.ok(full.trailMs > subtle.trailMs && full.pulseMs > subtle.pulseMs);
  assert.equal(Model.updateAppearance(off, 'motionMs', 200).animation.motion, 'off');
  assert.equal(Model.motionProfile({ animation: { motion: 'subtle', openMs: 500 } }).openMs, 500);
  assert.equal(Model.mergeAppearance(original, off).animation.motion, 'off');
});

test('default motion: 240 ms orbit step and a slower 420 ms Core unwind', () => {
  const motion = Model.motionProfile({});
  assert.equal(motion.orbitMs, 240);
  assert.equal(motion.unwindMs, 420);
  assert.ok(motion.unwindMs > motion.orbitMs);
  const slow = Model.motionProfile({ animation: { orbitMs: 400 } });
  assert.equal(slow.unwindMs, 700, 'the duration slider scales the unwind too');
  assert.equal(Model.motionProfile({ animation: { motion: 'off' } }).unwindMs, 0);
});

test('magnetPick: nearest visible node inside the radius, with hysteresis', () => {
  const points = [
    { index: 0, x: 0, y: 0, opacity: 1 },
    { index: 1, x: 100, y: 0, opacity: 1 },
    { index: 2, x: 50, y: 10, opacity: 0.1 },
  ];
  assert.equal(Model.magnetPick(points, { x: 10, y: 0 }, 1, 60, 0.82), 0);
  assert.equal(Model.magnetPick(points, { x: 52, y: 0 }, 0, 60, 0.82), 0, 'gap keeps current');
  assert.equal(Model.magnetPick(points, { x: 70, y: 0 }, 0, 60, 0.82), 1, 'clearly nearer wins');
  assert.equal(Model.magnetPick(points, { x: 50, y: 10 }, 0, 60, 0.82), 0, 'faded nodes are not targets');
  assert.equal(Model.magnetPick(points, { x: 300, y: 300 }, 0, 60, 0.82), -1);
  assert.equal(Model.magnetPick(points, null, 0, 60, 0.82), -1);
  assert.equal(Model.magnetPick('bad', { x: 0, y: 0 }, 0, 60), -1);
});

test('magnetPull leans toward the pointer, capped, and lets go far away', () => {
  const near = Model.magnetPull({ x: 0, y: 0 }, { x: 30, y: 40 }, 60, 9);
  assert.ok(Math.abs(Math.hypot(near.x, near.y) - 9 * (50 / 60)) < 1e-9);
  assert.ok(near.x > 0 && near.y > 0);
  assert.deepEqual(Model.magnetPull({ x: 0, y: 0 }, { x: 0, y: 0 }, 60, 9), { x: 0, y: 0 });
  assert.deepEqual(Model.magnetPull({ x: 0, y: 0 }, { x: 200, y: 0 }, 60, 9), { x: 0, y: 0 });
});

test('nodeOpacity matches the spiral fade and never exceeds 1', () => {
  assert.equal(Model.nodeOpacity(5, 5, 0, false), 1);
  assert.equal(Model.nodeOpacity(9, 0, 0.5, false), 1);
  assert.equal(Model.nodeOpacity(0, 5, -0.4, false), 0);
  assert.equal(Model.nodeOpacity(0, 5, -0.4, true), 1);
  assert.equal(Model.nodeOpacity(4, 0, 1.5, false), 0);
});
