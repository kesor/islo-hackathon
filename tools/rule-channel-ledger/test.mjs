import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyze } from './cli.mjs';
const cli = fileURLToPath(new URL('./cli.mjs', import.meta.url));
const demo = JSON.parse(readFileSync(new URL('./fixtures/demo.json', import.meta.url)));
const c = (date, message, ...files) => ({date, message, files});
test('demo counts repeats, channels and monthly unique hits', () => {
 const r=analyze(demo); assert.equal(r.schema,'rule-channel-ledger/v1'); assert.equal(r.channels.prose.recurrenceRate,.5); assert.equal(r.channels.check.recurrenceRate,.25); assert.equal(r.verdict,'prose-leaking'); assert.deepEqual(r.monthly.map(x=>x.hits),[3,0]); assert.equal(r.commits,12);
});
test('censored and unmeasurable events are excluded', () => {
 const r=analyze([c('2026-01-01','rule','RULES.md','src/a.js'),c('2026-01-02','fix','src/a.js'),c('2026-01-03','rule','RULES.md'),c('2026-01-04','check','tests/a.test.js','src/b.js')],{horizonDays:30,minSample:1});
 assert.equal(r.channels.prose.censored,1); assert.equal(r.channels.prose.unmeasurable,1); assert.equal(r.channels.prose.measurable,0); assert.equal(r.channels.check.censored,1); assert.equal(r.verdict,'insufficient-evidence'); assert.equal(r.monthly[0].hits,0);
});
test('decision threshold includes .2 and detects either leaking channel', () => {
 const events=[]; for(let i=0;i<5;i++){events.push(c('2026-01-01','rule','RULES.md',`src/p${i}.js`));events.push(c('2026-01-01','check','tests/a.test.js',`src/c${i}.js`));} events.push(c('2026-01-02','fix','src/c0.js'),c('2026-03-01','end','end.txt'));
 assert.equal(analyze(events,{minSample:5}).verdict,'check-leaking'); assert.equal(analyze(events,{minSample:6}).verdict,'insufficient-evidence'); events.push(c('2026-01-03','fix','src/p0.js')); assert.equal(analyze(events,{minSample:5}).verdict,'no-channel-difference');
});
test('same repair commit is counted once monthly across matching events',()=>{
 const r=analyze([c('2026-01-01','rules and checks','RULES.md','tests/a.test.js','src/a.js'),c('2026-01-02','fix','src/a.js'),c('2026-02-01','end','end.txt')],{minSample:1});assert.equal(r.channels.prose.recurred,1);assert.equal(r.channels.check.recurred,1);assert.equal(r.monthly[0].hits,1);
});
test('git history and JSON CLI output never expose identities',()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'ledger-')); const git=(...args)=>execFileSync('git',['-C',dir,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
 try {git('init','-q');git('config','user.name','Secret Person');git('config','user.email','secret@example.com');mkdirSync(path.join(dir,'src'));writeFileSync(path.join(dir,'RULES.md'),'rule\n');writeFileSync(path.join(dir,'src/a.js'),'one\n');git('add','.');git('commit','-qm','document correction');writeFileSync(path.join(dir,'src/a.js'),'two\n');git('commit','-qam','fix bug');
 const raw=execFileSync(process.execPath,[cli,'--repo',dir,'--horizon-days','1'],{encoding:'utf8'});const report=JSON.parse(raw);assert.equal(report.schema,'rule-channel-ledger/v1');assert.equal(report.commits,2);assert.equal(report.channels.prose.events,1);assert.doesNotMatch(raw,/Secret Person|secret@example\.com/);
 const demoOut=JSON.parse(execFileSync(process.execPath,[cli,'--from-json',fileURLToPath(new URL('./fixtures/demo.json',import.meta.url)),'--json'],{encoding:'utf8'}));assert.equal(demoOut.channels.prose.recurrenceRate,.5);
 } finally {rmSync(dir,{recursive:true,force:true})}
});
test('invalid options and input fail cleanly',()=>{assert.equal(spawnSync(process.execPath,[cli,'--wat']).status,2);assert.equal(spawnSync(process.execPath,[cli,'--horizon-days','0']).status,2);assert.throws(()=>analyze([{date:'bad',files:[]}]));});
