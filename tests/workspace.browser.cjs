// Optional integration suite. See docs/verification/2026-12-19-maintainability.md.
const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { version } = require('../package.json');
const { fieldLabels } = require('../src/utils/sheetLayout.ts');

async function checkFieldGroups(dialog) {
  const picker=dialog.getByLabel('Field 1',{exact:true});
  assert.deepEqual(await picker.locator('optgroup').evaluateAll(groups=>groups.map(g=>g.label)),
    ['Character','Client','Activity','Item','Downtime','Roll','Financial']);
  const options=await picker.locator('optgroup option').evaluateAll(opts=>opts.map(o=>o.value));
  assert.deepEqual(options.sort(),Object.keys(fieldLabels).sort());
}

let browser, server;
const standalone = process.argv.includes('--standalone')
  ? process.argv[3] || `dist-single/v${version}/PF2e-Crafting-v${version}.html`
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

async function workspace(t, hasTouch = false) {
  const page = await browser.newPage({ hasTouch, viewport: { width: 390, height: 850 }, locale: 'en-US' });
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
  await transfer.focus();
  await transfer.selectOption('runestone');
  // Multiple earlier blurs may each queue a 100 ms close. A hidden list
  // alone only proves that the first callback ran. Drain all before refocus.
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 110)));
  await matches.first().waitFor({state:'hidden'});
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
  const cost = page.locator('.sheet-layout-column').filter({ hasText: 'Cost (after reduction)' });
  await cost.getByRole('checkbox').check();
  await click('Edit Cost (after reduction)');
  await page.getByLabel('Negative').check();
  await click('Apply');
  await click('Duplicate');
  await page.getByLabel('New template name').fill('Clients');
  await click('Save and use');
  assert.ok(await page.locator('#item-name').isVisible());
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
  await click('Edit Date');
  await page.locator('.sheet-layout-name input').first().fill('When');
  await click('Apply');
  await click('Files');
  const downloadEvent = page.waitForEvent('download');
  await click('Export layout');
  const file = await downloadEvent;
  assert.equal(file.suggestedFilename(), 'pf2e-sheet-layout.json');
  await click('Reset layout');
  assert.equal(await page.locator('.sheet-preview-label').first().innerText(),'Activity');
  await page.locator('.template-picker input[type=file]').setInputFiles(await file.path());
  await page.getByText(/Sheet layout imported/).waitFor();
  assert.equal(await page.locator('.sheet-preview-value').first().innerText(), '2026-03-12');
  await click('Duplicate');
  await page.getByLabel('New template name').fill('Temporary');
  await click('Save and use');
  assert.ok(await page.locator('#item-name').isVisible());
  await click('Copy with headers');
  const [headers, row] = (await copied()).split('\n');
  assert.ok(headers.startsWith('When\tActivity\t'));
  assert.ok(row.startsWith('2026-03-01\tCrafting\tFinn\t1 x Striking\t'));
  assert.equal(await page.locator('.sheet-preview-value').first().innerText(), '2026-03-01');
  await click('Edit columns');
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

test('Designer keeps both drafts and the submitted order across phone and wide layouts', async t=>{
  const {page,click,name,item,roll,copied,summary}=await workspace(t);
  await name.fill('Rin');
  await click('Save');
  await item.fill('Striking');
  await roll.fill('20');
  await click('Generate Summary');
  const original=await copied();
  await item.fill('Longsword');
  await click('Designer');
  await click('Edit line 1');
  await page.getByText('Formatting',{exact:true}).click();
  await page.getByLabel('Field label',{exact:true}).first().fill('Hero');
  await click('Apply');
  await click('Sheet');
  await click('Add blank column');
  for(const width of [320,390,829,830,1200]){
    await page.setViewportSize({width,height:700});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await page.locator('.sheet-layout-column').count(),16);
  }
  await click('Undo');
  await click('Summary');
  await click('Markdown');
  assert.match(await page.locator('.designer-preview pre').innerText(),/Hero:/);
  await click('Duplicate');
  await page.getByLabel('New template name').fill('West');
  await click('Save template');
  assert.equal(await page.getByText('In use: Default').isVisible(),true);
  await click('Save and use');
  assert.ok(await page.locator('#item-name').isVisible());
  assert.equal(await copied(),original);
  assert.match(await summary.innerText(),/Hero:.*Rin/);
  assert.match(await summary.innerText(),/Striking/);
  assert.equal(await item.inputValue(),'Longsword');
});

