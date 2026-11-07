'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Qt 6.12 exports a QtQuick `Color` singleton. In files that also import
// QtQuick.Controls it shadows qs.Commons' Color, so theme tokens read as
// undefined. Omarchy 4.5 qualifies it as Commons.Color; WHORL must too.
test('theme colors are qualified so QtQuick 6.12 Color cannot shadow them', () => {
  const root = path.resolve(__dirname, '..');
  const files = fs.readFileSync(path.join(root, 'tools', 'runtime-files.txt'), 'utf8')
    .split('\n').filter(file => file.endsWith('.qml'));
  assert.ok(files.length > 0);
  for (const file of files) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    assert.doesNotMatch(source, /(^|[^\w.])Color\./m, `${file} uses unqualified Color`);
    if (/\bCommons\.Color\./.test(source))
      assert.match(source, /^import qs\.Commons as Commons$/m, `${file} lacks the Commons alias`);
  }
});
