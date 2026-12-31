import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import './core.js';
const dir=dirname(fileURLToPath(import.meta.url)), cli=join(dir,'cli.mjs'), fixtures=join(dir,'fixtures');
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
const h=JSON.parse(readFileSync(join(fixtures,'history.json'),'utf8'));
const pr=JSON.parse(readFileSync(join(fixtures,'pr-omitted.json'),'utf8'));
test('check receipts and exit codes',()=>{
  const complete=run('check','--history',join(fixtures,'history.json'),'--pr',join(fixtures,'pr-complete.json'),'--json');
  assert.equal(complete.status,0); assert.deepEqual(JSON.parse(complete.stdout).omissions,[]);
  const omitted=run('check','--history',join(fixtures,'history.json'),'--pr',join(fixtures,'pr-omitted.json'),'--json');
  assert.equal(omitted.status,1); const receipt=JSON.parse(omitted.stdout);
  assert.equal(receipt.schema,'co-change-sentinel/v1');
  assert.deepEqual(receipt.omissions,[{partner:'test/widget.test.js',touched_by:['src/widget.js'],confidence:0.9,support:9}]);
  assert.deepEqual(receipt.rolled_yield_receipt,{complete:false,omitted_count:1});
});
test('support threshold, file cap, deduplication and discarded author fields',()=>{
  const hist=[1,2].map(i=>({sha:String(i),date:`2026-01-0${i}`,subject:'change',files:['a','a','b'],author:'PRIVATE_AUTHOR'}));
  hist.push({sha:'large',date:'2026-01-03',subject:'change',files:['a','b',...Array.from({length:39},(_,i)=>`f${i}`)],author:'PRIVATE_AUTHOR'});
  const receipt=CoChangeSentinel.analyze(hist,{id:1,changed_files:['a'],author:'PRIVATE_AUTHOR'});
  assert.deepEqual(receipt.omissions,[]); assert.equal(receipt.escaped_demand.merged_changes,2); assert.ok(!JSON.stringify(receipt).includes('PRIVATE_AUTHOR'));
});
test('calibration is deterministic and detects all three seeded escapes',()=>{
  const args=['calibrate','--history',join(fixtures,'history.json'),'--json'];
  const a=run(...args), b=run(...args); assert.equal(a.status,0); assert.equal(a.stdout,b.stdout);
  const r=JSON.parse(a.stdout); assert.equal(r.escaped_demand.count,3); assert.deepEqual(r.escaped_demand.attributions.map(x=>x.commit),['producer-1','producer-2','producer-3']);
  assert.equal(r.calibration.catch_rate,1);
});
test('escape attribution uses prior evidence, window, and distinct producing changes',()=>{
  const hist=[...h, {sha:'late',date:'2026-04-01',subject:'fix too late',files:['src/item1.js','test/item1.js']}];
  const r=CoChangeSentinel.analyze(hist,pr); assert.equal(r.escaped_demand.count,3); assert.equal(r.escaped_demand.attributions.length,3);
  const early=[{sha:'producer',date:'2026-01-01',subject:'feature',files:['a']},{sha:'fix',date:'2026-01-02',subject:'fix',files:['a','b']},...Array.from({length:4},(_,i)=>({sha:`later${i}`,date:`2026-02-0${i+1}`,subject:'change',files:['a','b']}))];
  assert.equal(CoChangeSentinel.analyze(early,pr).escaped_demand.count,0);
});
test('invalid input returns status 2 and stderr',()=>{
  const missing=run('check','--history',join(fixtures,'history.json')); assert.equal(missing.status,2); assert.match(missing.stderr,/--pr/);
  const d=mkdtempSync(join(tmpdir(),'sentinel-')); try {const bad=join(d,'bad.json');writeFileSync(bad,'{');const out=run('calibrate','--history',bad);assert.equal(out.status,2);assert.match(out.stderr,/JSON/);const threshold=run('calibrate','--history',join(fixtures,'history.json'),'--min-confidence','2');assert.equal(threshold.status,2);} finally {rmSync(d,{recursive:true,force:true})}
});
test('git repository input produces matching historical associations',()=>{
  const d=mkdtempSync(join(tmpdir(),'sentinel-git-')); try {
    const git=(...args)=>execFileSync('git',['-C',d,...args],{encoding:'utf8',stdio:'pipe'});
    git('init'); git('config','user.name','Private Person');git('config','user.email','private@example.test');
    for(let i=0;i<3;i++){writeFileSync(join(d,'a'),String(i));writeFileSync(join(d,'b'),String(i));git('add','a','b');git('commit','-m','change')}
    const p=join(d,'pr.json');writeFileSync(p,JSON.stringify({id:7,changed_files:['a']}));
    const out=run('check','--repo',d,'--pr',p,'--json');assert.equal(out.status,1,out.stderr);const receipt=JSON.parse(out.stdout);assert.equal(receipt.omissions[0].support,3);assert.ok(!out.stdout.includes('Private Person'));
  } finally {rmSync(d,{recursive:true,force:true})}
});
test('demo succeeds and embedded UI engine matches CLI engine',()=>{
  assert.equal(run('--demo').status,0);
  const html=readFileSync(join(dir,'index.html'),'utf8'), core=readFileSync(join(dir,'core.js'),'utf8');assert.ok(html.includes(core));
});
