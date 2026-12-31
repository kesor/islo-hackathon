#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const base = dirname(fileURLToPath(import.meta.url));
const tiers = ['low', 'medium', 'high'];
const fail = message => { throw new Error(message); };
const ratio = (n, d) => d ? Number((n / d).toFixed(4)) : null;

export function globRegex(glob) {
  if (typeof glob !== 'string' || !glob) fail('path rule glob must be a nonempty string');
  let out = '^';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        i++;
        if (glob[i + 1] === '/') { i++; out += '(?:[^/]+/)*'; }
        else out += '.*';
      } else out += '[^/]*';
    } else out += c.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
  }
  return new RegExp(out + '$');
}

export function validateRules(rules) {
  if (!rules || typeof rules !== 'object' || Array.isArray(rules)) fail('rules must be an object');
  const tier = value => { if (!tiers.includes(value)) fail(`unknown tier: ${value}`); return tiers.indexOf(value); };
  if (!Array.isArray(rules.path_rules) || !Array.isArray(rules.content_markers)) fail('path_rules and content_markers must be arrays');
  const compile = (s, name) => {
    if (typeof s !== 'string' || !s) fail(`${name} must be a nonempty regex string`);
    try { return new RegExp(s, 'i'); } catch (e) { fail(`invalid ${name} regex: ${e.message}`); }
  };
  return {
    defaultTier: tier(rules.default_tier),
    paths: rules.path_rules.map(r => ({ regex: globRegex(r?.glob), tier: tier(r?.tier) })),
    markers: rules.content_markers.map(s => compile(s, 'content marker')),
    customer: rules.customer_link_pattern === undefined ? null : compile(rules.customer_link_pattern, 'customer link')
  };
}

