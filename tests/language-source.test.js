'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const omarchyI18n = '/usr/share/omarchy/default/i18n/et/menu.json';

test('LanguageSource follows the Omarchy language file with real FileViews',
  { skip: !fs.existsSync(omarchyI18n) && 'Omarchy i18n not installed' }, async () => {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'whorl-language-'));
    const languageFile = path.join(home, 'language');
    fs.writeFileSync(languageFile, 'et\n');
    try {
      const output = await new Promise((resolve, reject) => {
        const child = spawn('qs', ['--path', path.resolve(__dirname, '..', 'LanguageSourceHarness.qml'), '--no-color'], {
          env: { ...process.env, HOME: home, XDG_CONFIG_HOME: path.join(home, 'config'),
            XDG_STATE_HOME: path.join(home, 'state'), XDG_CACHE_HOME: path.join(home, 'cache'),
            OMARCHY_PATH: '/usr/share/omarchy', OMARCHY_LANGUAGE_FILE: languageFile,
            QT_QPA_PLATFORM: 'offscreen', QT_QPA_PLATFORMTHEME: '', QT_STYLE_OVERRIDE: 'Fusion' },
          stdio: ['ignore', 'pipe', 'pipe'],
        });
        let text = '';
        const onData = (chunk) => {
          text += chunk;
          if (/LANGUAGE_SOURCE_READY de/.test(chunk)) fs.writeFileSync(languageFile, 'de\n');
          if (/LANGUAGE_SOURCE_READY missing/.test(chunk)) fs.rmSync(languageFile, { force: true });
        };
        child.stdout.on('data', onData);
        child.stderr.on('data', onData);
        const timer = setTimeout(() => { child.kill(); reject(new Error('timeout\n' + text)); }, 12000);
        child.on('exit', () => { clearTimeout(timer); resolve(text); });
      });
      for (const phase of ['initial-et', 'switch-de', 'missing-en']) {
        assert.match(output, new RegExp(`LANGUAGE_SOURCE_TEST ${phase} PASS`), output);
      }
    } finally {
      fs.rmSync(home, { recursive: true, force: true });
    }
  });
