#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

export const stages = ['open_to_request','request_to_first_touch','first_touch_to_approval','approval_to_release'];
const dates = ['opened_at','review_requested_at','first_touch_at','approved_at','merged_at'];
const day = 86400000;
export function parseEvents(text) {
  const rows = [], errors = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    try {
      const x = JSON.parse(line);
      if (!x || typeof x !== 'object' || Array.isArray(x) || !['string','number'].includes(typeof x.pr_id) || String(x.pr_id).trim() === '' || typeof x.repo !== 'string' || !x.repo.trim() || typeof x.size_lines !== 'number' || !Number.isFinite(x.size_lines) || x.size_lines < 0 || ![null,'value','failure'].includes(x.demand_class) || !Object.hasOwn(x,'released_at')) throw Error('invalid fields');
      const ts = dates.map(k => typeof x[k] === 'string' ? Date.parse(x[k]) : NaN);
      if (x.released_at !== null) ts.push(typeof x.released_at === 'string' ? Date.parse(x.released_at) : NaN);
      if (ts.some(v => !Number.isFinite(v)) || ts.some((v,j) => j && v < ts[j-1])) throw Error('invalid timestamps or ordering');
      const h = [(ts[1]-ts[0])/3600000,(ts[2]-ts[1])/3600000,(ts[3]-ts[2])/3600000,x.released_at === null ? 0 : (ts[5]-ts[3])/3600000];
      rows.push({merged:ts[4], released:x.released_at === null ? null : ts[5], demand:x.demand_class, h});
    } catch { errors.push(i+1); }
  });
  if (errors.length) throw new Error(`Invalid row at line${errors.length === 1 ? '' : 's'} ${errors.join(', ')}`);
  return rows.sort((a,b) => a.merged-b.merged);
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t=s; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }; }
function interval(rows, a, b, boot, random) {
  const samples = [], n=rows.length;
  for (let k=0;k<boot;k++) {
    let pos=Math.floor(random()*n), sum=0;
    for (let i=0;i<n;i++) { if (i && random()<1/3) pos=Math.floor(random()*n); sum += rows[pos].h[a]-rows[pos].h[b]; pos=(pos+1)%n; }
    samples.push(sum/n);
  }
  samples.sort((x,y)=>x-y);
  return [samples[Math.floor((boot-1)*0.025)],samples[Math.ceil((boot-1)*0.975)]];
}
export function analyze(rows, options={}) {
  const {windowDays=28,stepDays=7,boot=1000,seed=42,assumedDrum=null}=options;
  const windows=[], migrations=[], random=rng(seed); let confident=null;
  if (!rows.length) return {windows,migrations,freeze_plan: assumedDrum ? {assumed_drum:assumedDrum,latest_confident_drum:null,stale:null} : null};
  const first=Math.floor(rows[0].merged/day)*day, last=rows.at(-1).merged;
  for (let start=first; start+windowDays*day<=last+day; start+=stepDays*day) {
    const end=start+windowDays*day, cohort=rows.filter(r=>r.merged>=start&&r.merged<end);
    const sums=stages.map((_,i)=>cohort.reduce((s,r)=>s+r.h[i],0));
    const total=sums.reduce((a,b)=>a+b,0), value=stages.map((_,i)=>cohort.reduce((s,r)=>s+(r.demand==='value'?r.h[i]:0),0)), failure=stages.map((_,i)=>cohort.reduce((s,r)=>s+(r.demand==='failure'?r.h[i]:0),0));
    const known=value.reduce((a,b)=>a+b,0)+failure.reduce((a,b)=>a+b,0);
    const order=stages.map((_,i)=>i).sort((a,b)=>sums[b]-sums[a]||a-b);
    let status='thin', drum=null;
    if (cohort.length>=20) {
      const ci=interval(cohort,order[0],order[1],boot,random);
      status=ci[0]>0 ? 'confident' : 'unresolved';
      if (status==='confident') {
        const candidate=stages[order[0]];
        if (confident && confident!==candidate) {
          const margin=interval(cohort,order[0],stages.indexOf(confident),boot,random);
          if (margin[0]>0) { migrations.push({at_window_start:new Date(start).toISOString(),from:confident,to:candidate,margin_ci95:margin}); confident=candidate; drum=candidate; }
          else status='unresolved';
        } else { confident=candidate; drum=candidate; }
      }
    }
    const obj=arr=>Object.fromEntries(stages.map((s,i)=>[s,arr[i]]));
    windows.push({start:new Date(start).toISOString(),end:new Date(end).toISOString(),n_prs:cohort.length,stage_hours:obj(sums),stage_share:obj(sums.map(v=>total?v/total:0)),demand_stage_hours:{value:obj(value),failure:obj(failure),unknown:obj(sums.map((v,i)=>v-value[i]-failure[i]))},value_share_of_wait:known?value.reduce((a,b)=>a+b,0)/known:null,customer_linked_released:rows.filter(r=>r.demand==='value'&&r.released!==null&&r.released>=start&&r.released<end).length,drum,status});
  }
  return {windows,migrations,freeze_plan:assumedDrum?{assumed_drum:assumedDrum,latest_confident_drum:confident,stale:confident===null?null:confident!==assumedDrum}:null};
}
function usage() { return `Usage: node cli.mjs --events FILE [--window-days 28] [--step-days 7] [--boot 1000] [--seed 42] [--assumed-drum STAGE] [--format json|md]\n       node cli.mjs --demo [--json]`; }
function main(args) {
  let file, windowDays=28, stepDays=7, boot=1000, seed=42, assumedDrum=null, format='json', demo=false;
  for (let i=0;i<args.length;i++) {
    const a=args[i]; if (a==='--help') { console.log(usage()); return; } if (a==='--demo') {demo=true; continue;} if (a==='--json') {format='json'; continue;}
    if (!['--events','--window-days','--step-days','--boot','--seed','--assumed-drum','--format'].includes(a) || i+1>=args.length) throw Error('usage');
    const v=args[++i]; if(a==='--events') file=v; if(a==='--window-days') windowDays=Number(v); if(a==='--step-days') stepDays=Number(v); if(a==='--boot') boot=Number(v); if(a==='--seed') seed=Number(v); if(a==='--assumed-drum') assumedDrum=v; if(a==='--format') format=v;
  }
  if ((!file&&!demo)||(file&&demo)||![windowDays,stepDays,boot].every(x=>Number.isSafeInteger(x)&&x>0)||!Number.isSafeInteger(seed)||seed<0||seed>4294967295||!['json','md'].includes(format)||(assumedDrum&&!stages.includes(assumedDrum))) throw Error('usage');
  if (demo) file=resolve(dirname(fileURLToPath(import.meta.url)),'fixtures/moved-to-release.jsonl');
  let text; try {text=readFileSync(file,'utf8');} catch {throw Error('usage');}
  const result=analyze(parseEvents(text),{windowDays,stepDays,boot,seed,assumedDrum});
  if (format==='json') console.log(JSON.stringify(result,null,2)); else {
    console.log('# Drum Migration Watch\n\n| Window start | PRs | Drum | Status | Value share | Customer-linked releases |\n|---|---:|---|---|---:|---:|');
    for(const w of result.windows) console.log(`| ${w.start} | ${w.n_prs} | ${w.drum??'—'} | ${w.status} | ${w.value_share_of_wait===null?'—':(100*w.value_share_of_wait).toFixed(1)+'%'} | ${w.customer_linked_released} |`);
    console.log('\nMigrations: '+JSON.stringify(result.migrations)+'\n\nFreeze plan: '+JSON.stringify(result.freeze_plan));
  }
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {try {main(process.argv.slice(2));} catch(e) {if(e.message==='usage'){console.error(usage());process.exitCode=1;}else{console.error(e.message);process.exitCode=2;}}}
