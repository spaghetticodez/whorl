'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

test('public issue intake cannot bypass the privacy and security acknowledgments', () => {
  const config = fs.readFileSync(path.join(root, '.github', 'ISSUE_TEMPLATE', 'config.yml'), 'utf8');
  const bugForm = fs.readFileSync(path.join(root, '.github', 'ISSUE_TEMPLATE', 'bug-report.yml'), 'utf8');
  assert.match(config, /^blank_issues_enabled: false$/m);
  assert.match(bugForm, /Do not paste secrets, private URLs/);
  assert.match(bugForm, /This is not an unpatched security vulnerability/);
  assert.match(bugForm, /required: true/);
});