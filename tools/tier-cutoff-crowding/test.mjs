import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import './analysis.js';
const {analyze} = globalThis.TierCutoffCrowding;
const change = (id, size, path = `src/${id}.js`, date = '2026-01-01T00:00:00Z') => ({id, merged_at: date, files: [{path, added: size, deleted: 0}]});
test('cutoff and sensitive paths determine tier', () => {
  const r = analyze([change('low',39), change('at',40), change('auth',1,'src/auth/login.js')]);
  assert.deepEqual(Object.fromEntries(r.changes.map(c=>[c.id,c.tier])), {at:'standard',auth:'standard',low:'low'});
  assert.equal(r.density.excluded_sensitive,1);
});
test('density compares equal bands, excluding sensitive changes', () => {
  assert.equal(analyze([change('a',31),change('b',34),change('c',39),change('d',41),change('e',49)]).density.crowded,false);
  const d=analyze([change('a',31),change('b',34),change('c',39),change('d',41),change('s',35,'security/rules.js')]).density;
  assert.deepEqual([d.below,d.above,d.crowded,d.excluded_sensitive],[3,1,true,1]);
});
test('low-tier siblings are connected by shared files within the window', () => {
  const list=[change('a',20,'src/x','2026-01-01T00:00:00Z'),change('b',20,'src/x','2026-01-03T00:00:00Z'),change('c',20,'src/x','2026-01-05T00:00:00Z'),change('d',40,'src/x','2026-01-01T01:00:00Z')];
  assert.deepEqual(analyze(list).series.map(s=>s.ids),[['a','b','c']]);
  assert.equal(analyze(list,{siblingHours:47}).series.length,0);
});
test('deterministic results do not expose author fields', () => {
  const list=[{...change('b',30,'src/x'),author:'secret'}, {...change('a',31,'src/x'),author:{name:'secret'}}];
  assert.deepEqual(analyze(list),analyze([...list].reverse()));
  assert.doesNotMatch(JSON.stringify(analyze(list)),/author|secret/);
});
test('malformed records and settings are rejected', () => {
  for (const input of [null,{},[change('a',-1)],[change('a',1),change('a',2)],[{...change('a',1),merged_at:'not-a-date'}],[{...change('a',1),files:[]}],[{...change('a',1),files:[{path:'x',added:1.5,deleted:0}]}]]) assert.throws(()=>analyze(input));
  for (const opts of [{cutoff:0},{band:0},{band:2},{siblingHours:-1}]) assert.throws(()=>analyze([],opts));
});
test('CLI demo and input produce JSON; invalid input exits nonzero', async () => {
  const cli = new URL('./cli.mjs',import.meta.url).pathname;
  const fixture = new URL('./fixtures/merged-changes.json',import.meta.url).pathname;
  const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  const demo=run('--demo','--json'); assert.equal(demo.status,0,demo.stderr);
  const fromFile=run('--input',fixture,'--json'); assert.equal(fromFile.status,0,fromFile.stderr);
  assert.deepEqual(JSON.parse(demo.stdout),JSON.parse(fromFile.stdout));
  assert.equal(run('--demo','--cutoff','nope').status,1);
  assert.equal(run('--help').status,0);
  const html=await readFile(new URL('./index.html',import.meta.url),'utf8');
  assert.ok(html.includes(await readFile(new URL('./analysis.js',import.meta.url),'utf8')), 'browser uses the same analyzer');
});