test('touch navigation, keyboard movement and guest templates preserve the form', async t=>{
  const {page,button,click,name,level,copied}=await workspace(t,true);
  await name.fill('Mira');
  await level.fill('5');
  await button('Designer').tap();
  await button('Move line 2 up').press('Enter');
  assert.equal(await page.locator(':focus').getAttribute('aria-label'),'Move line 1 down');
  await button('Jump to preview ↓').tap();
  assert.ok(await page.locator('.designer-preview:focus').count());
  await button('Back to editor ↑').tap();
  await click('Duplicate');
  await page.getByLabel('New template name').fill('Portable');
  await click('Save and use');
  await page.getByText(/Saved to Global in this browser/).waitFor();
  await page.reload();
  await button('Designer').tap();
  assert.equal(await page.getByLabel('Summary template',{exact:true}).inputValue(),'Portable');
  await click('Crafting');
  await name.fill('Mira');
  await level.fill('5');
  assert.equal(await copied(),undefined);
  await click('Save');
  await name.fill('June');
  await click('Save');
  await click('Designer');
  await click('Duplicate');
  await page.getByLabel('New template name').fill('Local');
  await click('Save and use');
  assert.ok(await page.locator('#item-name').isVisible());
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('pf2e-crafting.characters.v1')).characters);
  assert.deepEqual(saved.map(p=>p.activeSummaryTemplate),['Portable','Local']);
});

test('storage failure and declined replacement preserve the template draft',async t=>{
  const {page,click,name,level}=await workspace(t);
  await name.fill('Ben');
  await level.fill('5');
  await click('Save');
  await click('Designer');
  await click('Edit line 1');
  await page.getByText('Formatting',{exact:true}).click();
  const label=page.getByLabel('Field label',{exact:true}).first();
  await label.fill('Who');
  await click('Apply');
  page.once('dialog', d=>d.dismiss());
  await click('Save template');
  await page.getByRole('button',{name:'Who',exact:true}).waitFor();
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('Storage full')}});
  page.once('dialog', d=>d.accept());
  await click('Save and use');
  await page.getByText('Storage full').waitFor();
  await click('Edit line 1');
  await page.getByText('Formatting',{exact:true}).click();
  assert.equal(await label.inputValue(),'Who');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('pf2e-crafting.characters.v1')).characters[0].summaryTemplates),undefined);
});

test('combined sheet cells and custom Discord lines work on batches without losing edits',async t=>{
  const {page,click,name,item,roll,date,copied}=await workspace(t);
  await name.fill('Faye');
  await click('Start batch');
  await item.fill('Striking');
  await date.fill('2026-04-02');
  await roll.fill('22');
  await click('Add to batch');
  await item.fill('Longsword');
  await roll.fill('20');
  await click('Add to batch');
  await item.fill('Draft');
  await click('Designer');
  await click('Edit line 1');
  await page.getByText('Formatting',{exact:true}).click();
  await page.getByLabel('Field label',{exact:true}).first().fill('Crafter');
  await click('Apply');
  await click('Duplicate');
  await page.getByLabel('New template name').fill('Guild');
  await click('Save and use');
  await click('Designer');
  await click('Sheet');
  await click('Edit Activity');
  const first=page.getByRole('dialog');
  await checkFieldGroups(first);
  await click('+ Field');
  await first.getByLabel('Field 2').selectOption('item');
  await click('+ Field');
  await first.getByLabel('Field 3').selectOption('client');
  await click('Apply');
  await click('Duplicate');
  await page.getByLabel('New template name').fill('Client log');
  await click('Save and use');
  assert.ok(await page.locator('#item-name').isVisible());
  await click('Copy Discord batch');
  assert.equal((await copied()).split('**Crafter:** Faye').length,3);
  await click('Sheet rows');
  await click('Copy with headers');
  const rows=(await copied()).split('\n');
  assert.equal(rows.length,3);
  assert.equal(rows[1].split('\t')[0],'Crafting, Striking');
  assert.equal(rows[2].split('\t')[0],'Crafting, Longsword');
  assert.equal(await item.inputValue(),'Draft');
});

