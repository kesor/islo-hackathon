import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { analyze, InputError } from './src/core.mjs';
const band={timezone:'America/Los_Angeles',days:['Mon','Tue','Wed','Thu','Fri'],start:'09:00',end:'17:00'};
const calendar=bands=>({pools:[{pool:'p',bands}]});
const pr=(start,end)=>({id:1,pool:'p',customer_link:'request',review_requested_at:start,first_human_action_at:end,merged_at:null});
const friday=pr('2024-03-09T01:30:00Z','2024-03-11T16:15:00Z');
test('Friday wait splits at the Monday Pacific opening and follows DST',()=>{
 const r=analyze([friday],calendar([band])).prs[0];
 assert.equal(r.t1_queue_h,.25); assert.equal(r.t1_gap_h,62.5); assert.equal(r.class,'calendar_bound'); assert.ok(r.gap_share>=.9);
});
test('inside shift is queue bound',()=>{
 const r=analyze([pr('2024-03-11T16:00:00Z','2024-03-11T17:00:00Z')],calendar([band])).prs[0];
 assert.equal(r.t1_gap_h,0);assert.equal(r.class,'queue_bound');
});
test('additional Berlin coverage uses the union of bands',()=>{
 const berlin={timezone:'Europe/Berlin',days:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],start:'00:00',end:'24:00'};
 const r=analyze([friday],calendar([band,berlin])).prs[0];assert.equal(r.t1_gap_h,0);assert.equal(r.class,'queue_bound');
});
test('spring-forward window counts actual elapsed time',()=>{
 const sunday={timezone:'America/Los_Angeles',days:['Sun'],start:'00:00',end:'04:00'};
 const r=analyze([pr('2024-03-10T08:00:00Z','2024-03-10T11:00:00Z')],calendar([sunday])).prs[0];assert.equal(r.t1_queue_h,3);assert.equal(r.t1_gap_h,0);
});
test('censoring needs a cutoff and excludes the wait from medians',()=>{
 const open=pr('2024-03-11T16:00:00Z',null); open.id=2;
 assert.throws(()=>analyze([open],calendar([band])),InputError);
 const result=analyze([friday,open],calendar([band]),'2024-03-12T18:00:00Z');
 assert.equal(result.prs[1].class,'censored');assert.equal(result.pools[0].median_t1_h,62.75);assert.equal(result.pools[0].censored,1);
});
test('rejects forbidden person fields and reversed timestamps',()=>{
 assert.throws(()=>analyze([{...friday,reviewer:'secret'}],calendar([band])),/reviewer.*1/);
 assert.throws(()=>analyze([{...friday,login:'secret'}],calendar([band])),/login.*1/);
 assert.throws(()=>analyze([pr('2024-03-11T17:00:00Z','2024-03-11T16:00:00Z')],calendar([band])),/Reversed/);
});
test('CLI deterministic, conserves hours, rejects private input before writing',()=>{
 const dir=mkdtempSync(join(tmpdir(),'coverage-'));
 try {
  const cli=new URL('./cli.mjs',import.meta.url).pathname;
  const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  const a=run('--demo','--json'), b=run('--demo','--json'); assert.equal(a.status,0,a.stderr);assert.equal(a.stdout,b.stdout);
  const result=JSON.parse(a.stdout);assert.equal(result.prs.length,12);
  for(const row of result.prs){assert.equal(Math.round((row.t1_gap_h+row.t1_queue_h)*100),Math.round(row.t1_wall_h*100));assert.ok(row.gap_share>=0&&row.gap_share<=1);}
  const input=join(dir,'prs.json'),cal=join(dir,'cal.json'),out=join(dir,'output.json');
  writeFileSync(input,JSON.stringify([{...friday,author:'SENTINEL_NAME'}]));writeFileSync(cal,JSON.stringify(calendar([band])));
  const bad=run('--prs',input,'--calendar',cal,'--out',out);assert.equal(bad.status,2);assert.match(bad.stderr,/author.*1/);assert.ok(!bad.stderr.includes('SENTINEL_NAME'));assert.equal(existsSync(out),false);
  assert.ok(!a.stdout.includes('SENTINEL_NAME'));assert.ok(!readFileSync(new URL('./index.html',import.meta.url),'utf8').includes('SENTINEL_NAME'));
 } finally {rmSync(dir,{recursive:true,force:true});}
});
test('browser embeds exactly the shared pure calculation',()=>{
 const core=readFileSync(new URL('./src/core.mjs',import.meta.url),'utf8').replace('export class InputError','class InputError').replace('export function analyze','function analyze');
 assert.ok(readFileSync(new URL('./index.html',import.meta.url),'utf8').includes(core));
});
