const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/utils/sheetLayout.ts'), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const context = { exports: {} };
vm.runInNewContext(code, context);
const { defaultSheetLayout, validateSheetLayout, parseSheetLayout, serializeSheetLayout,
  formatLayoutRow, formatLayoutWithHeaders } = context.exports;

test('column layout changes order, visibility, and header names without changing values', () => {
  const columns = defaultSheetLayout();
  columns[0].label = 'Task';
  columns[1].enabled = false;
  const moved = [columns[10], ...columns.slice(0, 10)];
  const row = Array.from({ length: 11 }, (_, index) => `value${index}`).join('\t');
  assert.equal(formatLayoutRow(row, moved), ['value10', 'value0', ...Array.from({ length: 8 }, (_, index) => `value${index + 2}`)].join('\t'));
  assert.equal(formatLayoutWithHeaders(row, moved).split('\n')[0].split('\t')[1], 'Task');
});

test('layout backup round trips and rejects missing, duplicate, or unsafe columns', () => {
  const original = defaultSheetLayout();
  const restored = parseSheetLayout(serializeSheetLayout(original));
  assert.equal(JSON.stringify(restored), JSON.stringify(original));
  assert.throws(() => validateSheetLayout(original.slice(1)));
  assert.throws(() => validateSheetLayout(original.map((column, index) => index === 1 ? { ...column, id: 0 } : column)));
  assert.throws(() => validateSheetLayout(original.map(column => ({ ...column, enabled: false }))));
  assert.throws(() => validateSheetLayout(original.map((column, index) => index === 0 ? { ...column, label: 'a\tb' } : column)));
  assert.throws(() => parseSheetLayout('<script>alert(1)</script>'));
});

test('eleven-column saved layouts gain the new roll link column hidden', () => {
  const legacy = defaultSheetLayout().slice(0, 11);
  legacy[0].label = 'Work';
  const migrated = validateSheetLayout(legacy);
  assert.equal(migrated.length, 15);
  assert.equal(migrated[0].label, 'Work');
  assert.equal(migrated[11].label, 'Discord roll link');
  assert.equal(migrated[11].enabled, false);
  assert.equal(migrated.slice(12).every(column => !column.enabled), true);
});

test('twelve-column layouts migrate and blank columns copy as empty cells', () => {
  const old = defaultSheetLayout().slice(0, 12);
  const migrated = validateSheetLayout(old);
  assert.equal(migrated.length, 15);
  const blank = { id: 'blank-1', label: '', enabled: true };
  const columns = validateSheetLayout([migrated[0], blank, ...migrated.slice(1)]);
  assert.equal(formatLayoutRow('Activity\tDate', columns).split('\t').slice(0, 3).join('|'), 'Activity||Date');
  assert.equal(formatLayoutWithHeaders('Activity\tDate', columns).split('\n')[0].split('\t')[1], '');
  assert.equal(JSON.stringify(parseSheetLayout(serializeSheetLayout(columns))), JSON.stringify(columns));
  assert.throws(() => validateSheetLayout([...columns, blank]));
});

test('negative option changes only selected numeric cells and survives backup', () => {
  const columns = defaultSheetLayout();
  columns[5].negative = true;  // level
  columns[7].negative = true;  // DC
  columns[12].negative = true; // cost
  columns[12].enabled = true;
  columns[13].negative = true; // fee, blank when no fee was added
  columns[13].enabled = true;
  const cells = Array.from({ length: 15 }, () => '');
  cells[5] = '19'; cells[7] = '41'; cells[12] = '29400';
  const copied = formatLayoutRow(cells.join('\t'), columns).split('\t');
  assert.equal(copied[5], '-19');
  assert.equal(copied[7], '-41');
  assert.equal(copied.at(-2), '-29400');
  assert.equal(copied.at(-1), '');
  assert.equal(JSON.stringify(parseSheetLayout(serializeSheetLayout(columns))), JSON.stringify(columns));
  assert.throws(() => validateSheetLayout(columns.map((column, index) =>
    index === 0 ? { ...column, negative: true } : column)));
});

test('formula-looking imported header text is escaped when copied', () => {
  const columns = defaultSheetLayout();
  columns[0].label = '=HYPERLINK("bad")';
  assert.equal(formatLayoutWithHeaders('one\ttwo', columns).split('\n')[0].split('\t')[0], '\'=HYPERLINK("bad")');
});

test('duplicated sheet columns retain independent IDs, values and signs',()=>{
  const layout=defaultSheetLayout();
  const extra={id:'custom-1',label:'Spent',enabled:true,fields:['cost'],negative:true,separator:', '};
  layout.push(extra);
  assert.equal(parseSheetLayout(serializeSheetLayout(layout)).at(-1).negative,true);
  assert.throws(()=>validateSheetLayout([...layout,extra]));
  assert.throws(()=>validateSheetLayout([...layout,{...extra,id:'custom-2',fields:undefined}]));
});
