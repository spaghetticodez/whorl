'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

test('real Qt settings controls preview presets/sliders, cancel, reorder/remove favorites and lock pending saves', () => {
  const root = path.resolve(__dirname, '..');
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'whorl-settings-'));
  try {
    const shell = path.join(home, 'shell');
    fs.mkdirSync(shell);
    for (const file of ['LauncherSettings.qml', 'WhorlButton.qml', 'SpiralModel.js', 'WhorlStrings.js']) fs.copyFileSync(path.join(root, file), path.join(shell, file));
    fs.copyFileSync(path.join(root, 'SettingsPanelHarness.qml'), path.join(shell, 'shell.qml'));
    fs.symlinkSync('/usr/share/omarchy/shell/Commons', path.join(shell, 'Commons'));
    const output = execFileSync('qs', ['--path', shell, '--no-color'], {
      encoding: 'utf8', timeout: 10000, stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, 'config'),
        XDG_STATE_HOME: path.join(home, 'state'), XDG_CACHE_HOME: path.join(home, 'cache'),
        WAYLAND_DISPLAY: '', DISPLAY: '', HYPRLAND_INSTANCE_SIGNATURE: '', DBUS_SESSION_BUS_ADDRESS: '',
        QT_QPA_PLATFORM: 'offscreen', QT_QPA_PLATFORMTHEME: '', QT_STYLE_OVERRIDE: 'Fusion' },
    });
    assert.match(output, /SETTINGS_PANEL_TEST PASS/, output);
    assert.doesNotMatch(output, /SETTINGS_PANEL_TEST (FAIL|TIMEOUT)|ReferenceError|TypeError/);
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
});
