'use strict';

/*
 * Pure model helpers shared by the QML launcher and Node's test runner.
 * Keep this file free of DOM, filesystem, and Quickshell dependencies.
 */

var DEFAULT_CONFIG = Object.freeze({
  version: 1,
  pinned: Object.freeze([]),
  hidden: Object.freeze([]),
  aliases: Object.freeze({}),
  actions: Object.freeze([]),
  spiral: Object.freeze({
    turns: 2.15,
    startRadius: 88,
    endRadiusRatio: 0.42,
    startAngleDeg: 210,
    direction: 'cw',
    maxItems: 40,
  }),
  appearance: Object.freeze({
    iconSize: 64,
    outerIconScale: 0.65,
    dimOpacity: 0.55,
    showArm: true,
    scanlines: false,
  }),
  animation: Object.freeze({
    motion: 'subtle',
    openMs: 180,
    closeMs: 120,
    orbitMs: 240,
  }),
  behaviour: Object.freeze({
    closeOnFocusLoss: true,
    clearFilterOnEscapeFirst: false,
    monitor: 'focused',
  }),
});

function finiteInRange(value, fallback, minimum, maximum) {
  return typeof value === 'number' && Number.isFinite(value) && value >= minimum && value <= maximum
    ? value
    : fallback;
}

function booleanOr(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}

function monitorOr(value, fallback) {
  if (value === 'focused' || value === 'primary') return value;
  return Number.isInteger(value) && value >= 0 ? value : fallback;
}

function pinnedOr(value, limit) {
  if (!Array.isArray(value)) return [];
  var cap = Number.isInteger(limit) && limit > 0 ? limit : 40;
  var seen = Object.create(null);
  var result = [];
  for (var index = 0; index < value.length && result.length < cap; index += 1) {
    if (typeof value[index] !== 'string') continue;
    var id = value[index].trim();
    if (!id || seen[id]) continue;
    seen[id] = true;
    result.push(id);
  }
  return result;
}

function aliasesOr(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  var result = {};
  var total = 0;
  Object.keys(value).forEach(function normalizeAliases(id) {
    if (total >= 200 || !id || !Array.isArray(value[id])) return;
    var seen = Object.create(null);
    var aliases = [];
    for (var index = 0; index < value[id].length && total < 200; index += 1) {
      if (typeof value[id][index] !== 'string') continue;
      var alias = value[id][index].trim();
      if (!alias || seen[alias]) continue;
      seen[alias] = true;
      aliases.push(alias);
      total += 1;
    }
    if (aliases.length) result[id] = aliases;
  });
  return result;
}

function toggleInList(list, id) {
  var current = Array.isArray(list) ? list.slice() : [];
  var value = String(id || '').trim();
  if (!value) return current;
  var at = current.indexOf(value);
  if (at >= 0) current.splice(at, 1);
  else current.push(value);
  return current;
}

function toggleConfigList(config, key, id) {
  var limit = key === 'pinned' ? 40 : key === 'hidden' ? 200 : 0;
  if (!limit || !id) return { ok: false, limit: limit, config: config };
  var nextList = toggleInList(config[key], id);
  if (nextList.length > limit) return { ok: false, limit: limit, config: config };
  var next = Object.assign({}, config);
  next[key] = nextList;
  return { ok: true, limit: limit, config: next };
}

function favoriteNumber(id, pinned) {
  var index = pinnedOr(pinned).indexOf(id);
  return index >= 0 && index < 9 ? index + 1 : 0;
}

function favoriteSlot(entries, pinned, hidden, slot) {
  if (!Number.isInteger(slot) || slot < 1 || slot > 9) return null;
  var id = pinnedOr(pinned)[slot - 1];
  if (!id || pinnedOr(hidden, 200).indexOf(id) >= 0) return null;
  var rows = collapseEntries(resolveActionConflicts(entries).rows);
  for (var i = 0; i < rows.length; i++) if (rows[i].id === id) return rows[i];
  return null;
}

function favoriteRows(entries, pinned) {
  var byId = Object.create(null);
  collapseEntries(entries).forEach(function indexEntry(entry) { byId[String(entry.id)] = entry; });
  return pinnedOr(pinned).map(function favoriteRow(id) {
    var entry = byId[id];
    return { id: id, name: entry ? String(entry.name) : id, missing: !entry };
  });
}

function moveFavorite(config, id, delta) {
  var next = normalizeConfig(config);
  var index = next.pinned.indexOf(id);
  var target = index + delta;
  if ((delta !== -1 && delta !== 1) || index < 0 || target < 0 || target >= next.pinned.length) return next;
  var other = next.pinned[target];
  next.pinned[target] = next.pinned[index];
  next.pinned[index] = other;
  return next;
}

function catalogState(rowCount, sourceReady, timedOut, hasFilter, hasCatalog) {
  if (!sourceReady) return timedOut ? 'error' : 'loading';
  if (rowCount > 0) return 'ready';
  if (hasFilter && hasCatalog) return 'no-matches';
  return 'empty';
}

function confirmActionStart(pendingId) {
  return { recordId: pendingId || '', pending: '' };
}

