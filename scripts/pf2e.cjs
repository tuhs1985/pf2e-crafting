const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const projectRoot = path.join(__dirname, '..');
const outputs = ['src/data/items.db.json', 'src/data/materials.db.json', 'data/materials.source.json', 'data/pf2e-version.json'];
const stateFile = '.pf2e-update-state.json';
const reportFile = '.pf2e-update-report.json';
const sparse = ['packs/pf2e/equipment', 'src/module/item/physical'];
function stableRelease(releases) {
  return releases.filter(r => !r.draft && !r.prerelease && /^(?:pf2e-|v)?\d+\.\d+\.\d+$/.test(r.tag_name))
    .sort((a, b) => {
      const av = a.tag_name.replace(/^(pf2e-|v)/, '').split('.').map(Number);
      const bv = b.tag_name.replace(/^(pf2e-|v)/, '').split('.').map(Number);
      return bv[0]-av[0] || bv[1]-av[1] || bv[2]-av[2];
    })[0];
}
async function latestRelease(fetchRelease = fetch) {
  // Scan recent release pages: the repository also publishes SF2e and modules.
  const releases = [];
  for (let page = 1; page <= 10; page++) {
    const response = await fetchRelease(`https://api.github.com/repos/foundryvtt/pf2e/releases?per_page=100&page=${page}`,
      { headers: { 'User-Agent': 'pf2e-crafting-updater' }, signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`GitHub release lookup failed (${response.status}); retry later.`);
    const batch = await response.json();
    releases.push(...batch);
    if (batch.length < 100) break;
  }
  const release = stableRelease(releases);
  if (!release) throw new Error('No stable PF2e system release found.');
  return release;
}
// Canonical values avoid false changes from lookup indexes and object key order.
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  return value;
}
const same = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
function itemRows(db) {
  return new Map(db.n.map((name, index) => {
    const row = db.i[index], meta = db.m?.[index] || [];
    return [name, { rarity: db.r[row[0]], category: db.c[row[1]], bulk: db.b[row[2]],
      price: db.p[row[3]], consumable: row[4], level: row[5], metadata: meta,
      quantity: meta[4] ?? 1, upgrades: (db.u?.[index] || []).map(i => db.n[i]).sort() }];
  }));
}
function diffRows(before, after) {
  const added = [], removed = [], changed = [];
  for (const [name, value] of after) {
    if (!before.has(name)) added.push(name);
    else {
      const fields = Object.keys(value).filter(field => !same(before.get(name)[field], value[field]));
      if (fields.length) changed.push({ name, fields, before: before.get(name), after: value });
    }
  }
  for (const name of before.keys()) if (!after.has(name)) removed.push(name);
  return { added, removed, changed };
}
function compareData(before, after, oldMaterials, newMaterials) {
  const materialRows = db => new Map(db.items.map(row => [`${row.kind}/${row.material}/${row.grade}`, row]));
  return { items: diffRows(itemRows(before), itemRows(after)),
    materials: diffRows(materialRows(oldMaterials), materialRows(newMaterials)) };
}

