#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const iso = s => typeof s === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,19) === s.slice(0,19);
const median = a => { const b = [...a].sort((x,y)=>x-y), n=b.length; return n%2 ? b[(n-1)/2] : (b[n/2-1]+b[n/2])/2; };
export function report(input, {by='area', start=null, end=null}={}) {
  if (!['area','size','link'].includes(by) || (start!==null && !iso(start)) || (end!==null && !iso(end)) || (start && end && Date.parse(start)>=Date.parse(end))) throw Error('Invalid grouping or window');
  const rows=[], errors=[];
  input.split(/\r?\n/).forEach((line,i)=>{
    if (!line.trim()) return;
    try {
      const x=JSON.parse(line);
      if (!x || typeof x !== 'object' || Array.isArray(x) || typeof x.pr_ref !== 'string' || !x.pr_ref || typeof x.area !== 'string' || !x.area.trim() || /@|https?:\/\//i.test(x.area) || !Number.isSafeInteger(x.changed_lines) || x.changed_lines<0 || !['value','failure','none'].includes(x.customer_link) || !iso(x.requested_at) || !(x.first_human_touch_at===null || iso(x.first_human_touch_at)) || !(x.merged_at===null || iso(x.merged_at))) throw Error();
      const request=Date.parse(x.requested_at), touch=x.first_human_touch_at===null?null:Date.parse(x.first_human_touch_at), merge=x.merged_at===null?null:Date.parse(x.merged_at);
      if ((touch!==null && touch<request) || (merge!==null && merge<request) || (touch!==null && merge!==null && touch>merge)) throw Error();
      rows.push({area:x.area, size:x.changed_lines<=50?'0–50':x.changed_lines<=200?'51–200':'201+', link:x.customer_link, request, touch});
    } catch { errors.push(i+1); }
  });
  if(errors.length) throw Error(`Invalid input on line${errors.length===1?'':'s'}: ${errors.join(', ')}`);
  const selected=rows.filter(x=>(!start||x.request>=Date.parse(start)) && (!end||x.request<Date.parse(end)));
  const reviewed=selected.filter(x=>x.touch!==null).map(x=>({...x,hours:(x.touch-x.request)/3600000}));
  const total=reviewed.reduce((s,x)=>s+x.hours,0), groups=new Map();
  for(const x of reviewed) { const key=x[by]; if(!groups.has(key)) groups.set(key,[]); groups.get(key).push(x.hours); }
  const segments=[...groups].map(([segment,values])=>({segment,count:values.length,wait_hours:values.reduce((a,b)=>a+b,0),median_hours:median(values)})).sort((a,b)=>b.wait_hours-a.wait_hours||a.segment.localeCompare(b.segment));
  const medianOrder=[...segments].sort((a,b)=>b.median_hours-a.median_hours||a.segment.localeCompare(b.segment));
  segments.forEach((x,i)=>{x.wait_mass_share=total?x.wait_hours/total:0; x.mass_rank=i+1; x.median_rank=medianOrder.indexOf(x)+1;});
  const sorted=reviewed.map(x=>x.hours).sort((a,b)=>a-b), threshold=sorted.length?sorted[Math.ceil(sorted.length*.9)-1]:null, tail=sorted.filter(x=>x>=threshold), tailMass=tail.reduce((a,b)=>a+b,0);
  return {window:{start,end,by,basis:'requested_at',end_exclusive:true},counts:{total:selected.length,reviewed:reviewed.length,open_unreviewed:selected.length-reviewed.length},segments,tail_decile:sorted.length?{p90_hours:threshold,count:tail.length,count_share:tail.length/sorted.length,wait_hours:tailMass,mass_share:total?tailMass/total:0}:null,median_mass_disagreement:segments.filter(x=>Math.abs(x.mass_rank-x.median_rank)>=2).map(x=>({segment:x.segment,mass_rank:x.mass_rank,median_rank:x.median_rank})),unlinked_and_open:{unlinked:selected.filter(x=>x.link==='none').length,open_unreviewed:selected.filter(x=>x.touch===null).length,unlinked_open:selected.filter(x=>x.link==='none'&&x.touch===null).length}};
}
export function main(args) {
  try {
    const opts={by:'area',format:'text'}, flags={'--input':'input','--by':'by','--window-start':'start','--window-end':'end','--format':'format','--out':'out'};
    for(let i=0;i<args.length;i++) {const a=args[i]; if(a==='--help'){console.log('Usage: wait-mass-pareto --input FILE [--by area|size|link] [--window-start ISO] [--window-end ISO] [--format text|json] [--out FILE] [--demo] [--json]');return 0;} if(a==='--demo'){opts.input=resolve(here,'fixtures/sample-prs.jsonl');continue;} if(a==='--json'){opts.format='json';continue;} if(!flags[a] || !args[i+1] || args[i+1].startsWith('--')) throw Error(`Invalid option: ${a}`); opts[flags[a]]=args[++i]; }
    if(!opts.input || !['text','json'].includes(opts.format)) throw Error('Input and valid format are required');
    const data=report(readFileSync(opts.input,'utf8'),opts);
    const output=opts.format==='json'?JSON.stringify(data,null,2)+'\n':`Review queue wait mass (${data.window.by})\nReviewed: ${data.counts.reviewed}; unreviewed: ${data.counts.open_unreviewed}\n${data.segments.map(x=>`${x.segment}: ${x.wait_hours.toFixed(2)} hours (${(100*x.wait_mass_share).toFixed(1)}%), median ${x.median_hours.toFixed(2)} hours`).join('\n')}\n${data.tail_decile?`P90 tail: ${data.tail_decile.count} PRs, ${(100*data.tail_decile.mass_share).toFixed(1)}% of wait hours`:'No reviewed PRs'}\n`;
    if(opts.out) writeFileSync(opts.out,output); else process.stdout.write(output); return 0;
  } catch(e) {console.error(e.message);return 2;}
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) process.exitCode=main(process.argv.slice(2));
