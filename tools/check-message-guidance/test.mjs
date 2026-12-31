import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { audit, classify, overlay } from './cli.mjs';
const dir = dirname(fileURLToPath(import.meta.url));
const fixture = name => join(dir, 'fixtures', name);
const checks = JSON.parse(readFileSync(fixture('checks.json')));
const diff = readFileSync(fixture('window.diff'), 'utf8');
const links = JSON.parse(readFileSync(fixture('links.json')));
const run = (...args) => spawnSync(process.execPath, [join(dir, 'cli.mjs'), ...args], { encoding: 'utf8' });
test('classification requires both replacement and causal clause', () => {
 assert.equal(classify('Use `===` because coercion hides bugs'), 'ACTIONABLE');
 assert.equal(classify('Use "safe" so that types stay clear'), 'ACTIONABLE');
 assert.equal(classify('Do not do that because it breaks'), 'BARE');
 assert.equal(classify('Use `safe`'), 'BARE');
 assert.equal(classify('  '), 'MISSING');
});
test('counts only added hunk lines and partitions fires by link', () => {
 const result = audit(checks, diff, links);
 assert.deepEqual(result.rules.map(r => [r.fires,r.linkedFires,r.unlinkedFires,r.verdict]), [[2,1,1,'REWRITE_MESSAGE'],[1,1,0,'KEEP'],[1,0,1,'REWRITE_MESSAGE'],[0,0,0,'DORMANT']]);
 assert.equal(result.totals.fires, result.totals.linkedFires + result.totals.unlinkedFires);
 assert.equal(audit([{id:'header',pattern:'example@example',message:'',codifiedAt:''}], diff).rules[0].fires, 0);
 assert.deepEqual(result, JSON.parse(readFileSync(fixture('expected-report.json'))));
 assert.deepEqual(overlay(result), JSON.parse(readFileSync(fixture('expected-overlay.json'))));
 const nodes = overlay(result).nodes; assert.equal(new Set(nodes.map(n => n.id)).size, nodes.length); assert.equal(nodes[0].status, 'REWRITE_MESSAGE');
});
test('invalid pattern identifies rule and produces no output files or stdout', () => {
 const temp = mkdtempSync(join(tmpdir(), 'guidance-')); const path = join(temp, 'bad.json');
 // A broken regex is rejected before any report is written.
 const bad = join(temp, 'checks.json');
 return import('node:fs').then(({writeFileSync}) => { writeFileSync(bad, JSON.stringify([{id:'broken',pattern:'[',message:''}])); const p = run('--checks',bad,'--diff',fixture('window.diff'),'--out-json',path); assert.equal(p.status,2); assert.match(p.stderr,/broken/); assert.equal(p.stdout,''); assert.equal(existsSync(path),false); });
});
test('CLI outputs deterministic JSON and demo markdown', () => {
 const one = run('--demo','--json'), two = run('--demo','--json'); assert.equal(one.status,0); assert.equal(one.stdout,two.stdout); assert.equal(one.stdout,readFileSync(fixture('expected-report.json'),'utf8'));
 const demo = run('--demo'); assert.equal(demo.status,0); assert.match(demo.stdout,/\| no-debug \| BARE \| 2 \| 1 \| REWRITE_MESSAGE \|/);
 assert.equal(run('--help').status,0); assert.equal(run('--checks').status,2);
});