var ACTION_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
var ACTION_LABEL_PATTERN = /^[^\u0000-\u001F\u007F]+$/;
var THEME_TARGET_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 _.-]*$/;
var URL_TARGET_PATTERN = /^https?:\/\/[A-Za-z0-9][A-Za-z0-9.-]*(?::[0-9]{1,5})?(?:[/?#][^\s;&|`$<>\\"']*)?$/;

function normalizeAction(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  var keys = Object.keys(value);
  if (keys.length !== 4 || keys.some(function unknownKey(key) {
    return key !== 'id' && key !== 'label' && key !== 'kind' && key !== 'target';
  })) return null;
  var id = typeof value.id === 'string' ? value.id.trim() : '';
  var label = typeof value.label === 'string' ? value.label.trim() : '';
  var kind = value.kind;
  var target = typeof value.target === 'string' ? value.target.trim() : '';
  if (!id || id.length > 128 || !ACTION_ID_PATTERN.test(id)
      || !label || label.length > 80 || !ACTION_LABEL_PATTERN.test(label)
      || !target || target.length > 2048) return null;
  if (kind === 'url' && URL_TARGET_PATTERN.test(target)) {
    return { id: id, label: label, kind: kind, target: target };
  }
  if (kind === 'omarchy-theme' && target.length <= 80 && THEME_TARGET_PATTERN.test(target)) {
    return { id: id, label: label, kind: kind, target: target };
  }
  return null;
}

function actionsOr(value) {
  if (!Array.isArray(value)) return [];
  var seen = Object.create(null);
  var result = [];
  for (var index = 0; index < value.length && result.length < 40; index += 1) {
    var action = normalizeAction(value[index]);
    if (!action || seen[action.id]) continue;
    seen[action.id] = true;
    result.push(action);
  }
  return result;
}

function actionCatalogRows(actions, text) {
  var labels = text && typeof text === 'object' ? text : {};
  return actionsOr(actions).map(function actionRow(action) {
    return {
      id: action.id,
      name: action.label,
      genericName: action.kind === 'url'
        ? (labels.url || 'Action · Open URL') : (labels.theme || 'Action · Set Omarchy theme'),
      keywords: ['action', action.kind],
      icon: action.kind === 'url' ? 'internet-web-browser' : 'preferences-desktop-theme',
      recordType: 'action',
      actionKind: action.kind,
      target: action.target,
    };
  });
}

// Deterministic action/app collision policy: an app and an action must not
// share an id. The app always wins; the conflicting action is dropped and
// reported so the launcher can surface a one-time diagnostic. This keeps the
// launch path unambiguous: an action row can never shadow an app id, and an
// app can never be routed into the action dispatch branch.
function resolveActionConflicts(entries) {
  var values = Array.isArray(entries) ? entries : [];
  var appIds = Object.create(null);
  values.forEach(function markApp(entry) {
    if (!entry || entry.recordType === 'action') return;
    var key = normalizeDesktopId(entry.id);
    if (key) appIds[key] = String(entry.name || '').trim();
  });
  var rows = [];
  var conflicts = [];
  values.forEach(function keepRow(entry) {
    if (!entry) return;
    var id = String(entry.id || '').trim();
    var key = normalizeDesktopId(id);
    if (entry.recordType === 'action' && key
        && Object.prototype.hasOwnProperty.call(appIds, key)) {
      conflicts.push({ id: id, actionLabel: String(entry.name || '').trim(), app: appIds[key] });
      return;
    }
    rows.push(entry);
  });
  return { rows: rows, conflicts: conflicts };
}

// Produces inert argv data for the runtime dispatcher. No branch accepts a
// command string: the program and fixed arguments are selected by action kind.
function actionDispatchDecision(action) {
  var normalized = normalizeAction({
    id: action && action.id,
    label: action && (action.label || action.name),
    kind: action && (action.kind || action.actionKind),
    target: action && action.target,
  });
  if (!normalized) return null;
  if (normalized.kind === 'url') {
    return { type: 'process', program: 'xdg-open', arguments: [normalized.target] };
  }
  if (normalized.kind === 'omarchy-theme') {
    return { type: 'process', program: 'omarchy', arguments: ['theme', 'set', normalized.target] };
  }
  return null;
}

// Core: a fixed honeycomb of Omarchy menu sections at the spiral origin.
// Gates are a closed constant set, never catalog rows, config, pins or usage.
// Every route is a submenu: `omarchy menu summon <leaf>` runs that leaf's
// action immediately, so leaf routes (e.g. system.shutdown) must never appear.
// Glyphs are the Omarchy menu's own icons (Nerd Font; root uses the Omarchy
// logo font).
var CORE_GATES = [
  { id: 'root', label: 'Omarchy menu', key: 'O', glyph: 0xe900, glyphFont: 'omarchy',
    keywords: ['menu', 'omarchy'] },
  { id: 'install', label: 'Install', key: 'I', glyph: 0xf0249, glyphFont: '',
    keywords: ['add', 'package', 'packages'] },
  { id: 'update', label: 'Update', key: 'U', glyph: 0xf021, glyphFont: '',
    keywords: ['upgrade', 'restart', 'refresh', 'firmware', 'kernel'] },
  { id: 'setup', label: 'Setup', key: 'S', glyph: 0xe615, glyphFont: '',
    keywords: ['settings', 'config', 'monitors', 'network', 'keyboard'] },
  { id: 'system', label: 'System', key: 'X', glyph: 0xf011, glyphFont: '',
    keywords: ['power', 'shutdown', 'reboot', 'lock', 'logout', 'suspend'] },
  { id: 'appearance', label: 'Style', key: 'A', glyph: 0xf03d8, glyphFont: '',
    keywords: ['appearance', 'theme', 'wallpaper', 'background', 'font'] },
  { id: 'remove', label: 'Remove', key: 'R', glyph: 0xf0b4c, glyphFont: '',
    keywords: ['uninstall', 'delete'] },
];

function copyCoreGate(gate) {
  return {
    id: gate.id,
    label: gate.label,
    key: gate.key,
    glyph: String.fromCodePoint(gate.glyph),
    glyphFont: gate.glyphFont,
    keywords: gate.keywords.slice(),
  };
}

function coreGates() {
  return CORE_GATES.map(copyCoreGate);
}

function coreGateById(id) {
  for (var i = 0; i < CORE_GATES.length; i += 1) {
    if (CORE_GATES[i].id === id) return copyCoreGate(CORE_GATES[i]);
  }
  return null;
}

function coreGateForKey(key) {
  var letter = String(key == null ? '' : key);
  if (!/^[A-Za-z]$/.test(letter)) return null;
  letter = letter.toUpperCase();
  for (var i = 0; i < CORE_GATES.length; i += 1) {
    if (CORE_GATES[i].key === letter) return copyCoreGate(CORE_GATES[i]);
  }
  return null;
}

// Word-prefix match on label, id, keywords and the optional localized label
// (labels: gate id -> display label). One character would light most of the
// honeycomb, so a query needs at least two characters.
function coreHotGates(query, labels) {
  var needle = normalizeText(query);
  if (needle.length < 2 || needle.indexOf(' ') >= 0) return [];
  var localized = labels && typeof labels === 'object' ? labels : {};
  return CORE_GATES.filter(function hot(gate) {
    var words = [gate.label, gate.id].concat(gate.keywords);
    if (typeof localized[gate.id] === 'string') words.push(localized[gate.id]);
    return words.some(function word(value) {
      return normalizeText(value).split(' ').some(function part(token) {
        return token.indexOf(needle) === 0;
      });
    });
  }).map(function id(gate) { return gate.id; });
}

// Display label per gate id from a WHORL string table (core.gate.<id>).
function coreGateLabels(strings) {
  var table = strings && typeof strings === 'object' ? strings : {};
  var labels = {};
  CORE_GATES.forEach(function label(gate) {
    var text = table['core.gate.' + gate.id];
    labels[gate.id] = typeof text === 'string' && text ? text : gate.label;
  });
  return labels;
}

// Omarchy menu.json labels for the gate sections, as WHORL string keys.
// The root gate keeps WHORL's own label (Omarchy's root label is "Go").
function coreMenuLabels(menuCatalog) {
  var catalog = menuCatalog && typeof menuCatalog === 'object' ? menuCatalog : {};
  var labels = {};
  CORE_GATES.forEach(function label(gate) {
    if (gate.id === 'root') return;
    var entry = catalog[gate.id];
    var text = entry && typeof entry === 'object' ? inertMenuText(entry.label, 80) : '';
    if (text) labels['core.gate.' + gate.id] = text;
  });
  return labels;
}

// Inert argv only: the route is looked up in the constant set, never taken
// from the caller.
function coreDispatchDecision(gateId) {
  for (var i = 0; i < CORE_GATES.length; i += 1) {
    if (CORE_GATES[i].id === gateId) {
      return { type: 'process', program: 'omarchy', arguments: ['menu', 'summon', CORE_GATES[i].id] };
    }
  }
  return null;
}

// Hex circumradius of one core cell for a viewport height.
function coreCellRadius(height) {
  var h = Number.isFinite(height) && height > 0 ? height : 800;
  return clamp(Math.round(h * 0.018), 18, 30);
}

// Pointy-top honeycomb: gate 0 in the centre, gates 1-6 clockwise from the
// upper right. Fixed: does not follow the orbit shift.
function coreLayout(centerX, centerY, cellRadius) {
  var step = Math.sqrt(3) * cellRadius + 4;
  return CORE_GATES.map(function place(gate, index) {
    if (index === 0) return { id: gate.id, x: centerX, y: centerY };
    var angle = ((index - 1) * 60 - 60) * Math.PI / 180;
    return { id: gate.id, x: centerX + step * Math.cos(angle), y: centerY + step * Math.sin(angle) };
  });
}

// Keep the selected spiral node (scale 1.2 plus its 9px ring) clear of the
// honeycomb. Only ever grows the configured start radius.
function coreStartRadius(startRadius, cellRadius, nodeSize) {
  var configured = Number.isFinite(startRadius) ? Math.max(0, startRadius) : DEFAULT_CONFIG.spiral.startRadius;
  var cell = Number.isFinite(cellRadius) ? Math.max(0, cellRadius) : 0;
  var node = Number.isFinite(nodeSize) ? Math.max(0, nodeSize) : 0;
  var cluster = Math.sqrt(3) * cell + 4 + cell;
  var selectedHalf = (node + 18) * 1.2 / 2;
  return Math.max(configured, Math.ceil(cluster + selectedHalf + 14));
}

// Phase 2: a gate unwinds its section onto the spiral. Rows come from
// Omarchy's own menu files, reduced to inert display fields. WHORL never keeps
// action, when, checked or disabled strings; it only knows whether they exist.
var CORE_SECTIONS = ['install', 'remove', 'update', 'setup', 'appearance'];
// Reviewed single actions that only open a picker or terminal. Everything else
// that is a single action stays hidden; a host-conditional test re-checks the
// installed action strings so an Omarchy change forces a new review.
var CORE_OPENERS = [
  'install.package', 'install.aur', 'install.webapp', 'install.tui',
  'remove.package', 'update.omarchy', 'appearance.theme', 'appearance.background',
];
var CORE_ROUTE_PATTERN = /^(install|remove|update|setup|appearance)\.[a-z0-9][a-z0-9-]*$/;

function coreSectionUnwinds(id) {
  return CORE_SECTIONS.indexOf(id) >= 0;
}

function stripMenuJsonc(raw) {
  return String(raw || '')
    .replace(/^\s*\/\/[^\n]*(\n|$)/gm, '')
    .replace(/,(\s*[}\]])/g, '$1');
}

