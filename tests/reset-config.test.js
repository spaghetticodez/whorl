'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

test('reset makes a fresh private backup even when timestamp and PID names collide', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'whorl-reset-'));
  try {
    const home = path.join(dir, 'home');
    const configHome = path.join(dir, 'config');
    const bin = path.join(dir, 'bin');
    fs.mkdirSync(path.join(configHome, 'omarchy'), { recursive: true });
    fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, 'date'), '#!/bin/sh\nprintf "fixed\\n"\n', { mode: 0o755 });
    const config = path.join(configHome, 'omarchy', 'spiral-launcher.json');
    fs.writeFileSync(config, '{"pinned":["keep"]}\n', { mode: 0o600 });
    const script = path.resolve(__dirname, '..', 'tools', 'reset-config.sh');
    execFileSync('bash', ['-c', 'touch "$1.bak-fixed" "$1.bak-fixed-$$"; source "$2"', '_', config, script], {
      timeout: 3000, stdio: 'pipe',
      env: { ...process.env, HOME: home, XDG_CONFIG_HOME: configHome, PATH: `${bin}:${process.env.PATH}` },
    });
    const backups = fs.readdirSync(path.dirname(config)).filter(name => name.startsWith('spiral-launcher.json.bak-'));
    assert.equal(backups.length, 3);
    const created = backups.find(name =>
      fs.readFileSync(path.join(path.dirname(config), name), 'utf8').includes('keep'));
    assert.ok(created, 'original preferences must be backed up');
    assert.equal(fs.statSync(path.join(path.dirname(config), created)).mode & 0o777, 0o600);
    assert.equal(fs.readFileSync(config, 'utf8'), fs.readFileSync(path.resolve(__dirname, '..', 'defaults.json'), 'utf8'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