export function parseGitPatch(patch) {
  const changes = [];
  let change, file, inHunk = false;
  for (const line of patch.split('\n')) {
    if (line.startsWith('\x1e')) {
      const [sha, committed_at, subject] = line.slice(1).split('\x1f');
      change = { sha, committed_at, subject, files: [] }; changes.push(change); file = null; inHunk = false;
    } else if (change && line.startsWith('diff --git ')) { file = null; inHunk = false; }
    else if (change && !inHunk && line.startsWith('+++ ')) {
      let path = line.slice(4);
      if (path.startsWith('"')) { try { path = JSON.parse(path); } catch { fail('unsupported quoted Git path'); } }
      if (path !== '/dev/null') { path = path.replace(/^b\//, ''); file = { path, added_lines: [] }; change.files.push(file); }
    } else if (line.startsWith('@@ ')) inHunk = true;
    else if (inHunk && file && line.startsWith('+')) file.added_lines.push(line.slice(1));
  }
  return changes;
}

export function gitChanges(repo, since, until) {
  const args = ['-C', repo, '-c', 'core.quotePath=false', 'log', '--first-parent', '--diff-merges=first-parent', '--no-ext-diff', '--no-color', '--no-renames', '--format=%x1e%H%x1f%cI%x1f%s', '-p'];
  if (since) args.push(`--since=${since}`);
  if (until) args.push(`--until=${until}`);
  return parseGitPatch(execFileSync('git', args, { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 }));
}

export function analyze(changes, rawRules, minChanges = 1) {
  const rules = validateRules(rawRules);
  if (!Array.isArray(changes)) fail('changes must be an array');
  if (!Number.isSafeInteger(minChanges) || minChanges < 1) fail('min-changes must be a positive integer');
  const totals = () => ({ changes: 0, changed_lines: 0, blindspot_lines: 0, customer_linked_lines: 0, customer_linked_blindspot_lines: 0 });
  const summary = totals(), months = new Map(), files = new Map();
  for (const change of changes) {
    if (!change || typeof change.sha !== 'string' || typeof change.subject !== 'string' || typeof change.committed_at !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(change.committed_at) || Number.isNaN(Date.parse(change.committed_at)) || !Array.isArray(change.files)) fail('invalid change record');
    const month = change.committed_at.slice(0, 7);
    if (!months.has(month)) months.set(month, totals());
    const window = months.get(month), customer = !!rules.customer?.test(change.subject);
    summary.changes++; window.changes++;
    for (const file of change.files) {
      if (!file || typeof file.path !== 'string' || !file.path || !Array.isArray(file.added_lines) || file.added_lines.some(s => typeof s !== 'string')) fail('invalid file record');
      let declared = rules.defaultTier;
      for (const rule of rules.paths) if (rule.regex.test(file.path)) declared = Math.max(declared, rule.tier);
      for (const line of file.added_lines) {
        const blind = declared < 2 && rules.markers.some(marker => marker.test(line));
        for (const t of [summary, window]) {
          t.changed_lines++;
          if (customer) t.customer_linked_lines++;
          if (blind) { t.blindspot_lines++; if (customer) t.customer_linked_blindspot_lines++; }
        }
        if (blind) {
          if (!files.has(file.path)) files.set(file.path, { path: file.path, blindspot_lines: 0, customer_linked_blindspot_lines: 0 });
          const f = files.get(file.path); f.blindspot_lines++; if (customer) f.customer_linked_blindspot_lines++;
        }
      }
    }
  }
  const finish = t => ({ ...t, blindspot_share: ratio(t.blindspot_lines, t.changed_lines), customer_linked_share: ratio(t.customer_linked_lines, t.changed_lines), customer_linked_blindspot_share: ratio(t.customer_linked_blindspot_lines, t.blindspot_lines) });
  const top = [...files.values()].sort((a,b) => b.blindspot_lines - a.blindspot_lines || a.path.localeCompare(b.path));
  return { verdict: summary.changes < minChanges ? 'insufficient_sample' : summary.blindspot_lines ? 'rules_blind_to_high_risk_content' : 'no_material_blindspot_at_threshold', min_changes: minChanges, summary: finish(summary), monthly_windows: [...months].sort(([a],[b]) => a.localeCompare(b)).map(([month,t]) => ({ month, ...finish(t) })), top_blindspot_files: top, suggested_path_globs: top.map(f => f.path) };
}

function main(args) {
  const options = {};
  const bools = new Set(['--demo', '--json', '--help']);
  const valued = new Set(['--rules', '--fixture', '--git', '--since', '--until', '--min-changes']);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (bools.has(arg)) { if (options[arg]) fail(`duplicate ${arg}`); options[arg] = true; }
    else if (valued.has(arg)) { if (options[arg] !== undefined || !args[i+1] || args[i+1].startsWith('--')) fail(`missing or duplicate value for ${arg}`); options[arg] = args[++i]; }
    else fail(`unknown option: ${arg}`);
  }
  if (options['--help']) { console.log('Usage: node cli.mjs --rules rules.json (--fixture changes.json | --git repo [--since DATE] [--until DATE]) [--min-changes N] [--json]\n       node cli.mjs --demo [--json]'); return; }
  if (options['--demo']) {
    if (options['--rules'] || options['--fixture'] || options['--git'] || options['--since'] || options['--until']) fail('--demo cannot be combined with input options');
    options['--rules'] = join(base, 'fixtures/rules.json'); options['--fixture'] = join(base, 'fixtures/changes.json');
  }
  if (!options['--rules'] || (!!options['--fixture'] === !!options['--git']) || (!options['--git'] && (options['--since'] || options['--until']))) fail('provide --rules and exactly one input; date filters require --git');
  const n = options['--min-changes'] ?? '1';
  if (!/^[1-9]\d*$/.test(n)) fail('min-changes must be a positive integer');
  const rules = JSON.parse(readFileSync(options['--rules'], 'utf8'));
  validateRules(rules);
  const changes = options['--fixture'] ? JSON.parse(readFileSync(options['--fixture'], 'utf8')) : gitChanges(options['--git'], options['--since'], options['--until']);
  console.log(JSON.stringify(analyze(changes, rules, Number(n)), null, 2));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { main(process.argv.slice(2)); } catch (e) { console.error(`Error: ${e.message}`); process.exitCode = 2; }
}
