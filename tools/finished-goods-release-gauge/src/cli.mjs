#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';
import {report} from './report.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const help=`Usage: node cli.mjs --merges FILE --releases FILE --as-of ISO [--outcomes FILE] [--window-days N] [--json] [--html FILE]\n       node cli.mjs --demo [--json] [--html FILE]\n`;
try {
  const args=process.argv.slice(2), opts={};
  for(let i=0;i<args.length;i++) {
    const k=args[i];
    if (!['--merges','--releases','--as-of','--outcomes','--window-days','--json','--html','--demo','--help'].includes(k) || k in opts) throw Error(`Invalid option: ${k}`);
    if (['--json','--demo','--help'].includes(k)) opts[k]=true;
    else { if (!args[i+1] || args[i+1].startsWith('--')) throw Error(`Missing value: ${k}`); opts[k]=args[++i]; }
  }
  if(opts['--help']) {process.stdout.write(help); process.exit(0);}
  if(opts['--demo']) { opts['--merges'] ??= resolve(root,'fixtures/merges.jsonl'); opts['--releases'] ??= resolve(root,'fixtures/releases.json'); opts['--outcomes'] ??= resolve(root,'fixtures/outcomes.json'); opts['--as-of'] ??= '2026-12-31T00:00:00Z'; }
  if(!opts['--merges'] || !opts['--releases'] || !opts['--as-of']) throw Error('Missing required arguments');
  const lines=readFileSync(opts['--merges'],'utf8').split(/\r?\n/).filter(s=>s.trim()).map(s=>JSON.parse(s));
  const releases=JSON.parse(readFileSync(opts['--releases'],'utf8'));
  const outcomes=opts['--outcomes'] ? JSON.parse(readFileSync(opts['--outcomes'],'utf8')) : undefined;
  const window=opts['--window-days']===undefined ? 90 : Number(opts['--window-days']);
  const result=report(lines,releases,opts['--as-of'],window,outcomes);
  const json=JSON.stringify(result,null,2)+'\n';
  if(opts['--html']) {
    const template=readFileSync(resolve(root,'ui/index.html'),'utf8');
    const data=JSON.stringify(result).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
    writeFileSync(opts['--html'],template.replace('/* REPORT_DATA */ null',`/* REPORT_DATA */ ${data}`));
  }
  process.stdout.write(json);
} catch(e) { process.stderr.write(`Error: ${e.message}\n`); process.exitCode=2; }
