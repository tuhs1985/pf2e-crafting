const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const modules = {};
function load(name) {
  if (modules[name]) return modules[name];
  const source = fs.readFileSync(path.join(__dirname, '../src/utils', `${name}.ts`), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const context = { exports: {}, URL, require: specifier => load(specifier.replace('./', '')) };
  vm.runInNewContext(code, context);
  return modules[name] = context.exports;
}
const batch = load('batchOrders');
const layout = load('sheetLayout');
const input = {
  character: 'Kosta', characterLevel: 15, proficiency: 'legendary',
  clientName: 'Alice', itemName: 'Striking', itemLevel: 4, itemRarity: 'common',
  itemCategory: 'equipment', itemBulk: '0', itemCost: 65, quantity: 1,
  hasFormula: true, formulaOption: '', startDate: '2026-10-29',
  setupDays: 1, additionalDays: 2, useAssurance: false, naturalRoll: '',
  craftingDC: 19, dcAdjustment: 0, craftingRoll: 25,
};
const form = {
  character: 'Kosta', characterLevel: '15', proficiency: 'legendary', clientName: 'Alice', clientDiscordId: '',
  itemName: 'Striking', itemLevel: '4', itemRarity: 'common', itemCategory: 'equipment', itemBulk: '0', itemCost: '65',
  costModifier: '', useMaterial: false, useMagic: false, magicIndex: 0, useUpgrade: false, upgradeChoice: 0,
  runeTransfer: '', selectedMaterial: 'silver', selectedGrade: 'low', quantity: 1, hasFormula: true, formulaOption: '',
  startDate: '2026-10-29', additionalDays: '2', useAssurance: false, naturalRoll: '', craftingDC: '', dcAdjustment: '',
  craftingRoll: '25', discordRollLink: '', addCraftingFee: false, feeOverride: '',
};
const order = (id, changes = {}) => ({ id, input: { ...input, ...changes }, form: { ...form }, overlapAllowed: false });

test('reloading an edit keeps the unfinished next order separate from the edited form', () => {
  const beforeEdit = { ...form, itemName: 'Longsword', clientName: 'Bob', startDate: '2026-11-01' };
  const saved = { version: 1, orders: [order('a')], draft: form, editingId: 'a', beforeEdit };
  const restored = batch.parseBatch(JSON.stringify(saved));
  assert.equal(restored.draft.itemName, 'Striking');
  assert.equal(restored.beforeEdit.itemName, 'Longsword');
  assert.equal(restored.beforeEdit.clientName, 'Bob');
  assert.equal(restored.beforeEdit.startDate, '2026-11-01');
  assert.equal(batch.parseBatch(JSON.stringify({ ...saved, editingId: null })).beforeEdit, undefined);
  const damaged = batch.parseBatch(JSON.stringify({ ...saved, beforeEdit: { ...beforeEdit, quantity: 0 } }));
  assert.equal(damaged.orders.length, 1);
  assert.equal(damaged.beforeEdit, undefined);
});

test('inclusive date checks catch shared days and allow the following day', () => {
  const first = order('a');
  assert.equal(batch.orderEndDate(first.input), '2026-10-31');
  assert.equal(batch.orderConflicts(order('b', { startDate: '2026-10-31' }), [first]).length, 1);
  assert.equal(batch.orderConflicts(order('b', { startDate: '2026-11-01' }), [first]).length, 0);
  assert.equal(batch.orderConflicts(order('b', { startDate: '2026-10-29' }), [first]).length, 1);
  assert.equal(batch.orderConflicts(first, [first]).length, 0);
});

test('failures occupy setup days only, including natural-roll result changes', () => {
  for (const craftingRoll of [5, 15]) {
    const failed = order('a', { craftingRoll, setupDays: 2, additionalDays: 20 });
    assert.equal(batch.orderEndDate(failed.input), '2026-10-30');
    assert.equal(batch.orderConflicts(order('b', { startDate: '2026-10-31' }), [failed]).length, 0);
  }
  assert.equal(batch.orderEndDate(order('a', { craftingRoll: 19, naturalRoll: '1' }).input), '2026-10-29');
  assert.equal(batch.orderEndDate(order('a', { startDate: '2026-12-31' }).input), '2027-01-02');
});

test('the next draft starts after the latest actual completion, even for out-of-order entries', () => {
  const failed = order('failed', { startDate: '2026-12-30', setupDays: 2, additionalDays: 20, craftingRoll: 5 });
  const backdated = order('older', { startDate: '2026-11-01' });
  const undated = order('undated', { startDate: '' });
  assert.equal(batch.nextOrderDefaults([failed, backdated, undated], backdated.form).startDate, '2027-01-01');
  assert.equal(batch.nextOrderDefaults([undated], undated.form).startDate, '');
});

test('the next draft carries forward the accepted client name and Discord ID, including cleared values', () => {
  const recent = { ...form, clientName: 'Bob', clientDiscordId: '123456789' };
  const defaults = batch.nextOrderDefaults([order('older')], recent);
  assert.equal(defaults.clientName, 'Bob');
  assert.equal(defaults.clientDiscordId, '123456789');
  const cleared = batch.nextOrderDefaults([order('older')], { clientName: '', clientDiscordId: '' });
  assert.equal(cleared.clientName, '');
  assert.equal(cleared.clientDiscordId, '');
});

test('edits retain order position and immediately reveal new date conflicts', () => {
  const first = order('a');
  const second = order('b', { startDate: '2026-11-01', clientName: 'Bob' });
  const changed = { ...first, input: { ...first.input, additionalDays: 4 }, overlapAllowed: true };
  const orders = batch.replaceOrder([first, second], changed);
  assert.equal(orders[0].id, 'a');
  assert.equal(orders[1].input.clientName, 'Bob');
  assert.equal(batch.orderConflicts(changed, orders)[0].id, 'b');
  assert.equal(batch.orderConflicts(changed, orders.filter(o => o.id !== 'b')).length, 0);
});

test('Discord combines independent summaries; sheet copy applies one layout to all rows', () => {
  const orders = [order('a'), order('b', { itemName: 'Flaming', clientName: 'Bob', startDate: '2026-11-01' })];
  const text = batch.batchSummary(orders);
  assert.equal((text.match(/\*\*Character:\*\*/g) || []).length, 2);
  assert.ok(text.includes('for Alice'));
  assert.ok(text.includes('for Bob'));
  const columns = layout.defaultSheetLayout();
  const rows = batch.batchSheet(orders, columns).split('\n');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].split('\t')[10], 'Alice');
  assert.equal(rows[1].split('\t')[10], 'Bob');
  const withHeaders = batch.batchSheet(orders, columns, true).split('\n');
  assert.equal(withHeaders.length, 3);
  assert.ok(withHeaders[0].startsWith('Activity\t'));
  const custom = [{ id: 10, label: 'Customer', enabled: true }, { id: 'blank-1', label: '', enabled: true },
    { id: 12, label: 'Expense', enabled: true, negative: true }];
  assert.equal(batch.batchSheet(orders, custom).split('\n')[0], 'Alice\t\t-32.5');
});

