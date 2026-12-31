#!/usr/bin/env node
import './core.js';
import {readFileSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
const dir = dirname(fileURLToPath(import.meta.url));
const usage = 'Usage: node cli.mjs --prs FILE (--history FILE | --repo PATH) [--config FILE] [--format json|text|html] [--out FILE]\n       node cli.mjs --demo [--json]';
function main(args) {
  const opts = {}; const flags = new Set(['demo','json','help']); const values = new Set(['prs','history','repo','config','format','out']);
  for (let i=0;i<args.length;i++) { const key=args[i].replace(/^--/,''); if (!args[i].startsWith('--') || (!flags.has(key) && !values.has(key)) || key in opts) throw Error('Invalid option: '+args[i]); if (flags.has(key)) opts[key]=true; else { if (!args[i+1] || args[i+1].startsWith('--')) throw Error('Missing value for --'+key); opts[key]=args[++i]; } }
  if (opts.help) { console.log(usage); return; }
  const read = path => JSON.parse(readFileSync(path,'utf8'));
  if (opts.demo) { opts.prs ||= join(dir,'fixtures/open_prs.json'); if (!opts.history && !opts.repo) opts.history=join(dir,'fixtures/default_branch_history.json'); }
  if (!opts.prs || (!!opts.history === !!opts.repo)) throw Error('Supply --prs and exactly one of --history or --repo');
  const prs=read(opts.prs), config=opts.config ? read(opts.config) : {};
  let history;
  if (opts.repo) {
    const git = (...a) => execFileSync('git',['-C',opts.repo,...a],{encoding:'utf8',maxBuffer:100*1024*1024});
    const ids=git('rev-list','--first-parent','HEAD').trim().split('\n').filter(Boolean);
    history=ids.map(sha => { const committed_at=git('show','-s','--format=%cI',sha).trim(); const files=git('diff-tree','--root','-m','--first-parent','--no-commit-id','--name-only','-r','-z',sha).split('\0').filter(Boolean); return {sha,committed_at,files,labels:[]}; });
  } else history=read(opts.history);
  const result=globalThis.FreezeBaseDrift.report(prs,history,config), format=opts.json ? 'json' : (opts.format || (opts.demo ? 'text' : 'json'));
  let output;
  if (format === 'json') output=JSON.stringify(result,null,2)+'\n';
  else if (format === 'text') output='Freeze set: '+result.freeze_set.map(n=>'#'+n).join(', ')+'\n'+result.rows.map(r=>`#${r.pr} rank ${r.progress_rank} ${r.freeze_candidate?'FREEZE':'active'} drift ${r.drift_commits} (${r.drift_commits_per_frozen_week}/week)`).join('\n')+'\nTotals: '+JSON.stringify(result.totals)+'\n';
  else if (format === 'html') { const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); output='<!doctype html><meta charset="utf-8"><title>Freeze Base Drift report</title><h1>Freeze Base Drift report</h1><pre>'+esc(JSON.stringify(result,null,2))+'</pre>\n'; }
  else throw Error('Invalid format: '+format);
  if (opts.out) writeFileSync(opts.out,output); else process.stdout.write(output);
}
try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode=e.exitCode || 2; }
