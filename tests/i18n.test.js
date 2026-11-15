'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const WhorlStrings = require('../WhorlStrings.js');
const SpiralModel = require('../SpiralModel.js');

const root = path.resolve(__dirname, '..');
const { CATALOGS, buildStrings, tr, normalizeLanguage, translateKnown } = WhorlStrings;

test('every catalog uses only English keys with matching %n holes and non-empty text', () => {
  const english = CATALOGS.en;
  for (const [language, catalog] of Object.entries(CATALOGS)) {
    for (const [key, value] of Object.entries(catalog)) {
      assert.ok(Object.hasOwn(english, key), `${language}: unknown key ${key}`);
      assert.equal(typeof value, 'string', `${language}.${key}`);
      assert.ok(value.trim().length > 0, `${language}.${key} empty`);
      const holes = (text) => [...text.matchAll(/%([1-9])/g)].map((m) => m[1]).sort().join(',');
      assert.equal(holes(value), holes(english[key]), `${language}.${key} placeholders`);
    }
  }
});

test('Estonian catalog is complete and avoids the em dash', () => {
  const missing = Object.keys(CATALOGS.en)
    .filter((key) => !Object.hasOwn(CATALOGS.et, key))
    // Gate labels come from Omarchy's own Estonian menu translation.
    .filter((key) => !/^core\.gate\.(install|update|setup|system|appearance|remove)$/.test(key));
  assert.deepEqual(missing, []);
  for (const [key, value] of Object.entries(CATALOGS.et)) assert.doesNotMatch(value, /—/, key);
});

test('language codes follow Omarchy: invalid or missing means English', () => {
  assert.equal(normalizeLanguage('et\n'), 'et');
  assert.equal(normalizeLanguage('pt-BR'), 'pt-BR');
  assert.equal(normalizeLanguage('es-MX'), 'es-MX');
  for (const raw of ['', null, undefined, 'EN', '../../etc', 'et; rm', 'english']) {
    assert.equal(normalizeLanguage(raw), 'en', String(raw));
  }
});

test('English ignores Omarchy catalogs; other languages layer Omarchy words under WHORL', () => {
  const shell = { 'common.search': 'Otsi...', 'common.apply': 'Rakenda (Omarchy)', 'common.noMatchesFor': 'Otsingule „%1“ vastet pole' };
  const menu = { 'core.gate.install': 'Paigalda', 'core.gate.appearance': 'Välimus', 'bogus.key': 'x' };
  const en = buildStrings('en', shell, menu);
  assert.equal(en['search.placeholder'], 'TYPE TO SEARCH');
  assert.equal(en['core.gate.appearance'], 'Style');
  const et = buildStrings('et', shell, menu);
  assert.equal(et['search.placeholder'], 'KIRJUTA OTSIMISEKS', 'WHORL catalog wins over Omarchy');
  assert.equal(et['settings.apply'], 'Rakenda');
  assert.equal(et['core.gate.install'], 'Paigalda', 'Omarchy menu label when WHORL has none');
  assert.equal(et['core.gate.root'], 'Omarchy menüü');
  assert.equal(et['bogus.key'], undefined);
  const de = buildStrings('de', { 'common.search': 'Suchen...', 'common.noMatchesFor': 'Keine Treffer für „%1“' }, { 'core.gate.install': 'Installieren' });
  assert.equal(de['search.placeholder'], 'SUCHEN...', 'borrowed Omarchy word, capitalised');
  assert.equal(de['state.noMatchesFor'], 'Keine Treffer für „%1“');
  assert.equal(de['core.gate.install'], 'Installieren');
  assert.equal(de['footer.nav'], CATALOGS.en['footer.nav'], 'English fallback per string');
});

test('regional codes fall back to the base WHORL catalog', () => {
  assert.equal(buildStrings('et-EE', {}, {})['view.all'], 'Kõik rakendused');
});

test('tr fills placeholders once and falls back to English or the key', () => {
  const et = buildStrings('et', {}, {});
  assert.equal(tr(et, 'state.noMatchesInSection', ['Paigalda', 'x']), 'Menüüs Paigalda ei vasta otsingule „x“ midagi · Esc tühjendab');
  assert.equal(tr(et, 'detail.matched', ['%2']), '%2 VASTET');
  assert.equal(tr({}, 'view.all'), 'All apps');
  assert.equal(tr(null, 'missing.key'), 'missing.key');
  assert.equal(tr(et, 'core.all', []), '%1: kõik');
});

test('malformed Omarchy catalog values cannot inject or blank strings', () => {
  const strings = buildStrings('fr', { 'common.search': { other: 'Rechercher...' }, 'common.apply': 42, 'common.cancel': '  ' }, { 'core.gate.install': '\u0007' });
  assert.equal(strings['search.placeholder'], 'RECHERCHER...');
  assert.equal(strings['settings.apply'], 'Apply');
  assert.equal(strings['settings.cancel'], 'Cancel');
  assert.equal(strings['core.gate.install'], 'Install');
  assert.deepEqual(WhorlStrings.parseCatalog('{nope'), {});
  assert.deepEqual(WhorlStrings.parseCatalog('[1]'), {});
});

