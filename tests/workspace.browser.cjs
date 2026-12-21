// Optional integration suite. See docs/verification/2026-12-19-maintainability.md.
const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { version } = require('../package.json');

let browser, server;
const standalone = process.argv.includes('--standalone')
  ? `dist-single/v${version}/PF2e-Crafting-v${version}.html`
  : undefined;
before(async () => {
  if (!standalone) {
    const { createServer } = await import('vite');
    server = await createServer({ server: { host: '127.0.0.1', port: 5188 } });
    await server.listen();
  }
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' });
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function workspace(t) {
  const page = await browser.newPage({ viewport: { width: 390, height: 850 }, locale: 'en-US' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  page.setDefaultTimeout(5000);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async text => { window.testCopy = text; } },
    });
  });
  if (standalone) {
    await page.context().setOffline(true);
    page.on('request', request => {
      if (/^https?:/.test(request.url())) errors.push(request.url());
    });
    await page.goto(require('node:url').pathToFileURL(standalone).href);
    assert.ok((await page.title()).endsWith(`v${version} (offline)`));
  } else {
    await page.goto(server.resolvedUrls.local[0]);
  }
  const item = page.locator('#item-name');
  await item.waitFor();
  return {
    page, item,
    name: page.getByPlaceholder('Bob the Barbarian'),
    level: page.getByRole('group', { name: 'Character', exact: true }).getByLabel('Level'),
    date: page.locator('#craft-start-date'),
    client: page.getByPlaceholder('Name', { exact: true }),
    transfer: page.getByLabel('Rune transfer destination'),
    roll: page.getByLabel('Crafting Roll Value'),
    summary: page.locator('.output-pre'),
    button: name => page.getByRole('button', { name, exact: true }),
    click: name => page.getByRole('button', { name, exact: true }).click(),
    copied: () => page.evaluate(() => window.testCopy),
  };
}

test('catalogue ranking, keyboard and pointer selection, upgrades and transfers', async t => {
  const { page, item, transfer } = await workspace(t);
  const matches = page.locator('.autocomplete-suggestions li');
  await item.fill('a');
  assert.equal(await matches.count(), 50);
  await item.fill('striking');
  assert.deepEqual((await matches.allTextContents()).slice(0, 3),
    ['Striking', 'Striking (Greater)', 'Striking (Major)']);
  await item.press('ArrowDown');
  await item.press('Enter');
  assert.equal(await item.inputValue(), 'Striking');
  await transfer.selectOption('item');
  await item.fill('Bastard Sword');
  await item.fill('Striking (Major)');
  assert.equal(await transfer.inputValue(), '');
  await item.press('Escape');
  await page.getByLabel(/Upgrade/).check();
  assert.equal(await transfer.isDisabled(), true);
  assert.match(await page.locator('.upgrade-price').innerText(), /30,000 gp/);
  await page.getByLabel('Version to upgrade from').selectOption('1');
  assert.match(await page.locator('.upgrade-price').innerText(), /31,000 gp/);
  await item.fill('Striking');
  await transfer.selectOption('runestone');
  await item.focus();
  await matches.getByText('Striking (Major)', { exact: true }).click();
  assert.equal(await transfer.inputValue(), '');
});

test('item customization, formula and ammunition packs', async t => {
  const { page, item, roll, summary, click } = await workspace(t);
  await item.fill('Bastard Sword');
  await item.press('Escape');
  await roll.fill('40');
  const cost = page.locator('input[step="0.01"]');
  await page.getByLabel(/Magic weapon/).check();
  assert.equal(await cost.inputValue(), '35');
  await page.getByLabel(/Magic enhancement/).selectOption('1');
  assert.equal(await cost.inputValue(), '100');
  await page.getByLabel(/Precious Mats/).check();
  assert.equal(await page.getByLabel(/Magic weapon/).isChecked(), false);
  await click('Generate Summary');
  assert.match(await summary.innerText(), /includes at least .* gp of silver/);
  await page.getByLabel('I own the formula').uncheck();
  assert.equal(await page.getByLabel('Setup', { exact: true }).inputValue(), '2');
  await page.getByLabel(/Buy formula/).check();
  assert.equal(await page.getByLabel('Setup', { exact: true }).inputValue(), '1');
  await page.getByLabel('I own the formula').check();
  await item.fill('Arrows');
  await page.getByLabel('Packs', { exact: true }).fill('2');
  await click('Generate Summary');
  assert.match(await summary.innerText(), /20 Arrows \(2 packs\)/);
});

