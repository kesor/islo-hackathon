import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { analyze, similarity } from './src/analyze.mjs';
const fixture = JSON.parse(readFileSync(new URL('./fixtures/streams.json', import.meta.url)));
const cli = new URL('./cli.mjs', import.meta.url).pathname;
const run = (...args) => spawnSync(process.execPath, [cli,...args], {encoding:'utf8'});
test('fixture clusters, rope, and counts', () => {
  const r = analyze(fixture);
  assert.deepEqual(r.clusters.map(c => [c.admit.id,...c.hold.map(s => s.id)].sort()), [['billing-retry','billing-rounding'],['export-csv','export-index']]);
  assert.deepEqual(r.independent.map(s => s.id), ['dependencies','docs']);
  assert.deepEqual(r.rope.map(s => s.id), ['billing-rounding','export-csv']);
  assert.equal(r.rope.find(s => s.id === 'export-csv').overlap_churn,222);
  assert.deepEqual(r.summary,{streams:6,independent:2,held:2,held_share:0.333,held_value_linked:2,untraced:0,overlap_churn:262});
  assert.equal(analyze(fixture,0.99).clusters.length,0);
  assert.deepEqual(analyze([...fixture].reverse()),r);
});
test('weighted Jaccard and admission ordering', () => {
  const s = (id,state,age_days,files={x:1}) => ({id,state,age_days,files});
  assert.equal(similarity(s('a','open',1,{x:1,y:1}),s('b','open',1,{x:1,z:1})),1/3);
  assert.equal(similarity(s('b','open',1,{x:1,z:1}),s('a','open',1,{x:1,y:1})),1/3);
  assert.equal(analyze([s('open','open',100),s('review','review',10),s('approved','approved',1)]).clusters[0].admit.id,'approved');
  assert.equal(analyze([s('open','open',100),s('review','review',1)]).clusters[0].admit.id,'review');
  assert.equal(analyze([s('young','open',1),s('old','open',10)]).clusters[0].admit.id,'old');
});
test('invalid input and options are rejected', () => {
  for (const bad of [{...fixture[0],id:''},{...fixture[0],state:'merged'},{...fixture[0],files:{x:-1}}]) assert.throws(() => analyze([bad]));
  assert.throws(() => analyze([fixture[0],fixture[0]]),/Duplicate id/);
  assert.throws(() => analyze(fixture,NaN),/Threshold/);
  assert.equal(run('analyze','[]','--threshold','nope').status,1);
  assert.equal(run('bogus').status,1);
  assert.equal(run('--help').status,0);
  assert.deepEqual(JSON.parse(run('--demo','--json').stdout),analyze(fixture));
});
test('git mode compares branch changes since merge base', () => {
  const dir = mkdtempSync(join(tmpdir(),'rope-'));
  const git = (...args) => execFileSync('git',['-C',dir,...args],{stdio:'pipe'});
  try {
    git('init','-b','main'); git('config','user.email','test@example.com'); git('config','user.name','Test');
    writeFileSync(join(dir,'shared'),'base\n'); git('add','.'); git('commit','-m','base');
    git('checkout','-b','one'); writeFileSync(join(dir,'shared'),'base\none\n'); git('commit','-am','one');
    git('checkout','main'); git('checkout','-b','two'); writeFileSync(join(dir,'shared'),'base\ntwo\n'); git('commit','-am','two');
    const result = run('git',dir,'--base','main','one','two','--json');
    assert.equal(result.status,0,result.stderr); const data = JSON.parse(result.stdout);
    assert.equal(data.clusters.length,1); assert.equal(data.summary.held,1); assert.equal(data.summary.untraced,1);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
