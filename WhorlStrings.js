// WHORL display strings. English is the source catalog; every other language
// falls back to it per string. The display language follows Omarchy's
// ~/.config/omarchy/language. Languages without a WHORL catalog still get
// Omarchy's own translations for shared words (search, loading, apply...)
// and for Core menu labels. Add a language by adding a catalog below with
// any subset of the English keys.

var CATALOGS = {
  en: {
    'header.tagline': '/  SPIRAL LAUNCHER · OMARCHY',
    'search.placeholder': 'TYPE TO SEARCH',
    'search.section': 'SEARCH %1 · ESC BACK',
    'detail.copied': 'COPIED TO CLIPBOARD',
    'detail.favorite': '★ Favorite',
    'detail.addFavorite': '☆ Add favorite',
    'detail.matched': '%1 MATCHED',
    'state.loading': 'LOADING',
    'state.unavailable': 'CATALOG UNAVAILABLE',
    'state.noFavorites': 'NO FAVORITES YET',
    'state.noApps': 'NO APPLICATIONS',
    'state.noMatches': 'NO MATCHES',
    'state.loadingHint': 'Loading applications',
    'state.unavailableHint': 'Provider unavailable · Ctrl+R to retry; check shell logs',
    'state.noFavoritesHint': 'Switch to All apps and add a favorite with Ctrl+P or ☆',
    'state.noAppsHint': 'No applications are available',
    'state.noMatchesFor': 'No applications match “%1”',
    'state.noMatchesInSection': 'Nothing in %1 matches “%2” · Esc clears',
    'state.noMatchesOpens': 'No applications match “%1” · Enter opens %2',
    'view.all': 'All apps',
    'view.favorites': '★ Favorites',
    'view.manageFavorites': 'Favorites ↕',
    'view.appearance': 'Appearance',
    'footer.launching': 'LAUNCHING…',
    'footer.nav': '↑ ↓ ← →  NAVIGATE     TAB  NEXT     ENTER  LAUNCH     ESC  CLOSE',
    'footer.navSection': '↑ ↓ ← →  NAVIGATE     ENTER  OPEN IN OMARCHY     ESC  BACK TO APPS',
    'footer.keys': 'CTRL+P  FAVORITE     ALT+1–9  QUICK LAUNCH     ALT  SYSTEM KEYS     CTRL+F  VIEW     F1  LOOKS     F2  FAVORITES',
    'footer.keysAlt': 'ALT+1–9  LAUNCH FAVORITE     ALT+I R U S A X  SYSTEM MENUS     ALT+O  OMARCHY MENU',
    'feedback.conflict': 'ACTION ID CONFLICT: “%1” (%2) shares an id with app “%3” and was not loaded',
    'feedback.limitPins': 'LIMIT REACHED — pins are limited to %1; remove one and retry',
    'feedback.limitHidden': 'LIMIT REACHED — hidden apps are limited to %1; remove one and retry',
    'feedback.savePending': 'CONFIG SAVE PENDING — please wait and retry',
    'feedback.saveFailed': 'CONFIG NOT SAVED — check config file permissions and retry',
    'core.gate.root': 'Omarchy menu',
    'core.gate.install': 'Install',
    'core.gate.update': 'Update',
    'core.gate.setup': 'Setup',
    'core.gate.system': 'System',
    'core.gate.appearance': 'Style',
    'core.gate.remove': 'Remove',
    'core.submenu': '%1 · Submenu',
    'core.opener': '%1 · Opens in Omarchy',
    'core.all': 'All of %1',
    'core.whole': '%1 · Whole Omarchy menu',
    'action.url': 'Action · Open URL',
    'action.theme': 'Action · Set Omarchy theme',
    'settings.titleAppearance': 'APPEARANCE',
    'settings.titleFavorites': 'FAVORITES',
    'settings.close': 'Close settings',
    'settings.subtitleAppearance': 'Live preview · Apply to keep',
    'settings.subtitleFavorites': 'Your order on the spiral · changes save immediately',
    'settings.compact': 'Compact',
    'settings.comfortable': 'Comfortable',
    'settings.showcase': 'Showcase',
    'settings.motion': 'Motion',
    'settings.off': 'Off',
    'settings.subtle': 'Subtle',
    'settings.full': 'Full',
    'settings.iconSize': 'Icon size',
    'settings.turns': 'Spiral turns',
    'settings.dimming': 'Background dimming',
    'settings.duration': 'Transition duration',
    'settings.note': 'Same spiral. No extra services.\nReset look leaves your favorites and other settings alone.',
    'settings.notInstalled': 'Not installed',
    'settings.moveUp': 'Move favorite up',
    'settings.moveDown': 'Move favorite down',
    'settings.remove': 'Remove favorite',
    'settings.empty': 'No favorites yet.\nSelect an app and press Ctrl+P, or click its star.',
    'settings.reset': 'Reset look',
    'settings.cancel': 'Cancel',
    'settings.done': 'Done',
    'settings.saving': 'Saving…',
    'settings.apply': 'Apply',
  },
  et: {
    'header.tagline': '/  SPIRAALNE KÄIVITAJA · OMARCHY',
    'search.placeholder': 'KIRJUTA OTSIMISEKS',
    'search.section': 'OTSI: %1 · ESC TAGASI',
    'detail.copied': 'KOPEERITUD',
    'detail.favorite': '★ Lemmik',
    'detail.addFavorite': '☆ Lisa lemmikuks',
    'detail.matched': '%1 VASTET',
    'state.loading': 'LAEB',
    'state.unavailable': 'RAKENDUSTE LOEND POLE SAADAVAL',
    'state.noFavorites': 'LEMMIKUID VEEL POLE',
    'state.noApps': 'RAKENDUSI POLE',
    'state.noMatches': 'VASTET POLE',
    'state.loadingHint': 'Laen rakendusi',
    'state.unavailableHint': 'Rakenduste allikas pole saadaval · Ctrl+R proovib uuesti, vaata shelli logi',
    'state.noFavoritesHint': 'Ava Kõik rakendused ja lisa lemmik Ctrl+P või ☆ abil',
    'state.noAppsHint': 'Ühtegi rakendust pole saadaval',
    'state.noMatchesFor': 'Otsingule „%1“ ei vasta ükski rakendus',
    'state.noMatchesInSection': 'Menüüs %1 ei vasta otsingule „%2“ midagi · Esc tühjendab',
    'state.noMatchesOpens': 'Otsingule „%1“ ei vasta ükski rakendus · Enter avab: %2',
    'view.all': 'Kõik rakendused',
    'view.favorites': '★ Lemmikud',
    'view.manageFavorites': 'Lemmikud ↕',
    'view.appearance': 'Välimus',
    'footer.launching': 'KÄIVITAN…',
    'footer.nav': '↑ ↓ ← →  LIIGU     TAB  JÄRGMINE     ENTER  KÄIVITA     ESC  SULGE',
    'footer.navSection': '↑ ↓ ← →  LIIGU     ENTER  AVA OMARCHYS     ESC  TAGASI RAKENDUSTESSE',
    'footer.keys': 'CTRL+P  LEMMIK     ALT+1–9  KIIRKÄIVITUS     ALT  SÜSTEEMI KLAHVID     CTRL+F  VAADE     F1  VÄLIMUS     F2  LEMMIKUD',
    'footer.keysAlt': 'ALT+1–9  KÄIVITA LEMMIK     ALT+I R U S A X  SÜSTEEMI MENÜÜD     ALT+O  OMARCHY MENÜÜ',
    'feedback.conflict': 'TOIMINGU ID KONFLIKT: „%1“ (%2) kasutab sama ID-d kui rakendus „%3“ ja jäeti laadimata',
    'feedback.limitPins': 'PIIR TÄIS. Lemmikuid saab olla kuni %1. Eemalda üks ja proovi uuesti',
    'feedback.limitHidden': 'PIIR TÄIS. Peidetud rakendusi saab olla kuni %1. Eemalda üks ja proovi uuesti',
    'feedback.savePending': 'SEADEID SALVESTATAKSE. Oota hetk ja proovi uuesti',
    'feedback.saveFailed': 'SEADEID EI SALVESTATUD. Kontrolli seadefaili õigusi ja proovi uuesti',
    'core.gate.root': 'Omarchy menüü',
    'core.submenu': '%1 · Alammenüü',
    'core.opener': '%1 · Avaneb Omarchys',
    'core.all': '%1: kõik',
    'core.whole': '%1 · Kogu Omarchy menüü',
    'action.url': 'Toiming · Ava URL',
    'action.theme': 'Toiming · Vaheta Omarchy teemat',
    'settings.titleAppearance': 'VÄLIMUS',
    'settings.titleFavorites': 'LEMMIKUD',
    'settings.close': 'Sulge seaded',
    'settings.subtitleAppearance': 'Eelvaade kohe · Rakenda, et jätta',
    'settings.subtitleFavorites': 'Järjekord spiraalil · muudatused salvestuvad kohe',
    'settings.compact': 'Kompaktne',
    'settings.comfortable': 'Mugav',
    'settings.showcase': 'Esitlus',
    'settings.motion': 'Liikumine',
    'settings.off': 'Väljas',
    'settings.subtle': 'Pehme',
    'settings.full': 'Täielik',
    'settings.iconSize': 'Ikooni suurus',
    'settings.turns': 'Spiraali keerud',
    'settings.dimming': 'Tausta tumendus',
    'settings.duration': 'Ülemineku kestus',
    'settings.note': 'Sama spiraal, lisateenusteta.\nVälimuse lähtestamine ei muuda lemmikuid ega muid seadeid.',
    'settings.notInstalled': 'Pole paigaldatud',
    'settings.moveUp': 'Liiguta lemmik üles',
    'settings.moveDown': 'Liiguta lemmik alla',
    'settings.remove': 'Eemalda lemmik',
    'settings.empty': 'Lemmikuid veel pole.\nVali rakendus ja vajuta Ctrl+P või klõpsa tähte.',
    'settings.reset': 'Lähtesta välimus',
    'settings.cancel': 'Loobu',
    'settings.done': 'Valmis',
    'settings.saving': 'Salvestan…',
    'settings.apply': 'Rakenda',
  },
};

