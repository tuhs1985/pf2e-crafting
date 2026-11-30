const { test } = require('node:test');
const assert = require('node:assert/strict');
const { stableRelease } = require('../scripts/pf2e.cjs');
const { runUpdate, compareData } = require('../scripts/pf2e.cjs');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const files = ['src/data/items.db.json', 'src/data/materials.db.json', 'data/materials.source.json', 'data/pf2e-version.json'];
function database() {
  return { v: 5, n: ['Striking', 'Striking (Greater)'], r: ['common'], c: ['equipment'],
    b: ['0'], p: [65, 1065], i: [[0,0,0,0,0,4], [0,0,0,1,0,12]],
    m: [['equipment',0,null,null,1,null,0,1], ['equipment',0,null,null,1,null,0,1]], u: [[], [0]] };
}
function fixture(t, settings = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pf2e-update-test-'));
  t.after(() => {
    assert.equal(path.dirname(root), path.resolve(os.tmpdir()));
    assert.ok(path.basename(root).startsWith('pf2e-update-test-'));
    fs.rmSync(root, { recursive: true, force: true });
  });
  const write = (file, value) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), JSON.stringify(value));
  };
  write(files[0], database());
  write(files[1], { source: { revision: 'old' }, items: [{kind:'weapon',material:'silver',grade:'low',basePriceGp:40}] });
  write(files[2], { tables: { weapon: {} } });
  write(files[3], { release: 'pf2e-8.5.0', revision: 'old' });
  write('upstream/pf2e/.git', 'fixture');
  fs.mkdirSync(path.join(root, 'tests'));
  fs.writeFileSync(path.join(root, 'tests/fixture.test.cjs'), '');
  const originals = files.map(file => fs.readFileSync(path.join(root, file)));
  const commands = [], logs = [];
  let head = settings.head || 'old';
  const git = (args, cwd = root) => {
    commands.push(['git', cwd, ...args]);
    const isUpstream = cwd === path.join(root, 'upstream/pf2e');
    if (args[0] === 'status') return isUpstream ? (settings.upstreamDirty || '') : (settings.dirty || '');
    if (args[0] === 'rev-parse') return head;
    if (args[0] === 'describe') return head === 'old' ? 'pf2e-8.5.0' : 'pf2e-8.6.0';
    if (args[0] === 'checkout') {
      if (args[2] === 'old' && settings.recoveryFailure) throw Error('Git restore denied');
      head = args[2] === 'old' ? 'old' : 'new';
    }
    return '';
  };
  const run = args => {
    commands.push(['node', ...args]);
    if (args[0] === 'build-items-db.cjs') {
      const data = database(); data.p[1] = 1100; write(files[0], data);
      if (settings.fail === 'items') throw Error('Item generation failed');
    }
    if (args[0] === 'build-materials-db.cjs') {
      write(files[1], { source:{revision:'new'}, items:[{kind:'weapon',material:'silver',grade:'low',basePriceGp:44}] });
      write(files[2], { tables:{weapon:{new:true}} });
      if (settings.fail === 'materials') throw Error('Material generation failed');
    }
    if (args[0] === '--test' && settings.fail === 'tests') throw Error('Tests failed');
    if (args[1] === 'build' && settings.fail === 'build') throw Error('Build failed');
  };
  const fetch = async () => {
    if (settings.networkFailure) throw Error('Network unavailable');
    return {ok:true, json:async()=>[{tag_name:settings.latest || 'pf2e-8.6.0'}]};
  };
  const options = { root, git, run, fetch, log: value => logs.push(value) };
  return { root, options, commands, logs, originals, write, read:file=>JSON.parse(fs.readFileSync(path.join(root,file))), head:()=>head };
}
test('stable release selection excludes Starfinder, modules, drafts, and prereleases', () => {
  const releases = ['sf2e-99.0.0', 'pf2e-anachronism-99.0.0', 'pf2e-8.9.0', 'pf2e-8.10.0', '7.9.0', 'v7.8.0'].map(tag_name=>({tag_name}));
  releases.push({tag_name:'pf2e-9.0.0',prerelease:true},{tag_name:'pf2e-10.0.0',draft:true},{tag_name:'pf2e-11.0.0-beta.1'});
  assert.equal(stableRelease(releases).tag_name, 'pf2e-8.10.0');
  assert.equal(stableRelease([{tag_name:'sf2e-1.0.0'}]), undefined);
});