test('dialog cancel restores focus, save updates a draft, Use once bypasses storage',async t=>{
  const {page,click,name,item,summary}=await workspace(t);
  await name.fill('Test');
  await click('Save');
  await item.fill('Striking');
  await click('Generate Summary');
  const stored=()=>page.evaluate(()=>localStorage.getItem('pf2e-crafting.characters.v1'));
  const before=await stored();
  await page.setViewportSize({width:320,height:710});
  await click('Designer');
  await click('Edit line 1');
  await page.getByText('Formatting',{exact:true}).click();
  const modal=page.getByRole('dialog');
  const label=modal.getByLabel('Field label');
  await label.fill('Discard');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator(':focus').getAttribute('aria-label'),'Edit line 1');
  await click('Edit line 1');
  await page.getByText('Formatting',{exact:true}).click();
  assert.equal(await label.inputValue(),'Character');
  await label.fill('Name');
  await click('Apply');
  await click('Edit line 4');
  await click('Edit part 2');
  await page.getByText('Formatting',{exact:true}).click();
  assert.equal(await modal.getByLabel('Separator').inputValue(),'2');
  assert.ok(await modal.evaluate(d=>d.scrollWidth<=d.clientWidth));
  await click('Cancel');
  const add = page.getByRole('button',{name:'+ Add line',exact:true});
  assert.equal(await add.count(),1);
  const lines = page.locator('.design-list > .design-row');
  const count = await lines.count();
  await add.click();
  assert.equal(await modal.getByLabel('Field 1').inputValue(),'');
  await modal.getByLabel('Field 1').selectOption('item');
  await checkFieldGroups(modal);
  await click('+ Field');
  assert.ok(await modal.getByLabel('Field 2').locator('option[value=item]').isDisabled());
  await modal.getByLabel('Field 2').selectOption('client');
  await click('Cancel');
  assert.equal(await lines.count(),count);
  assert.ok(await add.evaluate(b=>b===document.activeElement));
  await add.click();
  await page.getByText("Line formatting",{exact:true}).click();
  const type = modal.getByLabel('Line type');
  for (const kind of ['Text','Divider','Blank','Fields','Heading']) await type.selectOption(kind);
  await modal.getByLabel('Heading',{exact:true}).fill('Project');
  await click('Apply');
  page.once('dialog',d=>d.dismiss());
  await click('Crafting');
  await click('Use once');
  assert.match(await summary.innerText(),/Name:.*Test/);
  assert.match(await summary.innerText(),/## Project/);
  assert.equal(await stored(),before);
});

test('grip reorder in both formats and nested fields commits once or cancels',async t=>{
  const {page,click}=await workspace(t,true);
  await page.setViewportSize({width:1120,height:950});
  await click('Designer');
  const drag=async(rows,from,to,escape=false)=>{
    const a=await rows.nth(from).locator('.drag-grip').boundingBox();
    const b=await rows.nth(to).boundingBox();
    await page.mouse.move(a.x+10,a.y+10);
    await page.mouse.down();
    await page.mouse.move(a.x+10,b.y+(to>from?b.height-5:5),{steps:6});
    assert.equal(await page.locator('.moving').count(),1);
    assert.equal(await page.locator('.insert-before,.insert-after').count(),1);
    if(escape) await page.keyboard.press('Escape');
    await page.mouse.up();
  };
  const rows=page.locator('.design-list > .design-row');
  for(const tab of ['Summary','Sheet']){
    await click(tab);
    const titles=rows.locator('.row-title');
    const before=await titles.allTextContents();
    await drag(rows,0,2,true);
    assert.deepEqual(await titles.allTextContents(),before);
    await drag(rows,2,0);
    assert.equal((await titles.allTextContents())[0],before[2]);
    await click('Undo');
    assert.deepEqual(await titles.allTextContents(),before);
    assert.ok(await page.getByRole('button',{name:'Undo'}).isDisabled());
  }
  await click('Duplicate Date');
  assert.equal(await rows.count(),16);
  await click('Undo');
  await click('Summary');
  await click('Edit line 4');
  const parts=page.locator('dialog .design-row');
  await drag(parts,0,1);
  assert.match(await parts.first().innerText(),/DC/);
  await click('Apply');
  assert.match(await rows.nth(3).innerText(),/DC \| Item Level/);
  await click('Undo');
  assert.match(await rows.nth(3).innerText(),/Item Level \| DC/);
});

