'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');

const fixture = path.join(__dirname, '..', 'ConfigStoreHarness.qml');

test('isolated Quickshell confirms success and reports failed atomic save', () => {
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

function fresh(home, useXdg = true) {
  const env = { PATH: '/usr/bin:/bin', HOME: home, XDG_CONFIG_HOME: path.join(home, 'config'),
    XDG_STATE_HOME: path.join(home, 'state'), XDG_RUNTIME_DIR: home, XDG_CACHE_HOME: path.join(home, 'cache'),
    TMPDIR: home, QT_QPA_PLATFORM: 'offscreen', QT_QPA_PLATFORMTHEME: '', QT_STYLE_OVERRIDE: 'Fusion',
    WHORL_TEST_SCENARIO: 'fresh' };
  if (!useXdg) {
    delete env.XDG_CONFIG_HOME;
    delete env.XDG_STATE_HOME;
  }
  return execFileSync('/bin/sh', ['-c', 'umask 000; exec qs --path "$1" --no-color', 'qs', fixture],
    { env, encoding: 'utf8', timeout: 8000, stdio: 'pipe' });
}

test('no installer: unset XDG paths use HOME for all three stores', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'whorl-home-'));
  try {
    assert.match(fresh(home, false), /FRESH finished true/);
    for (const file of ['.config/omarchy/spiral-launcher.json', '.local/state/spiral-launcher/usage.json',
      '.local/state/spiral-launcher/catalog-cache.json']) {
      assert.equal(fs.statSync(path.join(home, file)).mode & 0o777, 0o600);
    }
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

test('no installer: first saves are private even with permissive umask', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'whorl fresh '));
  try {
    assert.match(fresh(home), /FRESH finished true/);
    const dir = path.join(home, 'state/spiral-launcher');
    const files = [path.join(home, 'config/omarchy/spiral-launcher.json'),
      path.join(dir, 'usage.json'), path.join(dir, 'catalog-cache.json')];
    const [config, usage, cache] = files.map(file => JSON.parse(fs.readFileSync(file)));
    assert.deepEqual(config.pinned, ['fresh.desktop']);
    assert.equal(usage['fresh.desktop'].count, 2);
    assert.equal(cache.fingerprint, 'fresh');
    assert.deepEqual([dir, ...files].map(file => fs.statSync(file).mode & 0o777), [0o700, 0o600, 0o600, 0o600]);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});

test('private writer refuses redirected stores and does not change unrelated files', () => {
  const paths = installedFixture('whorl-links-');
  try {
    const env = { HOME: paths.home, XDG_CONFIG_HOME: paths.configHome, XDG_STATE_HOME: paths.stateHome };
    const helper = path.resolve(__dirname, '../tools/private_save.py');
    const save = store => execFileSync('/usr/bin/python3', ['-I', '-S', helper, store],
      { env, input: '{}', stdio: 'pipe' });
    const original = fs.readFileSync(paths.config);
    fs.unlinkSync(paths.usage);
    fs.symlinkSync(paths.config, paths.usage);
    assert.throws(() => save('usage'));
    assert.ok(fs.lstatSync(paths.usage).isSymbolicLink());
    fs.renameSync(paths.stateDir, `${paths.stateDir}.real`);
    fs.symlinkSync(`${paths.stateDir}.real`, paths.stateDir);
    assert.throws(() => save('cache'));
    assert.throws(() => save('../config'));
    assert.deepEqual(fs.readFileSync(paths.config), original);
    assert.equal(fs.readFileSync(paths.cache, 'utf8'), '{}\n');
    fs.unlinkSync(paths.stateDir);
    fs.renameSync(`${paths.stateDir}.real`, paths.stateDir);
    fs.chmodSync(paths.stateDir, 0o755);
    assert.throws(() => save('cache'));
    assert.equal(fs.readFileSync(paths.cache, 'utf8'), '{}\n');
    fs.chmodSync(paths.stateDir, 0o700);
    fs.chmodSync(paths.cache, 0o644);
    save('cache');
    assert.equal(fs.statSync(paths.cache).mode & 0o777, 0o600);
  } finally { fs.rmSync(paths.home, { recursive: true, force: true }); }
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
