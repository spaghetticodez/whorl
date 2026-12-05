'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const apps = require('./fixture-apps.json');
const {
  DEFAULT_CONFIG,
  normalizeConfig,
  spiralPoint,
  layoutRows,
  fuzzyScore,
  frecencyScore,
  collapseEntries,
  filterAndRank,
  matchCount,
  prefersSnapShift,
  parseConfigText,
  normalizeUsage,
  parseUsageText,
  parseUsageResult,
  recordLaunch,
  toggleInList,
  toggleConfigList,
  catalogState,
  confirmActionStart,
  removeLastCodePoint,
  normalizeFallbackCatalog,
  dispatchLaunch,
  actionCatalogRows,
  actionDispatchDecision,
  resolveActionConflicts,
  catalogFingerprint,
  scanHostCatalog,
  normalizeCatalogSnapshot,
  resolveCatalogCache,
} = require('../SpiralModel.js');

const viewports = [
  { width: 1280, height: 800 },
  { width: 1920, height: 1080 },
  { width: 3440, height: 1440 },
];

const geometry = {
  turns: 2.15,
  startRadius: 88,
  endRadius: 330,
  startAngleDeg: 210,
  direction: 'cw',
  centerX: 520,
  centerY: 400,
};

test('Archimedean radius is monotonic and reaches configured endpoints', () => {
  const points = Array.from({ length: 12 }, (_, index) =>
    spiralPoint(index, 12, 0, geometry, { width: 1280, height: 800 }, 0),
  );

  assert.equal(points[0].radius, geometry.startRadius);
  assert.equal(points.at(-1).radius, geometry.endRadius);
  for (let index = 1; index < points.length; index += 1) {
    assert.ok(points[index].radius > points[index - 1].radius);
  }
});

test('zero rows are empty and one row is finite at the focus point', () => {
  assert.deepEqual(layoutRows([], 0, geometry, viewports[0]), []);
  const [point] = layoutRows([{ id: 'only' }], 7, geometry, viewports[0]);
  assert.ok(Number.isFinite(point.x));
  assert.ok(Number.isFinite(point.y));
  assert.equal(point.x, geometry.centerX);
  assert.equal(point.y, geometry.centerY);
});

test('responsive clamp keeps every node inside supported viewports', () => {
  for (const viewport of viewports) {
    const responsive = {
      ...geometry,
      centerX: viewport.width * 0.34,
      centerY: viewport.height * 0.52,
      endRadius: viewport.width,
    };
    const points = layoutRows(
      Array.from({ length: 40 }, (_, id) => ({ id })),
      0,
      responsive,
      viewport,
      42,
    );
    for (const point of points) {
      assert.ok(point.x >= 42 && point.x <= viewport.width - 42, `${viewport.width}: x=${point.x}`);
      assert.ok(point.y >= 42 && point.y <= viewport.height - 42, `${viewport.height}: y=${point.y}`);
    }
  }
});

test('compact and dense geometry keeps one finite, distinct point per app inside the viewport', () => {
  const viewport = { width: 1024, height: 640 };
  const compact = {
    ...geometry, centerX: viewport.width * 0.34, centerY: viewport.height * 0.53,
    endRadius: Math.min(viewport.width * 0.42, viewport.height * 0.46),
  };
  for (const count of [2, 40]) {
    const rows = Array.from({ length: count }, (_, index) => ({ id: `app-${index}.desktop` }));
    const points = layoutRows(rows, 0, compact, viewport, 42);
    assert.equal(points.length, count);
    assert.deepEqual(points.map((point) => point.row.id), rows.map((row) => row.id));
    assert.equal(new Set(points.map((point) => `${point.x},${point.y}`)).size, count);
    for (const point of points) {
      assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y));
      assert.ok(point.x >= 42 && point.x <= viewport.width - 42);
      assert.ok(point.y >= 42 && point.y <= viewport.height - 42);
    }
  }
});

test('node centers clamp to an offset secondary-monitor rectangle', () => {
  const monitor = { x: 1920, y: -180, width: 1280, height: 1024 };
  const points = layoutRows(
    Array.from({ length: 40 }, (_, id) => ({ id })),
    0,
    { ...geometry, centerX: 2560, centerY: 332, endRadius: 4000 },
    monitor,
    42,
  );

  for (const point of points) {
    assert.ok(point.x >= monitor.x + 42 && point.x <= monitor.x + monitor.width - 42, `x=${point.x}`);
    assert.ok(point.y >= monitor.y + 42 && point.y <= monitor.y + monitor.height - 42, `y=${point.y}`);
  }
});

test('selection shift moves a node by changing the same spiral parameter', () => {
  const viewport = { width: 4000, height: 3000 };
  const wide = { ...geometry, centerX: 2000, centerY: 1500 };
  const before = spiralPoint(5, 20, 0, wide, viewport, 0);
  const after = spiralPoint(5, 20, 1.25, wide, viewport, 0);
  const slope = (wide.endRadius - wide.startRadius) / (wide.turns * Math.PI * 2);

  assert.notEqual(after.theta, before.theta);
  assert.ok(Math.abs(after.radius - (wide.startRadius + slope * after.theta)) < 1e-9);
  assert.ok(Math.abs(before.radius - (wide.startRadius + slope * before.theta)) < 1e-9);
});

test('selection shift keeps the selected node at the spiral focus without collapsing earlier nodes', () => {
  const viewport = { width: 4000, height: 3000 };
  const wide = { ...geometry, centerX: 2000, centerY: 1500 };
  const previous = spiralPoint(4, 20, 5, wide, viewport, 0);
  const selected = spiralPoint(5, 20, 5, wide, viewport, 0);

  assert.equal(selected.radius, wide.startRadius);
  assert.equal(selected.theta, 0);
  assert.ok(previous.theta < 0);
  assert.notEqual(previous.x, selected.x);
  assert.notEqual(previous.y, selected.y);
});

test('fuzzy filtering searches name, generic name, keywords, and desktop id', () => {
  assert.ok(fuzzyScore(apps[0], 'fire') > 0);
  assert.ok(fuzzyScore(apps[2], 'source editor') > 0);
  assert.ok(fuzzyScore(apps[10], 'vault') > 0);
  assert.ok(fuzzyScore(apps[4], 'nautilus') > 0);
  assert.equal(fuzzyScore(apps[4], 'definitely absent'), -Infinity);
});

test('Unicode names survive catalog collapse and queries exclude unrelated apps', () => {
  const entries = [
    { id: 'org.example.notes', name: '笔记' },
    { id: 'org.example.editor', name: 'Редактор' },
    { id: 'org.example.calc', name: 'Calculator' },
  ];
  assert.equal(collapseEntries(entries).length, 3);
  assert.deepEqual(filterAndRank(entries, '笔记', {}, {}).map(e => e.id), ['org.example.notes']);
  assert.deepEqual(filterAndRank(entries, 'редактор', {}, {}).map(e => e.id), ['org.example.editor']);
  assert.equal(filterAndRank(entries, '不存在', {}, {}).length, 0);
  assert.equal(fuzzyScore({ id: 'a', name: 'Õun' }, 'oun') > 0, true);
});

