#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs';
import {report} from './clock.mjs';
const usage=`Usage: node cli.mjs --demo [--json] | --input FILE --window-start ISO --window-end ISO [--format text|json] [--bot LOGIN] [--html FILE]\n`;
export function main(args) {
  try {
    let input,start,end,format='text',html,demo=false,bots=[];
    for(let i=0;i<args.length;i++){const a=args[i]; if(a==='--help'){console.log(usage);return 0;} else if(a==='--demo')demo=true; else if(a==='--json')format='json'; else if(['--input','--window-start','--window-end','--format','--html','--bot'].includes(a)){const v=args[++i];if(!v || v.startsWith('--'))throw Error(`${a}: missing value`); if(a==='--input')input=v;else if(a==='--window-start')start=v;else if(a==='--window-end')end=v;else if(a==='--format')format=v;else if(a==='--html')html=v;else bots.push(v);} else throw Error(`unknown option ${a}`); }
    if(!['text','json'].includes(format))throw Error('--format: expected text or json');
    if(demo){input ??= new URL('./fixtures/three-round-author-bound.json',import.meta.url);start ??= '2026-01-01T00:00:00Z';end ??= '2026-01-20T00:00:00Z';}
    if(!input||!start||!end)throw Error('input, window-start and window-end are required');
    const result=report(JSON.parse(readFileSync(input,'utf8')),start,end,bots);
    if(html){let template=readFileSync(new URL('./index.html',import.meta.url),'utf8');template=template.replace(/\/\* REPORT_DATA \*\/ [^;]*;/,`/* REPORT_DATA */ ${JSON.stringify(result).replace(/</g,'\\u003c')};`);writeFileSync(html,template);}
    if(format==='json')console.log(JSON.stringify(result,null,2));else console.log(`Bounce State Clock\nPRs: ${result.pr_count}; closed loops: ${result.loops_closed}; open censored: ${result.loops_open_censored}\nDominant side: ${result.dominant_side}\nDwell days: ${JSON.stringify(result.dwell_days_by_state)}\n${result.recommendation_text}`);
    return 0;
  } catch(e){console.error(e.message);return e.emptyWindow?3:2;}
}
if(process.argv[1] && new URL(`file://${process.argv[1]}`).href===import.meta.url) process.exitCode=main(process.argv.slice(2));
