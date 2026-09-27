'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

test('Quickshell Process started signal excludes missing executables and fires once', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'whorl-process-test-'));
  try {
    const output = execFileSync('qs', ['--path', path.join(__dirname, '..', 'ProcessStartHarness.qml'), '--no-color'], {
      encoding: 'utf8', timeout: 8000,
      env: {
        ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, 'config'),
        XDG_CACHE_HOME: path.join(home, 'cache'), QT_QPA_PLATFORM: 'offscreen',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    assert.match(output, /PROCESS_START_TEST PASS/, output);
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});
