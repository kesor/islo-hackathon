import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync, execFileSync} from 'node:child_process';
import {analyze} from './src/core.mjs';
const dir=dirname(fileURLToPath(import.meta.url));
const fixture=n=>JSON.parse(readFileSync(join(dir,'fixtures',`events-${n}.json`)));
const cli=(...args)=>spawnSync(process.execPath,[join(dir,'cli.mjs'),...args],{encoding:'utf8'});
test('clean, no check, thin, reverted and human-only',()=>{
 const clean=analyze(fixture('clean')); assert.equal(clean.verdict,'reduced'); assert.ok(clean.share_after<clean.share_before); assert.equal(clean.before.surviving_value_prs,10);
 const no=analyze(fixture('no-codification')); assert.equal(no.verdict,'no_check_codified'); assert.deepEqual(no.uncodified_clusters.map(c=>c.rounds),[10,1]);
 assert.equal(analyze(fixture('thin')).verdict,'insufficient_sample'); assert.equal(analyze(fixture('reverted')).before.surviving_value_prs,9);
 const human=analyze(fixture('human-only')); assert.equal(human.verdict,'not_agent_origin'); assert.equal(human.share_before,0); assert.equal(human.share_after,0);
});
test('CLI errors and exit statuses',()=>{
 assert.equal(cli('--demo').status,0); const thin=cli('--events',join(dir,'fixtures/events-thin.json'),'--json'); assert.equal(thin.status,3); assert.equal(JSON.parse(thin.stdout).verdict,'insufficient_sample');
 const path=join(mkdtempSync(join(tmpdir(),'share-bad-')),'input.json'); const data=fixture('clean'); data.prs[0].rounds[0].commits[0].origin='unknown'; writeFileSync(path,JSON.stringify(data)); const bad=cli('--events',path); assert.equal(bad.status,2); assert.match(bad.stderr,/origin/); assert.equal(cli('--window-days','oops','--demo').status,2); assert.equal(cli('--help').status,0);
});
test('report and standalone HTML do not expose identity or use network',()=>{
 const tmp=mkdtempSync(join(tmpdir(),'share-html-'));const output=join(tmp,'out.html');const result=cli('--demo','--html',output,'--json'); assert.equal(result.status,0); const report=JSON.parse(result.stdout); assert.doesNotMatch(JSON.stringify(report),/"(?:author|login|email|name)"\s*:/i); const html=readFileSync(output,'utf8'); assert.doesNotMatch(html,/https?:|<script\s+src\s*=/i); assert.doesNotMatch(html,/"(?:author|login|email|name)"\s*:/i); assert.match(html,/tabIndex=0/); assert.match(html,/reduced/);
});
test('git trailer adapter agrees with event input',()=>{
 const repo=mkdtempSync(join(tmpdir(),'share-git-')); const git=(...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim(); git('init');git('config','user.email','test@example.invalid');git('config','user.name','Fixture');writeFileSync(join(repo,'x'),'x');git('add','x');git('commit','-m','Correction\n\nAgent-Origin: true');const agent=git('rev-parse','HEAD');git('commit','--allow-empty','-m','Human correction');const human=git('rev-parse','HEAD');const data=fixture('clean');for(const p of data.prs)for(const r of p.rounds)for(const c of r.commits){c.sha=c.origin==='agent'?agent:human;delete c.origin;}const side=join(repo,'reviews.json');writeFileSync(side,JSON.stringify(data));const r=cli('--git',repo,'--reviews',side,'--json');assert.equal(r.status,0,r.stderr);assert.deepEqual(JSON.parse(r.stdout),analyze(fixture('clean')));
});
test('window bounds, mixed origins and unrelated checks',()=>{
 const data=fixture('clean'); data.checks_codified.unshift({pattern_key:'unrelated',merged_at:'2025-01-01'});data.prs[0].rounds[0].commits.push({origin:'human',pattern_keys:['unsafe-default']});const r=analyze(data);assert.equal(r.pattern_key,'unsafe-default');assert.equal(r.before.rounds,10);assert.equal(r.before.agent_rounds,8); data.prs[0].rounds[0].at='2026-01-02';assert.equal(analyze(data).before.rounds,10);data.prs[0].rounds[0].at='2026-01-01';assert.equal(analyze(data).before.rounds,9);
});