// Keys that may borrow Omarchy's own shell.json translation when WHORL has
// no catalog for the language. `upper` matches WHORL's capitalised labels.
var OMARCHY_SHELL_KEYS = {
  'search.placeholder': { key: 'common.search', upper: true },
  'state.loading': { key: 'common.loading', upper: true },
  'state.noMatches': { key: 'common.noMatches', upper: true },
  'state.noMatchesFor': { key: 'common.noMatchesFor', upper: false },
  'settings.apply': { key: 'common.apply', upper: false },
  'settings.cancel': { key: 'common.cancel', upper: false },
};

// Same rule as Omarchy's I18n.languageCode: anything else means English.
function normalizeLanguage(raw) {
  var code = String(raw == null ? '' : raw).trim();
  return /^[a-z]{2,3}(-[A-Za-z]{2})?$/.test(code) ? code : 'en';
}

function catalogText(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) value = value.other;
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').trim();
}

function parseCatalog(raw) {
  try {
    var parsed = JSON.parse(raw || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (error) {
    return {};
  }
}

function catalogFor(language) {
  if (Object.prototype.hasOwnProperty.call(CATALOGS, language)) return CATALOGS[language];
  var base = language.split('-')[0];
  return Object.prototype.hasOwnProperty.call(CATALOGS, base) ? CATALOGS[base] : null;
}

// English, then Omarchy's shared words and Core menu labels for the
// language, then WHORL's own catalog for the language (highest).
// menuLabels maps WHORL keys (e.g. core.gate.install) to Omarchy labels.
function buildStrings(language, omarchyShell, menuLabels) {
  var code = normalizeLanguage(language);
  var strings = {};
  var english = CATALOGS.en;
  Object.keys(english).forEach(function copy(key) { strings[key] = english[key]; });
  if (code !== 'en') {
    var shell = omarchyShell && typeof omarchyShell === 'object' ? omarchyShell : {};
    Object.keys(OMARCHY_SHELL_KEYS).forEach(function borrow(key) {
      var spec = OMARCHY_SHELL_KEYS[key];
      var text = catalogText(shell[spec.key]);
      if (text) strings[key] = spec.upper ? text.toUpperCase() : text;
    });
    var labels = menuLabels && typeof menuLabels === 'object' ? menuLabels : {};
    Object.keys(labels).forEach(function label(key) {
      if (!Object.prototype.hasOwnProperty.call(english, key)) return;
      var text = catalogText(labels[key]);
      if (text) strings[key] = text;
    });
    var own = catalogFor(code);
    if (own) Object.keys(own).forEach(function override(key) {
      if (Object.prototype.hasOwnProperty.call(english, key) && typeof own[key] === 'string') strings[key] = own[key];
    });
  }
  return strings;
}

// %1..%9 are replaced in one pass, so an argument containing "%2" is not
// expanded again.
function tr(strings, key, args) {
  var table = strings && typeof strings === 'object' ? strings : CATALOGS.en;
  var text = typeof table[key] === 'string' ? table[key]
    : (typeof CATALOGS.en[key] === 'string' ? CATALOGS.en[key] : key);
  var values = Array.isArray(args) ? args : [];
  return text.replace(/%([1-9])/g, function hole(match, digit) {
    var index = Number(digit) - 1;
    return index < values.length ? String(values[index]) : match;
  });
}

function languages() {
  return Object.keys(CATALOGS);
}

// Messages produced elsewhere in English (e.g. ConfigStore.saveError) are
// shown translated when they match an English catalog entry exactly.
function translateKnown(strings, text) {
  var value = String(text == null ? '' : text);
  if (!value) return '';
  var english = CATALOGS.en;
  var keys = Object.keys(english);
  for (var i = 0; i < keys.length; i += 1) {
    if (english[keys[i]] === value) return tr(strings, keys[i]);
  }
  return value;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    CATALOGS: CATALOGS,
    OMARCHY_SHELL_KEYS: OMARCHY_SHELL_KEYS,
    normalizeLanguage: normalizeLanguage,
    parseCatalog: parseCatalog,
    buildStrings: buildStrings,
    tr: tr,
    languages: languages,
    translateKnown: translateKnown,
  };
}
