#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { analyze, fromGit } from './core.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const help=`Pattern Replication Fan-Out\n\n  cli.mjs --demo [--json]\n  cli.mjs analyze --fixture FILE [--json] [--min-fanout N] [--codified FILE] [--reviews FILE]\n  cli.mjs analyze --repo PATH --range BASE..HEAD [--json] [--min-fanout N] [--codified FILE] [--reviews FILE]\n  cli.mjs html --fixture FILE --out FILE [--min-fanout N] [--codified FILE] [--reviews FILE]\n`;
const read=p=>JSON.parse(readFileSync(p,'utf8'));
export function main(args) {
  if (!args.length || args.includes('--help')) { console.log(help); return; }
  let command=args[0], rest=args.slice(1); if(command==='--demo'){command='analyze';rest=['--fixture',resolve(root,'fixtures/small-spread.json'),...rest];}
  if(!['analyze','html'].includes(command)) throw Error('unknown command');
  const options={}; for(let i=0;i<rest.length;i++){const key=rest[i]; if(!['--fixture','--repo','--range','--json','--min-fanout','--codified','--reviews','--out'].includes(key)||key in options) throw Error(`invalid option ${key}`); if(key==='--json') options[key]=true; else {if(!rest[i+1] || rest[i+1].startsWith('--')) throw Error(`missing value for ${key}`); options[key]=rest[++i];}}
  if (!!options['--fixture'] === !!options['--repo']) throw Error('provide exactly one of --fixture or --repo');
  if (options['--repo'] && !options['--range']) throw Error('missing --range');
  if (options['--fixture'] && options['--range']) throw Error('--range requires --repo');
  if(command==='html' && (!options['--fixture'] || !options['--out'])) throw Error('html requires --fixture and --out');
  if(command==='analyze' && options['--out']) throw Error('--out requires html');
  const data=options['--fixture']?read(options['--fixture']):fromGit(options['--repo'],options['--range']);
  if(options['--codified']) {const c=read(options['--codified']); data.codified=Array.isArray(c)?c:c.sites;}
  if(options['--reviews']) data.review_events=read(options['--reviews']);
  const result=analyze(data,options['--min-fanout']===undefined?3:Number(options['--min-fanout']));
  if(command==='html') {const template=readFileSync(resolve(root,'index.html'),'utf8'); const payload=JSON.stringify(result).replace(/</g,'\\u003c'); writeFileSync(options['--out'],template.replace('/* EMBEDDED_RESULT */ null',`/* EMBEDDED_RESULT */ ${payload}`)); console.log(`Wrote ${options['--out']}`);}
  else if(options['--json']) console.log(JSON.stringify(result,null,2));
  else {console.log(`Added hunks: ${result.totals.added_hunks}; clone hunks: ${result.totals.clone_hunks} (${(result.totals.clone_share*100).toFixed(1)}%)`); console.log(`Review events: ${result.totals.review_events_available?'provided':'unavailable'}`); for(const s of result.sources) console.log(`${s.site_id}  clones=${s.clones} rework=${s.rework_clones} score=${s.fanout_score}${s.codified?' [codified]':''}`);}
}
try {main(process.argv.slice(2));} catch(e) {console.error(`Error: ${e.message}`); process.exitCode=2;}
