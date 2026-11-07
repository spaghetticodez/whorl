'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const version = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8')).version;
const basename = `whorl-v${version}`;

function withBundle(callback) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'whorl-bundle-'));
  try {
    const output = path.join(dir, 'first');
    execFileSync('bash', [path.join(root, 'tools', 'build-release.sh'), output], { timeout: 20000, stdio: 'pipe' });
    const archive = path.join(output, `${basename}.tar.gz`);
    const members = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' }).trim().split('\n');
    callback({ dir, output, archive, members });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

test('source bundle contains matching test fixtures and only the source allowlist', () => {
  withBundle(({ output, members }) => {
    for (const relative of ['SUPPORT.md', '.github/ISSUE_TEMPLATE/feature-request.yml', '.github/ISSUE_TEMPLATE/question.yml', '.github/labels.json', 'LauncherSettings.qml', 'WhorlButton.qml', 'SettingsPanelHarness.qml', 'tests/settings-panel.test.js', 'tests/motion-feel.test.js', 'tests/favorites-appearance.test.js', 'ConfigStoreHarness.qml', 'ModelRuntimeHarness.qml', 'ProcessStartHarness.qml', 'tests/config-store.test.js', 'tests/model-runtime.test.js', 'tests/process-start.test.js', 'tests/issue-policy.test.js', 'tests/launcher-input.test.js', 'tests/release-identity.test.js', 'tests/reset-config.test.js', 'tests/sign-release.test.js', 'tests/source-bundle.test.js', 'tools/runtime-files.txt']) {
      assert.ok(members.includes(`${basename}/${relative}`), `missing source-bundle member: ${relative}`);
    }
    const listed = fs.readFileSync(path.join(root, 'tools', 'release-files.txt'), 'utf8').trim().split('\n').map(relative => `${basename}/${relative}`).sort();
    assert.deepEqual([...members].sort(), listed);
    for (const member of members) {
      assert.ok(member.startsWith(`${basename}/`));
      assert.ok(!/(^|\/)(\.hermes|\.worktrees|design|AGENTS\.md|\.env)(\/|$)/.test(member), member);
    }
    assert.match(execFileSync('sha256sum', ['--check', 'SHA256SUMS'], { cwd: output, encoding: 'utf8' }), /: OK/);
  });
});

test('source bundle is byte-identical across two independent builds', () => {
  withBundle(({ dir, archive }) => {
    const second = path.join(dir, 'second');
    execFileSync('bash', [path.join(root, 'tools', 'build-release.sh'), second], { timeout: 20000, stdio: 'pipe' });
    execFileSync('sha256sum', ['--check', 'SHA256SUMS'], { cwd: second, stdio: 'pipe' });
    assert.deepEqual(fs.readFileSync(archive), fs.readFileSync(path.join(second, `${basename}.tar.gz`)));
  });
});

test('portable regressions run from the extracted source bundle', () => {
  withBundle(({ dir, archive }) => {
    const extraction = path.join(dir, 'extracted');
    fs.mkdirSync(extraction);
    execFileSync('tar', ['-xzf', archive, '-C', extraction], { stdio: 'pipe' });
    const cwd = path.join(extraction, basename);
    execFileSync(process.execPath, ['--test', 'tests/spiral-model.test.js', 'tests/motion-feel.test.js', 'tests/favorites-appearance.test.js', 'tests/issue-policy.test.js', 'tests/launcher-input.test.js', 'tests/qml-imports.test.js', 'tests/release-identity.test.js', 'tests/reset-config.test.js', 'tests/sign-release.test.js'], { cwd, timeout: 30000, stdio: 'pipe' });
    execFileSync(process.execPath, ['tests/visual/visual-regression.test.js'], { cwd, timeout: 5000, stdio: 'pipe' });
    execFileSync('python3', ['tools/validate_config.py', '--schema', 'config.schema.json', 'defaults.json'], { cwd, timeout: 10000, stdio: 'pipe' });
  });
});