test('saved batches retain draft edits, customization, overrides, and stable IDs', () => {
  const upgraded = order('a', { upgradeFrom: 'Striking', itemName: 'Striking (Greater)', itemCost: 1000 });
  upgraded.form.useUpgrade = true; upgraded.form.upgradeChoice = 1; upgraded.overlapAllowed = true;
  const session = { version: 1, orders: [upgraded], draft: { ...form, useMaterial: true, selectedMaterial: 'silver' }, editingId: 'a' };
  const restored = batch.parseBatch(JSON.stringify(session));
  assert.equal(restored.editingId, 'a');
  assert.equal(restored.orders[0].input.upgradeFrom, 'Striking');
  assert.equal(restored.orders[0].form.upgradeChoice, 1);
  assert.equal(restored.orders[0].overlapAllowed, true);
  assert.equal(restored.draft.selectedMaterial, 'silver');
  assert.equal(restored.draft.useMaterial, true);
  const extra = JSON.parse(JSON.stringify(session));
  extra.orders[0].input.unexpectedScript = 'alert(1)';
  extra.draft.unexpectedScript = 'alert(1)';
  const cleaned = batch.parseBatch(JSON.stringify(extra));
  assert.equal(cleaned.orders[0].input.unexpectedScript, undefined);
  assert.equal(cleaned.draft.unexpectedScript, undefined);
});