test('Revision 3 starts empty, preserves labels, previews optional values and reloads both templates',async t=>{
  const {page,click,name,level}=await workspace(t,true);
  await name.fill('Morgan');
  await level.fill('7');
  await click('Save');
  await click('Designer');
  const modal=page.getByRole('dialog');
  const rows=page.locator('.design-list > .design-row');
  for(const tab of ['Summary','Sheet']){
    await click(tab);
    await click('New');
    assert.equal(await rows.count(),0);
    await page.getByLabel('New template name').fill('Commission');
    await click(tab==='Summary'?'+ Add line':'+ Add column');
    const first=modal.getByLabel('Field 1');
    const caption=modal.getByLabel(tab==='Summary'?'Line label':'Column header');
    await first.selectOption('client');
    assert.equal(await caption.inputValue(),'Client');
    await caption.fill('');
    await first.selectOption('clientName');
    assert.equal(await caption.inputValue(),'');
    await caption.fill('For');
    await click('+ Field');
    await modal.getByLabel('Field 2').selectOption('clientMention');
    await modal.getByText('Formatting',{exact:true}).click();
    await modal.getByLabel('Before',{exact:true}).fill('(');
    await modal.getByLabel('After',{exact:true}).fill(')');
    const sample=modal.locator('[aria-live]');
    assert.match(await sample.innerText(),/Morgan.*\(<@123456789012345678>\)/);
    await modal.getByLabel('Sample client').selectOption('Name only');
    assert.doesNotMatch(await sample.innerText(),/[()]/);
    await modal.getByLabel('Sample client').selectOption('Neither');
    assert.doesNotMatch(await sample.innerText(),/Morgan|[()]/);
    for(const width of [320,375,829,830,930]){
      await page.setViewportSize({width,height:700});
      assert.ok(await modal.evaluate(el=>[el,el.querySelector('.composer-body'),document.documentElement].every(n=>n.scrollWidth<=n.clientWidth+1)));
      assert.ok(await modal.getByText('Apply',{exact:true}).evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight));
    }
    await click('+ Text');
    await modal.getByLabel('Text',{exact:true}).pressSequentially('invoice');
    assert.match(await sample.innerText(),/invoice/);
    await click('Apply');
    assert.equal(await rows.count(),1);
    await click('Save template');
    await page.getByText('In use: Default').waitFor();
    await click('Save and use');
    await click('Designer');
  }
  await page.reload();
  await click('Load');
  await click('Load character');
  await click('Designer');
  for(const tab of ['Summary','Sheet']){
    await click(tab);
    assert.equal(await page.getByLabel(tab+' template',{exact:true}).first().inputValue(),'Commission');
    assert.equal(await rows.count(),1);
    await click(tab==='Summary'?'Edit line 1':'Edit For');
    assert.match(await modal.locator('[aria-live]').innerText(),/invoice/);
    await click('Cancel');
  }
});

test('saving a matching character after reload keeps their saved templates and selections',async t=>{
  const {page,name,level,click}=await workspace(t);
  await name.fill('Ada');
  await level.fill('4');
  await click('Save');
  for (const tab of ['Summary','Sheet']) {
    await click('Designer');
    await click(tab);
    await click('Duplicate');
    await page.getByLabel('New template name').fill('Commission '+tab);
    if(tab==='Sheet') await click('Add blank column');
    await click('Save and use');
  }
  const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pf2e-crafting.characters.v1')).characters[0]);
  const before=await stored();
  assert.equal(before.activeSheetTemplate,'Commission Sheet');
  assert.equal(before.activeSummaryTemplate,'Commission Summary');
  await page.reload();
  await name.fill('Ada');
  await level.fill('5');
  page.once('dialog',dialog=>dialog.accept());
  await click('Save');
  assert.deepEqual(await stored(),{...before,level:5});
  await click('Designer');
  await click('Sheet');
  assert.equal(await page.getByLabel('Sheet template',{exact:true}).inputValue(),'Commission Sheet');
});