test('active-query match quality outranks frecency', () => {
  const entries = [
    { id: 'exact.desktop', name: 'Code', genericName: '', keywords: [] },
    { id: 'frequent.desktop', name: 'Code Viewer', genericName: '', keywords: [] },
  ];
  const now = 1_800_000_000_000;
  const usage = {
    'frequent.desktop': { count: 500, lastLaunch: now },
    'exact.desktop': { count: 0, lastLaunch: 0 },
  };
  assert.equal(filterAndRank(entries, 'code', usage, { now })[0].id, 'exact.desktop');
});

test('configured aliases match their app and outrank a weaker name match', () => {
  const entries = [
    { id: 'name.desktop', name: 'Vaktora Companion', genericName: '', keywords: [] },
    { id: 'org.vaktora.App', name: 'Temperature Desk', genericName: '', keywords: [] },
  ];
  const aliases = { 'org.vaktora.App': ['vaktora', 'temp'] };

  assert.deepEqual(filterAndRank(entries, 'vaktora', {}, { aliases }).map((entry) => entry.id), [
    'org.vaktora.App',
    'name.desktop',
  ]);
  assert.deepEqual(filterAndRank(entries, 'companion', {}, { aliases }).map((entry) => entry.id), [
    'name.desktop',
  ]);
});

test('pins lead in user order while unknown ids are ignored and maxItems is respected', () => {
  const entries = [
    { id: 'alpha.desktop', name: 'Alpha' },
    { id: 'beta.desktop', name: 'Beta' },
    { id: 'gamma.desktop', name: 'Gamma' },
  ];
  const usage = { 'gamma.desktop': { count: 500, lastLaunch: 1_800_000_000_000 } };
  const options = {
    now: 1_800_000_000_000,
    pinned: ['beta.desktop', 'missing.desktop', null, 'alpha.desktop'],
  };

  assert.deepEqual(filterAndRank(entries, '', usage, { ...options, maxItems: 2 }).map((entry) => entry.id), [
    'beta.desktop',
    'alpha.desktop',
  ]);
  assert.deepEqual(filterAndRank(entries, '', usage, { ...options, maxItems: 3 }).map((entry) => entry.id), [
    'beta.desktop',
    'alpha.desktop',
    'gamma.desktop',
  ]);
});

test('hidden ids are dropped before rank and cap, and the list allows 200', () => {
  const entries = [
    { id: 'noisy.desktop', name: 'Noisy' },
    { id: 'kept.desktop', name: 'Kept' },
  ];
  const usage = { 'noisy.desktop': { count: 500, lastLaunch: 1_800_000_000_000 } };
  const ranked = filterAndRank(entries, '', usage, {
    now: 1_800_000_000_000,
    pinned: ['noisy.desktop'],
    hidden: ['noisy.desktop', '  noisy.desktop  ', '', null, 'missing.desktop'],
  });
  assert.deepEqual(ranked.map((entry) => entry.id), ['kept.desktop']);

  const many = Array.from({ length: 201 }, (_, index) => `app-${index}.desktop`);
  const normalized = normalizeConfig({ hidden: many.concat(['app-0.desktop', 12]) }).hidden;
  assert.equal(normalized.length, 200);
  assert.equal(normalized[0], 'app-0.desktop');
  assert.equal(normalized.includes('app-200.desktop'), false);
  assert.deepEqual(normalizeConfig({}).hidden, []);
});

test('pins lead only when the query is empty', () => {
  const entries = [
    { id: 'pin.desktop', name: 'Ghost Note' },
    { id: 'exact.desktop', name: 'Ghost' },
  ];
  const options = { pinned: ['pin.desktop'], now: 1_800_000_000_000 };
  assert.equal(filterAndRank(entries, '', {}, options)[0].id, 'pin.desktop');
  assert.equal(filterAndRank(entries, 'ghost', {}, options)[0].id, 'exact.desktop');
});

test('matchCount is the pre-cap total and ignores hidden ids', () => {
  const entries = [
    { id: 'a.desktop', name: 'Alpha' },
    { id: 'b.desktop', name: 'Beta' },
    { id: 'c.desktop', name: 'Gamma' },
  ];
  assert.equal(matchCount(entries, '', {}, { hidden: ['b.desktop'] }), 2);
  assert.equal(filterAndRank(entries, '', {}, { maxItems: 1 }).length, 1);
  assert.equal(matchCount(entries, '', {}, { maxItems: 1 }), 3);
});

test('wraparound selection snaps and a one-step move does not', () => {
  assert.equal(prefersSnapShift(39, 0, 40), true);
  assert.equal(prefersSnapShift(0, 39, 40), true);
  assert.equal(prefersSnapShift(3, 4, 40), false);
  assert.equal(prefersSnapShift(4, 3, 40), false);
  assert.equal(prefersSnapShift(0, 0, 1), true);
});

test('empty-query frecency combines frequency, recency, and decay', () => {
  const now = 1_800_000_000_000;
  const recent = frecencyScore({ count: 2, lastLaunch: now - 60_000 }, now);
  const stale = frecencyScore({ count: 20, lastLaunch: now - 365 * 86_400_000 }, now);
  assert.ok(recent > stale);
  const ranked = filterAndRank(
    [
      { id: 'stale.desktop', name: 'Stale' },
      { id: 'recent.desktop', name: 'Recent' },
    ],
    '',
    {
      'stale.desktop': { count: 20, lastLaunch: now - 365 * 86_400_000 },
      'recent.desktop': { count: 2, lastLaunch: now - 60_000 },
    },
    { now },
  );
  assert.equal(ranked[0].id, 'recent.desktop');
});

test('duplicate desktop ids collapse deterministically by normalized id', () => {
  const collapsed = collapseEntries(apps);
  assert.equal(collapsed.filter((entry) => entry.name.startsWith('Firefox')).length, 1);
  assert.deepEqual(
    collapsed.filter((entry) => entry.name === 'Visual Studio Code').map((entry) => entry.id),
    ['com.visualstudio.code.desktop', 'code-insiders.desktop'],
  );
});

test('desktop identity preserves punctuation and case while folding the suffix only', () => {
  const ids = ['foo-bar.desktop', 'foo_bar.desktop', 'foo.bar.desktop', 'Foo.desktop', 'foo.desktop'];
  const rows = ids.map((id, i) => ({ id, name: `App ${i}` }));
  assert.deepEqual(collapseEntries(rows).map(e => e.id), ids);
  assert.equal(collapseEntries([{ id: 'same', name: 'One' }, { id: 'same.desktop', name: 'Two' }]).length, 1);
});

