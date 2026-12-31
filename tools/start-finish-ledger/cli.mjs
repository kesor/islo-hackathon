#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {buildLedger} from './ledger.mjs';
const help = `Start-Finish Ledger\nUsage: node cli.mjs [--demo | --events file.json] [--git path] [--since ISO] [--until ISO] [--key-regex REGEX] [--tolerance NUMBER] [--format text|json|html] [--json] [--help]\n`;
const escape = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
try {
  const args=process.argv.slice(2), o={};
  for(let i=0;i<args.length;i++){const a=args[i]; if(['--demo','--json','--help'].includes(a)) o[a]=true; else if(['--git','--events','--since','--until','--key-regex','--tolerance','--format'].includes(a) && args[i+1] && !args[i+1].startsWith('--')) o[a]=args[++i]; else throw Error(`Unknown or incomplete option: ${a}`);}
  if(o['--help']) {process.stdout.write(help); process.exit(0);}
  if(!o['--demo']&&!o['--events']&&!o['--git']) throw Error('Provide --demo, --events, or --git');
  const format=o['--json']?'json':o['--format']||'text'; if(!['text','json','html'].includes(format)) throw Error('Invalid format');
  const path=o['--demo']?fileURLToPath(new URL('./fixtures/small-repo.json',import.meta.url)):o['--events'];
  let input=path?JSON.parse(readFileSync(path,'utf8')):{events:[]}; if(Array.isArray(input)) input={events:input};
  if(o['--git']) {
    const git=(...a)=>execFileSync('git',['-C',o['--git'],...a],{encoding:'utf8'});
    const refs=git('for-each-ref','--format=%(refname:short)%09%(creatordate:iso-strict)','refs/heads','refs/remotes').trim().split('\n').filter(Boolean);
    const commits=git('log','--all','--merges','--format=%cI%x09%s').trim().split('\n').filter(Boolean);
    const existing=new Set(input.events.flatMap(e=>[e.key,e.branch,e.title].filter(Boolean)));
    for(const line of refs){const [branch,timestamp]=line.split('\t'); if(timestamp&&!existing.has(branch)) input.events.push({type:'branch_push',branch,timestamp});}
    for(const line of commits){const [timestamp,...title]=line.split('\t'); input.events.push({type:'merged',timestamp,title:title.join(' ')});}
  }
  const out=buildLedger(input,{since:o['--since'],until:o['--until'],keyRegex:o['--key-regex'],tolerance:o['--tolerance'] ?? (o['--demo'] ? 1 : undefined)});
  if(format==='json') console.log(JSON.stringify(out,null,2));
  else if(format==='html') console.log(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Start-Finish Ledger</title><h1>Start-Finish Ledger</h1><p>Residual: ${escape(out.summary.residual_status)}</p><table><caption>Work items</caption><tr><th>Key</th><th>Starts</th><th>Landings</th><th>Open</th><th>Restart review minutes</th></tr>${out.items.map(i=>`<tr><td>${escape(i.key)}</td><td>${i.starts}</td><td>${i.landings}</td><td>${i.open_starts}</td><td>${i.restart_review_minutes}</td></tr>`).join('')}</table></html>`);
  else {console.log(`Start-Finish Ledger\nWindow: ${out.window.since} to ${out.window.until}\nKey\tStarts\tLandings\tOpen\tRestart review min`); for(const i of out.items) console.log(`${i.key}\t${i.starts}\t${i.landings}\t${i.open_starts}\t${i.restart_review_minutes}`); console.log(`Open: ${out.summary.open_starts}; weekly throughput: ${out.summary.weekly_throughput}; mean lead weeks: ${out.summary.mean_lead_time_weeks ?? 'unknown'}; mean WIP: ${out.summary.observed_mean_wip}; residual: ${out.summary.residual ?? 'unknown'} (${out.summary.residual_status})\nFreeze candidates: ${out.freeze_candidates.join(', ') || 'none'}\nUnkeyed events: ${out.unkeyed.events}`);}
  if(out.summary.residual_status==='outside tolerance') process.exitCode=2;
} catch(e) {console.error(`Error: ${e.message}`); process.exitCode=1;}
