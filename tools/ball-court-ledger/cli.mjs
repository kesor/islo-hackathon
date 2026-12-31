#!/usr/bin/env node
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {ledger, parseEvents, timestamp, InputError, board} from './ledger.mjs';
const usage = `Ball-Court Ledger\nUsage: node cli.mjs --events FILE [--now ISO] [--stale-hours N] [--window-start ISO] [--window-end ISO] [--format json|text|html] [--out FILE]\n       node cli.mjs --demo [--json]\n`;
try {
 const args=process.argv.slice(2), opts={};
 for (let i=0;i<args.length;i++) { const a=args[i]; if (['--help','--demo','--json'].includes(a)) opts[a]=true; else if (['--events','--now','--stale-hours','--window-start','--window-end','--format','--out'].includes(a) && args[i+1] && !args[i+1].startsWith('--')) opts[a]=args[++i]; else throw new InputError(`option ${a}: unknown or missing value`); }
 if (opts['--help']) { process.stdout.write(usage); process.exit(0); }
 const path=opts['--events'] || (opts['--demo'] ? fileURLToPath(new URL('./fixtures/events-basic.jsonl',import.meta.url)) : null);
 if (!path) throw new InputError('option --events: required');
 const now=timestamp(opts['--now'] || (opts['--demo'] ? '2025-01-10T00:00:00Z' : new Date().toISOString()),'--now');
 const start=opts['--window-start'] ? timestamp(opts['--window-start'],'--window-start') : undefined, end=opts['--window-end'] ? timestamp(opts['--window-end'],'--window-end') : undefined;
 const stale=opts['--stale-hours'] === undefined ? 48 : Number(opts['--stale-hours']); if (!Number.isFinite(stale) || stale<0 || opts['--stale-hours']==='') throw new InputError('option --stale-hours: expected nonnegative number');
 const format=opts['--json']?'json':opts['--format'] || (opts['--demo']?'text':'json'); if (!['json','text','html'].includes(format)) throw new InputError('option --format: expected json, text, or html');
 const report=ledger(parseEvents(await readFile(path,'utf8')),{now,start,end,stale});
 let output=format==='json'?JSON.stringify(report,null,2)+'\n':board(report);
 if (format==='html') { const html=await readFile(new URL('./ui/index.html',import.meta.url),'utf8'); output=html.replace('/* EMBED_REPORT */',`loadReport(${JSON.stringify(report).replace(/</g,'\\u003c')});`); }
 if (opts['--out']) { if (opts['--out']===path) throw new InputError('option --out: must differ from input'); await writeFile(opts['--out'],output); } else process.stdout.write(output);
} catch(e) { console.error(e.message); process.exitCode=e instanceof InputError?2:1; }
