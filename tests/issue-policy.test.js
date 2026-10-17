'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('bug intake is version-first, automatically labelled and retains required privacy acknowledgments', () => {
  const config = read('.github/ISSUE_TEMPLATE/config.yml');
  const bug = read('.github/ISSUE_TEMPLATE/bug-report.yml');
  assert.match(config, /^blank_issues_enabled: false$/m);
  assert.match(bug, /^labels: \["bug", "needs-triage"\]$/m);
  assert.match(bug, /label: WHORL version/);
  assert.doesNotMatch(bug, /Include both; a branch name alone|0\.6\.0;/);
  assert.match(bug, /Do not paste secrets, private URLs/);
  assert.match(bug, /This is not an unpatched security vulnerability/);
  const privacy = bug.split('id: privacy')[1];
  assert.ok(privacy);
  assert.equal((privacy.match(/required: true/g) || []).length, 2);
  assert.match(config, /docs\/troubleshooting\.md/);
  assert.match(config, /SECURITY\.md/);
});

test('bug, feature and help forms use known labels and required privacy/security checks', () => {
  for (const name of ['feature-request.yml', 'question.yml']) {
    assert.ok(fs.existsSync(path.join(root, '.github/ISSUE_TEMPLATE', name)), `missing intake form: ${name}`);
  }
  assert.ok(fs.existsSync(path.join(root, '.github/labels.json')), 'missing label definitions');
  const labels = JSON.parse(read('.github/labels.json'));
  const known = new Set(labels.map(label => label.name));
  for (const name of ['bug', 'enhancement', 'question', 'needs-triage', 'needs-info', 'confirmed', 'regression']) assert.ok(known.has(name), name);
  for (const [file, kind] of [['bug-report.yml', 'bug'], ['feature-request.yml', 'enhancement'], ['question.yml', 'question']]) {
    const form = read(`.github/ISSUE_TEMPLATE/${file}`);
    const assigned = JSON.parse(/^labels: (\[.*\])$/m.exec(form)[1]);
    assert.deepEqual(assigned, [kind, 'needs-triage']);
    for (const label of assigned) assert.ok(known.has(label));
    const ids = [...form.matchAll(/^    id: (.+)$/gm)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length);
    const privacy = form.split('id: privacy')[1];
    assert.ok(privacy);
    assert.equal((privacy.match(/required: true/g) || []).length, 2);
    assert.match(form, /SECURITY\.md/);
    assert.doesNotMatch(form, /^assignees:/m);
  }
  assert.match(read('.github/ISSUE_TEMPLATE/feature-request.yml'), /No AI, accounts or extra background services/);
});
