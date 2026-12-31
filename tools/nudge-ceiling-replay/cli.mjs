#!/usr/bin/env node
import './src/core.js';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const usage = 'Usage: node cli.mjs (--in prs.jsonl | --demo) [--capacity capacity.json] [--as-of ISO-8601] [--out report.json] [--html report.html] [--json]';
const args = process.argv.slice(2), opts = {};
try {
  for (let i=0;i<args.length;i++) {
    const k=args[i];
    if (['--help','--demo','--json'].includes(k)) { if (opts[k]) throw Error('duplicate option'); opts[k]=true; }
    else if (['--in','--capacity','--out','--html','--as-of'].includes(k)) { if (opts[k] || !args[i+1] || args[i+1].startsWith('--')) throw Error('missing or duplicate option'); opts[k]=args[++i]; }
    else throw Error('unknown option');
  }
  if (opts['--help']) { console.log(usage); process.exit(0); }
  if (!!opts['--in'] === !!opts['--demo']) throw Error('choose --in or --demo');
} catch(e) { console.error(`${e.message}\n${usage}`); process.exit(2); }
try {
  const input=readFileSync(opts['--demo'] ? join(here,'fixtures/sample-prs.jsonl') : opts['--in'],'utf8');
  const capacity=opts['--capacity'] ? JSON.parse(readFileSync(opts['--capacity'],'utf8')) : opts['--demo'] ? JSON.parse(readFileSync(join(here,'fixtures/capacity.json'),'utf8')) : undefined;
  const asOf=opts['--as-of'] || (opts['--demo'] ? '2026-01-15T00:00:00Z' : undefined);
  const report=globalThis.NudgeReplay.replay(input,{capacity,asOf});
  const json=JSON.stringify(report,null,2)+'\n';
  if (opts['--out']) writeFileSync(opts['--out'],json);
  if (opts['--html']) {
    const template=readFileSync(join(here,'index.html'),'utf8');
    const encoded=Buffer.from(json).toString('base64');
    writeFileSync(opts['--html'],template.replace('/* REPORT_DATA */',`window.initialReport = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob('${encoded}'), c => c.charCodeAt(0))));`));
  }
  if (opts['--json']) process.stdout.write(json);
  else for (const q of report.queues) {
    console.log(`\n### ${q.repo.replace(/[\r\n|]/g,' ')} / ${q.queue.replace(/[\r\n|]/g,' ')}\n\n| H (hours) | Pool hours | Pool share | Customer pool hours | Verdict |\n|---:|---:|---:|---:|---|`);
    for (const l of q.ladder) console.log(`| ${l.threshold_hours} | ${l.pool_hours.toFixed(2)} | ${(l.pool_share*100).toFixed(2)}% | ${l.customer_pool_hours.toFixed(2)} | ${q.verdict} |`);
  }
} catch(e) { console.error(e.message); process.exit(1); }
