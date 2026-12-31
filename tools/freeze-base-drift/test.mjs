import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {execFileSync, spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import './core.js';
const dir=dirname(fileURLToPath(import.meta.url)), read=n=>JSON.parse(readFileSync(join(dir,'fixtures',n),'utf8'));
const prs=read('open_prs.json'), history=read('default_branch_history.json'), report=globalThis.FreezeBaseDrift.report;
const cli=(...a)=>spawnSync(process.execPath,[join(dir,'cli.mjs'),...a],{encoding:'utf8'});
test('fixture ranks, drift and collisions are deterministic',()=>{
 const r=report(prs,history); assert.deepEqual(r,read('expected_report.json')); assert.deepEqual(r.freeze_set,[10,11,12]);
 assert.deepEqual(r.rows.slice(-3).map(x=>x.drift_commits),[29,15,29]); assert.deepEqual(r.totals,{customer_linked_drift:29,failure_demand_drift:15,frozen_collision_pairs:10});
 assert.ok(r.collision_pairs.every(p=>r.freeze_set.includes(p.frozen_pr)&&!r.freeze_set.includes(p.active_pr)&&p.frozen_pr!==p.active_pr));
 assert.deepEqual(report(prs,history,{freeze_fraction:.5}).freeze_set.length,6);
 assert.equal(cli('--demo','--json').stdout,cli('--demo','--json').stdout);
 assert.doesNotMatch(JSON.stringify(r),/"(?:author|committer|reviewer)"/);
});
test('base excluded, commits counted once and pattern changes only buckets',()=>{
 const r=report(prs,history), q=report(prs,history,{customer_link_pattern:'nomatch'}); assert.deepEqual(r.rows.map(x=>x.drift_commits),q.rows.map(x=>x.drift_commits));assert.equal(q.totals.customer_linked_drift,0);
 const h=structuredClone(history);h[0].files.push(h[0].files[0]);assert.deepEqual(report(prs,h),r);
 const missing=structuredClone(prs);missing[0].base_sha='absent-sha'; assert.throws(()=>report(missing,history),/absent-sha/);
 assert.equal(cli('--demo','--prs',join(dir,'fixtures/open_prs.json'),'--history',join(dir,'fixtures/default_branch_history.json')).status,0);
 assert.throws(()=>report(prs.slice(0,3),history),/Fewer than 4/);
});
test('CLI exit codes and invalid input',()=>{
 const tmp=mkdtempSync(join(tmpdir(),'freeze-test-'));try{const p=structuredClone(prs);p[0].base_sha='missing-base';const file=join(tmp,'prs.json');writeFileSync(file,JSON.stringify(p));let r=cli('--prs',file,'--history',join(dir,'fixtures/default_branch_history.json'));assert.equal(r.status,2);assert.match(r.stderr,/missing-base/);writeFileSync(file,JSON.stringify(prs.slice(0,3)));r=cli('--prs',file,'--history',join(dir,'fixtures/default_branch_history.json'));assert.equal(r.status,3);assert.equal(cli('--demo','--format','bad').status,2);}finally{rmSync(tmp,{recursive:true,force:true});}
});
test('git history matches exported first-parent commits including merge',()=>{
 const tmp=mkdtempSync(join(tmpdir(),'freeze-git-')); const git=(...a)=>execFileSync('git',['-C',tmp,...a],{encoding:'utf8'}).trim();try{
 git('init','-q');git('config','user.email','test@example.invalid');git('config','user.name','Test');writeFileSync(join(tmp,'x'),'one');git('add','x');git('commit','-qm','base');const base=git('rev-parse','HEAD');git('checkout','-qb','side');writeFileSync(join(tmp,'x'),'side');git('commit','-qam','side');git('checkout','-q','-');writeFileSync(join(tmp,'y'),'main');git('add','y');git('commit','-qm','main');git('merge','--no-ff','-qm','merge','side');const merge=git('rev-parse','HEAD');const main=git('rev-parse','HEAD^');
 const sample=prs.slice(0,4).map(p=>({...p,base_sha:base,files:[{path:'x',added:1,deleted:0}]})); const pfile=join(tmp,'prs.json'),hfile=join(tmp,'history.json');writeFileSync(pfile,JSON.stringify(sample));const hs=[{sha:merge,committed_at:git('show','-s','--format=%cI',merge),files:['x'],labels:[]},{sha:main,committed_at:git('show','-s','--format=%cI',main),files:['y'],labels:[]},{sha:base,committed_at:git('show','-s','--format=%cI',base),files:['x'],labels:[]}];writeFileSync(hfile,JSON.stringify(hs));const a=cli('--prs',pfile,'--repo',tmp),b=cli('--prs',pfile,'--history',hfile);assert.equal(a.status,0,a.stderr);assert.equal(a.stdout,b.stdout);assert.equal(JSON.parse(a.stdout).rows[0].drift_commits,1);
 }finally{rmSync(tmp,{recursive:true,force:true});}
});
test('offline HTML uses shared engine, example and live slider',()=>{
 const html=readFileSync(join(dir,'index.html'),'utf8'), script=html.match(/<script>([\s\S]*)<\/script>/)[1];const elements={};const el=id=>elements[id] ||= {value:id==='fraction'?'0.25':'',textContent:'',innerHTML:'',classList:{add(){},remove(){}},querySelectorAll(){return[];}};
 const context={document:{getElementById:el,querySelectorAll:()=>[]},console};vm.runInNewContext(script,context);assert.match(el('totals').textContent,/Freeze: #10, #11, #12/);assert.match(el('totals').textContent,/Customer-linked drift: 29; failure-demand drift: 15; collision pairs: 10/);el('fraction').value='0.5';el('fraction').oninput();assert.equal((el('totals').textContent.match(/#/g)||[]).length,6);assert.doesNotMatch(html,/"(?:author|committer|reviewer)"/);
});
