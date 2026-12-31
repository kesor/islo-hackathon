#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {parse, analyze} = createRequire(import.meta.url)('./core.js');
const help = `Usage: node tools/requeue-tax-ledger/cli.mjs <events.jsonl> [--area name] [--since ISO] [--until ISO] [--now ISO] [--json]\n       node tools/requeue-tax-ledger/cli.mjs --demo [--json]\n       node tools/requeue-tax-ledger/cli.mjs --help`;
try {
  const args=process.argv.slice(2), opts={}; let file, json=false, demo=false;
  for (let i=0;i<args.length;i++) {
    const a=args[i];
    if (a==='--help') { console.log(help); process.exit(0); }
    if (a==='--json') json=true;
    else if (a==='--demo') demo=true;
    else if (['--area','--since','--until','--now'].includes(a)) { if (!args[i+1] || args[i+1].startsWith('--')) throw new Error(`Missing value for ${a}`); opts[a.slice(2)]=args[++i]; }
    else if (a.startsWith('-') || file) throw new Error(`Unexpected argument: ${a}`);
    else file=a;
  }
  if (demo && file) throw new Error('Use either --demo or an input file');
  if (!file && !demo) throw new Error(help);
  if (demo) { file=fileURLToPath(new URL('./fixtures/three-round-bounce.jsonl',import.meta.url)); opts.now ||= '2025-01-05T00:00:00Z'; }
  const result=analyze(parse(readFileSync(file,'utf8')),opts);
  if (json) console.log(JSON.stringify(result,null,2));
  else { console.log('Requeue Tax Ledger\n'+JSON.stringify(result.aggregate,null,2)); console.table(result.prs); }
} catch(e) { console.error(e.message); process.exitCode=2; }
