#!/usr/bin/env node
import './src/core.js';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const usage = 'Usage: node cli.mjs --input FILE [--changelog FILE] [--window-days N] [--min-n N] [--tolerance N] [--as-of UTC] [--format json|text] [--json] [--demo] [--help]';
const args=process.argv.slice(2), opts={}, values=new Set(['--input','--changelog','--window-days','--min-n','--tolerance','--as-of','--format']);
let input, changelog, demo=false, format='text';
try {
  for (let i=0;i<args.length;i++) { const a=args[i]; if (a==='--help') {console.log(usage);process.exit(0);} if(a==='--demo'){demo=true;continue;} if(a==='--json'){format='json';continue;} if(!values.has(a)||i+1===args.length||args[i+1].startsWith('--')) throw Error('usage'); const v=args[++i]; if(a==='--input') input=v; else if(a==='--changelog') changelog=v; else if(a==='--format') format=v; else if(a==='--as-of') opts.asOf=v; else {if(!/^(?:\d+\.?\d*|\.\d+)$/.test(v)) throw Error('usage'); opts[{'--window-days':'windowDays','--min-n':'minN','--tolerance':'tolerance'}[a]]=Number(v);} }
  if ((!input&&!demo)||(input&&demo)||!['text','json'].includes(format)||opts.windowDays!==undefined&&(!Number.isInteger(opts.windowDays)||opts.windowDays<1)||opts.minN!==undefined&&(!Number.isInteger(opts.minN)||opts.minN<1)||opts.tolerance!==undefined&&(opts.tolerance<0||opts.tolerance>1)) throw Error('usage');
  const records=JSON.parse(readFileSync(demo?fileURLToPath(new URL('./fixtures/cliff.json',import.meta.url)):input,'utf8'));
  if(changelog) opts.changelog=JSON.parse(readFileSync(changelog,'utf8'));
  const report=globalThis.WipCliff.analyze(records,opts); console.log(format==='json'?JSON.stringify(report,null,2):globalThis.WipCliff.format(report));
} catch(e) { if(e.message==='usage'){console.error(usage);process.exitCode=2;} else {console.error(e.message);process.exitCode=1;} }
