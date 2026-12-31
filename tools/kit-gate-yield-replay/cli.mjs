#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {replay} from './replay.mjs';
const here=fileURLToPath(new URL('.',import.meta.url));
const usage='Usage: node cli.mjs [--demo | --input FILE] [--policy FILE] [--json | --format json|text] [--html FILE]';
try {
 let input,policy={},format='text',html; const args=process.argv.slice(2);
 for(let i=0;i<args.length;i++){const a=args[i]; if(a==='--help'){console.log(usage);process.exit(0)} else if(a==='--demo') input=here+'fixtures/demo.json'; else if(a==='--json') format='json'; else if(['--input','--policy','--format','--html'].includes(a)){if(!args[i+1]||args[i+1].startsWith('--')) throw Error(`missing value for ${a}`);const v=args[++i];if(a==='--input')input=v;else if(a==='--policy')policy=JSON.parse(readFileSync(v,'utf8'));else if(a==='--format')format=v;else html=v} else throw Error(`unknown option ${a}`)}
 if(!input||!['json','text'].includes(format)) throw Error(usage);
 const data=JSON.parse(readFileSync(input,'utf8')), report=replay(data,policy);
 if(html){const template=readFileSync(here+'ui/index.html','utf8');writeFileSync(html,template.replace('/* EMBEDDED_REPORT */',`window.embeddedReport=${JSON.stringify(report).replace(/</g,'\\u003c')};`))}
 if(format==='json') console.log(JSON.stringify(report,null,2)); else {const pct=x=>x===null?'n/a':(100*x).toFixed(1)+'%';console.log(`Kit Gate Yield Replay\nWindow: ${report.window.from} to ${report.window.to}\nOverall yield: ${pct(report.yields.overall.yield)} (n=${report.yields.overall.reviewed})\nKitted yield: ${pct(report.yields.kitted.yield)} (n=${report.yields.kitted.reviewed})\nUnkitted yield: ${pct(report.yields.unkitted.yield)} (n=${report.yields.unkitted.reviewed})\nTP ${report.matrix.TP}  FP ${report.matrix.FP}  FN ${report.matrix.FN}  TN ${report.matrix.TN}\nPrecision: ${pct(report.precision.value)} (${report.precision.status}); recall: ${pct(report.recall.value)} (${report.recall.status})\nProtected rounds: ${report.protected.rounds}; estimated minutes: ${report.protected.minutes ?? 'n/a'}; customer-linked share: ${pct(report.protected.customer_linked_share)}\nExclusions: ${JSON.stringify(report.exclusions)}\nPRs:\n${report.prs.map(p=>`${p.id}: ${p.gate}, ${p.outcome}${p.exclusion ? ` (${p.exclusion})` : ''}`).join('\n')}`)}
} catch(e){console.error(e.message);process.exitCode=2}