test('check is read-only and needs neither Git nor an initialized upstream checkout', async t => {
  const f = fixture(t);
  f.options.git = () => { throw Error('Check must not call Git'); };
  const result = await runUpdate('check', f.options);
  assert.equal(result.available, 'pf2e-8.6.0');
  assert.equal(result.current, false);
  assert.equal(fs.existsSync(path.join(f.root, '.pf2e-update-state.json')), false);
  files.forEach((file,i)=>assert.deepEqual(fs.readFileSync(path.join(f.root,file)), f.originals[i]));
});

test('network failure leaves the checkout, generated files and deployment state untouched', async t => {
  const f = fixture(t, {networkFailure:true});
  await assert.rejects(runUpdate('update',f.options), /Network unavailable/);
  assert.equal(f.head(), 'old');
  assert.equal(fs.existsSync(path.join(f.root,'.pf2e-update-state.json')), false);
});

test('already-current update performs no generation, validation or state writes', async t => {
  const f = fixture(t, {latest:'pf2e-8.5.0'});
  assert.equal((await runUpdate('update',f.options)).current, true);
  assert.equal(f.commands.some(command=>command[0]==='node'), false);
  assert.equal(fs.existsSync(path.join(f.root,'.pf2e-update-state.json')), false);
});

for (const mode of ['update','import']) test(`${mode} protects generated local edits before mutation`, async t => {
  const f = fixture(t, {dirty:' M src/data/items.db.json'});
  await assert.rejects(runUpdate(mode,f.options), /local edits.*items.db.json/is);
  assert.equal(f.commands.some(command=>command.includes('checkout') || command[0]==='node'), false);
});

test('dirty upstream and a provenance/checkout mismatch cannot be overwritten', async t => {
  const dirty = fixture(t, {upstreamDirty:'?? custom.json'});
  await assert.rejects(runUpdate('update',dirty.options), /upstream.*local edits/i);
  const mismatch = fixture(t, {head:'different'});
  await assert.rejects(runUpdate('update',mismatch.options), /revision.*match/i);
});

test('successful update allows unrelated edits, validates once and persists report', async t => {
  const f = fixture(t);
  f.write('user-notes.md', 'preserve me');
  const report = await runUpdate('update', f.options);
  assert.equal(report.status, 'passed');
  assert.equal(report.from.release, 'pf2e-8.5.0');
  assert.equal(report.to.release, 'pf2e-8.6.0');
  assert.deepEqual(report.items.changed.map(row=>row.name), ['Striking (Greater)']);
  assert.equal(report.materials.changed.length, 1);
  assert.equal(report.verification.tests, 'passed');
  assert.equal(report.verification.build, 'passed');
  assert.equal(f.commands.filter(command=>command[1]==='--test').length,1);
  assert.equal(f.commands.filter(command=>command[2]==='build').length,1);
  assert.equal(f.read('.pf2e-update-state.json').status,'passed');
  assert.deepEqual(f.read('.pf2e-update-report.json'),report);
  assert.equal(f.read('user-notes.md'),'preserve me');
  await runUpdate('verify', f.options);
});

test('comparison catches upgrades and quantities but ignores lookup and upgrade index renumbering', () => {
  const before = database(), after = database();
  after.u[1] = [];
  after.m[0][4] = 10;
  const diff = compareData(before,after,{items:[]},{items:[]});
  assert.deepEqual(diff.items.changed.map(row=>row.name),['Striking','Striking (Greater)']);
  assert.ok(diff.items.changed[0].fields.includes('quantity'));
  assert.ok(diff.items.changed[1].fields.includes('upgrades'));
  const reordered = database();
  reordered.n.reverse(); reordered.i.reverse(); reordered.m.reverse(); reordered.u = [[1],[]];
  reordered.p.reverse(); reordered.i.forEach(row=>{row[3]=1-row[3];});
  assert.equal(compareData(before,reordered,{items:[]},{items:[]}).items.changed.length,0);
});

