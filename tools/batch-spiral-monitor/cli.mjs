#!/usr/bin/env node
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {parse,analyze}=createRequire(import.meta.url)('./core.js');
const help=`Batch Spiral Monitor
Usage: node cli.mjs --demo [--json]
       node cli.mjs analyze --input <prs.jsonl> [--window-days 14] [--format json|html] [--out <path>]
       node cli.mjs --help
Exit: 0 verdict, 2 inconclusive, 1 error.`;
try {
  const args=process.argv.slice(2); if(args.includes('--help')) { console.log(help); process.exit(0); }
  let demo=false, input, days=14, format='json', out;
  for(let i=0;i<args.length;i++) { const a=args[i]; if(a==='analyze' && i===0) continue; if(a==='--demo') demo=true; else if(a==='--json') format='json'; else if(['--input','--window-days','--format','--out'].includes(a)) { if(!args[i+1]||args[i+1].startsWith('--')) throw Error(`Missing value for ${a}`); const v=args[++i]; if(a==='--input') input=v; else if(a==='--window-days') days=Number(v); else if(a==='--format') format=v; else out=v; } else throw Error(`Unknown argument: ${a}`); }
  if(!demo&&!input) throw Error('Provide --input or --demo'); if(demo&&input) throw Error('Choose --input or --demo'); if(!['json','html'].includes(format)) throw Error('Format must be json or html');
  const data=fs.readFileSync(demo?fileURLToPath(new URL('./fixtures/spiral.jsonl',import.meta.url)):input,'utf8');
  const report=analyze(parse(data),days);
  let result=JSON.stringify(report,null,2)+'\n';
  if(format==='html') { const template=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8'); result=template.replace('/* REPORT_DATA */',`window.initialReport=${JSON.stringify(report).replace(/</g,'\\u003c')};`); }
  if(out) fs.writeFileSync(out,result); else process.stdout.write(result);
  process.exitCode=report.overall.verdict==='INCONCLUSIVE'?2:0;
} catch(e) { console.error(`Error: ${e.message}`); process.exitCode=1; }
