import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir=dirname(fileURLToPath(import.meta.url)), cli=join(dir,'cli.mjs');
const run=(...args)=>execFileSync(process.execPath,[cli,...args],{encoding:'utf8'});
test('fixture matches pinned report, including origins, releases, and no identity fields',()=>{
 const output=run('--demo','--json'); assert.equal(output,readFileSync(join(dir,'fixtures/expected.json'),'utf8')); assert.equal(output,run('--demo','--json'));
 const report=JSON.parse(output), [feature,fix,revert,old]=report.commits;
 assert.equal(feature.kind,'value'); assert.deepEqual(feature.attribution,[]);
 assert.equal(fix.attribution[0].origin,feature.commit); assert.equal(fix.attribution[0].cohort,feature.cohort);
 assert.equal(revert.attribution[0].origin,feature.commit); assert.equal(old.attribution[0].cohort,'out-of-window origin');
 assert.deepEqual(report.releases.map(r=>[r.value_lines,r.failure_lines,r.value_slots,r.failure_slots]),[[1,2,1,1],[0,3,0,2]]);
 assert.doesNotMatch(output,/"(?:author|email)"\s*:/i);
});
test('repository CLI, tier cohorts, help and argument errors',()=>{
 const repo=mkdtempSync(join(tmpdir(),'fix-origin-test-'));
 try { execFileSync('bash',[join(dir,'fixtures/create-repo.sh'),repo]); const args=['--repo',repo,'--since','baseline','--until','HEAD','--cohort','tier','--json']; const first=run(...args); assert.equal(first,run(...args)); const data=JSON.parse(first); assert.equal(data.commits[1].attribution[0].cohort,'low'); assert.equal(data.commits[3].attribution[0].cohort,'out-of-window origin'); assert.match(run('--help'),/--since/); assert.notEqual(spawnSync(process.execPath,[cli,'--cohort','bogus']).status,0); const wrapper=join(dir,'bin/fix-origin-attribution.mjs'); assert.equal(execFileSync(process.execPath,[wrapper,...args],{encoding:'utf8'}),first); } finally {rmSync(repo,{recursive:true,force:true});}
});