test('English store errors are shown translated', () => {
  const et = buildStrings('et', {}, {});
  assert.equal(translateKnown(et, 'CONFIG NOT SAVED — check config file permissions and retry'),
    'SEADEID EI SALVESTATUD. Kontrolli seadefaili õigusi ja proovi uuesti');
  assert.equal(translateKnown(et, 'something else'), 'something else');
  assert.equal(translateKnown(et, ''), '');
  const store = fs.readFileSync(path.join(root, 'ConfigStore.qml'), 'utf8');
  for (const message of store.matchAll(/saveError = "([^"]+)"/g)) {
    assert.notEqual(translateKnown(et, message[1]), message[1], `untranslatable store message: ${message[1]}`);
  }
});

test('Core labels: gate labels, localized menu rows and search in both languages', () => {
  const et = buildStrings('et', {}, SpiralModel.coreMenuLabels({ install: { label: 'Paigalda' }, root: { label: 'Mine' } }));
  const labels = SpiralModel.coreGateLabels(et);
  assert.equal(labels.install, 'Paigalda');
  assert.equal(labels.root, 'Omarchy menüü', 'root keeps WHORL label, not Omarchy "Go"');
  assert.equal(labels.update, 'Update', 'English when Omarchy has no label');
  assert.deepEqual(SpiralModel.coreHotGates('paig', labels), ['install']);
  assert.deepEqual(SpiralModel.coreHotGates('inst', labels), ['install'], 'English still matches');
  const rows = SpiralModel.parseCoreMenuText('{"install":{"label":"Install"},"install.gaming":{"label":"Gaming"},"install.package":{"label":"Package","action":"x"}}');
  const localized = SpiralModel.localizeCoreMenuRows(rows, { 'install.gaming': { label: 'Mängud' }, 'install.package': { label: '\u0000' } });
  const section = SpiralModel.coreSectionRows(localized, 'install', {
    gate: 'Paigalda', submenu: tr(et, 'core.submenu', ['Paigalda']), opener: tr(et, 'core.opener', ['Paigalda']),
    all: tr(et, 'core.all', ['Paigalda']), whole: tr(et, 'core.whole', ['Paigalda']),
  });
  const gaming = section.find((row) => row.id === 'install.gaming');
  assert.equal(gaming.name, 'Mängud');
  assert.equal(gaming.genericName, 'Paigalda · Alammenüü');
  assert.equal(section.at(-1).name, 'Paigalda: kõik');
  assert.equal(section.find((row) => row.id === 'install.package').name, 'Package');
  assert.deepEqual(SpiralModel.filterCoreRows(section, 'gaming').map((row) => row.id), ['install.gaming']);
  assert.deepEqual(SpiralModel.filterCoreRows(section, 'mäng').map((row) => row.id), ['install.gaming']);
  assert.equal(SpiralModel.coreSectionRows(localized, 'install').find((row) => row.id === 'install.package').genericName, 'Install · Opens in Omarchy');
});

test('a user menu row replaces the translated default row, like Omarchy', () => {
  const defaults = SpiralModel.parseCoreMenuText('{"install.gaming":{"label":"Gaming"}}');
  const user = SpiralModel.parseCoreMenuText('{"install.gaming":{"label":"My games"}}');
  const merged = SpiralModel.mergeCoreMenus(SpiralModel.localizeCoreMenuRows(defaults, { 'install.gaming': { label: 'Mängud' } }), user);
  assert.equal(merged[0].label, 'My games');
});

test('no hard-coded user-facing English remains in the translated QML', () => {
  for (const file of ['SpiralLauncher.qml', 'LauncherSettings.qml', 'CoreHub.qml']) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    for (const [key, english] of Object.entries(CATALOGS.en)) {
      if (english.length < 6 || english.includes('%')) continue;
      assert.ok(!source.includes(`"${english}"`), `${file} still hard-codes ${key}`);
    }
  }
});

test('every key used by the QML exists in the English catalog', () => {
  for (const file of ['SpiralLauncher.qml', 'LauncherSettings.qml']) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    const keys = [...source.matchAll(/"((?:header|search|detail|state|view|footer|feedback|core|action|settings)\.[A-Za-z]+)"/g)].map((m) => m[1]);
    assert.ok(keys.length > 10, file);
    for (const key of keys) assert.ok(Object.hasOwn(CATALOGS.en, key), `${file}: ${key}`);
  }
});

test('Omarchy-borrowed keys exist in the installed catalogs for every Omarchy language',
  { skip: !fs.existsSync('/usr/share/omarchy/default/i18n/en/shell.json') && 'Omarchy i18n not installed' }, () => {
    const base = '/usr/share/omarchy/default/i18n';
    const english = JSON.parse(fs.readFileSync(`${base}/en/shell.json`, 'utf8'));
    for (const spec of Object.values(WhorlStrings.OMARCHY_SHELL_KEYS)) assert.ok(english[spec.key], spec.key);
    const menu = JSON.parse(fs.readFileSync(`${base}/et/menu.json`, 'utf8'));
    const labels = SpiralModel.coreGateLabels(buildStrings('et', {}, SpiralModel.coreMenuLabels(menu)));
    assert.equal(labels.install, 'Paigalda');
    assert.equal(labels.appearance, 'Välimus');
  });

test('WhorlStrings loads as a plain script without Node globals', () => {
  const source = fs.readFileSync(path.join(root, 'WhorlStrings.js'), 'utf8');
  assert.doesNotMatch(source, /\brequire\(/);
  const context = {};
  vm.createContext(context);
  vm.runInContext(source, context);
  assert.equal(context.tr(context.buildStrings('et', {}, {}), 'view.all'), 'Kõik rakendused');
});
