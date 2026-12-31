#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const dir = dirname(fileURLToPath(import.meta.url));
const {calculate, defaults} = createRequire(import.meta.url)('./ledger.js');
const help = `Check Payback Ledger\nUsage: node cli.mjs --prs prs.json --threads threads.json [--checks checks.json] --check-paths 'checks/**' [--minutes-per-thread 12] [--minutes-per-check-pr 45] [--horizon-days 180] [--format text|json] [--html out.html]\n       node cli.mjs --demo [--json] | --help\nWithout --prs, git log --numstat supplies commit-based PR proxies.\n`;
try {
  const args = process.argv.slice(2), opts = {};
  const flags = new Set(['demo','json','help']);
  const valued = new Set(['prs','threads','checks','check-paths','minutes-per-thread','minutes-per-check-pr','horizon-days','format','html']);
  for (let i=0;i<args.length;i++) { const k = args[i].replace(/^--/, ''); if (!args[i].startsWith('--') || (!flags.has(k) && !valued.has(k))) throw Error(`unknown option ${args[i]}`); if (k in opts) throw Error(`duplicate option --${k}`); if (flags.has(k)) opts[k]=true; else { if (!args[i+1] || args[i+1].startsWith('--')) throw Error(`missing value for --${k}`); opts[k]=args[++i]; } }
  if (opts.help) { process.stdout.write(help); process.exit(0); }
  const read = path => JSON.parse(readFileSync(path, 'utf8'));
  const gitPrs = () => {
    const log = execFileSync('git',['log','--numstat','--format=@@%H%x09%cI'],{encoding:'utf8'});
    return log.split('\n').reduce((list,line) => { if (line.startsWith('@@')) { const [iid,merged_at] = line.slice(2).split('\t'); list.push({iid,merged_at,changed_files:[],check_paths_touched:[],customer_linked:false}); } else if (line && list.length) { const parts=line.split('\t'); if (parts.length===3) list.at(-1).changed_files.push(parts[2]); } return list; },[]);
  };
  const input = {prs:opts.demo ? read(join(dir,'fixtures/prs.json')) : opts.prs ? read(opts.prs) : gitPrs(), threads:opts.demo ? read(join(dir,'fixtures/threads.json')) : opts.threads ? read(opts.threads) : (() => {throw Error('missing --threads');})(), checks:opts.demo ? read(join(dir,'fixtures/checks.json')) : opts.checks ? read(opts.checks) : null, check_paths:opts['check-paths'] ? opts['check-paths'].split(/[\s,]+/).filter(Boolean) : []};
  const assumptions = {...defaults};
  for (const [flag,key] of [['minutes-per-thread','minutes_per_thread'],['minutes-per-check-pr','minutes_per_check_pr'],['horizon-days','horizon_days']]) if (opts[flag] !== undefined) assumptions[key]=Number(opts[flag]);
  const format = opts.json ? 'json' : opts.format || 'text'; if (!['json','text'].includes(format)) throw Error('invalid format');
  const result = calculate(input, assumptions);
  if (!result.checks.length) { console.error('no checks in window'); process.exit(2); }
  if (opts.html) {
    // Include only fields used by the browser; never embed author data.
    const clean = { check_paths:input.check_paths, prs:input.prs.map(({iid,merged_at,changed_files,check_paths_touched,review_minutes_total,customer_linked}) => ({iid,merged_at,changed_files,check_paths_touched,review_minutes_total,customer_linked})), threads:input.threads.map(({thread_id,pr_iid,created_at,body_fingerprint,matched_check_id}) => ({thread_id,pr_iid,created_at,body_fingerprint,matched_check_id})), checks:input.checks?.map(({check_id,introduced_pr_iid}) => ({check_id,introduced_pr_iid})) ?? null };
    const payload=JSON.stringify({input:clean, assumptions}).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
    const html=readFileSync(join(dir,'index.html'),'utf8').replace(/(<script type="application\/json" id="data">)[\s\S]*?(<\/script>)/,(_,a,b)=>a+payload+b);
    writeFileSync(opts.html,html);
  }
  if (format === 'json') process.stdout.write(JSON.stringify(result,null,2)+'\n');
  else { process.stdout.write(`Check Payback Ledger (${result.window.start} to ${result.window.end})\n`); for (const c of result.checks) process.stdout.write(`${c.check_id}: ${c.status}, cost ${c.check_cost_minutes}m, freed ${c.freed_minutes}m, net ${c.net_minutes}m, payback ${c.payback_date || '—'}\n`); process.stdout.write(`Total net: ${result.totals.net_minutes}m (customer-linked ${result.totals.freed_customer_minutes}m; failure/unknown ${result.totals.freed_failure_minutes}m)\n`); }
} catch (e) { console.error(e.message); process.exitCode=1; }
