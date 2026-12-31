import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { rank } from './src/rank.mjs';
const dir = fileURLToPath(new URL('.', import.meta.url));
const fixture = JSON.parse(readFileSync(new URL('./fixtures/streams.json', import.meta.url)));
const run = (...args) => spawnSync(process.execPath, args, {cwd: dir, encoding:'utf8'});

test('fixture freezes the youngest zero-sunk streams and excludes landed work', () => {
  const result = rank(fixture);
  assert.equal(result.open_count, 8);
  assert.equal(result.freeze_count, 2);
  assert.deepEqual(result.streams.slice(0, 2).map(x => x.id), ['PR-102', 'PR-101']);
  assert.equal(result.streams[0].completion, 0);
  assert.equal(result.streams[1].completion, 0);
  assert.ok(!result.streams.some(x => x.id === 'PR-099'));
});
test('stranded minutes sum only frozen streams and output omits personal data', () => {
  const input = structuredClone(fixture);
  input.streams[0].author = 'person'; input.streams[0].reviewer = 'person';
  const result = rank(input, 0.5);
  assert.equal(result.stranded_review_minutes, 35);
  assert.equal(result.stranded_review_minutes, result.streams.filter(x => x.frozen).reduce((a, x) => a + x.sunk_review_minutes, 0));
  assert.doesNotMatch(JSON.stringify(result), /author|reviewer|person/);
});
test('validation and boundary shares', () => {
  assert.equal(rank(fixture, 0).freeze_count, 0);
  assert.equal(rank(fixture, 1).freeze_count, 8);
  for (const bad of [null, {}, {...fixture, streams: 'bad'}, {...fixture, median_review_minutes_per_round: 0}, {...fixture, as_of: '2026-02-30'}, {...fixture, streams: [fixture.streams[0], fixture.streams[0]]}, {...fixture, streams: [{...fixture.streams[0], sunk_review_minutes: -1}]}]) assert.throws(() => rank(bad), {name: /^(TypeError|RangeError)$/});
  assert.throws(() => rank(fixture, 1.1), RangeError);
  assert.throws(() => rank(fixture, NaN), TypeError);
});
test('command line interfaces and exit statuses', () => {
  let result = run('src/rank.mjs', 'fixtures/streams.json');
  assert.equal(result.status, 0); assert.equal(JSON.parse(result.stdout).freeze_count, 2);
  assert.equal(run('src/rank.mjs').status, 2);
  assert.equal(run('src/rank.mjs', 'fixtures/streams.json', '2').status, 1);
  assert.equal(run('cli.mjs', '--help').status, 0);
  result = run('cli.mjs', '--demo', '--json');
  assert.equal(result.status, 0); assert.equal(JSON.parse(result.stdout).open_count, 8);
  assert.equal(run('cli.mjs', '--demo').status, 0);
  assert.equal(run('cli.mjs', '--unknown').status, 2);
});
test('offline UI embeds the same ranking logic and fixture', () => {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const core = readFileSync(new URL('./src/core.js', import.meta.url), 'utf8');
  const sample = readFileSync(new URL('./fixtures/streams.json', import.meta.url), 'utf8');
  assert.ok(html.includes(core)); assert.ok(html.includes(sample));
  assert.doesNotMatch(html, /<script[^>]+src=/i);
});
