#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildLedger } from './src/ledger.mjs';
const here = fileURLToPath(new URL('.', import.meta.url));
const usage = 'Usage: node cli.mjs --input FILE [--format json|md] [--html FILE] [--since UTC] [--until UTC]\n       node cli.mjs --demo [--json]';
const args = process.argv.slice(2), opts = {};
let usageError = false;
for (let i=0;i<args.length;i++) {
  const arg=args[i];
  if (['--help','--demo','--json'].includes(arg)) { if (opts[arg]) usageError=true; opts[arg]=true; }
  else if (['--input','--format','--html','--since','--until'].includes(arg)) { if (opts[arg] || !args[i+1] || args[i+1].startsWith('--')) usageError=true; else opts[arg]=args[++i]; }
  else usageError=true;
}
if (opts['--help'] && !usageError) { console.log(usage); process.exit(0); }
if (usageError || (!opts['--input'] && !opts['--demo']) || (opts['--input'] && opts['--demo']) || (opts['--format'] && !['json','md'].includes(opts['--format'])) || (opts['--json'] && opts['--format'] && opts['--format'] !== 'json')) { console.error(usage); process.exit(2); }
try {
  const input = JSON.parse(readFileSync(opts['--demo'] ? here+'fixtures/sample-mrs.json' : opts['--input'],'utf8'));
  const report = buildLedger(input,{since:opts['--since'], until:opts['--until'] || (opts['--demo'] ? '2026-01-10T00:00:00Z' : undefined)});
  const json = JSON.stringify(report,null,2)+'\n';
  if (opts['--html']) {
    const html = readFileSync(here+'index.html','utf8').replace('/* EMBEDDED_REPORT */', `const embeddedReport = ${JSON.stringify(report).replaceAll('<','\\u003c')}; showReport(embeddedReport);`);
    writeFileSync(opts['--html'],html);
  }
  if ((opts['--format'] || (opts['--demo'] && !opts['--json'] ? 'md' : 'json')) === 'json') process.stdout.write(json);
  else {
    const f = n=>n.toFixed(2);
    console.log(`# Stack Dependency Wait Ledger\n\nAs of ${report.as_of}\n\nReview cycle: ${f(report.totals.review_cycle_hours)} h; dependency hold: ${f(report.totals.dependency_hold_hours)} h; T1: ${f(report.totals.t1_queue_hours)} h; T2: ${f(report.totals.t2_rework_hours)} h.\n\n| Root | Depth | Members | Held hours |\n|---|---:|---|---:|\n${report.stacks.map(s=>`| !${s.root_iid} | ${s.depth} | ${s.member_iids.map(id=>'!'+id).join(', ')} | ${f(s.held_hours)} |`).join('\n')}\n\nCustomer-linked held: ${report.customer_linked.held_count}; share of held hours: ${f(report.customer_linked.held_hours_share*100)}%.`);
  }
} catch (error) { console.error(error.message); process.exit(1); }
