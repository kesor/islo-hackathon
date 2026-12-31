#!/usr/bin/env node
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {analyze, gitEvents} from './src/core.mjs';
const dir=fileURLToPath(new URL('.',import.meta.url));
const help=`Usage: node cli.mjs (--demo | --events FILE | --git REPO --reviews FILE) [--window-days N] [--min-prs N] [--agent-trailer-regex REGEX] [--html OUT] [--json]\n`;
try {
  const args=process.argv.slice(2), opts={};
  for(let i=0;i<args.length;i++){const a=args[i]; if(['--help','--demo','--json'].includes(a)) {if(opts[a]) throw Error(`Duplicate ${a}`); opts[a]=true;} else if(['--events','--git','--reviews','--window-days','--min-prs','--agent-trailer-regex','--html'].includes(a)){if(opts[a]!==undefined || !args[i+1] || args[i+1].startsWith('--')) throw Error(`Invalid ${a}`); opts[a]=args[++i];} else throw Error(`Unknown option ${a}`);}
  if(opts['--help']) {process.stdout.write(help); process.exit(0);}
  if(Number(!!opts['--demo'])+Number(!!opts['--events'])+Number(!!opts['--git'])!==1 || (!!opts['--git'] !== !!opts['--reviews'])) throw Error('Invalid input mode: choose --demo, --events, or --git with --reviews');
  const read=(path,field)=>{try{return JSON.parse(readFileSync(path,'utf8'));}catch(e){throw Error(`Invalid ${field}: ${e.message}`);}};
  let data=read(opts['--demo'] ? dir+'fixtures/events-clean.json' : opts['--events'] || opts['--reviews'],opts['--git']?'reviews':'events');
  if(opts['--git']) data=gitEvents(opts['--git'],data,opts['--agent-trailer-regex'] || '^Agent-Origin:\\s*(?:true|agent)\\s*$');
  const result=analyze(data,{windowDays:opts['--window-days']===undefined?30:Number(opts['--window-days']),minPrs:opts['--min-prs']===undefined?10:Number(opts['--min-prs'])});
  if(opts['--html']) {const template=readFileSync(dir+'index.html','utf8'); const json=JSON.stringify(result).replace(/</g,'\\u003c'); writeFileSync(opts['--html'],template.replace(/<script type="application\/json" id="data">[\s\S]*?<\/script>/,`<script type="application/json" id="data">${json}</script>`));}
  console.log(JSON.stringify(result,null,2)); if(result.verdict==='insufficient_sample') process.exitCode=3;
} catch(e){console.error(e.message); process.exitCode=2;}
