#!/usr/bin/env node
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import './engine.js';
const dir=path.dirname(fileURLToPath(import.meta.url));
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const hash=p=>createHash('sha256').update(canonical(p)).digest('hex');
function main(args){
 if(args.includes('--help')||!args.length){console.log('Usage: cli.mjs analyze --events FILE --prereg FILE [--format text|json] [--html FILE]\n       cli.mjs --demo [--json]');return 0;}
 const demo=args.includes('--demo'); if(!demo&&args[0]!=='analyze')throw Error('Expected analyze or --demo');
 const opts={};for(let i=demo?0:1;i<args.length;i++){const k=args[i];if(k==='--demo'||k==='--json'){opts[k]=true;continue}if(!['--events','--prereg','--format','--html'].includes(k)||!args[i+1]||args[i+1].startsWith('--')||opts[k])throw Error('Invalid option: '+k);opts[k]=args[++i];}
 if(!demo&&(!opts['--events']||!opts['--prereg']))throw Error('Events and prereg are required');
 const fmt=opts['--json']?'json':opts['--format']||'text';if(!['text','json'].includes(fmt))throw Error('Invalid format');
 const events=fs.readFileSync(demo?path.join(dir,'fixtures/events.jsonl'):opts['--events'],'utf8').split(/\r?\n/).filter(s=>s.trim()).map(s=>JSON.parse(s));
 const prereg=JSON.parse(fs.readFileSync(demo?path.join(dir,'fixtures/prereg.json'):opts['--prereg'],'utf8'));const expected=prereg.prereg_sha256;delete prereg.prereg_sha256;const digest=hash(prereg);if(expected!==undefined&&expected!==digest)throw Error('Preregistration hash mismatch');
 const result={prereg_sha256:digest,...globalThis.RopeReplay.analyze(events,prereg)};
 if(opts['--html']){const template=fs.readFileSync(path.join(dir,'index.html'),'utf8');const data=JSON.stringify(result).replace(/</g,'\\u003c');fs.writeFileSync(opts['--html'],template.replace('/* EMBEDDED_RESULT */',`window.embeddedResult=${data};`));}
 if(fmt==='json')console.log(JSON.stringify(result,null,2));else console.log(`Preregistration SHA-256: ${digest}\nFidelity: ${result.fidelity.passed?'PASS':'FAIL'}\nObserved approvals/week: ${result.observed.approval_per_week.toFixed(2)}; merged/week: ${result.observed.merged_per_week.toFixed(2)}; customer-linked/week: ${result.observed.customer_linked_per_week.toFixed(2)}\nDerived buffer: ${result.derived_buffer.toFixed(2)} items\nRecommended B: ${result.recommended_B??'none'}\n`+result.sweep.map(r=>`B=${r.B} p90 wait=${r.p90_wait_hours?.toFixed(2)??'n/a'} h, merged/week=${r.merged_per_week.toFixed(2)}, staged=${r.staged_starts}`).join('\n'));
 return result.fidelity.passed?0:3;
}
try{process.exitCode=main(process.argv.slice(2))}catch(e){console.error('Error: '+e.message);process.exitCode=2}