function inertMenuText(value, limit) {
  if (typeof value !== 'string') return '';
  var text = value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  var points = Array.from(text);
  return points.length > limit ? points.slice(0, limit).join('') : text;
}

// Mirrors Omarchy's parse: comment lines and trailing commas stripped, an
// optional { items: {...} } wrapper, one normalized row per object entry.
// Returns null when the text is not a menu (e.g. caught mid-write).
function parseCoreMenuText(raw) {
  var stripped = stripMenuJsonc(raw);
  if (!stripped.trim()) return [];
  var parsed;
  try {
    parsed = JSON.parse(stripped);
  } catch (error) {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  var source = parsed.items && typeof parsed.items === 'object' && !Array.isArray(parsed.items)
    ? parsed.items : parsed;
  var rows = [];
  Object.keys(source).forEach(function row(id) {
    var value = source[id];
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    if (!/^[a-z0-9][a-z0-9.-]*$/.test(id) || id.length > 128) return;
    var parent = typeof value.parent === 'string' ? value.parent
      : (id.indexOf('.') >= 0 ? id.split('.').slice(0, -1).join('.') : 'root');
    rows.push({
      id: id,
      parent: parent,
      kind: value.action ? 'action' : (value.target ? 'link' : 'menu'),
      conditional: Boolean(value.when),
      label: inertMenuText(value.label, 80) || id,
      icon: inertMenuText(value.icon, 4),
      iconFont: inertMenuText(value.iconFont, 64),
    });
  });
  return rows;
}

// Omarchy menu.json translations applied to default rows before the user
// merge, as Omarchy does; the original label stays searchable.
function localizeCoreMenuRows(rows, menuCatalog) {
  var catalog = menuCatalog && typeof menuCatalog === 'object' ? menuCatalog : {};
  return (Array.isArray(rows) ? rows : []).map(function localize(row) {
    var entry = row && Object.prototype.hasOwnProperty.call(catalog, row.id) ? catalog[row.id] : null;
    var text = entry && typeof entry === 'object' ? inertMenuText(entry.label, 80) : '';
    if (!text || text === row.label) return row;
    return Object.assign({}, row, { label: text, searchLabel: row.label });
  });
}

// Omarchy merges per id with the user file replacing the whole default row.
// Rows from the user file are marked so a user-redefined opener id is never
// treated as reviewed.
function mergeCoreMenus(defaultRows, userRows) {
  var byId = Object.create(null);
  var order = [];
  [defaultRows || [], userRows || []].forEach(function source(rows, sourceIndex) {
    rows.forEach(function merge(row) {
      if (!row || !row.id) return;
      if (!byId[row.id]) order.push(row.id);
      byId[row.id] = Object.assign({}, row, { userDefined: sourceIndex === 1 });
    });
  });
  return order.map(function pick(id) { return byId[id]; });
}

// Spiral rows for one section: submenus, reviewed openers and a final row
// that opens the whole section. Conditional rows are hidden because WHORL
// does not run Omarchy's shell conditions; links are hidden too.
// text: optional localized { gate, submenu, opener, all, whole } strings.
function coreSectionRows(items, section, text) {
  var gate = coreGateById(section);
  if (!gate || !coreSectionUnwinds(section)) return [];
  var words = text && typeof text === 'object' ? text : {};
  var gateLabel = words.gate || gate.label;
  var rows = [];
  (Array.isArray(items) ? items : []).forEach(function child(item) {
    if (!item || item.parent !== section || item.conditional) return;
    if (!CORE_ROUTE_PATTERN.test(item.id) || item.id.indexOf(section + '.') !== 0) return;
    var kind = item.kind === 'menu' ? 'menu'
      : (item.kind === 'action' && !item.userDefined && CORE_OPENERS.indexOf(item.id) >= 0 ? 'opener' : '');
    if (!kind) return;
    var keywords = [gate.label, gateLabel];
    if (item.searchLabel) keywords.push(item.searchLabel);
    rows.push({
      id: item.id,
      route: item.id,
      name: item.label,
      genericName: kind === 'menu'
        ? (words.submenu || gateLabel + ' · Submenu') : (words.opener || gateLabel + ' · Opens in Omarchy'),
      keywords: keywords,
      glyph: item.icon,
      glyphFont: item.iconFont,
      recordType: 'core',
      coreKind: kind,
    });
  });
  rows.push({
    id: section,
    route: section,
    name: words.all || 'All of ' + gateLabel,
    genericName: words.whole || gateLabel + ' · Whole Omarchy menu',
    keywords: [gate.label, gateLabel, 'all', 'menu'],
    glyph: gate.glyph,
    glyphFont: gate.glyphFont,
    recordType: 'core',
    coreKind: 'section',
  });
  return rows;
}

// Menu order when the query is empty, otherwise fuzzy rank (stable).
function filterCoreRows(rows, query) {
  var values = Array.isArray(rows) ? rows : [];
  if (!normalizeText(query)) return values.slice();
  return values
    .map(function score(row, index) { return { row: row, index: index, score: fuzzyScore(row, query) }; })
    .filter(function hit(item) { return item.score !== -Infinity; })
    .sort(function rank(a, b) { return b.score - a.score || a.index - b.index; })
    .map(function row(item) { return item.row; });
}

// Inert argv for any core row: whole sections from the gate set, direct
// submenus by pattern, single actions only from the reviewed opener list.
function coreRouteDecision(entry) {
  if (!entry || entry.recordType !== 'core') return null;
  var route = typeof entry.route === 'string' ? entry.route : '';
  if (entry.coreKind === 'section') return coreDispatchDecision(route);
  if (entry.coreKind === 'menu' && CORE_ROUTE_PATTERN.test(route)) {
    return { type: 'process', program: 'omarchy', arguments: ['menu', 'summon', route] };
  }
  if (entry.coreKind === 'opener' && CORE_OPENERS.indexOf(route) >= 0) {
    return { type: 'process', program: 'omarchy', arguments: ['menu', 'summon', route] };
  }
  return null;
}

function normalizeConfig(input) {
  var source = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  var spiral = source.spiral && typeof source.spiral === 'object' ? source.spiral : {};
  var appearance = source.appearance && typeof source.appearance === 'object' ? source.appearance : {};
  var animation = source.animation && typeof source.animation === 'object' ? source.animation : {};
  var behaviour = source.behaviour && typeof source.behaviour === 'object' ? source.behaviour : {};

  return {
    version: source.version === 1 ? 1 : DEFAULT_CONFIG.version,
    pinned: pinnedOr(source.pinned),
    hidden: pinnedOr(source.hidden, 200),
    aliases: aliasesOr(source.aliases),
    actions: actionsOr(source.actions),
    spiral: {
      turns: finiteInRange(spiral.turns, DEFAULT_CONFIG.spiral.turns, 0.25, 8),
      startRadius: finiteInRange(spiral.startRadius, DEFAULT_CONFIG.spiral.startRadius, 0, 1000),
      endRadiusRatio: finiteInRange(
        spiral.endRadiusRatio,
        DEFAULT_CONFIG.spiral.endRadiusRatio,
        0.1,
        0.9,
      ),
      startAngleDeg: finiteInRange(
        spiral.startAngleDeg,
        DEFAULT_CONFIG.spiral.startAngleDeg,
        -3600,
        3600,
      ),
      direction: spiral.direction === 'ccw' || spiral.direction === 'cw'
        ? spiral.direction
        : DEFAULT_CONFIG.spiral.direction,
      maxItems: Math.round(finiteInRange(spiral.maxItems, DEFAULT_CONFIG.spiral.maxItems, 1, 40)),
    },
    appearance: {
      iconSize: finiteInRange(appearance.iconSize, DEFAULT_CONFIG.appearance.iconSize, 24, 160),
      outerIconScale: finiteInRange(
        appearance.outerIconScale,
        DEFAULT_CONFIG.appearance.outerIconScale,
        0.25,
        1,
      ),
      dimOpacity: finiteInRange(appearance.dimOpacity, DEFAULT_CONFIG.appearance.dimOpacity, 0, 0.95),
      showArm: booleanOr(appearance.showArm, DEFAULT_CONFIG.appearance.showArm),
      scanlines: booleanOr(appearance.scanlines, DEFAULT_CONFIG.appearance.scanlines),
    },
    animation: {
      motion: ['off', 'subtle', 'full'].indexOf(animation.motion) >= 0 ? animation.motion : 'subtle',
      openMs: Math.round(finiteInRange(animation.openMs, DEFAULT_CONFIG.animation.openMs, 0, 2000)),
      closeMs: Math.round(finiteInRange(animation.closeMs, DEFAULT_CONFIG.animation.closeMs, 0, 2000)),
      orbitMs: Math.round(finiteInRange(animation.orbitMs, DEFAULT_CONFIG.animation.orbitMs, 0, 2000)),
    },
    behaviour: {
      closeOnFocusLoss: booleanOr(
        behaviour.closeOnFocusLoss,
        DEFAULT_CONFIG.behaviour.closeOnFocusLoss,
      ),
      clearFilterOnEscapeFirst: booleanOr(
        behaviour.clearFilterOnEscapeFirst,
        DEFAULT_CONFIG.behaviour.clearFilterOnEscapeFirst,
      ),
      monitor: monitorOr(behaviour.monitor, DEFAULT_CONFIG.behaviour.monitor),
    },
  };
}

function applyAppearancePreset(config, name) {
  var next = normalizeConfig(config);
  var presets = {
    compact: { icon: 48, outer: 0.55, dim: 0.55, turns: 1.75, radius: 72, end: 0.38, open: 120, close: 90, orbit: 180 },
    comfortable: { icon: 64, outer: 0.65, dim: 0.55, turns: 2.15, radius: 88, end: 0.42, open: 180, close: 120, orbit: 240 },
    showcase: { icon: 80, outer: 0.72, dim: 0.7, turns: 2.5, radius: 104, end: 0.45, open: 260, close: 180, orbit: 320 },
  };
  if (!Object.prototype.hasOwnProperty.call(presets, name)) return next;
  var preset = presets[name];
  next.appearance = { iconSize: preset.icon, outerIconScale: preset.outer, dimOpacity: preset.dim, showArm: true, scanlines: false };
  next.spiral.turns = preset.turns;
  next.spiral.startRadius = preset.radius;
  next.spiral.endRadiusRatio = preset.end;
  next.animation = { motion: name === 'showcase' ? 'full' : 'subtle', openMs: preset.open, closeMs: preset.close, orbitMs: preset.orbit };
  return next;
}

function updateAppearance(config, key, value) {
  var next = normalizeConfig(config);
  if (typeof value !== 'number' || !Number.isFinite(value)) return next;
  if (key === 'iconSize' && value >= 24 && value <= 160) next.appearance.iconSize = Math.round(value);
  else if (key === 'turns' && value >= 0.25 && value <= 8) next.spiral.turns = value;
  else if (key === 'dimOpacity' && value >= 0 && value <= 0.95) next.appearance.dimOpacity = value;
  else if (key === 'motionMs' && value >= 0 && value <= 2000) {
    next.animation = { motion: next.animation.motion, openMs: Math.round(value), closeMs: Math.round(value * 2 / 3), orbitMs: Math.round(value) };
  }
  return next;
}

function setMotionMode(config, mode) {
  var next = normalizeConfig(config);
  if (['off', 'subtle', 'full'].indexOf(mode) >= 0) next.animation.motion = mode;
  return next;
}

function motionProfile(config) {
  var animation = normalizeConfig(config).animation;
  var off = animation.motion === 'off';
  var full = animation.motion === 'full';
  return {
    mode: animation.motion,
    openMs: off ? 0 : animation.openMs,
    closeMs: off ? 0 : animation.closeMs,
    orbitMs: off ? 0 : animation.orbitMs,
    // Swapping a whole Core section moves many index steps at once; give it
    // more time than one orbit step (240 ms orbit -> 420 ms unwind).
    unwindMs: off ? 0 : Math.round(animation.orbitMs * 1.75),
    trailMs: off ? 0 : full ? 280 : 140,
    pulseMs: off ? 0 : full ? 100 : 50,
    spin: full,
  };
}

// Same fade the QML delegates use: rows behind the selection fade out and
// rows beyond the end of the arm fade away.
function nodeOpacity(index, shift, progress, selected) {
  if (selected) return 1;
  var relative = index - (Number.isFinite(shift) ? shift : 0);
  var behind = relative < -2.2 ? 0 : Math.min(1, Math.max(0.16, 1 + relative / 2.2));
  var outer = progress > 1 ? Math.max(0, 1 - (progress - 1) * 3) : 1;
  return behind * outer;
}

// Magnetic pointer: the nearest clearly visible node inside the radius wins.
// The current node keeps the selection unless another is clearly nearer
// (hysteresis), so the gap between two nodes does not flicker.
// points: [{ index, x, y, opacity }]. Returns an index or -1.
function magnetPick(points, pointer, current, radius, hysteresis) {
  if (!pointer || !Number.isFinite(pointer.x) || !Number.isFinite(pointer.y)) return -1;
  var limit = Number.isFinite(radius) && radius > 0 ? radius : 0;
  var keep = Number.isFinite(hysteresis) ? clamp(hysteresis, 0, 1) : 0.82;
  var best = -1;
  var bestDistance = Infinity;
  var currentDistance = Infinity;
  (Array.isArray(points) ? points : []).forEach(function nearest(point) {
    if (!point || !(point.opacity >= 0.3) || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
    var distance = Math.sqrt(Math.pow(point.x - pointer.x, 2) + Math.pow(point.y - pointer.y, 2));
    if (point.index === current) currentDistance = distance;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = point.index;
    }
  });
  if (best < 0 || bestDistance > limit) return -1;
  if (best !== current && currentDistance <= limit && bestDistance > currentDistance * keep) return current;
  return best;
}

// Offset that leans the selected node toward the pointer, at most maxPull.
function magnetPull(center, pointer, radius, maxPull) {
  if (!center || !pointer) return { x: 0, y: 0 };
  var dx = pointer.x - center.x;
  var dy = pointer.y - center.y;
  var distance = Math.sqrt(dx * dx + dy * dy);
  var limit = Number.isFinite(radius) && radius > 0 ? radius : 0;
  if (!Number.isFinite(distance) || distance === 0 || distance > limit * 1.4) return { x: 0, y: 0 };
  var scale = Math.min(1, distance / limit) * Math.max(0, maxPull) / distance;
  return { x: dx * scale, y: dy * scale };
}

function mergeAppearance(config, draft) {
  var next = normalizeConfig(config);
  var visual = normalizeConfig(draft);
  next.appearance = visual.appearance;
  next.animation = visual.animation;
  next.spiral.turns = visual.spiral.turns;
  next.spiral.startRadius = visual.spiral.startRadius;
  next.spiral.endRadiusRatio = visual.spiral.endRadiusRatio;
  return next;
}

function parseObjectText(text) {
  var value = JSON.parse(String(text || ''));
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Expected a JSON object');
  }
  return value;
}

