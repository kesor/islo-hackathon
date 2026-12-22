#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { analyze } from './lib.mjs';
import { parseChangelog } from './input.mjs';

const usage = `Batch-Spiral Probe

Usage
  node cli.mjs --demo [--json | --format json|md|html] [--out <path>]
  node cli.mjs --prs <file.json> [options]

Options
  --prs <file.json>        GitHub pull requests with review timeline and paths
  --git-log <file.txt>     Fallback for missing line counts and commit paths
  --changelog <file>      Dated Markdown changelog or release JSON
  --agent-pattern <regex> Optional case-insensitive agent login tagging
  --min-pairs <number>    Minimum usable pairs for a verdict (default 30)
  --bootstrap <number>    Author-cluster resamples (default 1000)
  --seed <integer>        Bootstrap seed (default 42)
  --format json|md|html    Report format (default md)
  --json                 Alias for --format json
  --out <path>            Write the report to a file instead of stdout
  --demo                  Analyze the bundled spiral and changelog fixtures
  --help                  Show this help

Exit codes for supplied data
  0  No spiral or inconclusive
  1  Input or output error
  2  Spiral confirmed

A successful demo exits 0.
`;

function options(args) {
  const opts = { format: 'md', minPairs: 30, iterations: 1000, seed: 42 };
  const values = new Map([
    ['--prs', 'prs'], ['--git-log', 'gitLog'], ['--changelog', 'changelog'], ['--agent-pattern', 'agentPattern'],
    ['--min-pairs', 'minPairs'], ['--bootstrap', 'iterations'], ['--seed', 'seed'], ['--format', 'format'], ['--out', 'out']
  ]);
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--demo') opts.demo = true;
    else if (arg === '--json') opts.format = 'json';
    else if (values.has(arg)) {
      const value = args[++index];
      if (!value || value.startsWith('--')) throw new Error(`Missing value for ${arg}.`);
      opts[values.get(arg)] = value;
    } else throw new Error('Unknown option. Run with --help for usage.');
  }
  for (const [key, label, low, high] of [
    ['minPairs', '--min-pairs', 1, Number.MAX_SAFE_INTEGER],
    ['iterations', '--bootstrap', 1, 100_000],
    ['seed', '--seed', 0, 0xffffffff]
  ]) {
    const value = Number(opts[key]);
    if (!/^\d+$/.test(String(opts[key])) || !Number.isSafeInteger(value) || value < low || value > high) {
      throw new Error(`${label} must be an integer between ${low} and ${high}.`);
    }
    opts[key] = value;
  }
  if (!['md', 'json', 'html'].includes(opts.format)) throw new Error('--format must be json, md, or html.');
  if (Boolean(opts.prs) === Boolean(opts.demo)) throw new Error('Supply either --prs or --demo.');
  if (opts.agentPattern) {
    try {
      opts.agentPattern = new RegExp(opts.agentPattern, 'i');
    } catch {
      throw new Error('--agent-pattern must be a valid regular expression.');
    }
  }
  return opts;
}

async function read(path, label) {
  try {
    return (await readFile(path, 'utf8')).replace(/^\uFEFF/, '');
  } catch {
    throw new Error(`Could not read ${label}.`);
  }
}

const number = (value, places = 2) => value == null ? '—' : Number(value.toFixed(places)).toString();
const percent = value => value == null ? '—' : `${number(value * 100, 1)}%`;

function markdown(report) {
  const { verdict, diagnosis, pairs_used, elasticity, ci95, scope_creep_rate, scope_creep_measured, rope, regimes, overproduction, monthly } = report;
  const lines = [
    '# Batch-Spiral Probe', '',
    `**${verdict.replaceAll('_', ' ')}** · Diagnosis **${diagnosis.replaceAll('_', ' ')}**`, '',
    '| Measure | Result |', '| --- | --- |',
    `| Within-author elasticity | ${number(elasticity, 3)} |`,
    `| 95% author-cluster bootstrap interval | ${ci95?.map(value => number(value, 3)).join(' to ') ?? '—'} |`,
    `| Usable PR pairs | ${pairs_used ?? '—'} |`,
    `| Post-request scope creep | ${percent(scope_creep_rate)}${scope_creep_measured === null ? '' : ` across ${scope_creep_measured} measured PRs`} |`,
    `| E40 / U15 overproduction flag | ${overproduction.flag === null ? 'Not evaluated' : overproduction.flag ? 'Flagged' : 'Clear'} |`
  ];
  if (regimes) lines.push(
    `| Main size regime | ${percent(regimes.main.share)} · median ${number(regimes.main.median_lines)} lines |`,
    `| Upper size regime | ${percent(regimes.tail.share)} · mean ${number(regimes.tail.mean_lines)} lines |`,
    `| Two-regime fit supported | ${regimes.two_regimes_supported ? 'Yes' : 'No'} |`
  );
  if (rope) lines.push('', '## Drum-buffer-rope', '',
    `Release new PRs at or below **${rope.size_ceiling_lines} lines** and aim for first review within **${number(rope.t1_target_hours)} hours**. The baseline is ${rope.baseline_month}.`,
    `The modeled median queue-time reduction is **${number(rope.projected_lead_time_days_saved)} days** per PR.`);
  if (monthly.length) lines.push('', '## Monthly flow', '',
    '| Month | Median lines | P90 lines | Median T1 (h) | PRs | Changelog entries |', '| --- | ---: | ---: | ---: | ---: | ---: |',
    ...monthly.map(row => `| ${row.month} | ${number(row.median_size)} | ${number(row.p90_size)} | ${number(row.median_t1_h)} | ${row.pr_count} | ${row.changelog_entries ?? '—'} |`));
  return lines.join('\n') + '\n';
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(usage);
    return;
  }
  const opts = options(args);
  const fixture = name => new URL(`./fixtures/${name}`, import.meta.url);
  const prs = await read(opts.prs ?? fixture('spiral.json'), 'the PR export');
  let input;
  try {
    input = JSON.parse(prs);
  } catch {
    throw new Error('The PR export is invalid JSON.');
  }
  const gitLog = opts.gitLog ? await read(opts.gitLog, 'the git log') : '';
  const changelogPath = opts.changelog ?? (opts.demo ? fixture('CHANGELOG.sample.md') : null);
  const changelog = changelogPath ? parseChangelog(await read(changelogPath, 'the changelog')) : null;
  const report = analyze(input, { ...opts, gitLog, changelog });
  const json = JSON.stringify(report, null, 2);
  let output = opts.format === 'json' ? json + '\n' : markdown(report);
  if (opts.format === 'html') {
    const template = await read(new URL('./index.html', import.meta.url), 'the dashboard template');
    output = template.replace(/(<script type="application\/json" id="report-data">)[\s\S]*?(<\/script>)/,
      (_, start, end) => start + json.replace(/</g, '\\u003c') + end);
  }
  if (opts.out) {
    try {
      await writeFile(opts.out, output);
    } catch {
      throw new Error('Could not write the report.');
    }
  } else process.stdout.write(output);
  process.exitCode = !opts.demo && report.verdict === 'spiral_confirmed' ? 2 : 0;
}

try {
  await main();
} catch (error) {
  process.stderr.write(`Batch-Spiral Probe. ${error instanceof TypeError || error instanceof RangeError ? 'Malformed input data.' : error.message}\n`);
  process.exitCode = 1;
}