test('distinct apps with identical display names are both preserved', () => {
  const entries = [
    { id: 'org.example.One.desktop', name: 'Editor' },
    { id: 'org.example.two.desktop', name: 'Editor' },
  ];
  assert.deepEqual(collapseEntries(entries).map((entry) => entry.id), [
    'org.example.One.desktop',
    'org.example.two.desktop',
  ]);
  assert.deepEqual(filterAndRank(entries, '', {}, {}).map((entry) => entry.id), [
    'org.example.One.desktop',
    'org.example.two.desktop',
  ]);
});

test('fallback catalog normalizes visible DesktopEntries and deduplicates them', () => {
  const firefox = {
    id: 'firefox',
    name: 'Firefox',
    genericName: 'Web Browser',
    keywords: ['web', 'browser'],
    icon: 'firefox',
    execute() {},
  };
  const rows = normalizeFallbackCatalog([
    firefox,
    { ...firefox, id: 'firefox.desktop', name: 'Firefox' },
    { id: 'hidden', name: 'Hidden App', noDisplay: true, execute() {} },
    { id: '', name: 'Invalid', execute() {} },
  ]);

  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, 'firefox');
  assert.equal(rows[0].genericName, 'Web Browser');
  assert.deepEqual(rows[0].keywords, ['web', 'browser']);
  assert.equal(rows[0].launchTarget, firefox);
  assert.equal(filterAndRank(rows, 'browser', {}, {}).length, 1);
  assert.equal(filterAndRank(rows, 'terminal', {}, {}).length, 0);
});

test('launch dispatch prefers host appLibrary and otherwise uses typed DesktopEntry.execute', () => {
  const calls = [];
  const row = {
    id: 'org.example.App',
    name: 'Example',
    launchTarget: { execute() { calls.push(['fallback']); } },
  };
  const host = { launch(id, name) { calls.push(['host', id, name]); } };

  assert.equal(dispatchLaunch(row, host), 'host');
  assert.deepEqual(calls, [['host', 'org.example.App', 'Example']]);
  assert.equal(dispatchLaunch(row, null), 'fallback');
  assert.deepEqual(calls[1], ['fallback']);
  assert.equal(dispatchLaunch({ id: 'missing', name: 'Missing' }, null), 'none');
});

test('typed actions normalize into mixed catalog rows and preserve pin, alias, and cap behavior', () => {
  const config = normalizeConfig({
    actions: [
      { id: 'theme-catppuccin', label: 'Use Catppuccin', kind: 'omarchy-theme', target: 'catppuccin' },
      { id: 'docs', label: 'Open WHORL docs', kind: 'url', target: 'https://example.com/whorl?q=docs' },
    ],
    pinned: ['docs'],
    aliases: { docs: ['manual'] },
  });
  const rows = actionCatalogRows(config.actions);

  assert.deepEqual(rows.map((row) => row.id), ['theme-catppuccin', 'docs']);
  assert.ok(rows.every((row) => row.recordType === 'action'));
  assert.deepEqual(filterAndRank([...apps, ...rows], '', {}, {
    pinned: config.pinned,
    aliases: config.aliases,
    maxItems: 1,
  }).map((entry) => entry.id), ['docs']);
  assert.deepEqual(filterAndRank(rows, 'manual', {}, { aliases: config.aliases }).map((entry) => entry.id), ['docs']);
});

test('action id colliding with an app id is rejected, never dispatched as an app', () => {
  const apps = [
    { id: 'org.example.Editor.desktop', name: 'Editor' },
    { id: 'org.example.Terminal.desktop', name: 'Terminal' },
  ];
  const actions = [
    { id: 'org.example.Editor.desktop', label: 'Editor action', kind: 'url', target: 'https://example.com' },
    { id: 'docs', label: 'Docs', kind: 'url', target: 'https://example.com/docs' },
  ];
  const mixed = [...apps, ...actionCatalogRows(actions)];
  const result = resolveActionConflicts(mixed);

  // The conflicting action is dropped; the app with the same id is preserved.
  assert.deepEqual(result.rows.map((entry) => entry.id), [
    'org.example.Editor.desktop',
    'org.example.Terminal.desktop',
    'docs',
  ]);
  assert.deepEqual(result.conflicts, [
    {
      id: 'org.example.Editor.desktop',
      actionLabel: 'Editor action',
      app: 'Editor',
    },
  ]);
  // No action row survives with an id that belongs to an app.
  assert.equal(
    result.rows.some((entry) => entry.recordType === 'action' && entry.id === 'org.example.Editor.desktop'),
    false,
  );
  // The surviving app row is the app, not the action.
  const editor = result.rows.find((entry) => entry.id === 'org.example.Editor.desktop');
  assert.equal(editor.recordType, undefined);
  assert.equal(editor.name, 'Editor');
});

test('action conflicts are reported deterministically and empty when there is no collision', () => {
  const apps = [{ id: 'org.example.App.desktop', name: 'App' }];
  const actions = [
    { id: 'docs', label: 'Docs', kind: 'url', target: 'https://example.com' },
  ];
  const result = resolveActionConflicts([...apps, ...actionCatalogRows(actions)]);
  assert.deepEqual(result.conflicts, []);
  assert.deepEqual(result.rows.map((entry) => entry.id), ['org.example.App.desktop', 'docs']);
});

test('suffix-equivalent action conflicts cannot shadow apps in either source order', () => {
  const app = { id: 'foo.desktop', name: 'Foo' };
  const action = actionCatalogRows([{ id: 'foo', label: 'Action', kind: 'url', target: 'https://example.com' }])[0];
  for (const rows of [[app, action], [action, app]]) {
    const result = resolveActionConflicts(rows);
    assert.deepEqual(result.rows, [app]);
    assert.equal(result.conflicts.length, 1);
    assert.equal(result.conflicts[0].id, 'foo');
  }
});

test('action dispatch decisions are pure, typed, and contain only validated argv', () => {
  assert.deepEqual(actionDispatchDecision({
    id: 'theme', label: 'Theme', kind: 'omarchy-theme', target: 'Tokyo Night',
  }), {
    type: 'process',
    program: 'omarchy',
    arguments: ['theme', 'set', 'Tokyo Night'],
  });
  assert.deepEqual(actionDispatchDecision({
    id: 'site', label: 'Website', kind: 'url', target: 'https://example.com/path?q=ok',
  }), {
    type: 'process',
    program: 'xdg-open',
    arguments: ['https://example.com/path?q=ok'],
  });
});

