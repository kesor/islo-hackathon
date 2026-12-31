import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = dirname(fileURLToPath(import.meta.url));
const cli = join(dir, 'cli.mjs');
const classifier = join(dir, 'fixtures/classifier.json');
function run(...args) { return spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' }); }
function fixture(t) {
  const repo = mkdtempSync(join(tmpdir(), 'receipt-test-'));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  execFileSync('bash', [join(dir, 'fixtures/setup.sh'), repo]);
  return repo;
}
function args(repo) { return ['--repo', repo, '--base', 'base', '--since', '2020-01-01', '--approvals', join(repo, 'approvals.json'), '--classifier', classifier]; }
test('demo is deterministic and identifies covered, escalated and unstamped merges', () => {
  const a = run('--demo'), b = run('--demo');
  assert.equal(a.status, 1); assert.equal(a.stdout, b.stdout);
  const report = JSON.parse(a.stdout);
  assert.deepEqual(report.merges.map(m => m.status).sort(), ['covered','covered','covered','escalated','unstamped']);
  assert.deepEqual(report.counts, { low: 2, medium: 1, high: 2 });
  assert.equal(report.escalations[0].approved_tier, 'low'); assert.equal(report.escalations[0].merged_tier, 'high');
  assert.deepEqual(report.escalations[0].outcomes, ['customer-4']); assert.equal(report.failure_demand.known_gate_minutes, 15);
  assert.doesNotMatch(a.stdout, /author|reviewer|email/i);
});
test('only valid prior stamps cover merges and lower merged tier is not covered', t => {
  const repo = fixture(t); const file = join(repo, 'approvals.json'); const stamps = JSON.parse(readFileSync(file));
  stamps.events[0].tier = 'high'; stamps.events[1].at = '2030-01-01T00:00:00Z';
  writeFileSync(file, JSON.stringify(stamps)); const result = run(...args(repo), '--json');
  assert.equal(result.status, 1); const report = JSON.parse(result.stdout);
  assert.equal(report.merges.find(m => m.sha === stamps.events[0].merge).status, 'decreased');
  assert.equal(report.merges.find(m => m.sha === stamps.events[1].merge).status, 'unstamped');
});
test('zero escalation returns 0; malformed inputs return 2', t => {
  const repo = fixture(t); const file = join(repo, 'approvals.json'); const stamps = JSON.parse(readFileSync(file));
  stamps.events[3].tier = 'high'; writeFileSync(file, JSON.stringify(stamps));
  assert.equal(run(...args(repo), '--json').status, 0);
  assert.equal(run(...args(repo), '--since').status, 2);
  stamps.events[0].tier = 'unknown'; writeFileSync(file, JSON.stringify(stamps));
  assert.equal(run(...args(repo), '--json').status, 2);
  assert.equal(run('--help').status, 0);
});
test('HTML report embeds escaped data and no external scripts', t => {
  const repo = fixture(t), file = join(repo, 'approvals.json'), out = join(repo, 'report.html');
  const stamps = JSON.parse(readFileSync(file)); stamps.events[3].outcomes = ['</script><script>alert(1)</script>']; writeFileSync(file, JSON.stringify(stamps));
  assert.equal(run(...args(repo), '--html', out).status, 1);
  const html = readFileSync(out, 'utf8'); assert.ok(html.includes('\\u003c/script>')); assert.doesNotMatch(html, /<script\s+src=/i); assert.ok(html.includes('Merge receipts'));
});
