#!/usr/bin/env node
import './src/core.js';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const dir = new URL('./', import.meta.url);
const usage = `Usage: node tools/blocked-behind-chain/cli.mjs (--input <prs.json> | --demo) [--json] [--html <out.html>]\n       node tools/blocked-behind-chain/src/cli.mjs [same options]\n`;
try {
  const args = process.argv.slice(2); let input, output, json = false, demo = false;
  for (let i=0;i<args.length;i++) {
    const arg=args[i];
    if (arg==='--help') { console.log(usage); process.exit(0); }
    else if (arg==='--json') json=true;
    else if (arg==='--demo') demo=true;
    else if (arg==='--input' || arg==='--html') { if (!args[i+1] || args[i+1].startsWith('--')) throw Error(`Missing value for ${arg}`); if(arg==='--input') input=args[++i]; else output=args[++i]; }
    else throw Error(`Unknown argument: ${arg}`);
  }
  if (demo === Boolean(input)) throw Error('Choose exactly one of --input or --demo');
  const data=JSON.parse(await readFile(demo ? new URL('fixtures/prs.json',dir) : input,'utf8'));
  const report=globalThis.BlockedBehind.analyze(data);
  if (output) {
    const template=await readFile(new URL('index.html',dir),'utf8');
    const fields=['number','depends_on','customer_ref','review_request_at','first_human_action_at','approved_at','merged_at','closed_at'];
    const sanitized={as_of:data.as_of, prs:data.prs.map(p=>Object.fromEntries(fields.filter(k=>Object.hasOwn(p,k)).map(k=>[k,p[k]])))};
    const safe=JSON.stringify(sanitized).replace(/</g,'\\u003c');
    await writeFile(output, template.replace('<!-- EMBEDDED_DATA -->', `<script id="embedded-data" type="application/json">${safe}</script>`));
  }
  if (json) console.log(JSON.stringify(report,null,2));
  else {
    console.log('PR     Root   Dependents   Status          T1 h     Dependency h   Queue h');
    for (const p of report.prs) console.log(`${String(p.number).padEnd(6)} ${String(p.chain_roots.join(',')).padEnd(6)} ${String(p.dependent_count).padEnd(12)} ${p.status.padEnd(15)} ${p.T1_hours.toFixed(2).padStart(7)} ${p.T1_dependency.toFixed(2).padStart(16)} ${p.T1_queue.toFixed(2).padStart(9)}${p.customer_ref ? '  '+p.customer_ref : ''}`);
    console.log('Customer-blocked hours:', JSON.stringify(report.customer_blocked_hours));
    console.log('Completed T1 average hours:', report.averages.T1_hours ?? 'n/a');
  }
} catch (e) { console.error(`Error: ${e.message}`); process.exitCode=2; }