test('malformed, unknown, custom-command, and unsafe URL actions are rejected', () => {
  const normalized = normalizeConfig({
    actions: [
      { id: 'ok-http', label: 'HTTP', kind: 'url', target: 'http://example.com' },
      { id: 'ok-theme', label: 'Theme', kind: 'omarchy-theme', target: 'rose-pine' },
      { id: 'custom', label: 'No', kind: 'custom-command', target: 'touch /tmp/pwned' },
      { id: 'file', label: 'No', kind: 'url', target: 'file:///etc/passwd' },
      { id: 'shell', label: 'No', kind: 'url', target: 'https://example.com/;touch-pwned' },
      { id: 'bad-theme', label: 'No', kind: 'omarchy-theme', target: '--help' },
      { id: 'controls', label: 'bad\nlabel', kind: 'url', target: 'https://example.com' },
      { id: 'extra', label: 'No', kind: 'url', target: 'https://example.com', command: 'echo no' },
      { id: '', label: 'Missing id', kind: 'url', target: 'https://example.com' },
      null,
    ],
  });

  assert.deepEqual(normalized.actions.map((action) => action.id), ['ok-http', 'ok-theme']);
  assert.equal(actionDispatchDecision({
    id: 'custom', label: 'No', kind: 'custom-command', target: 'echo no',
  }), null);
  for (const target of ['file:///tmp/x', 'javascript:alert(1)', 'https://example.com/|sh', 'https://example.com/a b']) {
    assert.equal(actionDispatchDecision({ id: 'bad', label: 'Bad', kind: 'url', target }), null);
  }
});

test('action config is deduplicated and capped at forty records', () => {
  const actions = Array.from({ length: 45 }, (_, index) => ({
    id: `action-${index}`,
    label: `Action ${index}`,
    kind: 'url',
    target: `https://example.com/${index}`,
  }));
  actions.splice(1, 0, { ...actions[0], label: 'Duplicate' });
  const normalized = normalizeConfig({ actions }).actions;
  assert.equal(normalized.length, 40);
  assert.equal(normalized[0].label, 'Action 0');
  assert.equal(normalized[1].id, 'action-1');
});

test('catalog fingerprint changes when a display name changes and ignores Exec', () => {
  const left = catalogFingerprint([{ id: 'a.desktop', name: 'Alpha', Exec: 'secret' }]);
  const renamed = catalogFingerprint([{ id: 'a.desktop', name: 'Beta', Exec: 'other' }]);
  const execOnly = catalogFingerprint([{ id: 'a.desktop', name: 'Alpha', Exec: 'other', exec: 'nope' }]);
  assert.notEqual(left, renamed);
  assert.equal(left, execOnly);
  assert.match(left, /^v3:1:[0-9a-f]{8}$/);
});

test('catalog fingerprint covers inert display and search fields, not Exec', () => {
  const base = [{ id: 'a.desktop', name: 'Alpha', genericName: 'Editor', keywords: ['code'], icon: 'alpha' }];
  assert.notEqual(catalogFingerprint(base), catalogFingerprint([{ ...base[0], icon: 'alpha-new' }]));
  assert.notEqual(catalogFingerprint(base), catalogFingerprint([{ ...base[0], keywords: ['other'] }]));
  assert.notEqual(catalogFingerprint(base), catalogFingerprint([{ ...base[0], genericName: 'Changed' }]));
  assert.equal(
    catalogFingerprint(base),
    catalogFingerprint([{ ...base[0], Exec: 'changed --raw', exec: 'changed' }]),
  );
  // Field order within one entry and entry order across the catalog are irrelevant.
  assert.equal(
    catalogFingerprint(base),
    catalogFingerprint([{ ...base[0], keywords: ['code'], icon: 'alpha', genericName: 'Editor' }]),
  );
  assert.notEqual(
    catalogFingerprint(base),
    catalogFingerprint([...base, { id: 'b.desktop', name: 'Beta' }]),
  );
});

test('catalog cache hits avoid rebuilds and fingerprint changes rebuild', () => {
  const source = [
    { id: 'beta.desktop', name: 'Beta' },
    { id: 'alpha.desktop', name: 'Alpha' },
  ];
  const fingerprint = catalogFingerprint(source);
  const cache = { version: 1, fingerprint, entries: normalizeCatalogSnapshot(source) };
  let rebuilds = 0;
  const hit = resolveCatalogCache(cache, fingerprint, () => {
    rebuilds += 1;
    return [];
  });
  assert.equal(hit.hit, true);
  assert.equal(rebuilds, 0);

  const changed = resolveCatalogCache(cache, catalogFingerprint([...source, { id: 'new.desktop' }]), () => {
    rebuilds += 1;
    return source;
  });
  assert.equal(changed.hit, false);
  assert.equal(rebuilds, 1);
});

test('warm host cache cannot mask a failed sortedEntries provider', () => {
  const desktopEntries = [{ id: 'desktop.desktop', name: 'Unchanged' }];
  const host = {
    sortedEntries() { return [{ entry: { id: 'host.desktop', icon: 'host' } }]; },
    entryName() { return 'Host'; },
    entrySubtext() { return 'App'; },
  };
  const fingerprint = 'host:' + catalogFingerprint(scanHostCatalog(host));
  const cache = resolveCatalogCache(null, fingerprint, () => scanHostCatalog(host)).cache;
  host.sortedEntries = () => { throw new Error('provider unavailable'); };
  assert.throws(() => {
    const rows = scanHostCatalog(host);
    return resolveCatalogCache(cache, 'host:' + catalogFingerprint(rows), () => rows);
  }, /provider unavailable/);
  assert.equal(desktopEntries[0].name, 'Unchanged');
});

test('host rows changed with unchanged DesktopEntries invalidate scoped cache', () => {
  const desktopEntries = [{ id: 'desktop.desktop', name: 'Unchanged' }];
  const desktopFingerprint = catalogFingerprint(desktopEntries);
  let name = 'First';
  const host = {
    sortedEntries(query) {
      assert.equal(query, '');
      return [{ entry: { id: 'host.desktop', keywords: ['app'], icon: 'host' } }];
    },
    entryName() { return name; },
    entrySubtext() { return 'App'; },
  };
  const first = scanHostCatalog(host);
  const cached = resolveCatalogCache(null, 'host:' + catalogFingerprint(first), () => first).cache;
  name = 'Second';
  const next = scanHostCatalog(host);
  const refreshed = resolveCatalogCache(cached, 'host:' + catalogFingerprint(next), () => next);
  assert.equal(refreshed.hit, false);
  assert.equal(refreshed.entries[0].name, 'Second');
  assert.equal(catalogFingerprint(desktopEntries), desktopFingerprint);
  assert.notEqual(catalogFingerprint(first), catalogFingerprint(next));
  assert.equal(resolveCatalogCache(refreshed.cache, 'host:' + catalogFingerprint(next), () => next).hit, true);
  assert.notEqual('fallback:' + catalogFingerprint(desktopEntries), refreshed.cache.fingerprint);
});

test('host provider accepts genuine empty catalogs without reading Exec', () => {
  const empty = { sortedEntries() { return []; }, entryName() { return ''; }, entrySubtext() { return ''; } };
  assert.deepEqual(scanHostCatalog(empty), []);
  const entry = { id: 'safe.desktop', name: 'Safe' };
  Object.defineProperty(entry, 'Exec', { get() { throw new Error('Exec must not be read'); } });
  empty.sortedEntries = () => [{ entry }];
  empty.entryName = (item) => item.name;
  assert.deepEqual(scanHostCatalog(empty).map((row) => row.id), ['safe.desktop']);
  assert.throws(() => scanHostCatalog({ ...empty, sortedEntries() { return null; } }), /unavailable/);
});