test('crafting estimates, fee, natural roll, Assurance and invalid modifier', async t => {
  const { page, name, level, item, client, date, roll, summary, click, copied } = await workspace(t);
  await name.fill('Ada');
  await level.fill('4');
  await client.fill('Lee');
  await item.fill('Striking');
  await date.fill('2026-12-31');
  await page.getByLabel("Add'l Days").fill('1');
  await roll.fill('20');
  await page.getByLabel('Craft fee').check();
  assert.match(await page.locator('.minimum-cost-estimate').innerText(), /Current cost: 64.3 gp/);
  await click('Generate Summary');
  const expected = [
    '**Character:** Ada', '**Activity:** Crafting 1 x Striking for Lee', '**Days:** 12/31-01/01',
    '**Item Level:** 4 | **DC:** 19', '**Result:** Success (20)',
    '**Cost:** 64.3 gp (reduced by 0.7 gp)', '**Crafting fee:** 0.7 gp', '**Total charged:** 65 gp', '',
  ].join('\n');
  assert.equal(await summary.textContent(), expected);
  assert.equal(await copied(), expected);
  const mod = page.getByPlaceholder('-20% or -25+10');
  await mod.fill('10/0');
  await click('Generate Summary');
  await page.getByRole('alert').waitFor();
  assert.equal(await summary.textContent(), expected);
  await mod.fill('');
  const natural = page.getByLabel('Natural d20 roll');
  await natural.selectOption('20');
  await click('Generate Summary');
  assert.match(await summary.innerText(), /Critical Success \(20, Nat 20\)/);
  await page.getByLabel('Assurance').check();
  assert.equal(await natural.isDisabled(), true);
  assert.equal(await natural.inputValue(), '');
  assert.equal(await roll.inputValue(), '16');
  await click('Generate Summary');
  assert.match(await summary.innerText(), /Assurance Failure \(16\)/);
});

test('character and sheet templates survive reload and copy with custom columns', async t => {
  const { page, name, level, item, roll, click, copied, date } = await workspace(t);
  await name.fill('Ada');
  await level.fill('4');
  await page.getByLabel('Proficiency Rank').selectOption('master');
  await click('Save');
  await item.fill('Striking');
  await date.fill('2026-11-01');
  await roll.fill('20');
  await click('Generate Summary');
  await click('Sheet row');
  await click('Copy sheet row');
  const row = 'Crafting\t2026-11-01\tAda\t1 x Striking\tSuccess\t4\t\t19\tFALSE\t20\tNone';
  assert.equal(await copied(), row);
  await click('Edit columns');
  await click('Add blank column');
  const cost = page.locator('.sheet-layout-column').filter({ has: page.locator('input[value="Cost (after reduction)"]') });
  await cost.getByLabel('Show', { exact: true }).check();
  await cost.getByLabel('Negative').check();
  await click('New');
  await page.getByLabel('New template name').fill('Clients');
  await page.locator('.sheet-layout-actions').getByText('Save', { exact: true }).click();
  await click('Copy with headers');
  const custom = await copied();
  assert.equal(custom.split('\n')[1], row + '\t-65\t');
  assert.ok(custom.startsWith('Activity\tDate\tCharacter\t'));
  await page.reload();
  await click('Load');
  await click('Load character');
  assert.equal(await name.inputValue(), 'Ada');
  assert.equal(await level.inputValue(), '4');
  assert.equal(await page.getByLabel('Proficiency Rank').inputValue(), 'master');
  await item.fill('Striking');
  await date.fill('2026-11-01');
  await roll.fill('20');
  await click('Generate Summary');
  await click('Sheet row');
  assert.equal(await page.getByLabel(/Sheet template/).inputValue(), 'Clients');
  await click('Copy with headers');
  assert.equal(await copied(), custom);
});