test('comparison includes additions, removals and material changes without provenance-only noise', () => {
  const before=database(), after=database();
  after.n[0]='New rune'; after.u[1]=[];
  const diff=compareData(before,after,{source:{revision:'old'},items:[]},{source:{revision:'new'},items:[]});
  assert.deepEqual(diff.items.added,['New rune']);
  assert.deepEqual(diff.items.removed,['Striking']);
  assert.deepEqual(diff.materials,{added:[],removed:[],changed:[]});
});

for (const fail of ['items','materials','tests','build']) test(`${fail} failure restores all source files and blocks deployment`, async t => {
  const f=fixture(t,{fail});
  await assert.rejects(runUpdate('update',f.options), /failed.*restored/is);
  assert.equal(f.head(),'old');
  files.forEach((file,i)=>assert.deepEqual(fs.readFileSync(path.join(f.root,file)),f.originals[i]));
  assert.equal(f.read('.pf2e-update-state.json').status,'failed');
  await assert.rejects(runUpdate('verify',f.options), /Do not deploy/);
});

test('Git restoration failure does not prevent data restoration and is reported', async t => {
  const f=fixture(t,{fail:'tests',recoveryFailure:true});
  await assert.rejects(runUpdate('update',f.options), /Git restore denied/);
  files.forEach((file,i)=>assert.deepEqual(fs.readFileSync(path.join(f.root,file)),f.originals[i]));
  assert.equal(f.read('.pf2e-update-state.json').status,'failed');
});

test('running or malformed state blocks deployment; successful import clears failed state', async t => {
  const f=fixture(t);
  f.write('.pf2e-update-state.json',{status:'running'});
  await assert.rejects(runUpdate('verify',f.options),/Do not deploy/);
  fs.writeFileSync(path.join(f.root,'.pf2e-update-state.json'),'{');
  await assert.rejects(runUpdate('verify',f.options),/Do not deploy/);
  f.write('.pf2e-update-state.json',{status:'failed'});
  await runUpdate('import',f.options);
  await runUpdate('verify',f.options);
});

test('one blocked source restoration does not skip other files or upstream recovery', async t => {
  const f=fixture(t);
  const originalRun=f.options.run;
  f.options.run=args=>{
    originalRun(args);
    if(args[0]==='--test') {
      const target=path.join(f.root,files[0]);
      fs.unlinkSync(target);
      fs.mkdirSync(target);
      throw Error('Fixture blocked first source path');
    }
  };
  await assert.rejects(runUpdate('update',f.options),/Recovery incomplete.*items.db.json/s);
  assert.equal(f.head(),'old');
  files.slice(1).forEach((file,i)=>assert.deepEqual(fs.readFileSync(path.join(f.root,file)),f.originals[i+1]));
  assert.ok(f.read('.pf2e-update-state.json').recoveryErrors.some(value=>value.includes(files[0])));
});

test('deployment guard exits nonzero at the real CLI boundary for an interrupted update', t => {
  const f=fixture(t);
  fs.mkdirSync(path.join(f.root,'scripts'));
  fs.copyFileSync(path.join(__dirname,'../scripts/pf2e.cjs'),path.join(f.root,'scripts/pf2e.cjs'));
  f.write('.pf2e-update-state.json',{status:'running'});
  assert.throws(()=>execFileSync(process.execPath,[path.join(f.root,'scripts/pf2e.cjs'),'verify'],{stdio:'pipe'}),
    error=>error.status===1 && error.stderr.toString().includes('Do not deploy'));
});

test('release lookup scans beyond unrelated releases and handles GitHub errors without mutations', async t => {
  const f=fixture(t);
  let requests=0;
  f.options.fetch=async()=>({ok:true,json:async()=>++requests===1
    ? Array.from({length:100},()=>({tag_name:'sf2e-99.0.0'}))
    : [{tag_name:'pf2e-8.6.0'}]});
  assert.equal((await runUpdate('check',f.options)).available,'pf2e-8.6.0');
  assert.equal(requests,2);
  f.options.fetch=async()=>({ok:false,status:403});
  await assert.rejects(runUpdate('update',f.options),/GitHub release lookup failed \(403\)/);
  assert.equal(f.commands.length,0);
});

test('older available releases never downgrade the imported version', async t => {
  const f=fixture(t,{latest:'pf2e-8.4.0'});
  await assert.rejects(runUpdate('update',f.options),/refusing a downgrade/);
  assert.equal(f.commands.length,0);
});
