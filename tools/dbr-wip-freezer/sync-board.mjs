import { readFileSync, writeFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const boardPath = new URL('./index.html', import.meta.url);
const board = read('./index.html');
const model = read('./model.mjs').replace(/^export /gm, '').trimEnd();
const snapshots = Object.fromEntries(
  ['before', 'after'].map(key => [key, JSON.parse(read(`./fixtures/${key}.json`))]),
);
const fixtures = JSON.stringify(snapshots, null, 2).replace(/</g, '\\u003c');
const region = /\/\/ BEGIN GENERATED MODEL AND FIXTURES\n[\s\S]*?\/\/ END GENERATED MODEL AND FIXTURES/;
if (!region.test(board)) throw new Error('Cannot find the board’s generated script region');
if (/<\/script/i.test(model)) throw new Error('The model contains an HTML script closing tag');

const generated = `// BEGIN GENERATED MODEL AND FIXTURES
${model}

const demoSnapshots = ${fixtures};
// END GENERATED MODEL AND FIXTURES`;
const synchronized = board.replace(region, () => generated);
if (process.argv.includes('--check')) {
  if (synchronized !== board) {
    process.stderr.write('Run node tools/dbr-wip-freezer/sync-board.mjs to update the offline board.\n');
    process.exitCode = 1;
  }
} else if (synchronized !== board) {
  writeFileSync(boardPath, synchronized);
}