test('catalog cache snapshot is launch-safe and retains cached ranking inputs', () => {
  const snapshot = normalizeCatalogSnapshot([
    {
      id: 'org.vaktora.App',
      name: 'Temperature Desk',
      genericName: 'Climate',
      keywords: ['weather'],
      icon: 'temperature',
      Exec: 'dangerous --raw',
      exec: 'also-dangerous',
      launchTarget: { execute() {} },
    },
    { id: 'beta.desktop', name: 'Beta', icon: 'beta' },
  ]);

  assert.deepEqual(Object.keys(snapshot[0]).sort(), [
    'genericName', 'icon', 'id', 'keywords', 'name', 'typedLaunch',
  ]);
  assert.equal(JSON.stringify(snapshot).includes('dangerous'), false);
  assert.equal(snapshot[0].typedLaunch, true);
  assert.deepEqual(filterAndRank(snapshot, '', {}, {
    pinned: ['beta.desktop'],
  }).map((entry) => entry.id), ['beta.desktop', 'org.vaktora.App']);
  assert.deepEqual(filterAndRank(snapshot, 'vaktora', {}, {
    aliases: { 'org.vaktora.App': ['vaktora'] },
  }).map((entry) => entry.id), ['org.vaktora.App']);
});

test('helper and client/server/url-handler entries are excluded', () => {
  const ids = collapseEntries(apps).map((entry) => entry.id);
  assert.ok(!ids.some((id) => /footclient|foot-server|sync-client|index-server|url-handler/i.test(id)));
});

test('helper filtering remains case and punctuation insensitive', () => {
  const entries = [
    { id: 'ORG.EXAMPLE.SYNC_CLIENT.desktop', name: 'Sync Client' },
    { id: 'ORG.EXAMPLE.APP.desktop', name: 'Application' },
  ];
  assert.deepEqual(collapseEntries(entries).map((entry) => entry.id), ['ORG.EXAMPLE.APP.desktop']);
});

test('invalid and partial config values normalize to safe defaults', () => {
  const normalized = normalizeConfig({
    version: 'bad',
    spiral: { turns: -2, maxItems: 999, direction: 'sideways', startRadius: 120 },
    appearance: { iconSize: 'huge', scanlines: true },
    animation: null,
    behaviour: { closeOnFocusLoss: false },
    surprise: { ignored: true },
  });

  assert.equal(normalized.version, DEFAULT_CONFIG.version);
  assert.equal(normalized.spiral.turns, DEFAULT_CONFIG.spiral.turns);
  assert.equal(normalized.spiral.startRadius, 120);
  assert.equal(normalized.spiral.maxItems, 40);
  assert.equal(normalized.spiral.direction, DEFAULT_CONFIG.spiral.direction);
  assert.equal(normalized.appearance.iconSize, DEFAULT_CONFIG.appearance.iconSize);
  assert.equal(normalized.appearance.scanlines, true);
  assert.equal(normalized.behaviour.closeOnFocusLoss, false);
  assert.equal(normalized.behaviour.monitor, 'focused');
  assert.deepEqual(normalized.actions, []);
  assert.equal('surprise' in normalized, false);
});

test('pinned config drops invalid entries, deduplicates ids, and caps the list', () => {
  const values = ['alpha.desktop', 42, 'alpha.desktop', '', ...Array.from({ length: 50 }, (_, i) => `app-${i}`)];
  const pinned = normalizeConfig({ pinned: values }).pinned;
  assert.deepEqual(pinned.slice(0, 2), ['alpha.desktop', 'app-0']);
  assert.equal(pinned.length, 40);
});

test('alias config drops malformed values and caps the total alias count', () => {
  const aliases = normalizeConfig({
    aliases: {
      'org.vaktora.App': [' vaktora ', 42, '', 'vaktora', 'temp'],
      invalid: 'not-an-array',
      overflow: Array.from({ length: 205 }, (_, index) => `alias-${index}`),
    },
  }).aliases;

  assert.deepEqual(aliases['org.vaktora.App'], ['vaktora', 'temp']);
  assert.equal('invalid' in aliases, false);
  assert.equal(Object.values(aliases).flat().length, 200);
  assert.equal(aliases.overflow.at(-1), 'alias-197');
});

test('monitor preference accepts focused, primary, and numeric indices', () => {
  assert.equal(normalizeConfig({ behaviour: { monitor: 'focused' } }).behaviour.monitor, 'focused');
  assert.equal(normalizeConfig({ behaviour: { monitor: 'primary' } }).behaviour.monitor, 'primary');
  assert.equal(normalizeConfig({ behaviour: { monitor: 2 } }).behaviour.monitor, 2);
  for (const invalid of ['2', -1, 1.5, null, {}, 'other']) {
    assert.equal(normalizeConfig({ behaviour: { monitor: invalid } }).behaviour.monitor, 'focused');
  }
});

test('maxItems caps the rendered model at forty', () => {
  const entries = Array.from({ length: 100 }, (_, index) => ({
    id: `app-${index}.desktop`,
    name: `Application ${String(index).padStart(3, '0')}`,
  }));
  assert.equal(filterAndRank(entries, '', {}, { maxItems: 40 }).length, 40);
});

test('malformed config text falls back without replacing the last good config', () => {
  const lastGood = normalizeConfig({ spiral: { turns: 3 } });
  const malformed = parseConfigText('{not json', lastGood);
  assert.equal(malformed.ok, false);
  assert.deepEqual(malformed.value, lastGood);

  const valid = parseConfigText('{"spiral":{"turns":4}}', lastGood);
  assert.equal(valid.ok, true);
  assert.equal(valid.value.spiral.turns, 4);
});

test('structurally invalid config reload retains last-good preferences', () => {
  const before = normalizeConfig({ pinned: ['keep'], spiral: { turns: 3 } });
  for (const text of ['null', '[]', '42', 'true', '"text"', '{"version":99}']) {
    const result = parseConfigText(text, before);
    assert.equal(result.ok, false, text);
    assert.strictEqual(result.value, before, text);
  }
  assert.equal(parseConfigText('{"pinned":["new"]}', before).ok, true);
});

test('usage normalization rejects invalid values and clamps future timestamps', () => {
  const now = 1_800_000_000_000;
  assert.deepEqual(normalizeUsage({
    good: { count: 3, lastLaunch: now - 10 },
    bad: { count: -4, lastLaunch: 'yesterday' },
    future: { count: 2, lastLaunch: now + 999_999 },
    scalar: 42,
  }, now), {
    good: { count: 3, lastLaunch: now - 10 },
    bad: { count: 0, lastLaunch: 0 },
    future: { count: 2, lastLaunch: now },
  });
});

test('corrupt usage text is empty and recording a launch is immutable', () => {
  assert.deepEqual(parseUsageText('{broken', 123), {});
  const before = { app: { count: 1, lastLaunch: 10 } };
  const after = recordLaunch(before, 'app', 20);
  assert.deepEqual(before, { app: { count: 1, lastLaunch: 10 } });
  assert.deepEqual(after.app, { count: 2, lastLaunch: 20 });
  assert.deepEqual(recordLaunch(after, '', 30), after);
});

