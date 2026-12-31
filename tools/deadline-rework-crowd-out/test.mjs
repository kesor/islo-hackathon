import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { ledger } from './cli.mjs';
const dir = dirname(fileURLToPath(import.meta.url)), fixture = (group, name) => join(dir, 'fixtures', group, name), read = p => readFileSync(p, 'utf8');
const cli = (...args) => spawnSync(process.execPath, [join(dir,'cli.mjs'), ...args], {encoding:'utf8'});
const args = group => ['--log',fixture(group,'log.txt'),'--commitments',fixture(group,'commitments.json')];
test('demo matches exact fixture and author-free output', () => {
  const demo = cli('--demo'); assert.equal(demo.status,2); assert.equal(demo.stdout,read(fixture('basic','expected.json')));
  const anonymous = cli(...args('author-free'),'--releases',fixture('author-free','releases.json')); assert.equal(anonymous.stdout,demo.stdout);
  const result = JSON.parse(demo.stdout); assert.deepEqual(result.commitments[1],{id:'empty',window_days:5,value_lines:0,failure_lines:0,crowd_out_share:0,window_consumed_share:0,shipped_by_deadline:null,at_risk:false});
  assert.doesNotMatch(demo.stdout,/"(?:author|email|name)"\s*:/i);
});
test('exit codes, stdin, markdown and input validation', () => {
  assert.equal(cli(...args('no-git-rework')).status,0);
  const piped = spawnSync(process.execPath,[join(dir,'cli.mjs'),'--log','-','--commitments',fixture('basic','commitments.json'),'--format','md'],{input:read(fixture('basic','log.txt')),encoding:'utf8'});
  assert.equal(piped.status,2); assert.match(piped.stdout,/At risk/);
  assert.equal(cli(...args('basic'),'--threshold','bad').status,1);
  assert.equal(cli('--log',fixture('basic','log.txt'),'--format','invalid').status,1);
});
test('trailers, subset re-touches, and deadline boundary', () => {
  const log = `commit aaaaaaa\nDate: Mon Jan 1 10:00:00 2024 +0000\n\n    Implement\n\n    Commitment: C1\n    Deadline: 2024-01-03T23:59:59Z\n\n10\t0\ta.js\ncommit bbbbbbb\nDate: Tue Jan 2 10:00:00 2024 +0000\n\n    follow up\n\n2\t1\ta.js\ncommit ccccccc\nDate: Thu Jan 4 10:00:00 2024 +0000\n\n    Fix later\n\n9\t0\ta.js\n`;
  const row = ledger(log).commitments[0]; assert.equal(row.value_lines,10); assert.equal(row.failure_lines,3); assert.equal(row.window_consumed_share,0.333333); assert.equal(row.at_risk,false);
});
test('malformed input and releases are rejected', () => {
  assert.throws(() => ledger('nonsense',[]));
  assert.throws(() => ledger('',[{id:'x',start_ts:'2024-01-02',deadline_ts:'2024-01-01'}]));
  assert.throws(() => ledger('',[],[{ts:'not a date'}]));
});
