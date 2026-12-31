import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';
import {plan} from './core.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export function main(args=process.argv.slice(2)) { try {
 const opts={}; const flags=new Set(['demo','json','help']); for(let i=0;i<args.length;i++) { const a=args[i]; if(!a.startsWith('--')) throw Error(`Unexpected argument ${a}`); const key=a.slice(2); if(!['history','rules','seed','window-start','window-end','confidence','tolerable','as-of','outcomes','html',...flags].includes(key)||key in opts) throw Error(`Unknown or duplicate option ${a}`); if(flags.has(key)) opts[key]=true; else { if(!args[i+1]||args[i+1].startsWith('--')) throw Error(`Missing value for ${a}`); opts[key]=args[++i]; } }
 if(opts.help) { console.log('Usage: node cli.mjs --history FILE --rules FILE --seed SEED [--window-start ISO --window-end ISO --as-of ISO --confidence 0.95 --tolerable 0.05 --outcomes FILE --html FILE] [--json] [--demo]'); return 0; }
 if(opts.demo) { opts.history??=resolve(root,'fixtures/history.jsonl'); opts.rules??=resolve(root,'fixtures/rules.json'); opts.seed??='demo'; opts['as-of']??='2026-12-31T00:00:00Z'; }
 if(!opts.history||!opts.rules||!opts.seed) throw Error('--history, --rules and --seed are required');
 const read=p=>readFileSync(p,'utf8'); const {receipt,status}=plan({historyText:read(opts.history),rulesText:read(opts.rules),seed:opts.seed,confidence:opts.confidence===undefined?.95:Number(opts.confidence),tolerable:opts.tolerable===undefined?.05:Number(opts.tolerable),windowStart:opts['window-start'],windowEnd:opts['window-end'],asOf:opts['as-of'],outcomesText:opts.outcomes?read(opts.outcomes):undefined});
 const json=JSON.stringify(receipt,null,2)+'\n'; if(opts.html) { const html=read(resolve(root,'ui/index.html')); writeFileSync(opts.html,html.replace('/* RECEIPT_DATA */','window.embeddedReceipt = '+JSON.stringify(receipt).replace(/</g,'\\u003c')+';')); } process.stdout.write(json); return status;
 } catch(e) { console.error(`retro-sample-plan: ${e.message}`); return 1; } }
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) process.exitCode=main();
