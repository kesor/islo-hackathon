#!/usr/bin/env node
import './core.js';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const usage = 'Usage: node cli.mjs --demo | --items FILE --freeze FILE [--window-days N] [--json] [--html FILE]';
try {
  const args = process.argv.slice(2), opts = {};
  for (let i=0;i<args.length;i++) {
    const key = args[i];
    if (!['--demo','--help','--json','--items','--freeze','--window-days','--html'].includes(key) || opts[key] !== undefined) throw Error('Unknown or duplicate option: '+key);
    if (['--demo','--help','--json'].includes(key)) opts[key] = true;
    else { if (!args[i+1] || args[i+1].startsWith('--')) throw Error('Missing value for '+key); opts[key] = args[++i]; }
  }
  if (opts['--help']) { console.log(usage); process.exit(0); }
  if (opts['--demo'] && (opts['--items'] || opts['--freeze'])) throw Error('--demo cannot be combined with input files');
  if (!opts['--demo'] && (!opts['--items'] || !opts['--freeze'])) throw Error(usage);
  let items, freeze;
  if (opts['--demo']) ({items, freeze} = JSON.parse(readFileSync(join(here,'fixtures/freeze-works.json'),'utf8')));
  else {
    const raw = readFileSync(opts['--items'],'utf8');
    try { items = JSON.parse(raw); } catch { items = raw.split(/\r?\n/).filter(x => x.trim()).map(x => JSON.parse(x)); }
    freeze = JSON.parse(readFileSync(opts['--freeze'],'utf8'));
  }
  const result = globalThis.FreezeLedger.analyze(items, freeze, opts['--window-days'] === undefined ? undefined : Number(opts['--window-days']));
  if (opts['--html']) {
    const html = readFileSync(join(here,'index.html'),'utf8').replace('/* INLINE_REPORT */', `window.INLINE_REPORT = ${JSON.stringify(result).replace(/</g,'\\u003c')};`);
    writeFileSync(opts['--html'], html);
  }
  console.log(opts['--json'] ? JSON.stringify(result,null,2) : `${result.verdict}\nPre W: ${result.pre.lead_time_days.toFixed(2)} days; post W: ${result.post.lead_time_days.toFixed(2)} days\nLeakage: ${result.leakage_starts}/${result.post_starts} starts`);
  process.exitCode = ['RELIEVED','NO_EFFECT'].includes(result.verdict) ? 0 : 1;
} catch (error) { console.error('Error: '+error.message); process.exitCode = 2; }
