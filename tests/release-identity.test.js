'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

function validateIdentity(manifest, changelog, defaults) {
  assert.equal(manifest.id, 'spaghetticodez.spiral-launcher');
  assert.equal(manifest.license, 'MIT');
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.equal(defaults.version, 1);
  const latest = /^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})(?: \([^\n]+\))?$/m.exec(changelog);
  assert.ok(latest, 'missing dated release heading');
  assert.equal(manifest.version, latest[1]);
  const date = new Date(`${latest[2]}T00:00:00Z`);
  assert.equal(date.toISOString().slice(0, 10), latest[2], 'invalid calendar date');
}

test('checked-out manifest defaults and latest changelog have one release identity', () => {
  validateIdentity(JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8')), fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8'), JSON.parse(fs.readFileSync(path.join(root, 'defaults.json'), 'utf8')));
});

test('release identity supports public headings without changing historical private releases', () => {
  const manifest = { id: 'spaghetticodez.spiral-launcher', license: 'MIT', version: '1.0.0' };
  validateIdentity(manifest, '## [1.0.0] - 2026-10-10\n', { version: 1 });
  validateIdentity({ ...manifest, version: '0.6.0' }, '## [0.6.0] - 2026-09-27 (private, unsigned)\n', { version: 1 });
  assert.throws(() => validateIdentity(manifest, '## [0.6.0] - 2026-09-27\n', { version: 1 }));
  assert.throws(() => validateIdentity(manifest, '## [1.0.0] - 2026-02-30\n', { version: 1 }));
  assert.throws(() => validateIdentity(manifest, '## [1.0.0] - 2026-10-10\n', { version: 2 }));
});

test('CI and lifecycle gates do not hardcode the release date or private unsigned label', () => {
  for (const relative of ['.github/workflows/ci.yml', 'tests/install.test.sh']) {
    const source = fs.readFileSync(path.join(root, relative), 'utf8');
    assert.ok(!/assert re\.search\(rf.*private, unsigned/.test(source), relative);
    assert.ok(source.includes('node --test tests/release-identity.test.js'), `${relative} must invoke the shared gate`);
  }
});