test('corrupt usage reload retains the last known good state', () => {
  const now = 1_800_000_000_000;
  const lastGood = { app: { count: 2, lastLaunch: now - 10 } };
  const malformed = parseUsageResult('{broken', lastGood, now);

  assert.equal(malformed.ok, false);
  assert.deepEqual(malformed.value, lastGood);
});

test('structurally invalid usage reload retains last-good history', () => {
  const before = { keep: { count: 2, lastLaunch: 10 } };
  for (const text of ['null', '[]', '42', 'true', '"text"']) {
    const result = parseUsageResult(text, before, 20);
    assert.equal(result.ok, false, text);
    assert.strictEqual(result.value, before, text);
  }
});

test('backspace removes one Unicode codepoint', () => {
  assert.equal(removeLastCodePoint('abc'), 'ab');
  assert.equal(removeLastCodePoint('app🚀'), 'app');
  assert.equal(removeLastCodePoint(''), '');
});

// config.schema.json must stay in sync with normalizeConfig in SpiralModel.js.
// The ranges below mirror the finiteInRange calls there; update both together.
const SCHEMA_RANGES = {
  version: { type: 'integer', const: 1 },
  spiral: {
    turns: { type: 'number', minimum: 0.25, maximum: 8 },
    startRadius: { type: 'number', minimum: 0, maximum: 1000 },
    endRadiusRatio: { type: 'number', minimum: 0.1, maximum: 0.9 },
    startAngleDeg: { type: 'number', minimum: -3600, maximum: 3600 },
    direction: { type: 'string', enum: ['cw', 'ccw'] },
    maxItems: { type: 'integer', minimum: 1, maximum: 40 },
  },
  appearance: {
    iconSize: { type: 'number', minimum: 24, maximum: 160 },
    outerIconScale: { type: 'number', minimum: 0.25, maximum: 1 },
    dimOpacity: { type: 'number', minimum: 0, maximum: 0.95 },
    showArm: { type: 'boolean' },
    scanlines: { type: 'boolean' },
  },
  animation: {
    motion: { type: 'string', enum: ['off', 'subtle', 'full'] },
    openMs: { type: 'integer', minimum: 0, maximum: 2000 },
    closeMs: { type: 'integer', minimum: 0, maximum: 2000 },
    orbitMs: { type: 'integer', minimum: 0, maximum: 2000 },
  },
  behaviour: {
    closeOnFocusLoss: { type: 'boolean' },
    clearFilterOnEscapeFirst: { type: 'boolean' },
    monitor: { types: ['string', 'integer'], enum: ['focused', 'primary'] },
  },
};

test('config schema matches normalizeConfig defaults and ranges', () => {
  const schema = JSON.parse(
    require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'config.schema.json'), 'utf8'),
  );
  const defaults = JSON.parse(
    require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'defaults.json'), 'utf8'),
  );

  assert.equal(schema['$schema'], 'https://json-schema.org/draft/2020-12/schema');
  assert.deepEqual(
    Object.keys(schema.properties).sort(),
    ['actions', 'aliases', 'animation', 'appearance', 'behaviour', 'hidden', 'pinned', 'spiral', 'version'],
  );
  assert.deepEqual(schema.properties.pinned, {
    type: 'array',
    items: { type: 'string', minLength: 1 },
    maxItems: 40,
    uniqueItems: true,
    default: [],
  });
  assert.deepEqual(defaults.pinned, DEFAULT_CONFIG.pinned);
  assert.deepEqual(schema.properties.hidden, {
    type: 'array',
    items: { type: 'string', minLength: 1 },
    maxItems: 200,
    uniqueItems: true,
    default: [],
  });
  assert.equal(schema.required.includes('hidden'), false);
  assert.deepEqual(defaults.hidden, DEFAULT_CONFIG.hidden);
  assert.deepEqual(schema.properties.aliases, {
    type: 'object',
    additionalProperties: {
      type: 'array',
      items: { type: 'string', minLength: 1 },
      maxItems: 200,
      uniqueItems: true,
    },
    default: {},
  });
  assert.deepEqual(defaults.aliases, DEFAULT_CONFIG.aliases);
  assert.equal(schema.properties.actions.type, 'array');
  assert.equal(schema.properties.actions.maxItems, 40);
  assert.equal(schema.properties.actions.uniqueItems, true);
  assert.equal(schema.properties.actions.default.length, 0);
  assert.deepEqual(
    schema.properties.actions.items.oneOf.map((branch) => branch.properties.kind.const),
    ['url', 'omarchy-theme'],
  );
  for (const branch of schema.properties.actions.items.oneOf) {
    assert.equal(branch.additionalProperties, false);
    assert.deepEqual(branch.required, ['id', 'label', 'kind', 'target']);
    assert.ok(branch.properties.target.pattern);
  }
  assert.deepEqual(defaults.actions, DEFAULT_CONFIG.actions);

  for (const [section, keys] of Object.entries(SCHEMA_RANGES)) {
    if (section === 'version') {
      assert.equal(schema.properties.version.const, DEFAULT_CONFIG.version);
      assert.equal(defaults.version, DEFAULT_CONFIG.version);
      continue;
    }
    assert.deepEqual(Object.keys(schema.properties[section].properties).sort(), Object.keys(keys).sort());
    for (const [key, spec] of Object.entries(keys)) {
      const prop = schema.properties[section].properties[key];
      if (spec.types) assert.deepEqual(prop.oneOf.map((branch) => branch.type), spec.types, `${section}.${key} types`);
      else assert.equal(prop.type, spec.type, `${section}.${key} type`);
      if (spec.minimum !== undefined) assert.equal(prop.minimum, spec.minimum, `${section}.${key} minimum`);
      if (spec.maximum !== undefined) assert.equal(prop.maximum, spec.maximum, `${section}.${key} maximum`);
      if (spec.enum) assert.deepEqual(prop.enum || prop.oneOf[0].enum, spec.enum, `${section}.${key} enum`);
      assert.equal(prop.default, DEFAULT_CONFIG[section][key], `${section}.${key} default`);
      assert.equal(defaults[section][key], DEFAULT_CONFIG[section][key], `${section}.${key} shipped default`);
    }
  }
});

test('toggleInList adds, removes, and ignores empty ids without mutating the input', () => {
  const frozen = Object.freeze(['a.desktop']);
  assert.deepEqual(toggleInList(frozen, 'b.desktop'), ['a.desktop', 'b.desktop']);
  assert.deepEqual(toggleInList(frozen, 'a.desktop'), []);
  assert.deepEqual(toggleInList(frozen, '   '), ['a.desktop']);
  assert.deepEqual(toggleInList(frozen, null), ['a.desktop']);
  assert.deepEqual(frozen, ['a.desktop']);
});

