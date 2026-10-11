'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');

function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'whorl-sign-'));
  fs.mkdirSync(path.join(dir, 'tools'));
  fs.copyFileSync(path.join(root, 'tools', 'sign-release.sh'), path.join(dir, 'tools', 'sign-release.sh'));
  fs.copyFileSync(path.join(root, 'tools', 'build-release.sh'), path.join(dir, 'tools', 'build-release.sh'));
  fs.writeFileSync(path.join(dir, 'tools', 'release-files.txt'), 'manifest.json\ntools/build-release.sh\ntools/release-files.txt\ntools/sign-release.sh\n');
  fs.writeFileSync(path.join(dir, 'manifest.json'), '{"version":"0.6.0"}\n');
  execFileSync('git', ['init', '-q'], { cwd: dir });
  execFileSync('git', ['config', 'user.email', 'fixture@example.invalid'], { cwd: dir });
  execFileSync('git', ['config', 'user.name', 'Fixture'], { cwd: dir });
  execFileSync('git', ['add', 'manifest.json', 'tools'], { cwd: dir });
  execFileSync('git', ['commit', '-qm', 'fixture'], { cwd: dir });
  execFileSync('bash', ['tools/build-release.sh', 'dist'], { cwd: dir, stdio: 'pipe' });
  return dir;
}

function run(dir, args, env = {}) {
  return spawnSync('bash', ['tools/sign-release.sh', ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, ...env } });
}

test('signing dry-run validates identity, checksum coverage, and creates nothing', () => {
  const dir = fixture();
  try {
    const archive = 'dist/whorl-v0.6.0.tar.gz';
    assert.equal(run(dir, ['--dry-run', 'v0.6.0', archive]).status, 0);
    assert.equal(run(dir, ['--dry-run', 'v1.0.0', archive]).status, 1);
    fs.writeFileSync(path.join(dir, 'dist', 'SHA256SUMS'), `${'0'.repeat(64)}  other.tar.gz\n`);
    assert.equal(run(dir, ['--dry-run', 'v0.6.0', archive]).status, 1);
    execFileSync('bash', ['tools/build-release.sh', 'dist'], { cwd: dir, stdio: 'pipe' });
    fs.appendFileSync(path.join(dir, 'manifest.json'), ' ');
    assert.equal(run(dir, ['--dry-run', 'v0.6.0', archive]).status, 1);
    assert.equal(execFileSync('git', ['tag', '--list'], { cwd: dir, encoding: 'utf8' }), '');
    assert.equal(fs.existsSync(path.join(dir, `${archive}.asc`)), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('stale same-version archive fails against clean HEAD contents', () => {
  const dir = fixture();
  try {
    fs.appendFileSync(path.join(dir, 'tools', 'release-files.txt'), 'tracked.txt\n');
    fs.writeFileSync(path.join(dir, 'tracked.txt'), 'new head content\n');
    execFileSync('git', ['add', 'tools/release-files.txt', 'tracked.txt'], { cwd: dir });
    execFileSync('git', ['commit', '-qm', 'change contents without version bump'], { cwd: dir });
    const result = run(dir, ['--dry-run', 'v0.6.0', 'dist/whorl-v0.6.0.tar.gz']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /does not reproduce the exact clean HEAD contents/);
    assert.equal(execFileSync('git', ['tag', '--list'], { cwd: dir, encoding: 'utf8' }), '');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('missing signing key fails before tag mutation', () => {
  const dir = fixture();
  try {
    const bin = path.join(dir, 'bin');
    fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, 'gpg'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
    const result = run(dir, ['v0.6.0', 'dist/whorl-v0.6.0.tar.gz'], {
      PATH: `${bin}:${process.env.PATH}`,
      WHORL_GPG_FINGERPRINT: '0123456789ABCDEF0123456789ABCDEF01234567',
    });
    assert.equal(result.status, 1);
    assert.equal(execFileSync('git', ['tag', '--list'], { cwd: dir, encoding: 'utf8' }), '');
    assert.equal(fs.existsSync(path.join(dir, 'dist', 'whorl-v0.6.0.tar.gz.asc')), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
