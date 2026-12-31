#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {report} from './core.mjs';
const root = fileURLToPath(new URL('.',import.meta.url));
export function main(args) {
  try {
    const opts={}; for (let i=0;i<args.length;i++) { const a=args[i]; if (['--demo','--json','--help'].includes(a)) opts[a]=true; else if (['--events','--codeowners','--from','--to','--format','--out'].includes(a) && args[i+1] && !args[i+1].startsWith('--')) opts[a]=args[++i]; else throw Error(`Invalid option ${a}`); }
    if (opts['--help']) { console.log('Usage: node cli.mjs --events events.json --codeowners CODEOWNERS --from YYYY-MM-DD --to YYYY-MM-DD [--format json|html] [--out path]\n       node cli.mjs --demo [--json]'); return; }
    if (opts['--demo']) Object.assign(opts,{'--events':root+'fixtures/small-two-pools.json','--codeowners':root+'fixtures/codeowners.txt','--from':'2026-01-01','--to':'2026-01-02'});
    if (!opts['--events'] || !opts['--codeowners'] || !opts['--from'] || !opts['--to'] || !['json','html'].includes(opts['--format'] || 'json')) throw Error('Missing arguments or invalid format; use --help');
    const data=report(JSON.parse(readFileSync(opts['--events'],'utf8')),readFileSync(opts['--codeowners'],'utf8'),opts['--from'],opts['--to']);
    const json=JSON.stringify(data,null,2)+'\n';
    const result=opts['--format']==='html' ? readFileSync(root+'ui/index.html','utf8').replace('/* EMBEDDED_REPORT */',`const embeddedReport = ${JSON.stringify(data).replace(/</g,'\\u003c')};`) : json;
    if (opts['--out']) writeFileSync(opts['--out'],result); else process.stdout.write(result);
  } catch(e) { console.error(e.message); process.exitCode=e.exitCode || 2; }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main(process.argv.slice(2));