test('Save template retains a Sheet duplicate after loading the same character without changing the active sheet',async t=>{
  const {page,name,level,click}=await workspace(t);
  await name.fill('Ada');
  await level.fill('4');
  await click('Save');
  await click('Designer');
  await click('Sheet');
  await click('Duplicate');
  await page.getByLabel('New template name').fill('Ledger');
  await click('Add blank column');
  await click('Save template');
  await page.getByText('Saved for Ada.').waitFor();
  await click('Crafting');
  await page.reload();
  await click('Load');
  await click('Load character');
  await click('Designer');
  await click('Sheet');
  const picker=page.getByLabel('Sheet template',{exact:true});
  assert.equal(await picker.inputValue(),'Default');
  await picker.selectOption('Ledger');
  assert.equal(await page.locator('.sheet-layout-column').count(),16);
});

test('guest Sheet duplicate survives reload separately from saved characters and Use once',async t=>{
  const {page,name,level,click}=await workspace(t);
  const picker=page.getByLabel('Sheet template',{exact:true});
  await click('Designer');
  await click('Sheet');
  await click('Duplicate');
  await page.getByLabel('New template name').fill('Guest ledger');
  await click('Add blank column');
  await click('Save template');
  await page.reload();
  await click('Designer');
  await click('Sheet');
  assert.deepEqual(await picker.locator('option').allTextContents(),['Default','Guest ledger']);
  assert.equal(await picker.inputValue(),'Default');
  await picker.selectOption('Guest ledger');
  assert.equal(await page.locator('.sheet-layout-column').count(),16);
  await click('Save and use');
  await page.reload();
  await click('Designer');
  await click('Sheet');
  assert.equal(await picker.inputValue(),'Guest ledger');
  await click('Add blank column');
  await click('Use once');
  assert.equal(await page.evaluate(()=>localStorage.getItem('pf2e-crafting.characters.v1')),null);
  await name.fill('Morgan');
  await level.fill('5');
  await click('Save');
  await click('Designer');
  await click('Sheet');
  await click('Add blank column');
  page.once('dialog',d=>d.accept());
  await click('Save and use');
  await page.reload();
  await click('Designer');
  await click('Sheet');
  assert.equal(await page.locator('.sheet-layout-column').count(),16);
  await click('Crafting');
  await click('Load');
  await click('Load character');
  await click('Designer');
  await click('Sheet');
  assert.equal(await page.locator('.sheet-layout-column').count(),17);
});

test('global and private libraries retain independent choices and drafts for both formats',async t=>{
  const {page,name,level,click,item,roll,date}=await workspace(t);
  const scope=page.getByLabel('Template library',{exact:true});
  const rows=page.locator('.design-list > .design-row');
  const stored=()=>page.evaluate(()=>JSON.stringify(localStorage));
  const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pf2e-crafting.characters.v1')).characters[0]);
  await name.fill('Ada');
  await level.fill('5');
  await click('Save');
  await item.fill('Striking');
  await date.fill('2026-11-01');
  await roll.fill('20');
  await click('Generate Summary');
  const original=await profile();
  for(const tab of ['Sheet','Summary']){
    const picker=page.getByLabel(tab+' template',{exact:true}).first();
    const add=tab==='Sheet'?'Add blank column':'Duplicate line 1';
    await click('Designer');
    await click(tab);
    assert.equal(await scope.inputValue(),'character');
    const count=await rows.count();
    await click(add);
    await scope.selectOption('global');
    assert.equal(await rows.count(),count);
    await click('Duplicate');
    await page.getByLabel('New template name').fill('Shared');
    await click(add);
    await scope.selectOption('character');
    assert.equal(await rows.count(),count+1);
    await click('Undo');
    await scope.selectOption('global');
    assert.equal(await rows.count(),count+1);
    await click('Save and use');
    assert.deepEqual(await profile(),original);
    await click(tab==='Sheet'?'Sheet row':'Summary');
    assert.match(await page.locator('.output-section select option:checked').innerText(),/Global.*Shared/);
    await click('Load');
    await click('Load character');
    await click('Designer');
    await click(tab);
    assert.equal(await picker.inputValue(),'Default');
    await scope.selectOption('global');
    assert.equal(await picker.inputValue(),'Shared');
    const before=await stored();
    await click('Copy to character');
    assert.equal(await scope.inputValue(),'character');
    assert.equal(await stored(),before);
    await page.getByLabel('New template name').fill('Shared');
    await click('Save and use');
    await click('Designer');
    await click(tab);
    await scope.selectOption('global');
    await click('Copy to character');
    assert.notEqual(await page.getByLabel('New template name').inputValue(),'Shared');
    await click('Cancel');
    await scope.selectOption('global');
    page.once('dialog',d=>d.accept());
    await click('Delete');
    const after=await stored();
    await click('Use once');
    assert.equal(await stored(),after);
    await click('Load');
    await click('Load character');
    await click('Designer');
    await click(tab);
    assert.equal(await picker.inputValue(),'Shared');
    assert.equal(await rows.count(),count+1);
    await click('Crafting');
    Object.assign(original,await profile());
  }
});