test('preflight pin and hide caps reject overflow without changing config', () => {
  for (const [key, cap] of [['pinned', 40], ['hidden', 200]]) {
    const before = normalizeConfig({ [key]: Array.from({ length: cap }, (_, i) => `app-${i}`) });
    const rejected = toggleConfigList(before, key, 'extra');
    assert.equal(rejected.ok, false);
    assert.equal(rejected.limit, cap);
    assert.strictEqual(rejected.config, before);
    const removed = toggleConfigList(before, key, 'app-0');
    assert.equal(removed.ok, true);
    assert.equal(removed.config[key].length, cap - 1);
    assert.equal(before[key].length, cap);
    const added = toggleConfigList(removed.config, key, 'extra');
    assert.equal(added.ok, true);
    assert.equal(added.config[key].at(-1), 'extra');
  }
});

test('catalog status separates loading, empty, failed provider and filtered matches', () => {
  assert.equal(catalogState(0, false, false, false, false), 'loading');
  assert.equal(catalogState(0, false, true, false, false), 'error');
  assert.equal(catalogState(0, true, false, false, false), 'empty');
  assert.equal(catalogState(0, true, false, true, true), 'no-matches');
  assert.equal(catalogState(0, false, false, true, true), 'loading');
  assert.equal(catalogState(2, false, true, false, false), 'error');
  assert.equal(catalogState(2, true, false, false, false), 'ready');
});

test('action usage is confirmed only once by a start event', () => {
  assert.deepEqual(confirmActionStart('docs'), { recordId: 'docs', pending: '' });
  assert.deepEqual(confirmActionStart(''), { recordId: '', pending: '' });
});

test('typed launch exceptions propagate so callers cannot record failed dispatch', () => {
  assert.throws(() => dispatchLaunch({ id: 'bad', name: 'Bad' }, {
    launch() { throw new Error('failed'); },
  }), /failed/);
  assert.throws(() => dispatchLaunch({ id: 'bad', launchTarget: {
    execute() { throw new Error('failed'); },
  } }, null), /failed/);
});

test('hidden ids are excluded from the default view but remain searchable', () => {
  const entries = [
    { id: 'noisy.desktop', name: 'Noisy' },
    { id: 'kept.desktop', name: 'Kept' },
  ];
  const options = { now: 1_800_000_000_000, hidden: ['noisy.desktop'] };
  assert.deepEqual(filterAndRank(entries, '', {}, options).map((e) => e.id), ['kept.desktop']);
  assert.deepEqual(filterAndRank(entries, 'noisy', {}, options).map((e) => e.id), ['noisy.desktop']);
  assert.equal(matchCount(entries, '', {}, options), 1);
  assert.equal(matchCount(entries, 'noisy', {}, options), 1);
});

const core = require('../SpiralModel.js');

test('core gates are a fixed set of seven menu sections with unique keys', () => {
  const gates = core.coreGates();
  assert.deepEqual(gates.map((gate) => gate.id),
    ['root', 'install', 'update', 'setup', 'system', 'appearance', 'remove']);
  assert.equal(new Set(gates.map((gate) => gate.key)).size, gates.length);
  for (const gate of gates) {
    assert.match(gate.key, /^[A-Z]$/);
    assert.equal([...gate.glyph].length, 1);
    assert.doesNotMatch(gate.id, /\./, 'core gates are top-level sections, never leaf routes');
  }
  gates[1].id = 'mutated';
  assert.equal(core.coreGates()[1].id, 'install');
});

test('core keys and dispatch accept only the constant routes', () => {
  assert.equal(core.coreGateForKey('i').id, 'install');
  assert.equal(core.coreGateForKey('X').id, 'system');
  for (const key of ['', 'Z', '1', 'ii', null, undefined]) assert.equal(core.coreGateForKey(key), null);
  assert.deepEqual(core.coreDispatchDecision('setup'),
    { type: 'process', program: 'omarchy', arguments: ['menu', 'summon', 'setup'] });
  for (const id of ['system.shutdown', 'setup.reset', 'update.omarchy', 'install ', 'INSTALL', '', null, 'root;id']) {
    assert.equal(core.coreDispatchDecision(id), null, String(id));
  }
});

test('core search lights gates by word prefix and ignores one-letter queries', () => {
  assert.deepEqual(core.coreHotGates('upd'), ['update']);
  assert.deepEqual(core.coreHotGates('UNINST'), ['remove']);
  assert.deepEqual(core.coreHotGates('power'), ['system']);
  assert.deepEqual(core.coreHotGates('theme'), ['appearance']);
  assert.deepEqual(core.coreHotGates('i'), []);
  assert.deepEqual(core.coreHotGates(''), []);
  assert.deepEqual(core.coreHotGates('no such'), []);
  assert.deepEqual(core.coreHotGates('firefox'), []);
});

test('core honeycomb is fixed around the spiral centre and pushes the selected node clear', () => {
  for (const height of [800, 1080, 1440, 2160]) {
    const cell = core.coreCellRadius(height);
    assert.ok(cell >= 18 && cell <= 30);
    const cells = core.coreLayout(500, 400, cell);
    assert.equal(cells.length, 7);
    assert.deepEqual([cells[0].x, cells[0].y], [500, 400]);
    for (let i = 1; i < cells.length; i += 1) {
      assert.ok(Math.abs(Math.hypot(cells[i].x - 500, cells[i].y - 400) - (Math.sqrt(3) * cell + 4)) < 1e-9);
    }
    for (const nodeSize of [60, 82, 114]) {
      const start = core.coreStartRadius(Math.min(88, height * 0.11), cell, nodeSize);
      const clusterEdge = Math.sqrt(3) * cell + 4 + cell;
      assert.ok(start - (nodeSize + 18) * 0.6 >= clusterEdge + 10, `${height}/${nodeSize}`);
    }
  }
  assert.equal(core.coreStartRadius(400, 20, 82), 400);
});

const omarchyMenu = '/usr/share/omarchy/default/omarchy/omarchy-menu.jsonc';
test('installed Omarchy menu defines every core route as a submenu, not a leaf action',
  { skip: !require('node:fs').existsSync(omarchyMenu) && 'Omarchy menu definition not installed' }, () => {
    const source = require('node:fs').readFileSync(omarchyMenu, 'utf8');
    for (const gate of core.coreGates()) {
      if (gate.id === 'root') continue;
      const line = source.split('\n').find((text) => text.trim().startsWith(`"${gate.id}":`));
      assert.ok(line, `${gate.id} missing from the Omarchy menu`);
      assert.doesNotMatch(line, /"(action|target)"\s*:/, `${gate.id} must stay a submenu`);
    }
  });

