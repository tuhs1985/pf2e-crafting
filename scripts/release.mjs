import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { releasePlan } from './release-plan.mjs';

const read = path => readFile(path, 'utf8');
const { version } = JSON.parse(await read('package.json'));
const argument = process.argv[2];
const single = argument === '--single';
const { notes, htmlName } = releasePlan(version, await read('CHANGELOG.md'), argument);
const dir = 'dist-single/v' + version;

async function standalone() {
  // Compile the React entry directly. No hosted manifest, service worker or public folder.
  const { output } = await build({
    configFile: false, publicDir: false, plugins: [react()],
    build: {
      write: false, cssCodeSplit: false, assetsInlineLimit: () => true,
      rollupOptions: {
        input: 'src/main.tsx',
        output: { format: 'iife', inlineDynamicImports: true },
      },
    },
  });
  const js = output.find(file => file.type === 'chunk');
  const css = output.find(file => file.type === 'asset' && file.fileName.endsWith('.css'));
  if (output.length !== 2 || !js || !css || js.imports.length || js.dynamicImports.length)
    throw new Error('Expected one self-contained script and one stylesheet.');

  const html = (await read('index.html'))
    .replace(/\s*<link rel="icon"[^>]*>/, '')
    .replace('</title>', ' v' + version + ' (offline)</title>')
    .replace('</head>', () => '<style>' + css.source.replace(/<\/style/gi, '<\\/style') + '</style></head>')
    .replace('<script type="module" src="/src/main.tsx"></script>',
      () => '<script>' + js.code.replace(/<\/script/gi, '<\\/script') + '</script>');
  if (!html.includes('<script>') || !html.includes('<style>') || /<(script|link)\b[^>]*\b(src|href)=/i.test(html))
    throw new Error('Standalone template is missing content or still references external assets.');
  return html;
}

const html = await standalone();
await mkdir(dir, { recursive: true });
await writeFile(dir + '/' + htmlName, html);
console.log('Created ' + dir + '/' + htmlName);
if (!single) {
  await writeFile(dir + '/notes.md', notes);
  console.log('Prepared ' + dir + '/notes.md');
}