function parseConfigText(text, lastGood) {
  try {
    var value = parseObjectText(text);
    if (Object.prototype.hasOwnProperty.call(value, 'version') && value.version !== 1) {
      throw new Error('Unsupported config version');
    }
    return { ok: true, value: normalizeConfig(value) };
  } catch (error) {
    return { ok: false, value: lastGood || normalizeConfig({}), error: String(error) };
  }
}

function normalizeUsage(input, now) {
  var source = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  var clock = Number.isFinite(now) ? now : Date.now();
  var result = {};
  Object.keys(source).forEach(function normalizeRecord(id) {
    var record = source[id];
    if (!id || !record || typeof record !== 'object' || Array.isArray(record)) return;
    var count = Number.isFinite(record.count) && record.count >= 0 ? Math.floor(record.count) : 0;
    var lastLaunch = Number.isFinite(record.lastLaunch) && record.lastLaunch >= 0
      ? Math.min(clock, Math.floor(record.lastLaunch))
      : 0;
    result[id] = { count: count, lastLaunch: lastLaunch };
  });
  return result;
}

function parseUsageText(text, now) {
  try { return normalizeUsage(JSON.parse(String(text || '')), now); }
  catch (error) { return {}; }
}

function parseUsageResult(text, lastGood, now) {
  try {
    return { ok: true, value: normalizeUsage(parseObjectText(text), now) };
  } catch (error) {
    return { ok: false, value: lastGood || {}, error: String(error) };
  }
}

