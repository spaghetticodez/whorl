'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

test('Qt runtime preserves Unicode search and last-good config', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'whorl-model-runtime-'));
  try {
    const output = execFileSync('qs', ['--path', path.resolve(__dirname, '..', 'ModelRuntimeHarness.qml'), '--no-color'], {
      encoding: 'utf8', timeout: 6000, stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, 'config'),
        XDG_STATE_HOME: path.join(home, 'state'), XDG_CACHE_HOME: path.join(home, 'cache'), QT_QPA_PLATFORM: 'offscreen' },
    });
    assert.match(output, /MODEL_RUNTIME_TEST PASS/);
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});
