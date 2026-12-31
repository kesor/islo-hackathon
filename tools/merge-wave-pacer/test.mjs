import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
const dir=dirname(fileURLToPath(import.meta.url)), {analyze}=createRequire(import.meta.url)('./core.js');
const fixture=n=>JSON.parse(readFileSync(join(dir,'fixtures',n+'-repo.json')));
const cli=(...args)=>spawnSync(process.execPath,[join(dir,'cli.mjs'),...args],{encoding:'utf8'});
const path=n=>join(dir,'fixtures',n+'.json');
test('smooth, wave, rework and sparse verdicts',()=>{
 const smooth=analyze(fixture('smooth')); assert.equal(smooth.verdict,'smooth'); assert.equal(smooth.rope_ceiling,null);
 const wave=analyze(fixture('wave')); assert.equal(wave.verdict,'wave'); assert.equal(wave.rope_ceiling,2); assert.equal(wave.windows.filter(w=>w.wave).length,1);
 assert.equal(analyze(fixture('rework-wave')).verdict,'rework-wave'); assert.equal(analyze(fixture('sparse')).verdict,'insufficient-data');
});
test('CLI statuses, malformed indices, stable private JSON',()=>{
 assert.equal(cli('--events',path('sparse-repo')).status,0); const bad=cli('--events',path('malformed')); assert.equal(bad.status,1); assert.match(bad.stderr,/0, 1/);
 const a=cli('--events',path('wave-repo'),'--format','json'), b=cli('--events',path('wave-repo'),'--json'); assert.equal(a.status,2); assert.equal(a.stdout,b.stdout);
 const walk=o=>{if(o&&typeof o==='object') for(const [k,v] of Object.entries(o)){assert.doesNotMatch(k,/author|login|name/i);walk(v);}}; walk(JSON.parse(a.stdout));
 assert.equal(cli('--events',path('rework-wave-repo')).status,0);
});
test('deduplication, zero windows, regex and day buckets',()=>{
 const data=fixture('wave'), report=analyze(data); assert.deepEqual(analyze([...data,data[0]]),report);
 const changed=analyze(data,{customerPattern:'never-match',failurePattern:'customer'}); assert.equal(changed.customer_share_wave,0); assert.equal(changed.verdict,'rework-wave');
 assert.equal(analyze(data,{window:'days'}).windows.length,51);
 assert.throws(()=>analyze(data,{threshold:0}),/threshold/);
});
test('git fallback flags degraded input and counts merge changes',()=>{
 const d=mkdtempSync(join(tmpdir(),'wave-'));
 const git=(...args)=>execFileSync('git',['-C',d,...args],{stdio:'pipe'});
 try {git('init','-q');git('config','user.email','test@example.com');git('config','user.name','Test');writeFileSync(join(d,'base'),'base\n');git('add','.');git('commit','-qm','base');git('checkout','-qb','feature');writeFileSync(join(d,'new'),'one\ntwo\n');git('add','.');git('commit','-qm','feature');git('checkout','-q','-');git('merge','--no-ff','-qm','feature customer','feature');
 const result=cli('--git',d,'--json'); assert.equal(result.status,0,result.stderr); const r=JSON.parse(result.stdout); assert.equal(r.degraded_inputs,true); assert.equal(r.windows[0].merged_lines,2);
 } finally {rmSync(d,{recursive:true,force:true});}
});
test('offline interfaces embed the same engine and do not load external scripts',()=>{
 for(const file of ['index.html','ui/index.html']) {const html=readFileSync(join(dir,file),'utf8'); assert.ok(html.includes(readFileSync(join(dir,'core.js'),'utf8').trim())); assert.doesNotMatch(html,/<script[^>]+src=/i); assert.match(html,/prefers-color-scheme/);}
});

test('offline UI renders wave results without errors',()=>{
 class Element { constructor() {this.children=[];this.hidden=false;this.textContent='';} setAttribute() {} append(...xs){this.children.push(...xs);} replaceChildren(...xs){this.children=xs;} querySelectorAll(){return [];} addEventListener() {} }
 const nodes={}; const document={getElementById:id=>nodes[id] ||= new Element(),createElement:()=>new Element(),createElementNS:()=>new Element()};
 const html=readFileSync(join(dir,'index.html'),'utf8'), scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
 const context={document,console}; runInNewContext(scripts.join('\n')+'\nrender(MergeWavePacer.analyze('+JSON.stringify(fixture('wave'))+'));',context);
 assert.equal(nodes.results.hidden,false); assert.match(nodes.verdict.textContent,/wave/); assert.equal(nodes.rows.children.length,1); assert.ok(nodes.chart.children.length>0); assert.ok(nodes.metrics.children.length>0);
});