function recordLaunch(usage, id, now) {
  var key = String(id || '');
  if (!key) return usage || {};
  var clock = Number.isFinite(now) ? now : Date.now();
  var result = Object.assign({}, normalizeUsage(usage, clock));
  var previous = result[key] || { count: 0, lastLaunch: 0 };
  result[key] = { count: previous.count + 1, lastLaunch: clock };
  return result;
}

function removeLastCodePoint(value) {
  var text = String(value || '');
  if (!text) return '';
  var end = text.length - 1;
  var code = text.charCodeAt(end);
  if (code >= 0xDC00 && code <= 0xDFFF && end > 0) {
    var high = text.charCodeAt(end - 1);
    if (high >= 0xD800 && high <= 0xDBFF) end -= 1;
  }
  return text.slice(0, end);
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function trailIndices(from, to, count, mode, turns) {
  if ((mode !== 'subtle' && mode !== 'full') || !Number.isInteger(count) || count < 2
      || !Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0
      || from >= count || to >= count || from === to || prefersSnapShift(from, to, count)) return [];
  var direction = to > from ? 1 : -1;
  // Cap angular span at 30 degrees even when only two favorites are shown.
  var span = Math.min(1, (count - 1) / (finiteInRange(turns, DEFAULT_CONFIG.spiral.turns, 0.25, 8) * 12));
  var result = [];
  for (var i = 0; i <= 24; i++) result.push(to - direction * span * (1 - i / 24));
  return result;
}

function prefersSnapShift(from, to, count) {
  if (!Number.isFinite(count) || count <= 1) return true;
  if (!Number.isFinite(from) || !Number.isFinite(to)) return true;
  return Math.abs(to - from) > count / 2;
}

function spiralPoint(index, count, shift, geometry, viewport, nodeRadius) {
  var safeGeometry = geometry || {};
  var safeViewport = viewport || { x: 0, y: 0, width: 1280, height: 800 };
  var width = finiteInRange(safeViewport.width, 1280, 1, Number.MAX_SAFE_INTEGER);
  var height = finiteInRange(safeViewport.height, 800, 1, Number.MAX_SAFE_INTEGER);
  var viewportX = Number.isFinite(safeViewport.x) ? safeViewport.x : 0;
  var viewportY = Number.isFinite(safeViewport.y) ? safeViewport.y : 0;
  var centerX = finiteInRange(
    safeGeometry.centerX,
    viewportX + width * 0.34,
    viewportX - width,
    viewportX + width * 2,
  );
  var centerY = finiteInRange(
    safeGeometry.centerY,
    viewportY + height * 0.52,
    viewportY - height,
    viewportY + height * 2,
  );
  var radiusPadding = Math.max(0, Number.isFinite(nodeRadius) ? nodeRadius : 0);
  var minimumX = viewportX + radiusPadding;
  var maximumX = Math.max(minimumX, viewportX + width - radiusPadding);
  var minimumY = viewportY + radiusPadding;
  var maximumY = Math.max(minimumY, viewportY + height - radiusPadding);

  if (count <= 1) {
    return {
      x: clamp(centerX, minimumX, maximumX),
      y: clamp(centerY, minimumY, maximumY),
      rawX: centerX,
      rawY: centerY,
      radius: 0,
      theta: 0,
      angle: (finiteInRange(safeGeometry.startAngleDeg, 210, -3600, 3600) * Math.PI) / 180,
      progress: 0,
    };
  }

  var turns = finiteInRange(safeGeometry.turns, DEFAULT_CONFIG.spiral.turns, 0.01, 100);
  var startRadius = finiteInRange(safeGeometry.startRadius, DEFAULT_CONFIG.spiral.startRadius, 0, 100000);
  var endRadius = finiteInRange(safeGeometry.endRadius, Math.min(width, height) * 0.42, 0, 100000);
  endRadius = Math.max(startRadius, endRadius);
  var thetaMax = turns * Math.PI * 2;
  // Keep the selected row at theta=0 while allowing rows behind it to travel
  // inward along the same polar path. Clamping here would stack every earlier
  // row on one point as soon as selection moved past index zero.
  var progress = (index - (Number.isFinite(shift) ? shift : 0)) / (count - 1);
  var theta = progress * thetaMax;
  var radius = Math.max(startRadius * 0.28, startRadius + ((endRadius - startRadius) / thetaMax) * theta);
  var startAngle = (finiteInRange(safeGeometry.startAngleDeg, 210, -3600, 3600) * Math.PI) / 180;
  var direction = safeGeometry.direction === 'ccw' ? -1 : 1;
  var angle = startAngle + direction * theta;
  var rawX = centerX + radius * Math.cos(angle);
  var rawY = centerY + radius * Math.sin(angle);

  return {
    x: clamp(rawX, minimumX, maximumX),
    y: clamp(rawY, minimumY, maximumY),
    rawX: rawX,
    rawY: rawY,
    radius: radius,
    theta: theta,
    angle: angle,
    progress: progress,
  };
}

function layoutRows(rows, shift, geometry, viewport, nodeRadius) {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  return rows.map(function mapRow(row, index) {
    var point = spiralPoint(index, rows.length, shift, geometry, viewport, nodeRadius);
    point.row = row;
    point.index = index;
    return point;
  });
}

function normalizeText(value) {
  return String(value == null ? '' : value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
    .trim();
}

function normalizeDesktopId(value) {
  var id = String(value == null ? '' : value).trim();
  return id.endsWith('.desktop') ? id.slice(0, -8) : id;
}

function helperEntry(entry) {
  var id = normalizeText(normalizeDesktopId(entry && entry.id)).replace(/ /g, '-');
  var name = normalizeText(entry && entry.name).replace(/ /g, '-');
  return id === 'footclient'
    || id.endsWith('-footclient')
    || id.endsWith('-foot-server')
    || id.endsWith('-client')
    || id.endsWith('-server')
    || id.endsWith('-url-handler')
    || name === 'footclient'
    || name === 'foot-server'
    || name.endsWith('-url-handler');
}

// One node per app: deduplicate by normalized desktop id only. Distinct apps
// that happen to share a display name stay independently selectable; the
// normalized id keeps "firefox" and "firefox.desktop" as one app.
function collapseEntries(entries) {
  var seenIds = Object.create(null);
  var result = [];
  (Array.isArray(entries) ? entries : []).forEach(function eachEntry(entry) {
    if (!entry || helperEntry(entry)) return;
    var id = normalizeDesktopId(entry.id);
    var name = normalizeText(entry.name);
    if (!id || !name || seenIds[id]) return;
    seenIds[id] = true;
    result.push(entry);
  });
  return result;
}

function safeEntryValue(entry, key, fallback) {
  try {
    return entry && entry[key] !== undefined && entry[key] !== null ? entry[key] : fallback;
  } catch (error) {
    return fallback;
  }
}

function stringList(value) {
  if (typeof value === 'string') return value ? [value] : [];
  if (!value || typeof value.length !== 'number') return [];
  var result = [];
  for (var index = 0; index < value.length; index += 1) {
    var item = String(value[index] || '').trim();
    if (item) result.push(item);
  }
  return result;
}

// Converts Quickshell's typed DesktopEntry objects into the launcher's plain
// row shape while retaining the object only as an opaque execute() target.
// Raw Exec strings never cross this boundary.
function normalizeFallbackCatalog(entries) {
  var normalized = [];
  var values = entries && typeof entries.length === 'number' ? entries : [];
  for (var index = 0; index < values.length; index += 1) {
    var entry = values[index];
    var id = String(safeEntryValue(entry, 'id', '') || '').trim();
    var name = String(safeEntryValue(entry, 'name', '') || '').trim();
    var hidden = safeEntryValue(entry, 'noDisplay', false) === true;
    var execute = safeEntryValue(entry, 'execute', null);
    if (!id || !name || hidden || typeof execute !== 'function') continue;
    normalized.push({
      id: id,
      name: name,
      genericName: String(safeEntryValue(entry, 'genericName', '') || ''),
      keywords: stringList(safeEntryValue(entry, 'keywords', [])),
      icon: String(safeEntryValue(entry, 'icon', '') || ''),
      launchTarget: entry,
    });
  }
  return collapseEntries(normalized);
}

// Read the selected host provider on every warmup, including cache hits.
// Empty arrays are valid; unavailable methods or a failed read are not.
// Only inert display/search fields cross this boundary, never desktop Exec.
function scanHostCatalog(host) {
  if (!host || typeof host.sortedEntries !== 'function'
      || typeof host.entryName !== 'function'
      || typeof host.entrySubtext !== 'function') throw new Error('appLibrary unavailable');
  var hostRows = host.sortedEntries('');
  if (!hostRows || typeof hostRows.length !== 'number') throw new Error('appLibrary unavailable');
  var entries = [];
  for (var index = 0; index < hostRows.length; index += 1) {
    var item = hostRows[index].entry;
    var id = String(safeEntryValue(item, 'id', '') || '');
    var name = host.entryName(item);
    if (!id || !name) continue;
    entries.push({
      id: id,
      name: name,
      genericName: host.entrySubtext(item),
      keywords: safeEntryValue(item, 'keywords', []),
      icon: String(safeEntryValue(item, 'icon', '') || ''),
    });
  }
  return entries;
}

var CATALOG_CACHE_VERSION = 1;

// The fingerprint covers the inert display/search fields the cache snapshot
// stores: id, name, genericName, keywords, and icon. A change to any of
// those (for example a new icon or keyword set under the same id/name)
// forces one rebuild instead of serving stale cache. Exec and the opaque
// launch target are never read, hashed, or serialized. The v3 prefix forces
// one rebuild of v1/v2 caches.
function catalogFingerprint(entries) {
  var rows = [];
  var values = entries && typeof entries.length === 'number' ? entries : [];
  for (var index = 0; index < values.length; index += 1) {
    var id = String(safeEntryValue(values[index], 'id', '') || '').trim();
    if (!id) continue;
    var name = String(safeEntryValue(values[index], 'name', '') || '').trim();
    var genericName = String(safeEntryValue(values[index], 'genericName', '') || '').trim();
    var icon = String(safeEntryValue(values[index], 'icon', '') || '').trim();
    var keywords = stringList(safeEntryValue(values[index], 'keywords', [])).sort().join(' ');
    rows.push([id, name, genericName, icon, keywords].join('\t'));
  }
  rows.sort();
  var hash = 2166136261;
  var text = rows.join('\n');
  for (var offset = 0; offset < text.length; offset += 1) {
    hash ^= text.charCodeAt(offset);
    hash = Math.imul(hash, 16777619);
  }
  return 'v3:' + rows.length + ':' + (hash >>> 0).toString(16).padStart(8, '0');
}

// Cache only inert display/search text and an explicit typed-launch marker.
// In particular, Exec and the opaque DesktopEntry launch target are omitted.
function normalizeCatalogSnapshot(entries) {
  var normalized = [];
  var values = entries && typeof entries.length === 'number' ? entries : [];
  for (var index = 0; index < values.length; index += 1) {
    var entry = values[index];
    var id = String(safeEntryValue(entry, 'id', '') || '').trim();
    var name = String(safeEntryValue(entry, 'name', '') || '').trim();
    if (!id || !name) continue;
    normalized.push({
      id: id,
      name: name,
      genericName: String(safeEntryValue(entry, 'genericName', '') || ''),
      keywords: stringList(safeEntryValue(entry, 'keywords', [])),
      icon: String(safeEntryValue(entry, 'icon', '') || ''),
      typedLaunch: true,
    });
  }
  return collapseEntries(normalized);
}

function normalizeCatalogCache(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
      || input.version !== CATALOG_CACHE_VERSION || typeof input.fingerprint !== 'string'
      || !Array.isArray(input.entries)) return null;
  return {
    version: CATALOG_CACHE_VERSION,
    fingerprint: input.fingerprint,
    entries: normalizeCatalogSnapshot(input.entries),
  };
}

function parseCatalogCacheText(text) {
  try { return normalizeCatalogCache(JSON.parse(String(text || ''))); }
  catch (error) { return null; }
}

function resolveCatalogCache(cache, fingerprint, rebuild) {
  var normalized = normalizeCatalogCache(cache);
  if (normalized && normalized.fingerprint === fingerprint) {
    return { hit: true, entries: normalized.entries, cache: normalized };
  }
  var entries = normalizeCatalogSnapshot(typeof rebuild === 'function' ? rebuild() : []);
  return {
    hit: false,
    entries: entries,
    cache: { version: CATALOG_CACHE_VERSION, fingerprint: fingerprint, entries: entries },
  };
}

// Host launch remains preferred. The fallback invokes Quickshell's typed
// DesktopEntry API directly, never parsing or evaluating a desktop Exec field.
function dispatchLaunch(entry, hostLibrary) {
  if (!entry) return 'none';
  if (hostLibrary && typeof hostLibrary.launch === 'function') {
    hostLibrary.launch(String(entry.id || ''), String(entry.name || ''));
    return 'host';
  }
  var target = entry.launchTarget;
  if (target && typeof target.execute === 'function') {
    target.execute();
    return 'fallback';
  }
  return 'none';
}

function subsequenceScore(haystack, needle) {
  if (!needle) return 0;
  if (haystack === needle) return 1000;
  if (haystack.startsWith(needle)) return 900 - Math.min(100, haystack.length - needle.length);
  var contiguous = haystack.indexOf(needle);
  if (contiguous >= 0) return 750 - contiguous * 2 - Math.min(100, haystack.length - needle.length);

  var cursor = 0;
  var first = -1;
  var last = -1;
  for (var index = 0; index < haystack.length && cursor < needle.length; index += 1) {
    if (haystack[index] === needle[cursor]) {
      if (first < 0) first = index;
      last = index;
      cursor += 1;
    }
  }
  return cursor === needle.length ? 500 - first - (last - first - needle.length) * 2 : -Infinity;
}

function fuzzyScore(entry, query, aliases) {
  var needle = normalizeText(query);
  if (!needle) return 0;
  var keywords = Array.isArray(entry && entry.keywords) ? entry.keywords.join(' ') : entry && entry.keywords;
  var fields = [
    normalizeText(entry && entry.name),
    normalizeText(entry && entry.genericName),
    normalizeText(keywords),
    normalizeText(entry && entry.id),
  ];
  var aliasField = normalizeText(Array.isArray(aliases) ? aliases.join(' ') : '');
  var tokens = needle.split(/\s+/).filter(Boolean);
  var total = 0;
  for (var tokenIndex = 0; tokenIndex < tokens.length; tokenIndex += 1) {
    var best = -Infinity;
    for (var fieldIndex = 0; fieldIndex < fields.length; fieldIndex += 1) {
      best = Math.max(best, subsequenceScore(fields[fieldIndex], tokens[tokenIndex]));
    }
    if (aliasField) best = Math.max(best, subsequenceScore(aliasField, tokens[tokenIndex]) + 1200);
    if (best === -Infinity) return -Infinity;
    total += best;
  }
  if (fields[0] === needle) total += 2000;
  return total;
}

function frecencyScore(usage, now) {
  var record = usage && typeof usage === 'object' ? usage : {};
  var count = Math.max(0, Number.isFinite(record.count) ? record.count : 0);
  var timestamp = Number.isFinite(record.lastLaunch) ? record.lastLaunch : 0;
  var clock = Number.isFinite(now) ? now : Date.now();
  var ageDays = Math.max(0, clock - Math.min(clock, timestamp)) / 86400000;
  var decay = Math.pow(0.5, ageDays / 14);
  return Math.log1p(count) * (0.25 + 0.75 * decay) + decay * 0.1;
}

function usageFor(usage, entry) {
  if (!usage || !entry) return {};
  return usage[entry.id] || usage[normalizeDesktopId(entry.id)] || {};
}

function rankMatching(entries, query, usage, options) {
  var opts = options && typeof options === 'object' ? options : {};
  var needle = normalizeText(query);
  var now = Number.isFinite(opts.now) ? opts.now : Date.now();
  var pinned = pinnedOr(opts.pinned);
  var hiddenIds = pinnedOr(opts.hidden, 200);
  var hiddenSet = Object.create(null);
  hiddenIds.forEach(function markHidden(id) { hiddenSet[id] = true; });
  var aliases = aliasesOr(opts.aliases);
  var pinnedOrder = Object.create(null);
  pinned.forEach(function indexPin(id, index) { pinnedOrder[id] = index; });
  var ranked = collapseEntries(entries).map(function scoreEntry(entry, sourceIndex) {
    var id = String(entry && entry.id || '');
    return {
      entry: entry,
      sourceIndex: sourceIndex,
      pinRank: Object.prototype.hasOwnProperty.call(pinnedOrder, id) ? pinnedOrder[id] : -1,
      match: fuzzyScore(entry, needle, aliases[id]),
      frecency: frecencyScore(usageFor(usage, entry), now),
    };
  }).filter(function matching(row) {
    if (opts.favoritesOnly === true && row.pinRank < 0) return false;
    if (!needle && hiddenSet[String(row.entry && row.entry.id || '')]) return false;
    return !needle || row.match > -Infinity;
  });

  ranked.sort(function rankRows(left, right) {
    if (needle && right.match !== left.match) return right.match - left.match;
    if (!needle && (left.pinRank >= 0 || right.pinRank >= 0)) {
      if (left.pinRank < 0) return 1;
      if (right.pinRank < 0) return -1;
      return left.pinRank - right.pinRank;
    }
    if (right.frecency !== left.frecency) return right.frecency - left.frecency;
    var nameOrder = normalizeText(left.entry.name).localeCompare(normalizeText(right.entry.name));
    return nameOrder || left.sourceIndex - right.sourceIndex;
  });

  return ranked;
}

function filterAndRank(entries, query, usage, options) {
  var opts = options && typeof options === 'object' ? options : {};
  var maxItems = Math.round(finiteInRange(opts.maxItems, DEFAULT_CONFIG.spiral.maxItems, 1, 40));
  return rankMatching(entries, query, usage, opts).slice(0, maxItems).map(function unwrap(row) {
    return row.entry;
  });
}

function matchCount(entries, query, usage, options) {
  return rankMatching(entries, query, usage, options).length;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    DEFAULT_CONFIG: DEFAULT_CONFIG,
    normalizeConfig: normalizeConfig,
    parseConfigText: parseConfigText,
    normalizeUsage: normalizeUsage,
    parseUsageText: parseUsageText,
    parseUsageResult: parseUsageResult,
    recordLaunch: recordLaunch,
    toggleInList: toggleInList,
    toggleConfigList: toggleConfigList,
    favoriteRows: favoriteRows,
    favoriteSlot: favoriteSlot,
    favoriteNumber: favoriteNumber,
    moveFavorite: moveFavorite,
    applyAppearancePreset: applyAppearancePreset,
    updateAppearance: updateAppearance,
    setMotionMode: setMotionMode,
    motionProfile: motionProfile,
    nodeOpacity: nodeOpacity,
    magnetPick: magnetPick,
    magnetPull: magnetPull,
    mergeAppearance: mergeAppearance,
    catalogState: catalogState,
    confirmActionStart: confirmActionStart,
    removeLastCodePoint: removeLastCodePoint,
    spiralPoint: spiralPoint,
    prefersSnapShift: prefersSnapShift,
    trailIndices: trailIndices,
    layoutRows: layoutRows,
    fuzzyScore: fuzzyScore,
    frecencyScore: frecencyScore,
    collapseEntries: collapseEntries,
    normalizeFallbackCatalog: normalizeFallbackCatalog,
    scanHostCatalog: scanHostCatalog,
    dispatchLaunch: dispatchLaunch,
    actionCatalogRows: actionCatalogRows,
    resolveActionConflicts: resolveActionConflicts,
    actionDispatchDecision: actionDispatchDecision,
    coreGates: coreGates,
    coreGateById: coreGateById,
    coreGateForKey: coreGateForKey,
    coreHotGates: coreHotGates,
    coreGateLabels: coreGateLabels,
    coreMenuLabels: coreMenuLabels,
    localizeCoreMenuRows: localizeCoreMenuRows,
    coreDispatchDecision: coreDispatchDecision,
    coreCellRadius: coreCellRadius,
    coreLayout: coreLayout,
    coreStartRadius: coreStartRadius,
    CORE_OPENERS: CORE_OPENERS,
    coreSectionUnwinds: coreSectionUnwinds,
    parseCoreMenuText: parseCoreMenuText,
    mergeCoreMenus: mergeCoreMenus,
    coreSectionRows: coreSectionRows,
    filterCoreRows: filterCoreRows,
    coreRouteDecision: coreRouteDecision,
    CATALOG_CACHE_VERSION: CATALOG_CACHE_VERSION,
    catalogFingerprint: catalogFingerprint,
    normalizeCatalogSnapshot: normalizeCatalogSnapshot,
    normalizeCatalogCache: normalizeCatalogCache,
    parseCatalogCacheText: parseCatalogCacheText,
    resolveCatalogCache: resolveCatalogCache,
    filterAndRank: filterAndRank,
    matchCount: matchCount,
  };
}
