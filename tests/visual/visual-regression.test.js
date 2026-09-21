'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  DEFAULT_CONFIG,
  filterAndRank,
  layoutRows,
} = require('../../SpiralModel.js');

const goldenPath = path.join(__dirname, 'golden', 'spiral-1920x1080.svg');
const viewport = { width: 1920, height: 1080 };
const now = 1700000000000;
const catalog = [
  { id: 'browser.desktop', name: 'Browser', genericName: 'Web', keywords: ['internet'] },
  { id: 'editor.desktop', name: 'Editor', genericName: 'Text Editor', keywords: ['code'] },
  { id: 'files.desktop', name: 'Files', genericName: 'File Manager', keywords: ['folders'] },
  { id: 'mail.desktop', name: 'Mail', genericName: 'Email', keywords: ['messages'] },
  { id: 'music.desktop', name: 'Music', genericName: 'Audio Player', keywords: ['songs'] },
  { id: 'terminal.desktop', name: 'Terminal', genericName: 'Command Line', keywords: ['shell'] },
];
const usage = Object.fromEntries(catalog.map((entry, index) => [entry.id, {
  count: catalog.length - index,
  lastLaunch: now - index * 86400000,
}]));

function number(value) {
  return Number(value.toFixed(3));
}

function render() {
  const config = DEFAULT_CONFIG.spiral;
  const radiusDelta = Number(process.env.WHORL_VISUAL_RADIUS_DELTA || 0);
  const geometry = {
    centerX: viewport.width * 0.34,
    centerY: viewport.height * 0.53,
    turns: config.turns,
    startRadius: config.startRadius + radiusDelta,
    endRadius: Math.min(viewport.width * config.endRadiusRatio, viewport.height * 0.46),
    startAngleDeg: config.startAngleDeg,
    direction: config.direction,
  };
  const rows = filterAndRank(catalog, '', usage, { now, maxItems: catalog.length });
  const points = layoutRows(rows, 0, geometry, viewport, 42);
  const arm = layoutRows(Array.from({ length: 241 }, () => ({})), 0, geometry, viewport, 0)
    .map((point) => `${number(point.x)},${number(point.y)}`)
    .join(' ');
  const nodes = points.map((point, index) => [
    `  <circle cx="${number(point.x)}" cy="${number(point.y)}" r="${index === 0 ? 42 : 32}"`,
    ` fill="${index === 0 ? '#7dd3fc' : '#1f2937'}" stroke="#e5e7eb"/>`,
    `  <text x="${number(point.x)}" y="${number(point.y + 4)}" text-anchor="middle"`,
    ` fill="#ffffff" font-family="monospace" font-size="12">${point.row.name}</text>`,
  ].join('')).join('\n');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${viewport.width}" height="${viewport.height}" viewBox="0 0 ${viewport.width} ${viewport.height}">`,
    '  <rect width="100%" height="100%" fill="#0b0f14"/>',
    `  <polyline points="${arm}" fill="none" stroke="#e5e7eb" stroke-opacity="0.26" stroke-width="1.4" stroke-dasharray="5 8"/>`,
    nodes,
    '</svg>',
    '',
  ].join('\n');
}

if (process.argv.includes('--help')) {
  console.log('Usage: node tests/visual/visual-regression.test.js [--update-golden]');
  process.exit(0);
}

const actual = render();
if (process.argv.includes('--update-golden')) {
  fs.mkdirSync(path.dirname(goldenPath), { recursive: true });
  fs.writeFileSync(goldenPath, actual);
  console.log(`updated ${path.relative(process.cwd(), goldenPath)}`);
  process.exit(0);
}

const expected = fs.readFileSync(goldenPath, 'utf8');
if (actual !== expected) {
  const actualLines = actual.split('\n');
  const expectedLines = expected.split('\n');
  const line = actualLines.findIndex((value, index) => value !== expectedLines[index]);
  const summarize = (value) => value && value.length > 160 ? `${value.slice(0, 157)}...` : value;
  console.error(`visual geometry differs at line ${line + 1}`);
  console.error(`expected: ${summarize(expectedLines[line]) || '<missing>'}`);
  console.error(`actual:   ${summarize(actualLines[line]) || '<missing>'}`);
  console.error('Run with --update-golden after reviewing an intentional visual change.');
  process.exit(1);
}

console.log(`visual geometry clean: ${path.relative(process.cwd(), goldenPath)}`);
