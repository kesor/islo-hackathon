#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
const dir=path.dirname(fileURLToPath(import.meta.url)), base=path.dirname(dir), {parse,analyze}=createRequire(import.meta.url)('./core.js');
const help=`Surviving Throughput Net
  analyze --input commits.jsonl [--bucket week|release] [--window-days 14] [--as-of ISO] [--changelog file] [--format json|md]
  from-git --repo path [--since ISO]
  html --input commits.jsonl --out report.html
  --demo [--json] | --help`;
function options(args, allowed) { const out={}; for(let i=0;i<args.length;i++){const k=args[i]; if(!allowed.includes(k)||out[k]!==undefined||i+1===args.length||args[i+1].startsWith('--')) throw Error(`Invalid option: ${k}`); out[k]=args[++i];} return out; }
function required(o,k){if(!o[k])throw Error(`Missing ${k}`);return o[k];}
function git(repo,args){return execFileSync('git',['-C',repo,...args],{encoding:'utf8',maxBuffer:100*1024*1024,stdio:['ignore','pipe','pipe']});}
function main(args){
 if(!args.length||args.includes('--help')) {console.log(help);return;}
 if(args[0]==='--demo'){if(args.slice(1).some(x=>x!=='--json'))throw Error('Invalid demo option'); console.log(JSON.stringify(analyze(parse(fs.readFileSync(path.join(base,'fixtures/clean-flow.jsonl'),'utf8')),{asOf:'2025-03-01T00:00:00Z'}),null,2));return;}
 const cmd=args.shift();
 if(cmd==='analyze') { const o=options(args,['--input','--bucket','--window-days','--as-of','--changelog','--format']); if(o['--format']&&!['json','md'].includes(o['--format'])) throw Error('Invalid format'); const result=analyze(parse(fs.readFileSync(required(o,'--input'),'utf8')),{bucket:o['--bucket'],windowDays:o['--window-days']===undefined?14:Number(o['--window-days']),asOf:o['--as-of'],changelog:o['--changelog']===undefined?undefined:fs.readFileSync(o['--changelog'],'utf8')}); if(o['--format']==='md'){ console.log('| Bucket | Gross lines | Failure lines | Surviving lines | Net ratio | Flags |\n|---|---:|---:|---:|---:|---|\n'+result.buckets.map(b=>`| ${b.bucket.replace(/\|/g,'\\|')} | ${b.gross_lines} | ${b.failure_lines} | ${b.surviving_value_lines??'censored'} | ${b.net_surviving_ratio===null?'—':b.net_surviving_ratio.toFixed(2)} | ${b.flags.join(', ')} |`).join('\n')); } else console.log(JSON.stringify(result,null,2)); return; }
 if(cmd==='from-git') { const o=options(args,['--repo','--since']), repo=required(o,'--repo'); if(o['--since']&&!Number.isFinite(Date.parse(o['--since'])))throw Error('Invalid --since'); const hashes=git(repo,['log','--format=%H',...(o['--since']?[`--since=${o['--since']}`]:[])]).trim().split('\n').filter(Boolean).reverse(); for(const sha of hashes){const meta=git(repo,['show','-s','--format=%cI%x00%s%x00%b',sha]).trimEnd().split('\0'); const raw=git(repo,['diff-tree','--root','--no-commit-id','--numstat','-r','-z',sha]); const parts=raw.split('\0'); const files=[]; for(let i=0;i<parts.length;i++){const m=/^(\d+|-)\t(\d+|-)\t([\s\S]*)$/.exec(parts[i]);if(!m)continue;let p=m[3]; if(!p){i++;p=parts[++i]||'';} files.push({path:p,added:m[1]==='-'?0:+m[1],deleted:m[2]==='-'?0:+m[2]});} console.log(JSON.stringify({sha,date:meta[0],subject:meta[1],body:meta.slice(2).join('\0'),files}));}return; }
 if(cmd==='html'){const o=options(args,['--input','--out']); const commits=parse(fs.readFileSync(required(o,'--input'),'utf8')); let page=fs.readFileSync(path.join(base,'index.html'),'utf8'); page=page.replace('/* EMBEDDED_DATA */',`window.embeddedCommits=${JSON.stringify(commits).replace(/</g,'\\u003c')};`); fs.writeFileSync(required(o,'--out'),page);return;}
 throw Error(`Unknown command: ${cmd}`);
}
try {main(process.argv.slice(2));} catch(e) {console.error(e.message); process.exitCode=2;}
