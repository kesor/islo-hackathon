#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { analyze } from './clock.mjs';
const usage = 'Usage: node cli.mjs (--events FILE | --git PATH | --demo) --as-of ISO [--window-days N] [--stale-hours N] [--format json|md|html] [--out FILE]\n       --demo uses a fixed as-of; --json selects JSON; --help shows this message.';
function escape(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function markdown(r) {
  return ['# Approval Dwell Clock', '', `Window: ${r.window.from} to ${r.window.to}`, '', '| State | Share | p50 hours | p85 hours |', '|---|---:|---:|---:|', ...Object.entries(r.states).map(([n,s])=>`| ${n} | ${s.share_pct}% | ${s.p50_h} | ${s.p85_h} |`), '', `Merged per day: ${r.littles_law.arrival_rate_per_day}; A2 mean WIP: ${r.littles_law.avg_wip_by_state.A2}; A2 mean hours: ${r.littles_law.avg_dwell_h.A2}`, '', `## Stale approved work (${r.approved_idle_board.length})`, '| PR | Approved at | Idle hours | Blocker |', '|---:|---|---:|---|', ...r.approved_idle_board.map(p=>`| #${p.iid} | ${p.approved_at} | ${p.idle_h} | ${p.blocker_kind} |`), '', `Unclassified: ${r.unclassified_count}`, ...r.notes, ''].join('\n');
}
try {
  let opts = {}, flags = new Set();
  const args = process.argv.slice(2);
  for (let i=0; i<args.length; i++) {
    const key = args[i];
    if (['--demo','--json','--help'].includes(key)) { if(flags.has(key)) throw new Error('Duplicate flag'); flags.add(key); continue; }
    if (!['--events','--git','--as-of','--window-days','--stale-hours','--format','--out'].includes(key) || opts[key] !== undefined || !args[i+1] || args[i+1].startsWith('--')) throw new Error(`Invalid option: ${key}`);
    opts[key] = args[++i];
  }
  if (flags.has('--help')) { console.log(usage); process.exit(0); }
  if ([!!opts['--events'], !!opts['--git'], flags.has('--demo')].filter(Boolean).length !== 1) throw new Error('Choose exactly one input');
  const asOf = opts['--as-of'] ?? (flags.has('--demo') ? '2026-01-10T00:00:00Z' : undefined);
  if (!asOf) throw new Error('Missing --as-of');
  let input;
  if (opts['--git']) {
    const log = execFileSync('git', ['-C',opts['--git'],'log','--merges','--format=%cI'], { encoding: 'utf8' }).trim();
    input = log ? log.split('\n').map((t,i)=>({iid:i+1,created_at:t,merged_at:t,events:[]})) : [];
  } else input = JSON.parse(readFileSync(opts['--events'] ?? fileURLToPath(new URL('./fixtures/events-basic.json',import.meta.url)), 'utf8'));
  const result = analyze(input,{asOf,windowDays: opts['--window-days'] === undefined ? 30 : Number(opts['--window-days']), staleHours: opts['--stale-hours'] === undefined ? 24 : Number(opts['--stale-hours'])});
  const format = flags.has('--json') ? 'json' : opts['--format'] ?? 'json';
  if (!['json','md','html'].includes(format) || (flags.has('--json') && opts['--format'] && opts['--format'] !== 'json')) throw new Error('Invalid format');
  const output = format === 'json' ? JSON.stringify(result,null,2)+'\n' : format === 'md' ? markdown(result) : `<!doctype html><html lang="en"><meta charset="utf-8"><title>Approval Dwell Clock</title><body><pre>${escape(markdown(result))}</pre></body></html>\n`;
  if (opts['--out']) writeFileSync(opts['--out'],output); else process.stdout.write(output);
} catch (err) { console.error(`${err.message}\n${usage}`); process.exitCode = 2; }
