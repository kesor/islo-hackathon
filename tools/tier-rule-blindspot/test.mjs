import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { analyze, globRegex, validateRules, gitChanges } from './cli.mjs';
const base = dirname(fileURLToPath(import.meta.url));
const read = name => JSON.parse(readFileSync(join(base, 'fixtures', name), 'utf8'));
const rules = read('rules.json'), changes = read('changes.json');

test('glob star matches one segment and globstar matches zero or more segments', () => {
  const re = globRegex('**/auth/**');
  assert.ok(re.test('auth/file.js')); assert.ok(re.test('app/auth/file.js')); assert.ok(!re.test('authz.js')); assert.ok(!re.test('app/authz/file.js'));
  assert.ok(globRegex('src/*.js').test('src/a.js')); assert.ok(!globRegex('src/*.js').test('src/x/a.js'));
});
test('highest path tier wins and content markers lift low paths', () => {
  const r = { default_tier:'low', path_rules:[{glob:'**',tier:'high'},{glob:'**',tier:'low'}], content_markers:['secret'] };
  const c = [{sha:'a',committed_at:'2026-01-01',subject:'',files:[{path:'a',added_lines:['secret'] }]}];
  assert.equal(analyze(c, r).summary.blindspot_lines, 0);
  r.path_rules = [{glob:'**',tier:'low'}]; assert.equal(analyze(c, r).summary.blindspot_lines, 1);
});
test('fixture reports blind spots and customer-linked shares with explicit denominators', () => {
  const r = analyze(changes, rules); assert.equal(r.summary.changed_lines, 6); assert.equal(r.summary.blindspot_lines, 2); assert.equal(r.summary.customer_linked_share, 0.6667); assert.equal(r.summary.customer_linked_blindspot_share, 1); assert.equal(r.verdict, 'rules_blind_to_high_risk_content'); assert.equal(r.monthly_windows.length, 2);
});
test('sample threshold and no-blindspot verdict', () => {
  assert.equal(analyze(changes, rules, 3).verdict, 'insufficient_sample');
  assert.equal(analyze(changes, {...rules, content_markers: []}).verdict, 'no_material_blindspot_at_threshold');
});
test('unknown tiers and invalid regular expressions are rejected', () => {
  assert.throws(() => validateRules({...rules, default_tier:'critical'}), /unknown tier/);
  assert.throws(() => validateRules({...rules, content_markers:['[']}), /invalid content marker regex/);
  assert.throws(() => validateRules({...rules, customer_link_pattern:'['}), /invalid customer link regex/);
});
test('git adapter reads added lines but ignores removals', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tier-blindspot-'));
  const git = (...args) => execFileSync('git', ['-C', dir, ...args], {stdio:'pipe'});
  try {
    git('init', '-q'); git('config','user.name','Test'); git('config','user.email','test@example.invalid');
    writeFileSync(join(dir,'code.js'), 'secret old\n'); git('add','.'); git('commit','-qm','initial');
    writeFileSync(join(dir,'code.js'), 'safe new\n'); git('add','.'); git('commit','-qm','update');
    const c = gitChanges(dir); const update = c.find(x => x.subject === 'update');
    assert.deepEqual(update.files[0].added_lines, ['safe new']); assert.equal(analyze([update], rules).summary.blindspot_lines, 0);
  } finally { rmSync(dir, {recursive:true, force:true}); }
});
test('CLI demo and usage errors use the documented interface', () => {
  const cli = join(base, 'cli.mjs');
  const demo = spawnSync(process.execPath,[cli,'--demo','--json'],{encoding:'utf8'}); assert.equal(demo.status,0); assert.equal(JSON.parse(demo.stdout).summary.blindspot_lines,2);
  const bad = spawnSync(process.execPath,[cli,'--fixture','missing'],{encoding:'utf8'}); assert.equal(bad.status,2);
  const help = spawnSync(process.execPath,[cli,'--help'],{encoding:'utf8'}); assert.equal(help.status,0); assert.match(help.stdout,/Usage/);
});
