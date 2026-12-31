#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import './core.js';
const base=fileURLToPath(new URL('./fixtures/',import.meta.url));
const help=`Usage: node cli.mjs --history FILE --rule FILE [--period-start YYYY-MM-DD --period-end YYYY-MM-DD] [--min-cell N] [--format text|json|html]\n       node cli.mjs --demo [--json] [--help]\n`;
try {
 const args=process.argv.slice(2), opts={};
 for(let i=0;i<args.length;i++){let a=args[i]; if(['--help','--demo','--json'].includes(a)){opts[a]=true;continue;} if(!['--history','--rule','--period-start','--period-end','--min-cell','--format'].includes(a)||!args[i+1]||args[i+1].startsWith('--')) throw Error('Invalid option: '+a); opts[a]=args[++i];}
 if(opts['--help']) {process.stdout.write(help); process.exit(0);}
 const history=opts['--history'] || (opts['--demo'] && base+'history-small.json'), rule=opts['--rule'] || (opts['--demo'] && base+'rule.json');
 if(!history||!rule) throw Error('Both --history and --rule are required');
 const format=opts['--json']?'json':opts['--format']||'text'; if(!['json','text','html'].includes(format)) throw Error('Invalid format');
 const result=globalThis.KitLedger.calculate(JSON.parse(readFileSync(history,'utf8')),JSON.parse(readFileSync(rule,'utf8')),{start:opts['--period-start'],end:opts['--period-end'],minCell:opts['--min-cell']===undefined?5:Number(opts['--min-cell'])});
 const json=JSON.stringify(result,null,2); const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 console.log(format==='html'?'<!doctype html><html lang="en"><meta charset="utf-8"><title>Gate ledger</title><h1>Gate ledger</h1><pre>'+escape(json)+'</pre></html>':format==='text'?'Pre-review gate ledger\n'+json:json);
 if(result.overall!=='<suppressed>' && result.overall.verdict==='REJECT') process.exitCode=2;
} catch(e) {console.error('Error: '+e.message); process.exitCode=1;}
