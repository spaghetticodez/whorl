'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');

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

function runInteractive(env, onLine) {
  return new Promise((resolve, reject) => {
    const child = spawn('qs', ['--path', fixture, '--no-color'], {
      env, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    let pending = '';
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error(`Quickshell fixture timed out\n${output}`));
    }, 10000);
    function consume(chunk) {
      const text = chunk.toString();
      output += text;
      pending += text;
      const lines = pending.split('\n');
      pending = lines.pop();
      for (const line of lines) onLine(line);
    }
    child.stdout.on('data', consume);
    child.stderr.on('data', consume);
    child.on('error', error => { clearTimeout(timer); reject(error); });
    child.on('exit', code => {
      clearTimeout(timer);
      if (code === 0) resolve(output);
      else reject(new Error(`Quickshell fixture exited ${code}\n${output}`));
    });
  });
}

function installedFixture(prefix) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const configHome = path.join(home, 'config');
  const stateHome = path.join(home, 'state');
  const cacheHome = path.join(home, 'cache');
  const stateDir = path.join(stateHome, 'spiral-launcher');
  fs.mkdirSync(path.join(configHome, 'omarchy'), { recursive: true, mode: 0o700 });
  fs.mkdirSync(stateDir, { recursive: true, mode: 0o700 });
  fs.mkdirSync(cacheHome, { recursive: true, mode: 0o700 });
  const config = path.join(configHome, 'omarchy', 'spiral-launcher.json');
  const usage = path.join(stateDir, 'usage.json');
  const cache = path.join(stateDir, 'catalog-cache.json');
  fs.writeFileSync(config, JSON.stringify({ version: 1, pinned: ['seed.desktop'] }), { mode: 0o600 });
  fs.writeFileSync(usage, JSON.stringify({ 'seed.desktop': { count: 2, lastLaunch: 10 } }), { mode: 0o600 });
  fs.writeFileSync(cache, '{}\n', { mode: 0o600 });
  return { home, configHome, stateHome, cacheHome, stateDir, config, usage, cache };
}

test('watched config and history retain last-good values through invalid reloads and save races', async () => {
  const paths = installedFixture('whorl-config-matrix-');
  try {
    let phase = 0;
    const env = { ...process.env, HOME: paths.home, XDG_CONFIG_HOME: paths.configHome,
      XDG_STATE_HOME: paths.stateHome, XDG_CACHE_HOME: paths.cacheHome,
      WHORL_TEST_SCENARIO: 'matrix', QT_QPA_PLATFORM: 'offscreen' };
    const output = await runInteractive(env, line => {
      if (line.includes('READY_WATCH')) {
        assert.match(line, /rapidSecondAccepted=false/);
        fs.writeFileSync(paths.config, '{broken', { mode: 0o600 });
        fs.writeFileSync(paths.usage, '{broken', { mode: 0o600 });
        phase = 1;
      } else if (line.includes('INVALID_RETAINED') && phase === 1) {
        fs.writeFileSync(paths.config, JSON.stringify({ version: 1, pinned: ['external-good.desktop'] }), { mode: 0o600 });
        fs.writeFileSync(paths.usage, JSON.stringify({ 'external-good.desktop': { count: 7, lastLaunch: 70 } }), { mode: 0o600 });
        phase = 2;
      } else if (line.includes('VALID_RELOADED') && phase === 2) {
        fs.writeFileSync(paths.config, 'null\n', { mode: 0o600 });
        fs.writeFileSync(paths.usage, 'null\n', { mode: 0o600 });
        phase = 3;
      } else if (line.includes('RACE_PENDING') && phase === 3) {
        fs.writeFileSync(paths.config, JSON.stringify({ version: 1, pinned: ['external-race.desktop'] }), { mode: 0o600 });
        phase = 4;
      }
    });
    assert.equal(phase, 4, output);
    assert.match(output, /CONFIG_STORE_MATRIX PASS/, output);
    assert.deepEqual(JSON.parse(fs.readFileSync(paths.config)).pinned, ['local-race.desktop']);
    assert.equal(fs.statSync(paths.stateDir).mode & 0o777, 0o700);
    for (const file of [paths.config, paths.usage, paths.cache]) {
      assert.equal(fs.statSync(file).mode & 0o777, 0o600, file);
    }
  } finally {
    fs.rmSync(paths.home, { recursive: true, force: true });
  }
});

test('a failed config save can be retried in the same process', async () => {
  const paths = installedFixture('whorl-config-retry-');
  const configDir = path.dirname(paths.config);
  try {
    fs.chmodSync(configDir, 0o500);
    const env = { ...process.env, HOME: paths.home, XDG_CONFIG_HOME: paths.configHome,
      XDG_STATE_HOME: paths.stateHome, XDG_CACHE_HOME: paths.cacheHome,
      WHORL_TEST_SCENARIO: 'retry', QT_QPA_PLATFORM: 'offscreen' };
    const output = await runInteractive(env, line => {
      if (line.includes('CONFIG_STORE_RETRY READY')) {
        fs.chmodSync(configDir, 0o700);
        const nextConfig = `${paths.config}.next`;
        fs.writeFileSync(nextConfig, JSON.stringify({ version: 1, pinned: ['retry-trigger.desktop'] }), { mode: 0o600 });
        fs.renameSync(nextConfig, paths.config);
      }
    });
    assert.match(output, /CONFIG_STORE_RETRY PASS/, output);
    assert.deepEqual(JSON.parse(fs.readFileSync(paths.config)).pinned, ['retry.desktop']);
    assert.equal(fs.statSync(paths.config).mode & 0o777, 0o600);
  } finally {
    fs.chmodSync(configDir, 0o700);
    fs.rmSync(paths.home, { recursive: true, force: true });
  }
});
