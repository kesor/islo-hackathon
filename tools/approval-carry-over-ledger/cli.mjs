#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { analyze } = createRequire(import.meta.url)('./core.js');
const usage = `Usage: node cli.mjs (--events FILE | --demo) [--window-days N] [--format json|md] [--json] [--lines-per-hour N]\nAnalyzes local forge-export JSON only. --json is an alias for --format json.`;
try {
  const args = process.argv.slice(2), opts = {}; let file, demo = false, format = 'json';
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--help') { console.log(usage); process.exit(0); }
    else if (a === '--demo') demo = true;
    else if (a === '--json') format = 'json';
    else if (['--events','--window-days','--format','--lines-per-hour'].includes(a)) {
      if (!args[i+1] || args[i+1].startsWith('--')) throw new Error(`Missing value for ${a}`);
      const v = args[++i]; if (a === '--events') file = v; else if (a === '--format') format = v; else if (a === '--window-days') opts.windowDays = Number(v); else opts.linesPerHour = Number(v);
    } else throw new Error(`Unknown option: ${a}`);
  }
  if (demo === Boolean(file)) throw new Error('Choose exactly one of --events or --demo');
  if (!['json','md'].includes(format)) throw new Error('format must be json or md');
  const data = JSON.parse(readFileSync(demo ? new URL('./fixtures/demo.json', import.meta.url) : file, 'utf8'));
  const result = analyze(data, opts);
  if (format === 'json') console.log(JSON.stringify(result, null, 2));
  else {
    const cell = x => String(x).replace(/[|\n\r]/g, ' ');
    console.log(`# Approval Carry-Over Ledger\n\nWindow: ${result.window.from ?? '—'} to ${result.window.to ?? '—'}; ${result.window.pr_count} PRs.\n\n| Tier | PRs | Carried share | Avoidable lines | Avoidable hours | Customer-linked share |\n| --- | ---: | ---: | ---: | ---: | ---: |`);
    for (const t of result.tiers) console.log(`| ${cell(t.tier)} | ${t.pr_count} | ${(100*t.carried_share).toFixed(1)}% | ${t.avoidable_review_lines} | ${t.avoidable_review_hours == null ? 'n/a' : t.avoidable_review_hours.toFixed(2)} | ${(100*t.customer_linked_share).toFixed(1)}% |`);
    console.log('\n| PR | Tier | Status | Delta lines | Carried lines | Re-review lines |\n| --- | --- | --- | ---: | ---: | ---: |');
    for (const p of result.prs) console.log(`| ${cell(p.pr_id)} | ${cell(p.tier)} | ${p.status} | ${p.delta_lines} | ${p.carried_lines} | ${p.re_review_lines} |`);
  }
} catch (e) { console.error(e.message); process.exitCode = 2; }
