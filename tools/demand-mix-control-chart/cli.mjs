#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { analyze, reportHtml, validDate } from './core.mjs';
const usage = `Usage: node cli.mjs (--git DIR [--since YYYY-MM-DD] | --history FILE | --demo) --change YYYY-MM-DD [--json] [--html FILE]\n       --demo supplies a fixture and change date. --help shows this message.`;
export function main(args) {
  let git, historyFile, since, change, html, json=false, demo=false, help=false;
  for (let i=0;i<args.length;i++) {
    const a=args[i];
    if (['--git','--history','--since','--change','--html'].includes(a)) { const v=args[++i]; if (!v || v.startsWith('--')) throw new Error(`Missing value for ${a}`); if(a==='--git') git=v; if(a==='--history') historyFile=v; if(a==='--since') since=v; if(a==='--change') change=v; if(a==='--html') html=v; }
    else if(a==='--json') json=true; else if(a==='--demo') demo=true; else if(a==='--help') help=true; else throw new Error(`Unknown argument: ${a}`);
  }
  if(help) { console.log(usage); return; }
  if ([!!git,!!historyFile,demo].filter(Boolean).length !== 1 || (since && !git) || (since && !validDate(since))) throw new Error('Choose exactly one input; --since requires --git and a valid date');
  if(demo) { historyFile=fileURLToPath(new URL('./fixtures/shift-after-check.json',import.meta.url)); change ||= '2026-04-27'; }
  if(!validDate(change)) throw new Error('A valid --change YYYY-MM-DD is required');
  let history;
  if(git) {
    const args=['-C',git,'log','--no-merges','--format=%H%x00%cI%x00%s%x00%b%x00']; if(since) args.push(`--since=${since}`);
    const raw=execFileSync('git',args,{encoding:'utf8',maxBuffer:100*1024*1024}); const fields=raw.split('\0'); history=[];
    for(let i=0;i+3<fields.length;i+=4) history.push({sha:fields[i].trim(),date:fields[i+1],subject:fields[i+2],body:fields[i+3]});
  } else history=JSON.parse(readFileSync(historyFile,'utf8'));
  const result=analyze(history,change); if(html) writeFileSync(html,reportHtml(result));
  console.log(json ? JSON.stringify(result,null,2) : `${result.verdict}: ${result.reasons.join(' ')}`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) { try { main(process.argv.slice(2)); } catch(e) { console.error(e.message); process.exitCode=2; } }
