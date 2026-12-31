#!/usr/bin/env node
import './core.js';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const help=`Rope Pull Test\nUsage: node cli.mjs analyze <events.json> [--window-days 28] [--max-lag 14] [--target-lead-days 5] [--permutations 999] [--seed 42] [--format json|text|html] [--out file]\n       node cli.mjs --demo [--json]\n`;
try {
  const args=process.argv.slice(2); if(args.includes('--help')) {console.log(help);process.exit(0);}
  let path; if(args[0]==='--demo'){path=fileURLToPath(new URL('./fixtures/pull-rope.json',import.meta.url));args.shift();} else if(args.shift()==='analyze' && args[0] && !args[0].startsWith('--')) path=args.shift(); else throw Error('Expected analyze <events.json> or --demo');
  const opts={}, keys={'--window-days':'windowDays','--max-lag':'maxLag','--target-lead-days':'targetLeadDays','--permutations':'permutations','--seed':'seed'}; let format='text',out;
  while(args.length){const flag=args.shift();if(flag==='--json'){format='json';continue;} if(!(flag in keys)&&flag!=='--format'&&flag!=='--out')throw Error('Unknown option');const v=args.shift();if(v===undefined||v.startsWith('--'))throw Error('Missing option value');if(flag in keys){if(!/^(?:\d+\.?\d*|\.\d+)$/.test(v))throw Error('Invalid number');opts[keys[flag]]=Number(v);} else if(flag==='--format')format=v;else out=v;}
  if(!['json','text','html'].includes(format))throw Error('Invalid format');
  const result=globalThis.RopePull.analyze(JSON.parse(readFileSync(path,'utf8')),opts); const json=JSON.stringify(result,null,2)+'\n';
  const text=`Verdict: ${result.verdict}\nWIP: ${result.wip.current}; slope/week: ${result.wip.slope_per_week.toFixed(2)}\nValue landings/day: ${result.littles.landings_per_day_value.toFixed(2)}; rope cap: ${result.rope_cap ?? 'unavailable'}\nFailure landings excluded: ${result.failure_landings_excluded}\n`;
  const output=format==='json'?json:format==='text'?text:`<!doctype html><html lang="en"><meta charset="utf-8"><title>Rope Pull Test</title><h1>Rope Pull Test</h1><pre>${text}</pre></html>\n`;
  if(out)writeFileSync(out,output);else process.stdout.write(output);process.exitCode=result.verdict==='push'?1:0;
} catch(e){console.error('Error: '+e.message);process.exitCode=2;}