async function runUpdate(mode, options = {}) {
  const root = options.root || projectRoot;
  const upstream = path.join(root, 'upstream', 'pf2e');
  const log = options.log || console.log;
  const git = options.git || ((args, cwd = root) => execFileSync('git', args,
    { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim());
  const run = options.run || (args => execFileSync(process.execPath, args, { cwd: root, stdio: 'inherit' }));
  const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
  const write = (file, value) => fs.writeFileSync(path.join(root, file), JSON.stringify(value, null, 2) + '\n');
  const verify = () => {
    if (!fs.existsSync(path.join(root, stateFile))) return;
    let state;
    try { state = read(stateFile); } catch { throw Error('Do not deploy: update state is unreadable. Review recovery and run a successful import/update.'); }
    if (state.status !== 'passed') throw Error(`Do not deploy: PF2e update is ${state.status || 'unknown'}. Review recovery and run a successful import/update.`);
  };
  if (!['check', 'setup', 'update', 'import', 'verify'].includes(mode)) throw Error('Use check, setup, update, import, or verify.');
  if (mode === 'verify') { verify(); return; }
  const imported = read('data/pf2e-version.json');
  let release;
  if (mode === 'check' || mode === 'update') {
    release = await latestRelease(options.fetch);
    log(`Imported: ${imported.release}; newest stable PF2e: ${release.tag_name}.`);
    if (mode === 'check') {
      const result = { imported, available: release.tag_name, current: imported.release === release.tag_name };
      log(result.current ? 'Up to date.' : 'Update available. Run npm run update:pf2e to prepare it.');
      return result;
    }
    // Never downgrade if the release API is incomplete or the local pin is newer.
    if (stableRelease([{ tag_name: imported.release }, release]).tag_name !== release.tag_name) {
      throw Error('Imported release is newer than the available stable release; refusing a downgrade.');
    }
  }
  const initialized = fs.existsSync(path.join(upstream, '.git'));
  if (initialized && git(['status', '--porcelain', '--untracked-files=all'], upstream)) {
    throw Error('Upstream checkout has local edits. Preserve them before continuing.');
  }
  // No-op does not overwrite data, even if it contains pending local edits.
  if (mode === 'update' && initialized && release.tag_name === imported.release &&
      git(['rev-parse', 'HEAD'], upstream) === imported.revision) {
    verify();
    log('Up to date; no files changed and no tests/build repeated. Pending local edits were preserved.');
    return { current: true, imported };
  }
  const dirty = git(['status', '--porcelain', '--untracked-files=all', '--ignore-submodules=all', '--', ...outputs]);
  if (dirty && mode !== 'setup') throw Error(`Generated data has local edits; preserve them before ${mode}:\n${dirty}`);
  if (!initialized || mode === 'setup') {
    git(['submodule', 'update', '--init', '--filter=blob:none', '--', 'upstream/pf2e']);
    git(['sparse-checkout', 'set', ...sparse], upstream);
  }
  if (mode === 'setup') { log('Pinned PF2e checkout is ready.'); return; }
  const previous = git(['rev-parse', 'HEAD'], upstream);
  if (mode === 'update' && previous !== imported.revision) {
    throw Error('Upstream revision does not match imported provenance. Review the pointer; use import only for an intentional checkout.');
  }
  const backups = outputs.map(file => fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file)) : null);
  const before = read(outputs[0]), oldMaterials = read(outputs[1]);
  const started = new Date().toISOString();
  const verification = { tests: 'not run', build: 'not run' };
  write(stateFile, { status: 'running', started, from: imported, target: release?.tag_name || 'current checkout' });
  try {
    if (mode === 'update') {
      log(`Preparing ${release.tag_name}...`);
      git(['fetch', '--depth=1', 'origin', `refs/tags/${release.tag_name}:refs/tags/${release.tag_name}`], upstream);
      git(['checkout', '--detach', release.tag_name], upstream);
    }
    for (const script of ['build-items-db.cjs', 'build-materials-db.cjs']) run([script]);
    const version = { repository: 'https://github.com/foundryvtt/pf2e',
      release: git(['describe', '--tags', '--exact-match'], upstream), revision: git(['rev-parse', 'HEAD'], upstream) };
    write('data/pf2e-version.json', version);
    const tests = fs.readdirSync(path.join(root, 'tests')).filter(file => file.endsWith('.test.cjs')).sort().map(file => `tests/${file}`);
    verification.tests = 'failed';
    run(['--test', ...tests]);
    verification.tests = 'passed';
    verification.build = 'failed';
    run(['node_modules/vite/bin/vite.js', 'build']);
    verification.build = 'passed';
    const after = read(outputs[0]);
    const report = { status: 'passed', started, finished: new Date().toISOString(), from: imported, to: version,
      itemCount: after.n.length, ...compareData(before, after, oldMaterials, read(outputs[1])), verification };
    write(reportFile, report);
    write(stateFile, { status: 'passed', finished: report.finished, version });
    log(`PF2e ${version.release}: ${after.n.length} items; ${report.items.added.length} added, ${report.items.removed.length} removed, ${report.items.changed.length} changed.`);
    log(`Materials: ${report.materials.added.length} added, ${report.materials.removed.length} removed, ${report.materials.changed.length} changed.`);
    if (report.items.removed.length) log(`REVIEW REMOVALS: ${report.items.removed.join(', ')}`);
    log(`Tests and build passed. Full report: ${reportFile}. Review locally; nothing was committed or published.`);
    return report;
  } catch (error) {
    const recoveryErrors = [];
    // Each restoration is independent: a Git error must never skip data recovery.
    outputs.forEach((file, i) => {
      try {
        const target = path.join(root, file);
        if (backups[i] !== null) fs.writeFileSync(target, backups[i]);
        else if (fs.existsSync(target)) fs.unlinkSync(target);
      } catch (restoreError) { recoveryErrors.push(`${file}: ${restoreError.message}`); }
    });
    try { git(['checkout', '--detach', previous], upstream); }
    catch (restoreError) { recoveryErrors.push(`upstream: ${restoreError.message}`); }
    const failed = { status: 'failed', started, finished: new Date().toISOString(), from: imported,
      error: error.message, verification, recoveryErrors };
    try { write(stateFile, failed); } catch (stateError) { recoveryErrors.push(`state: ${stateError.message}`); }
    try { write(reportFile, failed); } catch (reportError) { recoveryErrors.push(`report: ${reportError.message}`); }
    const recovery = recoveryErrors.length ? `Recovery incomplete: ${recoveryErrors.join('; ')}` : 'Previous checkout and generated source data restored.';
    throw Error(`Update failed: ${error.message}. ${recovery} Do not deploy. Review recovery, then run a successful import/update.`);
  }
}
if (require.main === module) runUpdate(process.argv[2]).catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { stableRelease, latestRelease, compareData, runUpdate };
