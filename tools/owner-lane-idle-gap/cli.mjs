#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {buildReport} from './src/report.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const help=`Owner Lane Idle Gap\nUsage: node cli.mjs --prs file --codeowners file --from ISO --to ISO [--activity file] [--bot-logins csv] [--format json|md|html] [--out file]\n       node cli.mjs --demo [--json] [--format json|md|html] [--out file]\n`;
try {
 const args=process.argv.slice(2), o={}; for(let i=0;i<args.length;i++){const k=args[i]; if(['--help','--demo','--json'].includes(k)){o[k]=true;continue;} if(!['--prs','--codeowners','--from','--to','--activity','--bot-logins','--format','--out'].includes(k) || !args[i+1] || args[i+1].startsWith('--')) throw Error(`${k}: unknown option or missing value`); o[k]=args[++i];}
 if(o['--help']) {process.stdout.write(help); process.exit(0);}
 if(o['--demo']) {o['--prs']??=join(here,'fixtures/prs-basic.json');o['--codeowners']??=join(here,'fixtures/codeowners.txt');o['--from']??='2026-01-01T00:00:00Z';o['--to']??='2026-01-03T00:00:00Z';}
 for(const k of ['--prs','--codeowners','--from','--to']) if(!o[k]) throw Error(`${k}: required`);
 const readJson=(f)=>{try{return JSON.parse(readFileSync(f,'utf8'));}catch(e){throw Error(`${f}: ${e.message}`);}};
 const report=buildReport(readJson(o['--prs']),readFileSync(o['--codeowners'],'utf8'),o['--activity']?readJson(o['--activity']):[],o['--from'],o['--to'],(o['--bot-logins']||'').split(',').filter(Boolean));
 if(!report){console.error('No PRs in window');process.exit(3);}
 const format=o['--json']?'json':(o['--format']||'json'); let output;
 if(format==='json') output=JSON.stringify(report,null,2)+'\n';
 else if(format==='md') output='| Rank | Lane | Arrivals | Touches | Queue L | Idle gap h | Linked share |\n|---:|---|---:|---:|---:|---:|---:|\n'+report.lanes.map(r=>`| ${r.gap_rank} | ${r.lane.replace(/\|/g,'\\|')} | ${r.arrivals} | ${r.first_touches} | ${r.avg_queue_depth_L.toFixed(2)} | ${r.idle_gap_hours.toFixed(2)} | ${(r.customer_linked_queue_share*100).toFixed(0)}% |`).join('\n')+'\n';
 else if(format==='html') {const html=readFileSync(join(here,'index.html'),'utf8'); output=html.replace('/* EMBEDDED_REPORT */',`const embeddedReport = ${JSON.stringify(report).replace(/</g,'\\u003c')};`);}
 else throw Error('--format: expected json, md, or html');
 if(o['--out']) writeFileSync(o['--out'],output);else process.stdout.write(output);
} catch(e){console.error(e.message);process.exitCode=2;}
