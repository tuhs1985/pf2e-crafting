const { test } = require('node:test');
const assert = require('node:assert/strict');

test('half-version milestones and the 2.1.0 exception include notes and HTML', async () => {
  const { releasePlan } = await import('../scripts/release-plan.mjs');
  for (const version of ['2.1.0', '2.5.0', '3.0.0', '3.5.0', '10.0.0']) {
    const log = '# Log\r\n## Unreleased\r\nLater\r\n## ' + version + '\r\nReady\r\n## 2.0.0\r\nEarlier';
    const plan = releasePlan(version, log, 'v' + version);
    assert.equal(plan.notes, 'Ready\n');
    assert.equal(plan.htmlName, 'PF2e-Crafting-v' + version + '.html');
  }
});

test('intermediate versions can be previewed locally but cannot be released', async () => {
  const { releasePlan } = await import('../scripts/release-plan.mjs');
  for (const version of ['2.1.1', '2.2.0', '2.5.1', '2.10.0', '3.1.0', '3.0.1']) {
    const notes = '## ' + version + '\nReady';
    assert.throws(() => releasePlan(version, notes), /milestone/);
    assert.throws(() => releasePlan(version, notes, 'v' + version), /milestone/);
    assert.ok(releasePlan(version, '', '--single').htmlName);
  }
});

test('mismatched tags and missing or stale release notes block publication', async () => {
  const { releasePlan } = await import('../scripts/release-plan.mjs');
  assert.throws(() => releasePlan('2.1.0', '## 2.1.0\nReady', 'v2.1.1'), /tag/);
  for (const log of ['', '## 2.1.0\n\n## 2.0.0\nEarlier', '## 2.2.0\nLater\n## 2.1.0\nEarlier'])
    assert.throws(() => releasePlan('2.1.0', log), /notes/);
});
