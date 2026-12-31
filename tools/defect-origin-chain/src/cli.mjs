import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {report} from './core.mjs';
import {readRepo} from './git.mjs';
const base=fileURLToPath(new URL('../',import.meta.url));
const help=`Usage: node cli.mjs --since YYYY-MM-DD [--until YYYY-MM-DD] [--repo PATH | --fixture FILE] [--window-days N] [--customer-prefix PATH ...] [--format json|text] [--html FILE]\n       node cli.mjs --demo [--json]\n`;
function main(){let o={until:new Date().toISOString().slice(0,10),windowDays:14,customerPrefixes:[],format:'text'}, repo,fixture,html,demo=false; const args=process.argv.slice(2);
 for(let i=0;i<args.length;i++){let k=args[i]; if(k==='--help'){process.stdout.write(help);return;} if(k==='--demo'){demo=true;continue;} if(k==='--json'){o.format='json';continue;} if(!['--repo','--fixture','--since','--until','--window-days','--customer-prefix','--format','--html'].includes(k)||!args[i+1]||args[i+1].startsWith('--')) throw Error(`Invalid argument: ${k}`); const v=args[++i]; if(k==='--repo')repo=v; if(k==='--fixture')fixture=v; if(k==='--since')o.since=v; if(k==='--until')o.until=v; if(k==='--window-days')o.windowDays=Number(v); if(k==='--customer-prefix')o.customerPrefixes.push(v); if(k==='--format')o.format=v; if(k==='--html')html=v; }
 if(demo){if(repo||fixture)throw Error('--demo cannot be combined with --repo or --fixture');fixture=base+'fixtures/small-history.json';o.since ||= '2026-01-01';o.until='2026-01-31';}
 const validDate=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 if(!validDate(o.since)||!validDate(o.until)||o.since>o.until||!Number.isInteger(o.windowDays)||o.windowDays<0||!['json','text'].includes(o.format)||repo&&fixture)throw Error('Invalid arguments: --since is required; dates, window, format and input must be valid.');
 let data; if(fixture)data=JSON.parse(readFileSync(fixture,'utf8'));else {try{data=readRepo(repo||'.');}catch(e){console.error('Cannot read git repository:',e.message);process.exitCode=3;return;}}
 const result=report(data,o), json=JSON.stringify(result,null,2)+'\n'; if(o.format==='json')process.stdout.write(json);else process.stdout.write(`Defect Origin Chain ${o.since} to ${o.until}\n${result.rule}\nCommits: ${result.totals.commits}; value: ${result.totals.valueDemand}; failure: ${result.totals.failureDemand}; customer-visible repairs: ${result.customerVisibleRepairs}\nMedian defect latency (days): ${result.defectLatencyDaysMedian ?? 'unknown'}\n${result.originMerges.map(x=>`${x.originMergeSha} | ${x.paths.join(', ')} | ${x.repairedLines} repaired lines | ratio ${x.repairRatio ?? 'unknown'}`).join('\n')}\n${result.redaction}\n`);
 if(html){const template=readFileSync(base+'ui/index.html','utf8');writeFileSync(html,template.replace('/* EMBEDDED_REPORT */',`window.EMBEDDED_REPORT=${JSON.stringify(result).replace(/</g,'\\u003c')};`));}
}
try{main()}catch(e){console.error(e.message);process.exitCode=2;}
