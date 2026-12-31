#!/usr/bin/env node
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { calculate } = require('./core.js');
const dir = fileURLToPath(new URL('.', import.meta.url));
export function run(args) {
  if (args.includes('--help')) { console.log('Usage: node cli.mjs --input FILE --as-of ISO [--horizon-hours 72] [--policy-hours 24] [--group-by owner_area|size_band] [--format text|json|html] [--out FILE]\n       node cli.mjs --demo [--json]'); return 0; }
  const values = {}; let demo = false, json = false;
  for (let i=0;i<args.length;i++) {
    const a=args[i]; if (a==='--demo') demo=true; else if (a==='--json') json=true;
    else if (['--input','--as-of','--horizon-hours','--policy-hours','--group-by','--format','--out'].includes(a) && i+1<args.length && !args[i+1].startsWith('--')) values[a]=args[++i];
    else throw Error('unknown or incomplete option: '+a);
  }
  const asOf=values['--as-of'] || (demo ? '2026-01-10T00:00:00Z' : null);
  if (!asOf) throw Error('--as-of is required');
  const input=values['--input'] || (demo ? dir+'fixtures/sample-events.jsonl' : null);
  if (!input) throw Error('--input is required');
  const rows=fs.readFileSync(input,'utf8').split(/\r?\n/).filter(x=>x.trim()).map(x=>JSON.parse(x));
  const report=calculate(rows,{asOf,horizon:values['--horizon-hours']===undefined?72:Number(values['--horizon-hours']),policy:values['--policy-hours']===undefined?24:Number(values['--policy-hours']),groupBy:values['--group-by']||'owner_area'});
  if (!report.groups.length) { console.error('No eligible requests'); return 3; }
  const format=json?'json':values['--format']||'text'; let output;
  if (format==='json') output=JSON.stringify(report,null,2)+'\n';
  else if(format==='text') output=`As of ${asOf}; horizon ${report.horizon_hours}h; policy ${report.policy_hours}h\n`+report.groups.map(g=>`${g.key}: n=${g.n} events=${g.events} censored=${g.censored} median=${g.median_hours===null?'not reached or suppressed':g.median_hours+'h'} RMST=${g.rmst_hours.toFixed(2)}h stranded=${g.constraint_hours_stranded.toFixed(2)}h customer-linked=${(g.customer_linked_share*100).toFixed(1)}% failure-demand=${g.failure_demand_count}`).join('\n')+'\n';
  else if(format==='html') { const data=JSON.stringify(report,null,2).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); output=`<!doctype html><meta charset="utf-8"><title>Review wait report</title><h1>Review wait report</h1><pre>${data}</pre>\n`; }
  else throw Error('invalid format');
  if(values['--out']) fs.writeFileSync(values['--out'],output); else process.stdout.write(output);
  return 0;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) { try { process.exitCode=run(process.argv.slice(2)); } catch(e) { console.error(e.message); process.exitCode=2; } }
