'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const fixture = path.join(__dirname, '..', 'ConfigStoreHarness.qml');

test('isolated Quickshell FileView confirms success and reports failed atomic save', () => {
  for (const failing of [false, true]) {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'whorl-config-test-'));
    try {
      const configHome = path.join(home, 'config');
      if (!failing) fs.mkdirSync(path.join(configHome, 'omarchy'), { recursive: true });
      else fs.writeFileSync(configHome, 'blocking directory');
      const env = {
        ...process.env, HOME: home, XDG_CONFIG_HOME: configHome,
        XDG_STATE_HOME: path.join(home, 'state'), XDG_CACHE_HOME: path.join(home, 'cache'),
        WHORL_TEST_FAILURE: failing ? '1' : '0', QT_QPA_PLATFORM: 'offscreen',
      };
      const output = execFileSync('qs', ['--path', fixture, '--no-color'], {
        encoding: 'utf8', timeout: 8000, env,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      assert.match(output, /CONFIG_STORE_TEST PASS/, output);
      if (!failing) {
        const persisted = JSON.parse(fs.readFileSync(path.join(configHome, 'omarchy', 'spiral-launcher.json')));
        assert.deepEqual(persisted.pinned, ['test.desktop']);
        const reloaded = execFileSync('qs', ['--path', fixture, '--no-color'], {
          encoding: 'utf8', timeout: 8000,
          env: { ...env, WHORL_TEST_RELOAD: '1' },
          stdio: ['ignore', 'pipe', 'pipe'],
        });
        assert.match(reloaded, /CONFIG_STORE_TEST PASS reload/, reloaded);
      } else {
        assert.equal(fs.existsSync(path.join(configHome, 'omarchy', 'spiral-launcher.json')), false);
      }
    } finally {
      fs.rmSync(home, { recursive: true, force: true });
    }
  }
});
