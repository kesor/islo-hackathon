#!/usr/bin/env node
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import './engine.js';
const dir=path.dirname(fileURLToPath(import.meta.url));
const help=`Usage: node cli.mjs --comments FILE --commits FILE [--marker NAME] [--now ISO8601] [--out FILE] [--summary FILE] [--json]\n       node cli.mjs --demo [--json]\n`;
try {
 const args=process.argv.slice(2), opts={}; for(let i=0;i<args.length;i++){const key=args[i]; if(['--help','--demo','--json'].includes(key)){opts[key]=true;continue;} if(!['--comments','--commits','--marker','--now','--out','--summary'].includes(key)||!args[i+1]||args[i+1].startsWith('--')) throw Error(`Invalid argument: ${key}`); opts[key]=args[++i];}
 if(opts['--help']) { process.stdout.write(help); } else {
 const comments=opts['--comments'] || (opts['--demo'] && path.join(dir,'fixtures/review-comments.json')); const commits=opts['--commits'] || (opts['--demo'] && path.join(dir,'fixtures/commits.json')); if(!comments||!commits) throw Error('Both --comments and --commits are required');
 const read=async f=>JSON.parse(await readFile(f,'utf8')); const result=globalThis.CheckCodificationLag.analyze(await read(comments),await read(commits),{marker:opts['--marker'],now:opts['--now'] || (opts['--demo']?'2026-02-01T00:00:00Z':undefined)}); const format=x=>JSON.stringify(x,null,2)+'\n';
 if(opts['--out']) await writeFile(opts['--out'],format(result.diagram)); if(opts['--summary']) await writeFile(opts['--summary'],format(result.summary));
 if(opts['--json']) process.stdout.write(format(result.summary)); else {console.log('fingerprint\tfirst seen\tcodified at\tlag days\trecurrences\tstatus'); for(const c of result.summary.classes) console.log([c.fingerprint,c.first_seen,c.codified_at||'-',c.lag_days,c.recurrences_after_codification,c.status].join('\t'));}
 }
} catch(e) {console.error(`Error: ${e.message}`); process.exitCode=2;}