test('invalid or incompatible saved batches are rejected safely', () => {
  for (const data of [null, {}, { version: 2, orders: [], draft: form },
    { version: 1, orders: [order('a'), order('a')], draft: form },
    { version: 1, orders: [order('a', { startDate: '2026-02-30' })], draft: form },
    { version: 1, orders: [order('a', { additionalDays: -1 })], draft: form },
    { version: 1, orders: [order('a'), order('b', { character: 'Other' })], draft: form },
    { version: 1, orders: [], draft: { ...form, quantity: '<script>' } },
    { version: 1, orders: [order('a', { costModifier: 'alert(1)' })], draft: form },
  ]) assert.throws(() => batch.parseBatch(JSON.stringify(data)));
  assert.equal(batch.validDate('2028-02-29'), true);
  assert.equal(batch.validDate('2026-02-29'), false);
});

test('blank fields retain the single-order defaults and survive saving', () => {
  const empty = order('empty', { character: '', characterLevel: 0, itemName: '', itemLevel: 0,
    itemCost: 0, startDate: '', craftingDC: 0, craftingRoll: 0 });
  empty.form = { ...form, character: '', characterLevel: '', itemName: '', itemLevel: '',
    itemCost: '', startDate: '', craftingDC: '', craftingRoll: '' };
  const restored = batch.parseBatch(JSON.stringify({ version: 1, orders: [empty], draft: empty.form, editingId: null }));
  assert.equal(restored.orders[0].input.craftingRoll, 0);
  assert.equal(restored.orders[0].input.itemCost, 0);
  assert.equal(restored.orders[0].input.startDate, '');
  assert.equal(batch.orderConflicts(empty, [order('other', { startDate: '' })]).length, 0);
  assert.ok(batch.batchSummary(restored.orders).includes('(0)'));
});

const fixture = require('./output-fixture.json');
test('default batch text and headers match pre-Designer orders', () => {
  assert.equal(batch.batchSummary(fixture.orders), fixture.summary);
  assert.equal(batch.batchSheet(fixture.orders, layout.defaultSheetLayout(), true), fixture.sheet);
});

test('submitted fields are immutable and independent of pending edits', () => {
  const draft = { ...input, craftingFee: {overrideGp: 0} };
  const snapshot = batch.captureOrder(draft, 'Success');
  draft.itemName = 'Changed';
  draft.craftingFee.overrideGp = 10;
  assert.equal(snapshot.fields.item, 'Striking');
  assert.equal(snapshot.fields.fee, '0');
  assert.ok(Object.isFrozen(snapshot.fields));
  assert.throws(() => batch.captureOrder({...draft, costModifier:'-foo'}, 'Success'));
  assert.equal(snapshot.fields.item, 'Striking');
});

test('batch presentation reads only accepted orders', () => {
  const saved = order('a');
  saved.form.itemName = 'Unsaved';
  assert.equal(batch.batchSnapshots([saved,order('b',{itemName:'New'})]).map(o=>o.fields.item).join(','), 'Striking,New');
});

