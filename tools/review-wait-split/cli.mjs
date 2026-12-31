#!/usr/bin/env node
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {compute, parseExport} from './lib/compute.mjs';
const help=`Usage: node cli.mjs <export.json|ndjson> [--since YYYY-MM-DD] [--stale-hours N] [--out-dir DIR] [--format json|md|html]\n       node cli.mjs --demo [--json]\n`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const md=r=>['# Review wait split','','| Week (UTC) | WIP | Merges | Value merges | Lead time (h) | Cliff |','|---|---:|---:|---:|---:|---|',...r.weeks.map(w=>`| ${w.week} | ${w.wip} | ${w.merges} | ${w.value_merges} | ${w.lead_time_h?.toFixed(1) ?? '—'} | ${w.cliff?'Yes':''} |`),'','## Stale blockers','',...r.stale_board.flatMap(g=>[`### ${g.group.replace(/[\r\n|]/g,' ')}`,...g.prs.map(p=>`- ${p.id.replace(/[\r\n]/g,' ')}: ${p.age_h.toFixed(1)}h — ${p.state}`),''])].join('\n');
async function main(args){
 let input,format='json',out,options={},demo=false;
 for(let i=0;i<args.length;i++){const a=args[i]; if(a==='--help'){console.log(help);return;} if(a==='--demo'){demo=true;continue;} if(a==='--json'){format='json';continue;} if(['--since','--stale-hours','--out-dir','--format'].includes(a)){const v=args[++i];if(!v || v.startsWith('--')) throw Error(`Missing value for ${a}`); if(a==='--since')options.since=v; if(a==='--stale-hours')options.staleHours=v; if(a==='--out-dir')out=v; if(a==='--format')format=v;continue;} if(a.startsWith('-')||input)throw Error(`Unexpected argument: ${a}`);input=a; }
 if(!['json','md','html'].includes(format))throw Error('Invalid format'); if(demo && input)throw Error('Choose demo or input'); if(demo) input=fileURLToPath(new URL('./fixtures/clean-queue.json',import.meta.url)); if(!input)throw Error('Input required');
 const result=compute(parseExport(await readFile(input,'utf8')),options), board=md(result);
 const page=`<!doctype html><html lang="en"><meta charset="utf-8"><title>Review wait report</title><style>body{font:16px system-ui;max-width:75rem;margin:auto;padding:2rem}pre{white-space:pre-wrap}</style><h1>Review wait report</h1><pre>${esc(board)}</pre></html>`;
 if(out){await mkdir(out,{recursive:true});await writeFile(resolve(out,'board.md'),board+'\n');await writeFile(resolve(out,'report.html'),page);}
 console.log(format==='json'?JSON.stringify(result,null,2):format==='md'?board:page);
}
main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=e.code===3?3:2;});
