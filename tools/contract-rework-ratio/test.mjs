import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { diff, extract, reportFromSnapshots, loadSnapshots, manifestFile } from './src/core.mjs';
const base=new URL('.',import.meta.url), cli=new URL('cli.mjs',base).pathname;
const snapshots=JSON.parse(readFileSync(new URL('fixtures/snapshots.json',base)));
const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
test('exact surface diffs and supported extractors',()=>{
 assert.deepEqual(diff({old:'1',same:'x',changed:'a'},{same:'x',changed:'b',added:'2'}),{added:['added'],removed:['old'],changed:['changed']});
 assert.deepEqual(extract('export const foo = 1;\nexport { foo as bar };','js-exports'),{foo:'export const foo = 1;',bar:'export { foo as bar };'});
 assert.deepEqual(extract('__all__ = ["foo"]\ndef foo(a): pass','py-all'),{foo:'def foo(a): pass'});
 assert.deepEqual(extract('  --verbose  more output','cli-help'),{'--verbose':'--verbose  more output'});
 assert.deepEqual(extract('{"a":{"b":1}}','json-keys'),{a:'{"b":1}','a.b':'1'});
});
test('window, changelog and ratio',()=>{
 const r=reportFromSnapshots(snapshots,2); const fourth=r.releases[3];
 assert.equal(fourth.rework_ratio,.5); assert.deepEqual(fourth.rework_symbols.map(s=>s.symbol),['alpha']); assert.deepEqual(fourth.value_symbols.map(s=>s.symbol),['gamma']);
 assert.equal(reportFromSnapshots(snapshots,1).releases[3].rework_ratio,0);
 assert.deepEqual(r.releases[4].unlinked_symbols.map(s=>s.symbol),['beta']); assert.equal(r.releases[4].rework_ratio,1);
 assert.deepEqual(r.releases[5].removed.map(s=>s.symbol),['gamma']); assert.deepEqual(r.releases[5].added.map(s=>s.symbol),['delta']);
 assert.deepEqual(reportFromSnapshots(snapshots,2,'v4','v4').releases[0],fourth);
});
test('CLI output is deterministic, private, and supports formats',()=>{
 const a=run('--demo','--json'), b=run('--demo','--json'); assert.equal(a.status,0,a.stderr); assert.equal(a.stdout,b.stdout); assert.doesNotMatch(a.stdout,/"(?:author|email|name)"\s*:/i);
 assert.match(run('--demo','--format','md').stdout,/\| v4 \| 1 \| 1 \| 0 \| 50\.0%/);
 const html=run('--demo','--format','html'); assert.equal(html.status,0,html.stderr); assert.match(html.stdout,/embedded-report/); assert.doesNotMatch(html.stdout,/https?:\/\//i);
 assert.equal(run('--help').status,0); assert.equal(run('--window','0','--demo').status,1);
});
test('git snapshots match fixture; invalid manifest and empty git fail with specified codes',t=>{
 if(spawnSync('git',['--version']).status!==0){t.skip('git unavailable');return;}
 const root=mkdtempSync(join(tmpdir(),'contract-ratio-')); try {
  const repo=join(root,'repo'); execFileSync(process.execPath,[new URL('fixtures/create-repo.mjs',base).pathname,repo]);
  const manifest=new URL('fixtures/surface.json',base).pathname;
  assert.deepEqual(loadSnapshots(repo,manifestFile(manifest)),snapshots);
  const result=run('--repo',repo,'--manifest',manifest); assert.equal(result.status,0,result.stderr); assert.equal(result.stdout,run('--demo').stdout);
  const bad=join(root,'bad.json'); writeFileSync(bad,JSON.stringify({surfaces:[{glob:'*',extractor:'unknown'}]})); assert.equal(run('--repo',repo,'--manifest',bad).status,1);
  const empty=join(root,'empty'); execFileSync('git',['init','-q',empty]); assert.equal(run('--repo',empty,'--manifest',manifest).status,2);
 } finally { rmSync(root,{recursive:true,force:true}); }
});
test('offline UI uses JSON ratios directly for SVG width and reference',()=>{
 const ui=readFileSync(new URL('ui/index.html',base),'utf8'); assert.doesNotMatch(ui,/https?:\/\//i); assert.match(ui,/r\.rework_ratio\*300/); assert.match(ui,/x1="225"/); assert.match(ui,/data-sort/);
});