test('2.5.1 browser storage and legacy character layouts open unchanged at every library width',async t=>{
  const {page,click,name,level}=await workspace(t);
  const old=Array.from({length:11},(_,id)=>({id,label:'Legacy '+id,enabled:true}));
  const fixture={
    'pf2e-crafting.guest.sheet.v1':JSON.stringify({active:'Old guest',templates:[
      {name:'Default',layout:old},{name:'Old guest',layout:[{id:'custom-1',label:'Date',enabled:true,parts:[{field:'date',label:''}]}]}]}),
    'pf2e-crafting.characters.v1':JSON.stringify({version:1,characters:[{name:'Ada',level:4,proficiency:'trained',sheetLayout:old}]}),
  };
  await page.evaluate(data=>{for(const [key,value] of Object.entries(data)) localStorage.setItem(key,value)},fixture);
  await page.reload();
  await click('Load');
  await click('Load character');
  await click('Designer');
  await click('Sheet');
  assert.equal(await page.locator('.sheet-layout-column .row-title').first().innerText(),'Legacy 0');
  const scope=page.getByLabel('Template library');
  await scope.selectOption('global');
  assert.equal(await page.getByLabel('Sheet template',{exact:true}).inputValue(),'Old guest');
  for(const width of [320,375,829,830,930]){
    await page.setViewportSize({width,height:700});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.ok(await page.locator('.library-tools').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  }
  await click('Use once');
  assert.deepEqual(await page.evaluate(()=>({...localStorage})),fixture);
  await name.fill('New character');
  await level.fill('5');
  await click('Save');
  await click('Designer');
  await click('Sheet');
  assert.equal(await scope.inputValue(),'character');
  assert.equal(await page.getByLabel('Sheet template',{exact:true}).inputValue(),'Old guest');
  assert.equal(await page.locator('.sheet-layout-column').count(),1);
});

test('full or damaged libraries and conflicting saves protect data and still allow temporary use',async t=>{
  const {page,click}=await workspace(t);
  await page.evaluate(()=>{
    const templates=Array.from({length:10},(_,i)=>({name:i?'Layout '+i:'Default',layout:[{id:'blank-1',label:'',enabled:true}]}));
    localStorage.setItem('pf2e-crafting.characters.v1',JSON.stringify({version:3,kind:'crafting-characters',
      characters:[{name:'Ada',level:4,proficiency:'trained',sheetTemplates:templates,activeSheetTemplate:'Default'}]}));
    localStorage.setItem('pf2e-crafting.guest.summary.v1','broken');
  });
  await page.reload();
  await click('Load');
  await click('Load character');
  await click('Designer');
  await page.getByLabel('Template library').selectOption('global');
  await page.getByText(/could not be read/).waitFor();
  await click('Save template');
  assert.equal(await page.evaluate(()=>localStorage.getItem('pf2e-crafting.guest.summary.v1')),'broken');
  await click('Sheet');
  assert.ok(await page.getByRole('button',{name:'Copy to character'}).isDisabled());
  await click('Duplicate');
  await page.getByLabel('New template name').fill('Unwritten');
  await page.evaluate(()=>localStorage.setItem('pf2e-crafting.guest.sheet.v1',JSON.stringify({active:'Default',
    templates:[{name:'Default',layout:[{id:'blank-1',enabled:true,label:''}]}]})));
  const before=await page.evaluate(()=>({...localStorage}));
  await click('Save and use');
  await page.getByText(/changed in another tab/).waitFor();
  assert.equal(await page.getByLabel('New template name').inputValue(),'Unwritten');
  await click('Use once');
  assert.deepEqual(await page.evaluate(()=>({...localStorage})),before);
});
