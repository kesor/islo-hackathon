import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import core from './core.cjs';
const { analyze } = core;
const cli = fileURLToPath(new URL('./cli.mjs', import.meta.url));
const fixture = fileURLToPath(new URL('./fixtures/sample.json', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
const graph = { reverse_deps: { a: ['b', 'c'], b: ['d'], c: ['d'], d: ['a'] }, prs: [{ id: 1, customer_linked: true, changed_files: ['a', 'a'], declared_blast_radius: ['a'] }] };
test('closure honors depth, converging paths, and cycles', () => {
  assert.deepEqual(analyze(graph, 0).prs[0].closure, ['a']);
  assert.deepEqual(analyze(graph, 1).prs[0].closure, ['a', 'b', 'c']);
  assert.deepEqual(analyze(graph, 2).prs[0].closure, ['a', 'b', 'c', 'd']);
  assert.deepEqual(analyze(graph).prs[0].missed_files, ['b', 'c', 'd']);
  assert.equal(analyze(graph).prs[0].understatement_fraction, 0.75);
});
test('directory boundary, null declarations, empty closures and demand groups', () => {
  const input = { reverse_deps: { 'src/a': ['src/sub/b', 'src2/c'] }, prs: [
    { id: 1, customer_linked: true, changed_files: ['src/a'], declared_blast_radius: ['src/'] },
    { id: 2, customer_linked: true, changed_files: [], declared_blast_radius: null },
    { id: 3, customer_linked: false, changed_files: ['src/a'], declared_blast_radius: ['src/', 'src2/c'] }
  ] };
  const report = analyze(input);
  assert.deepEqual(report.prs.map(p => p.status), ['understated', 'undeclared', 'complete']);
  assert.deepEqual(report.prs[0].missed_files, ['src2/c']);
  assert.equal(report.prs[1].understatement_fraction, 0);
  assert.deepEqual(report.aggregate.customer_linked, { total: 2, complete: 0, failure_demand: 2 });
  assert.deepEqual(report.aggregate.other, { total: 1, complete: 1, failure_demand: 0 });
  assert.equal(report.aggregate.failure_demand, 2);
});
test('validates malformed data and depth', () => {
  assert.throws(() => analyze({}, 1), /reverse_deps/);
  assert.throws(() => analyze(graph, -1), /depth/);
  assert.throws(() => analyze({ ...graph, prs: [{ ...graph.prs[0], declared_blast_radius: undefined }] }), /declared_blast_radius/);
});
test('CLI demo, JSON, gate, depth and help', () => {
  assert.equal(run('--demo').status, 0);
  const json = run(fixture, '--json', '--depth', '1');
  assert.equal(json.status, 0);
  assert.equal(JSON.parse(json.stdout).prs[1].missed_files.length, 1);
  assert.equal(run('--demo', '--gate').status, 2);
  assert.equal(run('--help').status, 0);
  assert.equal(run('--demo', '--depth', '-1').status, 1);
  assert.equal(run('--demo', '--unknown').status, 1);
  assert.equal(run().status, 1);
});
test('gate passes complete declarations and compatibility entry works', () => {
  const complete = JSON.stringify({ reverse_deps: {}, prs: [{ id: 1, customer_linked: false, changed_files: ['a'], declared_blast_radius: ['a'] }] });
  // Exercise CLI file input with a fixture held in a temporary directory.
  const script = `import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'; import {tmpdir} from 'node:os'; import {join} from 'node:path'; import {spawnSync} from 'node:child_process'; const d=mkdtempSync(join(tmpdir(),'blast-radius-')); try { const p=join(d,'input.json'); writeFileSync(p,${JSON.stringify(complete)}); const r=spawnSync(process.execPath,[${JSON.stringify(cli)},p,'--gate']); process.exitCode=r.status; } finally { rmSync(d,{recursive:true,force:true}); }`;
  assert.equal(spawnSync(process.execPath, ['--input-type=module', '-e', script]).status, 0);
  assert.equal(spawnSync(process.execPath, [fileURLToPath(new URL('./analyze.mjs', import.meta.url)), '--demo', '--json'], { encoding: 'utf8' }).status, 0);
});