test('character backup round trip and notice dismissal keep the clicked field focused', async t => {
  const { page, click, name, level, item } = await workspace(t);
  await name.fill('Cora');
  await level.fill('7');
  await click('Save');
  await page.getByText('Saved Cora.', { exact: true }).waitFor();
  await item.click();
  await page.getByText('Saved Cora.', { exact: true }).waitFor({ state: 'hidden' });
  assert.equal(await item.evaluate(input => input === document.activeElement), true);
  const downloadEvent = page.waitForEvent('download');
  await click('Export');
  const backup = await downloadEvent;
  assert.equal(backup.suggestedFilename(), 'pf2e-characters.json');
  await click('Delete');
  page.once('dialog', dialog => dialog.accept());
  await click('Delete character');
  await name.fill('Unsaved');
  await page.locator('.character-saves input[type=file]').setInputFiles(await backup.path());
  await page.getByText(/Imported 1 character/).waitFor();
  await click('Load');
  await click('Load character');
  assert.equal(await name.inputValue(), 'Cora');
  assert.equal(await level.inputValue(), '7');
});

test('sheet edits, import and export keep the generated snapshot and column order', async t => {
  const { page, item, click, copied, name, level, roll, date } = await workspace(t);
  await name.fill('Finn');
  await level.fill('4');
  await click('Save');
  await item.fill('Striking');
  await roll.fill('20');
  await date.fill('2026-03-01');
  await click('Generate Summary');
  await item.fill('Longsword');
  await click('Sheet row');
  await click('Edit columns');
  await page.getByLabel('Move Date up').click();
  await page.locator('.sheet-layout-name input').first().fill('When');
  const downloadEvent = page.waitForEvent('download');
  await click('Export layout');
  const file = await downloadEvent;
  assert.equal(file.suggestedFilename(), 'pf2e-sheet-layout.json');
  await click('Reset');
  await click('Copy with headers');
  assert.ok((await copied()).startsWith('Activity\tDate\t'));
  await page.locator('.sheet-layout-actions input[type=file]').setInputFiles(await file.path());
  await page.getByText(/Sheet layout imported/).waitFor();
  await click('Copy with headers');
  const [headers, row] = (await copied()).split('\n');
  assert.ok(headers.startsWith('When\tActivity\t'));
  assert.ok(row.startsWith('2026-03-01\tCrafting\tFinn\t1 x Striking\t'));
  assert.equal(await page.locator('.sheet-preview-value').first().innerText(), '2026-03-01');
  await click('New');
  await page.getByLabel('New template name').fill('Temporary');
  await page.locator('.sheet-layout-actions').getByText('Save', { exact: true }).click();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('.sheet-template-row').getByText('Delete', { exact: true }).click();
  assert.equal(await page.getByLabel(/Sheet template/).inputValue(), 'Default');
});

