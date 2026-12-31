import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeFixture } from './fixtures/make-fixture.mjs';
const dir=dirname(fileURLToPath(import.meta.url)); const cli=join(dir,'cli.mjs'); const template=readFileSync(join(dir,'fixtures/claims.json'),'utf8');
const temp=()=>mkdtempSync(join(tmpdir(),'crt-test-'));
function setup(mirror=false){const f=makeFixture(mirror),root=temp(),claims=join(root,'claims.json');writeFileSync(claims,template.replaceAll('FIXTURE_FIRST_COMMIT',f.first));return {...f,root,claims};}
function invoke(f,extra=[],out=join(f.root,'out')){return spawnSync(process.execPath,[cli,'--repo',f.repo,'--claims',f.claims,'--out',out,...extra],{encoding:'utf8'});}
function result(f,out='out'){return JSON.parse(readFileSync(join(f.root,out,'crt-evidence.json'),'utf8'));}
test('deterministic reports, expected verdicts, privacy and diagram copy',()=>{const f=setup();const diagram=join(f.root,'diagram.json');copyFileSync(join(dir,'fixtures/demo-diagram.json'),diagram);const d=JSON.parse(readFileSync(diagram));d.nodes[0].header='C20';writeFileSync(diagram,JSON.stringify(d));const before=readFileSync(diagram,'utf8');assert.equal(invoke(f,['--diagram',diagram]).status,0);assert.equal(invoke(f,['--diagram',diagram],join(f.root,'out2')).status,0);for(const name of ['crt-evidence.json','crt-evidence.md','diagram-evidence-2024-10-10.json']) assert.equal(readFileSync(join(f.root,'out',name),'utf8'),readFileSync(join(f.root,'out2',name),'utf8')); assert.equal(readFileSync(diagram,'utf8'),before);const report=result(f);assert.equal(report.nodes.find(x=>x.node==='C20').status,'supported');assert.equal(report.nodes.find(x=>x.node==='E11').status,'supported');const e10=report.nodes.find(x=>x.node==='E10');assert.equal(e10.status,'no-data');assert.match(e10.reason,/export/);assert.equal(e10.slope_per_window,null);assert.equal(JSON.parse(readFileSync(join(f.root,'out','diagram-evidence-2024-10-10.json'))).nodes[0].evidence.node,'C20');for(const file of ['crt-evidence.json','crt-evidence.md'])assert.doesNotMatch(readFileSync(join(f.root,'out',file),'utf8'),/Fixture Person|fixture@example\.test/);});
test('mirrored trend contradicts C20',()=>{const f=setup(true);assert.equal(invoke(f).status,0);assert.equal(result(f).nodes.find(x=>x.node==='C20').status,'contradicted');});
test('short windows are insufficient for computable metrics',()=>{const f=setup();assert.equal(invoke(f,['--until','2024-03-31']).status,0);for(const n of result(f).nodes)assert.equal(n.status,n.node==='E10'?'no-data':'insufficient-data');});
test('late registration rejected, bad repo classified',()=>{const f=setup();writeFileSync(f.claims,template.replaceAll('FIXTURE_FIRST_COMMIT',f.later));assert.equal(invoke(f).status,2);assert.equal(invoke({...f,repo:f.root}).status,3);assert.equal(invoke({...f,repo:join(f.root,'missing')}).status,2);});
test('help and demo work',()=>{assert.equal(spawnSync(process.execPath,[cli,'--help']).status,0);const p=spawnSync(process.execPath,[cli,'--demo','--json'],{encoding:'utf8'});assert.equal(p.status,0);assert.equal(JSON.parse(p.stdout).schema,'crt-evidence/1');});