const CORE_JSONC = `{
  // Omarchy menu definition
  "install": {"icon":"I","label":"Install"},
  "install.package": {"icon":"\u{f0249}","label":"Package","action":"xdg-terminal-exec omarchy-pkg-install"},
  "install.gaming": {"icon":"G","label":"Gaming",},
  "install.gaming.steam": {"icon":"S","label":"Steam","action":"secret-steam"},
  "install.windows": {"icon":"W","label":"Windows","when":"omarchy-hw-x86","action":"secret-vm"},
  "install.dock": {"icon":"D","label":"Dock","when":"secret-when"},
  "install.link": {"icon":"L","label":"Link","target":"install.gaming"},
  "install.preinstalls": {"icon":"X","label":"Preinstalls","action":"secret-preinstalls"},
  "install.odd": {"icon":"O","label":"Odd","parent":"remove"},
  "Bad Id": {"label":"Bad"},
  "remove": {"icon":"R","label":"Remove"},
}`;

test('core menu parse keeps only inert fields and mirrors Omarchy kinds', () => {
  const rows = core.parseCoreMenuText(CORE_JSONC);
  assert.ok(rows);
  assert.doesNotMatch(JSON.stringify(rows), /secret|xdg-terminal|omarchy-hw|"when":|"action":|"target":/);
  const byId = Object.fromEntries(rows.map((row) => [row.id, row]));
  assert.equal(byId['install.package'].kind, 'action');
  assert.equal(byId['install.gaming'].kind, 'menu');
  assert.equal(byId['install.link'].kind, 'link');
  assert.equal(byId['install.windows'].conditional, true);
  assert.equal(byId['install.gaming.steam'].parent, 'install.gaming');
  assert.equal(byId['install.odd'].parent, 'remove');
  assert.equal(byId['Bad Id'], undefined);
  assert.equal(core.parseCoreMenuText('{ "install": '), null);
  assert.equal(core.parseCoreMenuText('[]'), null);
  assert.deepEqual(core.parseCoreMenuText('// only comments\n'), []);
  assert.deepEqual(core.parseCoreMenuText('{"items": {"install.ai": {"label":"AI"}}}').map((row) => row.id), ['install.ai']);
  const long = core.parseCoreMenuText(JSON.stringify({ 'install.x': { label: 'x'.repeat(200) + '\u0007', icon: '\u{f0249}\u{f0249}\u{f0249}\u{f0249}\u{f0249}' } }))[0];
  assert.equal(long.label.length, 80);
  assert.equal([...long.icon].length, 4);
});

test('user menu rows replace defaults per id like Omarchy', () => {
  const defaults = core.parseCoreMenuText(CORE_JSONC);
  const user = core.parseCoreMenuText('{"install.gaming": {"label":"Games","action":"user-cmd"}, "install.mine": {"label":"Mine"}}');
  const merged = core.mergeCoreMenus(defaults, user);
  const gaming = merged.find((row) => row.id === 'install.gaming');
  assert.equal(gaming.label, 'Games');
  assert.equal(gaming.kind, 'action');
  assert.equal(merged[merged.length - 1].id, 'install.mine');
});

test('a user-redefined opener id is hidden; user submenus still show', () => {
  const defaults = core.parseCoreMenuText(CORE_JSONC);
  const user = core.parseCoreMenuText('{"install.package": {"label":"Package","action":"user-cmd"}, "install.mine": {"label":"Mine"}}');
  const rows = core.coreSectionRows(core.mergeCoreMenus(defaults, user), 'install');
  assert.deepEqual(rows.map((row) => [row.id, row.coreKind]), [
    ['install.gaming', 'menu'], ['install.mine', 'menu'], ['install', 'section'],
  ]);
  assert.equal(defaults.some((row) => 'userDefined' in row), false, 'merge must not mutate parsed rows');
});

test('section rows: submenus and reviewed openers in menu order, then the whole section', () => {
  const items = core.parseCoreMenuText(CORE_JSONC);
  const rows = core.coreSectionRows(items, 'install');
  assert.deepEqual(rows.map((row) => [row.id, row.coreKind]), [
    ['install.package', 'opener'], ['install.gaming', 'menu'], ['install', 'section'],
  ]);
  assert.equal(rows[2].name, 'All of Install');
  assert.ok(rows.every((row) => row.recordType === 'core'));
  assert.deepEqual(core.coreSectionRows(items, 'system'), []);
  assert.deepEqual(core.coreSectionRows(items, 'root'), []);
  assert.deepEqual(core.coreSectionRows([], 'update').map((row) => row.id), ['update']);
  assert.deepEqual(core.filterCoreRows(rows, 'gam').map((row) => row.id), ['install.gaming']);
  assert.deepEqual(core.filterCoreRows(rows, '').map((row) => row.id), rows.map((row) => row.id));
});

test('core route decisions allow only sections, direct submenus and reviewed openers', () => {
  const summon = (route) => ({ type: 'process', program: 'omarchy', arguments: ['menu', 'summon', route] });
  assert.deepEqual(core.coreRouteDecision({ recordType: 'core', coreKind: 'section', route: 'install' }), summon('install'));
  assert.deepEqual(core.coreRouteDecision({ recordType: 'core', coreKind: 'menu', route: 'install.gaming' }), summon('install.gaming'));
  assert.deepEqual(core.coreRouteDecision({ recordType: 'core', coreKind: 'opener', route: 'update.omarchy' }), summon('update.omarchy'));
  for (const entry of [
    { recordType: 'core', coreKind: 'opener', route: 'setup.reset' },
    { recordType: 'core', coreKind: 'opener', route: 'system.shutdown' },
    { recordType: 'core', coreKind: 'menu', route: 'system.shutdown' },
    { recordType: 'core', coreKind: 'menu', route: 'install.gaming.steam' },
    { recordType: 'core', coreKind: 'menu', route: 'install.gaming;id' },
    { recordType: 'core', coreKind: 'section', route: 'install.gaming' },
    { recordType: 'action', coreKind: 'section', route: 'install' },
    { recordType: 'core', route: 'install' },
    null,
  ]) assert.equal(core.coreRouteDecision(entry), null, JSON.stringify(entry));
});

test('installed Omarchy menu: reviewed openers still only open a picker or terminal',
  { skip: !require('node:fs').existsSync(omarchyMenu) && 'Omarchy menu definition not installed' }, () => {
    const source = require('node:fs').readFileSync(omarchyMenu, 'utf8');
    const opener = /^(xdg-terminal-exec --app-id=org\.omarchy\.terminal omarchy-pkg-(aur-)?(install|remove)|omarchy-launch-floating-terminal-with-presentation omarchy-(update|webapp-install|tui-install)|omarchy-shell shell summon omarchy\.image-picker '\{"source":"(themes|backgrounds)"\}'|background=\$\(omarchy-theme-bg-switcher\); \[\[ -n \$background \]\] && omarchy-theme-bg-set "\$background")$/;
    const parsed = JSON.parse(source.replace(/^\s*\/\/[^\n]*(\n|$)/gm, '').replace(/,(\s*[}\]])/g, '$1'));
    for (const id of core.CORE_OPENERS) {
      const entry = parsed[id];
      assert.ok(entry, `${id} missing`);
      assert.equal(entry.when, undefined, `${id} gained a condition`);
      assert.match(entry.action, opener, `${id} action changed; re-review before keeping it`);
    }
  });
