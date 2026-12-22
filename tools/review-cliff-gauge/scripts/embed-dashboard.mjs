import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const names = ['on-cliff', 'below-knee', 'dm-routing-misfit', 'bimodal-batch', 'customer-linked'];
const path = new URL('index.html', root);
const read = name => readFile(new URL(name, root), 'utf8');
const [dashboard, model, changelog, ...raw] = await Promise.all([
  read('index.html'), read('lib.mjs'), read('fixtures/CHANGELOG.md'), ...names.map(name => read(`fixtures/${name}.json`)),
]);
const timelines = Object.fromEntries(names.map((name, index) => [name, JSON.parse(raw[index])]));
const samples = JSON.stringify({ changelog, timelines }).replaceAll('<', '\\u003c');
const modelSlot = /\/\* BEGIN SHARED MODEL \*\/[\s\S]*?\/\* END SHARED MODEL \*\//;
const sampleSlot = /(<script type="application\/json" id="samples-data">).*?(<\/script>)/s;
if (!modelSlot.test(dashboard) || !sampleSlot.test(dashboard)) throw new Error('Dashboard embedding markers are missing.');
const updated = dashboard.replace(modelSlot, () => `/* BEGIN SHARED MODEL */\n${model.trimEnd()}\n/* END SHARED MODEL */`)
  .replace(sampleSlot, (_, start, end) => `${start}${samples}${end}`);
if (process.argv.includes('--check')) {
  if (dashboard !== updated) throw new Error('Dashboard is stale. Run node scripts/embed-dashboard.mjs.');
} else await writeFile(path, updated);
