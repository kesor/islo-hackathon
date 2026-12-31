import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { analyze, renderHtml } from './src/core.mjs';
const dir = dirname(fileURLToPath(import.meta.url));
const fixture = JSON.parse(await readFile(join(dir, 'fixtures/prs.json'), 'utf8'));
const cli = (...args) => spawnSync(process.execPath, [join(dir, 'cli.mjs'), ...args], { encoding: 'utf8' });
const pr = (files, paths, change_requests = 0) => ({ id: 'x', files, intent: paths === null ? null : { paths }, change_requests });

test('each gap class follows exact and trailing-slash prefix rules', () => {
  const data = analyze([
    pr(['src/a', 'README'], ['src/', 'README']),
    pr(['src/a', 'src2/b'], ['src/']),
    pr(['src/a'], ['src/', 'README']),
    pr(['src2/b'], ['src/']),
    pr(['src/a'], null), pr(['src/a'], []),
    pr(['src/ab'], ['src/a']), pr(['src'], ['src/']),
    pr([], ['src/'])
  ]);
  assert.deepEqual(data.prs.map(p => p.classification), ['aligned', 'under-declared', 'over-declared', 'mismatched', 'no-intent', 'no-intent', 'mismatched', 'mismatched', 'over-declared']);
  assert.equal(data.prs.length, 9);
});

test('fixture yield, bounce and rounds are computed from arrivals', () => {
  const data = analyze(fixture);
  assert.deepEqual([data.baseline_yield, data.released_yield, data.held_back_yield, data.held_back_rounds, data.total_rounds], [0.556, 1, 0.2, 7, 7]);
  assert.equal(data.classes.find(c => c.classification === 'under-declared').bounce_rate, 0.5);
  assert.equal(data.prs.filter(p => p.verdict === 'held-back').length, 5);
});

test('empty inputs have null rates and bad data is rejected', () => {
  const result = analyze([]);
  assert.deepEqual([result.baseline_yield, result.released_yield, result.held_back_yield], [null, null, null]);
  assert.ok(result.classes.every(c => c.bounce_rate === null));
  for (const invalid of [{}, [pr(['a'], ['a'], -1)], [{ ...pr(['a'], ['a']), files: [1] }], [{ ...pr(['a'], ['a']), intent: {} }]]) assert.throws(() => analyze(invalid));
});

test('author data is discarded and untrusted content is escaped in HTML', () => {
  const input = [{ ...pr(['<b>'], ['src/'], 1), id: '<img src=x onerror="alert(1)">', author: { name: 'Secret Author' } }];
  const data = analyze(input);
  const json = JSON.stringify(data);
  const html = renderHtml(data);
  assert.doesNotMatch(json + html, /Secret Author|"author"/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
  assert.match(html, /&lt;b&gt;/);
});

test('CLI contracts, HTML, error codes, and gate exit codes', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'intent-gap-'));
  const report = join(temp, 'report.html');
  const aligned = join(temp, 'aligned.json');
  const bad = join(temp, 'bad.json');
  await writeFile(aligned, JSON.stringify([pr(['src/a'], ['src/'])]));
  await writeFile(bad, '{bad');
  const demo = cli('--demo', '--json', '--html', report, '--fail-on-gap');
  assert.equal(demo.status, 2, demo.stderr);
  assert.equal(JSON.parse(demo.stdout).held_back_rounds, 7);
  assert.doesNotMatch(demo.stdout + await readFile(report, 'utf8'), /Private Person|"author"/);
  assert.equal(cli('analyze', aligned, '--fail-on-gap').status, 0);
  assert.equal(cli('analyze', bad).status, 65);
  assert.equal(cli('analyze', join(temp, 'missing.json')).status, 65);
  assert.equal(cli('--wat').status, 64);
  assert.equal(cli('--demo', '--html').status, 64);
  assert.equal(cli('--help').status, 0);
  const specCli = spawnSync(process.execPath, [join(dir, 'src/cli.mjs'), 'analyze', aligned, '--json'], { encoding: 'utf8' });
  assert.equal(specCli.status, 0, specCli.stderr);
  assert.equal(JSON.parse(specCli.stdout).released_count, 1);
});

test('standalone UI loads sample and analyzes selected JSON safely', async () => {
  const html = await readFile(join(dir, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /Private Person|"author"|<script[^>]+src=/);
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const nodes = Object.fromEntries(['report', 'status', 'demo', 'input'].map(id => [id, { innerHTML: '', textContent: '', addEventListener: (_, handler) => { nodes[id].handler = handler; } }]));
  vm.runInNewContext(script, { document: { getElementById: id => nodes[id] } });
  assert.match(nodes.report.innerHTML, /55\.6%/);
  await nodes.input.handler({ target: { files: [{ text: async () => JSON.stringify([{ ...pr(['a'], ['a']), id: '<svg onload=alert(1)>' }]) }] } });
  assert.match(nodes.report.innerHTML, /&lt;svg/);
  assert.doesNotMatch(nodes.report.innerHTML, /<svg/);
  await nodes.input.handler({ target: { files: [{ text: async () => '{' }] } });
  assert.match(nodes.status.textContent, /Could not read JSON/);
});
