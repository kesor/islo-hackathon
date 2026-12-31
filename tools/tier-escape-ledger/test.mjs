import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildReport, sortedJSON, wilsonUpper } from './src/ledger.mjs';
const dir=dirname(fileURLToPath(import.meta.url)), cli=join(dir,'cli.mjs');
const policy=JSON.parse(readFileSync(join(dir,'fixtures/policy.json')));
const fixture=JSON.parse(readFileSync(join(dir,'fixtures/commits-basic.json')));
const commit=(id,date,subject='Change',files=['docs/a.md'],extra={})=>({sha:id.toString(16).padStart(40,'0'),date,subject,body:'',files,...extra});
const call=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
function tmp(fn){const d=mkdtempSync(join(tmpdir(),'tier-ledger-'));try{return fn(d)}finally{rmSync(d,{recursive:true,force:true})}}

test('golden report and both CLI entrypoints are deterministic',()=>{
 const expected=readFileSync(join(dir,'fixtures/expected-report.json'),'utf8');
 assert.equal(sortedJSON(buildReport(fixture,policy)),expected);
 assert.equal(sortedJSON(buildReport([...fixture].reverse(),policy)),expected);
 assert.equal(call('--demo').stdout,expected);
 assert.equal(call('--demo','--json').stdout,expected);
 const other=spawnSync(process.execPath,[join(dir,'src/cli.mjs'),'--demo'],{encoding:'utf8'});assert.equal(other.status,0);assert.equal(other.stdout,expected);
});
test('revert body references and inclusive fix window with shared paths',()=>{
 const a=commit(1,'2026-01-01'), b=commit(2,'2026-01-01','Change',['docs/b.md']), c=commit(3,'2026-01-01','Change',['docs/c.md']);
 const items=[a,b,c,commit(4,'2026-01-15','Fix regression',['docs/a.md']),commit(5,'2026-01-16','Fix regression',['docs/b.md']),commit(6,'2026-01-03','Fix unrelated',['docs/z.md']),commit(7,'2026-01-05','Revert','docs/c.md'.split(),{body:`This reverts commit ${c.sha}.`})];
 const r=buildReport(items,policy);assert.deepEqual(r.escapes.map(e=>[e.reverted_sha_or_fixed_sha,e.mechanism,e.days_after]),[[a.sha,'fix_overlap',14],[c.sha,'revert',4]]);
});
test('Wilson bound, verdicts, fallback, and rank precedence',()=>{
 assert.ok(Math.abs(wilsonUpper(0,100)-.0370)<.0005);
 const commits=Array.from({length:100},(_,i)=>commit(i+1,'2026-01-01'));const p={...policy,escape_ceiling_upper_bound:.04};let r=buildReport(commits,p);assert.equal(r.tiers[0].verdict,'EVIDENCED_SAFE');assert.equal(r.tiers[0].wilson_upper_95,.037);assert.equal(buildReport(commits.slice(0,29),p).tiers[0].verdict,'INSUFFICIENT_SAMPLE');assert.equal(buildReport(commits,policy).tiers[0].verdict,'NOT_YET_EVIDENCED');
 r=buildReport([commit(1,'2026-01-01','Change',['outside'])],policy);assert.equal(r.tiers[1].merged,1);assert.equal(r.tiers[1].verdict,'GATE_REQUIRED');
 r=buildReport([commit(1,'2026-01-01','Change',['docs/a.md','src/a.js'])],policy);assert.equal(r.tiers[0].merged,1);
});
test('policy validation and input errors produce specified exit codes',()=>tmp(d=>{
 for(const bad of [{...policy,tiers:policy.tiers.map(t=>({...t,rank:1}))},{...policy,fallback_tier:'missing'},{...policy,escape_ceiling_upper_bound:1},{...policy,escape_ceiling_upper_bound:0}]){const p=join(d,'policy.json');writeFileSync(p,JSON.stringify(bad));assert.equal(call('--commits',join(dir,'fixtures/commits-basic.json'),'--policy',p).status,1)}
 const p=join(d,'bad.json');writeFileSync(p,'{');assert.equal(call('--commits','missing','--policy',p).status,1);assert.equal(call('--commits','missing','--policy',join(dir,'fixtures/policy.json')).status,2);assert.equal(call('--repo',d,'--since','invalid','--until','2026-01-01','--policy',join(dir,'fixtures/policy.json')).status,1);assert.equal(call('--help').status,0);
}));
test('privacy and explicit review observation',()=>{
 const cs=[commit(1,'2026-01-01','Change',['docs/a'],{review_events:[],author:'Secret Person',email:'secret@example.invalid'}),commit(2,'2026-01-01','Change',['docs/b']),commit(3,'2026-01-01','Change',['docs/c'],{review_events:[{type:'human',reviewer:'secret'}]}),commit(4,'2026-01-01','Change',['docs/d'],{review_events:[{type:'bot'}]})];
 const json=sortedJSON(buildReport(cs,policy));assert.equal(JSON.parse(json).constraint_diversion.low_tier_merges_without_human_review,2);assert.doesNotMatch(json,/author|email|committer|reviewer|secret/i);
});
test('self-contained viewer and generated embedded HTML',()=>tmp(d=>{
 const html=readFileSync(join(dir,'ui/index.html'),'utf8');assert.doesNotMatch(html,/https?:\/\//i);assert.equal(readFileSync(join(dir,'index.html'),'utf8'),html);
 const out=join(d,'out.html'), result=call('--demo','--html',out,'--out',join(d,'out.json'));assert.equal(result.status,0,result.stderr);assert.match(readFileSync(out,'utf8'),/window\.embeddedReport=/);assert.equal(readFileSync(join(d,'out.json'),'utf8'),readFileSync(join(dir,'fixtures/expected-report.json'),'utf8'));
}));
test('git repository cohort and later follow-up',()=>tmp(d=>{
 const git=(...args)=>execFileSync('git',['-C',d,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
 git('init','-q');git('config','user.email','private@example.invalid');git('config','user.name','Private Name');
 const make=(date,subject,text)=>{writeFileSync(join(d,'README.md'),text);git('add','README.md');execFileSync('git',['-C',d,'commit','-qm',subject],{env:{...process.env,GIT_AUTHOR_DATE:date,GIT_COMMITTER_DATE:date}})};
 make('2026-01-01T12:00:00Z','Initial','a');make('2026-01-15T12:00:00Z','Fix typo','b');
 const result=call('--repo',d,'--since','2026-01-01','--until','2026-01-01','--policy',join(dir,'fixtures/policy.json'));assert.equal(result.status,0,result.stderr);const report=JSON.parse(result.stdout);assert.equal(report.tiers[0].merged,1);assert.equal(report.escapes[0].days_after,14);assert.doesNotMatch(result.stdout,/Private|example/);
}));