test('layout validation bounds references, identities and file versions', () => {
  const d = load('summaryLayout');
  const lines = d.defaultSummary();
  assert.equal(d.parseSummary(d.serializeSummary(lines)).length, lines.length);
  for (const bad of [[...lines,lines[0]],Array(41).fill(lines[0]),[{...lines[0],parts:[{field:"constructor",label:""}]}]]) {
    assert.throws(()=>d.validateSummary(bad));
  }
  assert.throws(()=>d.parseSummary(JSON.stringify({version:9,kind:'summary',lines})));
  const columns=layout.defaultSheetLayout();
  columns[0].fields=['item','status'];
  assert.equal(layout.parseSheetLayout(layout.serializeSheetLayout(columns))[0].fields.join(','),'item,status');
  columns[0].fields=['__proto__'];
  assert.throws(()=>layout.validateSheetLayout(columns));
});
test('summary rendering joins present fields, preserves zero, and protects mentions',()=>{
  const d=load('summaryLayout');
  const orders=batch.batchSnapshots(fixture.orders);
  assert.equal(orders.map(o=>d.renderSummary(o,d.defaultSummary()).trim()).join('\n\n'),fixture.summary);
  const line={...d.defaultSummary()[0],parts:['item','client','dc'].map(field=>({field,label:''})),separator:', '};
  const o=batch.captureOrder({...input,itemName:'@everyone',clientName:'',craftingDC:0});
  assert.equal(d.renderSummary(o,[line]).trim(),'@\u200beveryone, 0');
});
test('Designer separates client name, ID and intentional mention without changing Client',()=>{
  const summary=load('summaryLayout'), sheet=load('outputFields');
  const fields=['clientName','clientDiscordId','clientMention'];
  const line=summary.newLine(1,'Fields',...fields.map(field=>({field,label:''})));
  const columns=layout.defaultSheetLayout();
  fields.forEach((field,i)=>columns[i].fields=[field]);
  const id='695405739405082675';
  for (const [name,discord] of [['Morgan',id],['Morgan',''],['',id],['',''],['','123']]) {
    const order=batch.captureOrder({...input,clientName:' '+name+' ',clientDiscordId:discord});
    const expected=[name,discord,discord===id?'<@'+id+'>':''];
    assert.equal(summary.renderSummary(order,[line]).trim(),expected.filter(Boolean).join(' | '));
    const row=sheet.renderSheet(order,columns).split('\t');
    assert.equal(row.slice(0,3).join('|'),expected.join('|'));
    assert.equal(row[10],name || discord || 'None');
  }
  const spoof=batch.captureOrder({...input,clientName:'<@'+id+'>',clientDiscordId:''});
  assert.ok(!summary.renderSummary(spoof,[line]).includes('<@'+id+'>'));
});
test('Designer separates unit price, modifiers, purchases and actual losses',()=>{
  const transfer={...input,runeTransfer:'runestone',quantity:2,costModifier:'-20%',hasFormula:false,formulaOption:'buy'};
  const f=batch.captureOrder(transfer,'Critical Failure').fields;
  assert.deepEqual([f.baseCost,f.modifiedCost,f.orderCost,f.reduction,f.runestoneCost],['6.5','5.2','10.4','0','6']);
  assert.equal(Number(f.formulaCost),load('crafting').getFormulaCost(4));
  assert.deepEqual([f.materialsLost,f.materialsRecoverable,f.totalDays,f.extraSpent,f.daysToMinimum,f.minimumCost],
    ['0.52','4.68','1','0','','']);
  assert.deepEqual([f.formulaOwned,f.formulaOption,f.destination],['No','Purchase','Runestone']);
  const g=batch.captureOrder({...transfer,additionalDays:100},'Success').fields;
  assert.equal(g.reduction,'5.2');
  assert.equal(g.minimumCost,g.cost);
  assert.ok(Number(g.daysToMinimum)>0);
  assert.equal(g.materialsLost,'');
  const h=batch.captureOrder({...input,upgradeFrom:'Lesser',itemCost:50,costModifier:'-5'},'Failure').fields;
  assert.deepEqual([h.baseCost,h.modifiedCost,h.materialsLost,h.formulaCost,h.runestoneCost],['50','45','0','','']);
});

