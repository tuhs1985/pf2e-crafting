export function releasePlan(version, changelog, argument) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Expected a stable x.y.z version.');
  const single = argument === '--single';
  if (argument !== undefined && !single && argument !== 'v' + version)
    throw new Error('Release tag must match v' + version);
  if (!single && version !== '2.1.0' && !/^\d+\.[05]\.0$/.test(version))
    throw new Error('Expected a release milestone (X.0.0 or X.5.0) or the 2.1.0 exception.');
  const htmlName = 'PF2e-Crafting-v' + version + '.html';
  const entries = changelog.replace(/\r\n/g, '\n').split(/^## /m).slice(1);
  if (entries[0]?.startsWith('Unreleased\n')) entries.shift();
  const entry = entries[0];
  const [heading, ...lines] = (entry ?? '').split('\n');
  const notes = lines.join('\n').trim();
  if (!single && (heading.trim() !== version || !notes))
    throw new Error('Add release notes for ' + version + ' as the first CHANGELOG.md entry.');
  return { htmlName, notes: notes + '\n' };
}
