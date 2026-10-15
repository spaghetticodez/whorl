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

function signingMocks(dir, moveBody = 'exec "$REAL_MV" "$@"') {
  const bin = path.join(dir, 'bin');
  const events = path.join(dir, 'events.log');
  const realGit = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim();
  const realMv = execFileSync('sh', ['-c', 'command -v mv'], { encoding: 'utf8' }).trim();
  fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, 'git'), `#!/bin/sh
case " $* " in
  *" tag --sign "*) printf 'git:tag\n' >> "$EVENT_LOG"; exit 0 ;;
esac
exec "$REAL_GIT" "$@"
`, { mode: 0o755 });
  fs.writeFileSync(path.join(bin, 'gpg'), `#!/bin/sh
case " $* " in
  *" --list-secret-keys "*) printf 'gpg:list\n' >> "$EVENT_LOG"; exit 0 ;;
  *" --detach-sign "*)
    while [ "$#" -gt 0 ]; do
      if [ "$1" = --output ]; then shift; output=$1; break; fi
      shift
    done
    printf 'gpg:detach\n' >> "$EVENT_LOG"
    printf 'synthetic signature\n' > "$output"
    exit 0
    ;;
  *" --verify "*) printf 'gpg:verify:%s\n' "$4" >> "$EVENT_LOG"; exit 0 ;;
esac
exit 1
`, { mode: 0o755 });
  fs.writeFileSync(path.join(bin, 'mv'), `#!/bin/sh
${moveBody}
`, { mode: 0o755 });
  return {
    events,
    env: {
      PATH: `${bin}:${process.env.PATH}`,
      EVENT_LOG: events,
      REAL_GIT: realGit,
      REAL_MV: realMv,
      WHORL_GPG_FINGERPRINT: '0123456789ABCDEF0123456789ABCDEF01234567',
    },
  };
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

test('existing signature files, directories, and symlinks are refused before signing or tag mutation', () => {
  for (const collision of ['file', 'directory', 'symlink', 'dangling-symlink']) {
    const dir = fixture();
    try {
      const final = path.join(dir, 'dist', 'whorl-v0.6.0.tar.gz.asc');
      if (collision === 'file') fs.writeFileSync(final, 'original collision bytes\n');
      if (collision === 'directory') fs.mkdirSync(final);
      if (collision === 'symlink') {
        fs.writeFileSync(path.join(dir, 'signature-target'), 'target\n');
        fs.symlinkSync(path.join(dir, 'signature-target'), final);
      }
      if (collision === 'dangling-symlink') fs.symlinkSync(path.join(dir, 'missing-target'), final);
      const mocks = signingMocks(dir);
      const result = run(dir, ['v0.6.0', 'dist/whorl-v0.6.0.tar.gz'], mocks.env);
      assert.equal(result.status, 1, collision);
      assert.doesNotMatch(result.stdout, /Signed tag/);
      const events = fs.existsSync(mocks.events) ? fs.readFileSync(mocks.events, 'utf8') : '';
      assert.doesNotMatch(events, /gpg:detach|git:tag/, collision);
      assert.equal(fs.lstatSync(final).isSymbolicLink(), collision.includes('symlink'), collision);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
});

test('a finalization race cannot overwrite the collision or create a tag', () => {
  // Native no-clobber exit status differs by coreutils version; cover both paths explicitly.
  for (const moveBody of ['exec "$REAL_MV" "$@"', 'exit 0', 'exit 1']) {
    const dir = fixture();
    try {
      const mocks = signingMocks(dir, `
for final; do :; done
printf 'race collision bytes\\n' > "$final"
${moveBody}`);
      const result = run(dir, ['v0.6.0', 'dist/whorl-v0.6.0.tar.gz'], mocks.env);
      assert.equal(result.status, 1);
      assert.doesNotMatch(result.stdout, /Signed tag/);
      assert.match(result.stderr, /(?:Could not finalize signature at absent path|Signature finalization did not create the exact regular file): dist\/whorl-v0\.6\.0\.tar\.gz\.asc/);
      assert.equal(fs.readFileSync(path.join(dir, 'dist', 'whorl-v0.6.0.tar.gz.asc'), 'utf8'), 'race collision bytes\n');
      const events = fs.readFileSync(mocks.events, 'utf8');
      assert.match(events, /gpg:detach/);
      assert.doesNotMatch(events, /git:tag/);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
});

test('mock signing verifies temporary and final regular signatures before tag mutation', () => {
  const dir = fixture();
  try {
    const mocks = signingMocks(dir);
    const result = run(dir, ['v0.6.0', 'dist/whorl-v0.6.0.tar.gz'], mocks.env);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Signed tag/);
    const final = path.join(dir, 'dist', 'whorl-v0.6.0.tar.gz.asc');
    assert.equal(fs.lstatSync(final).isFile(), true);
    assert.deepEqual(fs.readFileSync(mocks.events, 'utf8').trim().split('\n').map(line => line.split(':').slice(0, 2).join(':')), [
      'gpg:list',
      'gpg:detach',
      'gpg:verify',
      'gpg:verify',
      'git:tag',
    ]);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