test('Designer components survive layout validation and preserve formatting',()=>{
  const d=load('summaryLayout'),sheet=load('outputFields');
  const order=batch.captureOrder({...input,itemCategory:'ammo',quantity:4,ammunitionPackSize:10,
    preciousMaterial:{name:'Silver',grade:'Low',minimumGpPerItem:2},naturalRoll:'20',itemRarity:'rare',
    dcAdjustment:-2,discordRollLink:'https://discord.com/channels/1/2/3'},'Success');
  const f=order.fields;
  assert.equal(Object.keys(f).length,61);
  assert.deepEqual([f.packSize,f.ammoTotal,f.grade,f.bulk,f.totalDays,f.extraSpent],['10','40','Low','0','3','2']);
  assert.deepEqual([f.baseDC,f.rarityAdjustment,f.dcAdjustment,f.natural,f.unlinkedResult],['19','5','-2','20','Success (25, Nat 20)']);
  assert.equal(f.activityOnly,f.fullActivity.split(' for Alice')[0]);
  assert.deepEqual([f.formulaOwned,f.formulaOption,f.destination],['Yes','','']);
  const line=d.newLine(1,'Fields',{field:'orderCost',label:''},{field:'dcAdjustment',label:''});
  assert.equal(d.renderSummary(order,[line]),'260 gp | -2\n');
  const cols=layout.defaultSheetLayout();
  cols[0].fields=['orderCost']; cols[0].negative=true;
  cols[1].fields=['dcAdjustment'];
  assert.equal(sheet.renderSheet(order,layout.validateSheetLayout(cols)).split('\t').slice(0,2).join(','),'-260,-2');
  const single=batch.captureOrder({...input,itemCategory:'ammo',ammunitionPackSize:1}).fields;
  assert.equal(single.packSize,'1');
  assert.equal(batch.captureOrder({...input,ammunitionPackSize:1}).fields.packSize,'');
});

test('combined sheet cells sanitize after joining and preserve numeric signs',()=>{
  const d=load('outputFields');
  const columns=layout.defaultSheetLayout();
  columns[0].fields=['item','client','status'];
  columns[0].separator=', ';
  columns[7].negative=true;
  const row=d.renderSheet(batch.captureOrder({...input,itemName:'=a\tb',clientName:''}),columns).split('\t');
  assert.equal(row[0],"'=a b, Success");
  assert.equal(row[7],'-19');
});

test('extended profiles round trip both selections, reject collisions and preserve legacy files',()=>{
  const p=load('characterProfiles'), d=load('summaryLayout');
  const base={name:'Kosta',level:10,proficiency:'master'};
  const lines=d.defaultSummary();
  const profile={...base,summaryTemplates:[{name:'Default',layout:lines},{name:'West',layout:lines.slice(0,1)}],
    activeSummaryTemplate:'West',sheetTemplates:[{name:'Default',layout:layout.defaultSheetLayout()}],activeSheetTemplate:'Default'};
  const file=p.serializeProfiles([profile]);
  assert.equal(JSON.parse(file).version,2);
  assert.equal(p.parseProfiles(file)[0].activeSummaryTemplate,'West');
  assert.equal(JSON.parse(p.serializeProfiles([base])).version,1);
  assert.throws(()=>p.validateProfile({...profile,activeSummaryTemplate:'missing'}));
  assert.throws(()=>p.validateProfile({...profile,summaryTemplates:[...profile.summaryTemplates,{name:'west',layout:lines}]}));
  assert.throws(()=>layout.parseSheetLayout(d.serializeSummary(lines)));
  assert.throws(()=>d.parseSummary(' '.repeat(100001)));
});

