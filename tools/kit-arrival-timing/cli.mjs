#!/usr/bin/env node
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {analyze} from './lib/timing.mjs';
const dir=fileURLToPath(new URL('.',import.meta.url));
const usage='Usage: node cli.mjs analyze --events FILE [--rules FILE] [--format json|text]\n       node cli.mjs render --events FILE [--rules FILE] --out FILE\n       node cli.mjs --demo [--json] | --help';
async function json(path) { try { return JSON.parse(await readFile(path,'utf8')); } catch(e) { if(e instanceof SyntaxError) throw new Error(`Invalid JSON in ${path}`); throw e; } }
try {
 const args=process.argv.slice(2); if(args.includes('--help')) { console.log(usage); process.exit(0); }
 const demo=args.includes('--demo'); const command=demo?'analyze':args.shift(); let events=demo?dir+'fixtures/events-sample.json':null,rules=dir+'kit-rules.json',format='json',out=null;
 for(let i=0;i<args.length;i++) { const a=args[i]; if(a==='--demo'||a==='--json') continue; if(!['--events','--rules','--format','--out'].includes(a)||!args[i+1]||args[i+1].startsWith('--')) throw new Error(`Invalid argument: ${a}\n${usage}`); const v=args[++i]; if(a==='--events') events=v; if(a==='--rules') rules=v; if(a==='--format') format=v; if(a==='--out') out=v; }
 if(!['analyze','render'].includes(command)||!events||!['json','text'].includes(format)||(command==='render'&&!out)) throw new Error(usage);
 const data=await json(events), ruleData=await json(rules), result=analyze(data,ruleData);
 if(command==='analyze') console.log(format==='json'?JSON.stringify(result.summary,null,2):Object.entries(result.summary).map(([k,v])=>`${k}: ${typeof v==='object'?JSON.stringify(v):v}`).join('\n'));
 else { const template=await readFile(dir+'ui/template.html','utf8'); const logic=(await readFile(dir+'lib/timing.mjs','utf8')).replaceAll('export ',''); const safe=x=>JSON.stringify(x).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026'); const html=template.replace('/* BUNDLED_LOGIC */',()=>logic).replace('/* EMBEDDED_RESULT */',()=>safe(result)).replace('/* EMBEDDED_RULES */',()=>safe(ruleData)); await writeFile(out,html); }
} catch(e) { console.error(e.message); process.exitCode=e.code && e.code!=='ERR_INVALID_ARG_VALUE'?1:2; }