test('batch locks character, handles overlaps, restores edits and copies both formats', async t => {
  const { page, name, button, level, item, client, transfer, roll, click, date, copied } = await workspace(t);
  await name.fill('Ada');
  await level.fill('4');
  await click('Start batch');
  await client.fill('Lee');
  await date.fill('2026-12-31');
  await item.fill('Striking');
  await roll.fill('20');
  await click('Add to batch');
  assert.equal(await button('Load').isDisabled(), true);
  assert.equal(await name.isEditable(), false);
  assert.equal(await date.inputValue(), '2027-01-01');
  assert.equal(await client.inputValue(), 'Lee');
  await item.fill('Striking (Major)');
  await transfer.selectOption('runestone');
  await client.fill('Other');
  await click('Edit');
  assert.equal(await page.locator('.autocomplete-suggestions').count(), 0);
  await item.fill('Longsword');
  await page.reload();
  await click('Save order changes');
  assert.equal(await item.inputValue(), 'Striking (Major)');
  assert.equal(await transfer.inputValue(), 'runestone');
  assert.equal(await client.inputValue(), 'Other');
  await click('Edit');
  await item.fill('Arrows');
  await click('Cancel edit');
  assert.equal(await item.inputValue(), 'Striking (Major)');
  await date.fill('2026-12-31');
  await click('Add to batch');
  assert.equal(await page.locator('.batch-order').count(), 1);
  await click('Add anyway');
  await click('Copy Discord batch');
  assert.match(await copied(), /Longsword.*\n\n.*Striking \(Major\) to a runestone/s);
  await click('Sheet rows');
  await click('Copy sheet batch');
  const rows = (await copied()).split('\n');
  assert.equal(rows.length, 2);
  assert.ok(rows[1].startsWith('Transfer\t'));
  page.once('dialog', dialog => dialog.accept());
  await click('Clear batch');
  assert.equal(await button('Load').isEnabled(), true);
  assert.equal(await page.evaluate(() => localStorage.getItem('pf2e-crafting-batch-v1')), null);
});

test('overlap correction, removing an edit, and declining clear preserve the working draft', async t => {
  const { page, item, date, click } = await workspace(t);
  await click('Start batch');
  await date.fill('2026-12-19');
  await item.fill('Longsword');
  await item.press('Enter');
  assert.equal(await item.inputValue(), '');
  assert.equal(await page.locator('.autocomplete-suggestions').count(), 0);
  await item.fill('Bastard Sword');
  await date.fill('2026-12-19');
  await click('Add to batch');
  await click('Edit dates');
  assert.equal(await date.evaluate(input => input === document.activeElement), true);
  await date.fill('2026-12-20');
  await click('Add to batch');
  await item.fill('Arrows');
  const orders = page.locator('.batch-order');
  await orders.first().getByText('Edit', { exact: true }).click();
  page.once('dialog', dialog => dialog.accept());
  await orders.first().getByText('Remove', { exact: true }).click();
  assert.equal(await item.inputValue(), 'Arrows');
  page.once('dialog', dialog => dialog.dismiss());
  await click('Clear batch');
  await page.reload();
  assert.equal(await item.inputValue(), 'Arrows');
  assert.equal(await orders.count(), 1);
  assert.match(await orders.innerText(), /Bastard Sword/);
});

test('workspace keeps one form and the selected output across the 830px boundary', async t => {
  const { page, name, item, click } = await workspace(t);
  await name.fill('Ada');
  await item.fill('Longsword');
  await click('Generate Summary');
  await click('Sheet row');
  const original = await item.elementHandle();
  for (const width of [360, 829, 830, 860, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    for (const toggle of ['Show Instructions', 'Hide Instructions']) {
      await click(toggle);
      const layout = await page.evaluate(() => {
        const box = selector => document.querySelector(selector).getBoundingClientRect();
        return {
          header: box('.workspace-header').bottom, form: box('.crafting-entry-pane').top,
          output: box('.crafting-results-pane').top, overflow: document.documentElement.scrollWidth - innerWidth,
        };
      });
      assert.ok(layout.overflow <= 0, JSON.stringify({ width, layout }));
      if (width >= 830) {
        assert.equal(layout.form, layout.output);
        assert.equal(layout.form - layout.header, 4);
      } else assert.ok(layout.output > layout.form);
      assert.equal(await original.evaluate(node => node === document.querySelector('#item-name')), true);
      assert.equal(await item.inputValue(), 'Longsword');
      assert.equal(await page.locator('.sheet-preview').isVisible(), true);
    }
  }
});