test('custom text cannot ping and supported mentions and Discord links stay intact',()=>{
  const d=load('summaryLayout');
  const discordRollLink='https://discord.com/channels/@me/123/456';
  const clientDiscordId='695405739405082675';
  const order=batch.captureOrder({...input,discordRollLink,clientDiscordId});
  const message=d.renderSummary(order,[...d.defaultSummary(),{...d.newLine(11,'Text'),text:'@everyone'}]);
  assert.ok(message.includes('for <@'+clientDiscordId+'>'));
  assert.ok(message.includes('[Success (25)]('+discordRollLink+')'));
  assert.ok(!message.includes('@everyone'));
  const heading={...d.newLine(13,'Heading'),when:'Failure',text:'Loss'};
  assert.equal(d.renderSummary(order,[heading]),'');
  assert.equal(d.renderSummary(batch.captureOrder(input,'Failure'),[heading]),'## Loss\n');
});
test('revision 3 preserves legacy files, optional decorations, literal safety and custom-only sheets',()=>{
  const d=load('summaryLayout'), out=load('outputFields'), profiles=load('characterProfiles');
  const parts=[{field:'clientName',label:''},{field:'clientMention',label:'',before:'(',after:')',separator:' '},
    {field:'text',label:'',literal:'@everyone',separator:' / '},{field:'dcAdjustment',label:'',separator:': '}];
  const lines=[{...d.defaultSummary()[0],caption:'Who',parts,display:'Quote',gap:true}];
  const cols=[{id:'custom-1',enabled:true,label:'Who',parts},{id:'blank-1',enabled:true,label:''}];
  const o=out.captureOrder(input,'Success');
  assert.equal(d.renderSummary(o,d.parseSummary(d.serializeSummary(lines))),'\n> **Who:** Alice / @\u200beveryone: 0\n');
  assert.equal(out.renderSheet(o,layout.parseSheetLayout(layout.serializeSheetLayout(cols))),'Alice / @everyone: 0\t');
  const empty=out.captureOrder({...input,clientName:''},'Success');
  assert.equal(out.renderSheet(empty,cols),"'@everyone: 0\t");
  const profile={name:'Test',level:1,proficiency:'trained',sheetLayout:cols,summaryTemplates:[{name:'Default',layout:lines}],activeSummaryTemplate:'Default'};
  assert.equal(profiles.parseProfiles(profiles.serializeProfiles([profile]))[0].sheetLayout[0].parts[2].literal,'@everyone');
  assert.throws(()=>layout.validateSheetLayout([{...cols[0],negative:true}]));
  assert.throws(()=>d.validateSummary([{...lines[0],parts:[{field:'text',label:'',literal:'bad\ntext'}]}]));
  assert.equal(d.renderSummary(o,d.parseSummary(JSON.stringify({version:2,kind:'summary',lines:d.defaultSummary()}))),d.renderSummary(o,d.defaultSummary()));
});


test('legacy custom backup keeps selections, conditional formatting, order, signs and missing-client fallback',()=>{
  const d=load('summaryLayout'), out=load('outputFields'), p=load('characterProfiles');
  const columns=layout.defaultSheetLayout();
  columns.unshift({id:'custom-1',label:'Joined',fields:['character','clientName','item'],separator:' + ',enabled:true});
  columns.push({id:'blank-1',label:'',enabled:true});
  columns[6].negative=true;
  const lines=[{...d.defaultSummary()[3],when:'Success',bold:true,italic:true,separator:' / '}];
  const old={name:'Ada',level:3,proficiency:'trained',activeSheetTemplate:'Ledger',activeSummaryTemplate:'Commission',
    sheetTemplates:[{name:'Default',layout:layout.defaultSheetLayout()},{name:'Ledger',layout:columns}],
    summaryTemplates:[{name:'Default',layout:d.defaultSummary()},{name:'Commission',layout:lines}]};
  const file=JSON.stringify({version:2,kind:'crafting-characters',characters:[old]});
  const [profile]=p.parseProfiles(p.serializeProfiles(p.parseProfiles(file)));
  assert.equal(profile.activeSheetTemplate,'Ledger');
  assert.equal(profile.activeSummaryTemplate,'Commission');
  const o=out.captureOrder({...input,clientName:''},'Success');
  assert.equal(d.renderSummary(o,profile.summaryTemplates[1].layout),'_****Item Level:** 4 / **DC:** 19**_\n');
  const row=out.renderSheet(o,profile.sheetTemplates[1].layout);
  assert.equal(row.split('\t')[0],'Kosta + Striking');
  assert.equal(row.split('\t')[6],'-4');
  assert.ok(row.endsWith('\tNone\t'));
  assert.equal(out.renderSheet(o,layout.parseSheetLayout(JSON.stringify({version:2,kind:'sheet',columns}))),row);
  assert.equal(out.renderSheet(o,layout.parseSheetLayout(JSON.stringify({version:1,columns:layout.defaultSheetLayout().slice(0,11)}))),out.renderSheet(o,layout.defaultSheetLayout()));
});
