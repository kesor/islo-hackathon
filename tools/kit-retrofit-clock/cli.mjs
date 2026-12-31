#!/usr/bin/env node
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import './engine.js';
const dir=fileURLToPath(new URL('.',import.meta.url));
try {
 const args=process.argv.slice(2), opts={};
 for(let i=0;i<args.length;i++){const a=args[i]; if(['--demo','--json','--help'].includes(a)) opts[a]=true; else if(['--events','--config','--sections','--window-days','--format','--html'].includes(a)){if(!args[i+1] || args[i+1].startsWith('--')) throw Error('Missing value: '+a); opts[a]=args[++i];} else throw Error('Unknown option: '+a);}
 if(opts['--help']) { console.log('Usage: node cli.mjs --events FILE [--config FILE] [--sections CSV] [--window-days N] [--format json|text] [--html FILE]\n       node cli.mjs --demo [--json]'); process.exit(0); }
 const input=opts['--demo']?dir+'fixtures/events.json':opts['--events']; if(!input) throw Error('Missing field: --events');
 const format=opts['--json']?'json':opts['--format']||'text'; if(!['json','text'].includes(format)) throw Error('Invalid field: --format');
 const data=JSON.parse(fs.readFileSync(input,'utf8')); const config=opts['--config']?JSON.parse(fs.readFileSync(opts['--config'],'utf8')):{};
 const result=globalThis.KitRetrofitClock.analyze(data,{config,sections:opts['--sections']?.split(',').map(x=>x.trim()),windowDays:opts['--window-days']===undefined?undefined:Number(opts['--window-days'])});
 if(opts['--html']) {const html=fs.readFileSync(dir+'index.html','utf8'); fs.writeFileSync(opts['--html'],html.replace('/* EMBEDDED_REPORT */','const embeddedReport = '+JSON.stringify(result).replace(/</g,'\\u003c')+';'));}
 if(format==='json') console.log(JSON.stringify(result,null,2)); else {console.log(`Review requests: ${result.review_requested} | Complete on arrival: ${result.complete_on_arrival} | Yield: ${result.rolled_kit_yield===null?'n/a':(result.rolled_kit_yield*100).toFixed(1)+'%'}`); console.log(`Retrofit lag p50/p90: ${result.retrofit_lag.p50 ?? 'n/a'} / ${result.retrofit_lag.p90 ?? 'n/a'} hours (n=${result.retrofit_lag.n})`); for(const m of result.merge_requests) console.log(`#${m.iid} ${m.status} lag=${m.lag_hours ?? 'n/a'} rounds=${m.rounds_before_kit ?? 'n/a'}`);}
} catch(e) { console.error(e.message); process.exitCode=2; }
