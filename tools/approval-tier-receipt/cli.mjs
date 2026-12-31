#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const usage = `Usage: node cli.mjs --repo PATH --base REF --since DATE --approvals FILE --classifier FILE [--json | --html FILE]\n       node cli.mjs --demo\n       node cli.mjs --help\n`;
const git = (repo, ...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
function readJSON(path) { return JSON.parse(readFileSync(path, 'utf8')); }
export function receipt({ repo, base, since, approvals, classifier }) {
  if (!repo || !base || !since || Number.isNaN(Date.parse(since))) throw Error('repo, base and a valid since date are required');
  if (!classifier || !Array.isArray(classifier.tiers) || !classifier.tiers.length || classifier.tiers.some(x => typeof x !== 'string' || !x) || new Set(classifier.tiers).size !== classifier.tiers.length || !Array.isArray(classifier.rules)) throw Error('classifier needs unique ordered tiers and rules');
  const tiers = classifier.tiers;
  const rules = classifier.rules.map(r => {
    if (!r || typeof r.pattern !== 'string' || !tiers.includes(r.tier)) throw Error('invalid classifier rule');
    return { re: new RegExp(r.pattern), tier: r.tier };
  });
  if (!approvals || !Array.isArray(approvals.events)) throw Error('approvals needs an events array');
  for (const e of approvals.events) {
    if (!e || typeof e.merge !== 'string' || !/^[0-9a-f]{40}$/.test(e.merge) || typeof e.tier !== 'string' || !tiers.includes(e.tier) || typeof e.at !== 'string' || Number.isNaN(Date.parse(e.at)) || (e.outcomes !== undefined && (!Array.isArray(e.outcomes) || e.outcomes.some(x => typeof x !== 'string'))) || (e.gate_minutes !== undefined && (!Number.isFinite(e.gate_minutes) || e.gate_minutes < 0))) throw Error('invalid approval event');
  }
  const baseSha = git(repo, 'rev-parse', '--verify', '--end-of-options', `${base}^{commit}`);
  git(repo, 'merge-base', '--is-ancestor', baseSha, 'HEAD');
  const log = git(repo, 'log', '--first-parent', '--merges', '--format=%H %P %cI', `--since=${since}`, `${baseSha}..HEAD`);
  const merges = log ? log.split('\n').map(line => {
    const parts = line.split(' '); const sha = parts[0]; const parent = parts[1]; const mergedAt = parts.at(-1);
    const paths = git(repo, 'diff', '--no-renames', '--name-only', '-z', `${parent}...${sha}`, '--').split('\0').filter(Boolean);
    let rank = 0;
    for (const path of paths) for (const rule of rules) if (rule.re.test(path)) rank = Math.max(rank, tiers.indexOf(rule.tier));
    const candidates = approvals.events.filter(e => e.merge === sha && Date.parse(e.at) <= Date.parse(mergedAt)).sort((a,b) => Date.parse(a.at) - Date.parse(b.at));
    const event = candidates.at(-1); const approved = event?.tier ?? null;
    const status = !event ? 'unstamped' : tiers.indexOf(approved) === rank ? 'covered' : tiers.indexOf(approved) < rank ? 'escalated' : 'decreased';
    return { sha, approved_tier: approved, merged_tier: tiers[rank], status, outcomes: event ? [...new Set(event.outcomes || [])].sort() : [], gate_minutes: event?.gate_minutes ?? null };
  }) : [];
  const counts = Object.fromEntries(tiers.map(t => [t, merges.filter(m => m.merged_tier === t).length]));
  const escalations = merges.filter(m => m.status === 'escalated');
  return { tiers, counts, merges, escalations, failure_demand: { escalated_merges: escalations.length, known_gate_minutes: escalations.reduce((n,m) => n + (m.gate_minutes ?? 0), 0), merges_with_unknown_gate_minutes: escalations.filter(m => m.gate_minutes === null).length } };
}
function htmlReport(data) {
  const template = readFileSync(join(dir, 'index.html'), 'utf8');
  return template.replace('/* RECEIPT_DATA */ null', `/* RECEIPT_DATA */ ${JSON.stringify(data).replace(/</g, '\\u003c')}`);
}
export function main(argv = process.argv.slice(2)) {
  try {
    if (argv.length === 1 && argv[0] === '--help') { process.stdout.write(usage); return 0; }
    let options = {}; let demoDir;
    if (argv.length === 1 && argv[0] === '--demo') {
      demoDir = mkdtempSync(join(tmpdir(), 'tier-receipt-'));
      execFileSync('bash', [join(dir, 'fixtures', 'setup.sh'), demoDir], { stdio: 'pipe' });
      options = { repo: demoDir, base: 'base', since: '2020-01-01', approvals: join(demoDir, 'approvals.json'), classifier: join(dir, 'fixtures', 'classifier.json'), json: true };
    } else {
      for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--json') { if (options.json) throw Error('duplicate --json'); options.json = true; continue; }
        if (!['--repo','--base','--since','--approvals','--classifier','--html'].includes(a) || !argv[i+1] || argv[i+1].startsWith('--') || options[a.slice(2)] !== undefined) throw Error(`invalid option: ${a}`);
        options[a.slice(2)] = argv[++i];
      }
    }
    if (options.json && options.html) throw Error('--json and --html are mutually exclusive');
    for (const key of ['repo','base','since','approvals','classifier']) if (!options[key]) throw Error(`missing --${key}`);
    try {
      const data = receipt({ ...options, approvals: readJSON(options.approvals), classifier: readJSON(options.classifier) });
      if (options.html) writeFileSync(options.html, htmlReport(data));
      else if (options.json || demoDir) process.stdout.write(JSON.stringify(data, null, 2) + '\n');
      else { for (const m of data.merges) process.stdout.write(`${m.sha} ${m.approved_tier ?? '-'} ${m.merged_tier} ${m.status}\n`); process.stdout.write(`Escalations: ${data.failure_demand.escalated_merges}\n`); }
      return data.escalations.length ? 1 : 0;
    } finally { if (demoDir) rmSync(demoDir, { recursive: true, force: true }); }
  } catch (e) { process.stderr.write(`error: ${e.message}\n`); return 2; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = main();
