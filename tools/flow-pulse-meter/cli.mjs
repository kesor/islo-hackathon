#!/usr/bin/env node
/* Flow Pulse Meter — CLI (I/O and rendering only; all logic lives in core.mjs).
 *
 * Zero external dependencies. Node >= 18. ESM. No network calls, no wall clock.
 * Person fields (names, logins, emails) are dropped at parse time and never printed.
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import {
  CRT_NODES,
  InputError,
  SCHEMA,
  buildReport,
  compareReports,
  renderComparisonHuman,
  renderHuman,
  renderMarkdown,
} from './core.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.join(HERE, 'fixtures');

const USAGE = `Flow Pulse Meter — queue wait and throughput snapshot (CRT ${CRT_NODES.join(', ')})

USAGE
  node tools/flow-pulse-meter/cli.mjs --input <pr-events.json> [options]
  node tools/flow-pulse-meter/cli.mjs <pr-events.json> [options]
  node tools/flow-pulse-meter/cli.mjs --demo [--json | --format md]
  node tools/flow-pulse-meter/cli.mjs --input after.json --baseline before.json

MEASURES (pull requests, queues and stages only — never individuals)
  * queue wait       ready-for-review -> first human action, median / p75 / p90 (U1)
  * throughput       merged pull requests per week, weekly buckets
  * Little's Law     time-weighted WIP = throughput x lead time, with deviation (E2)
  * bottleneck       non-overlapping stage hours: draft, queue_wait, review_cycle, merge_gate
  * failure demand   first-pass yield and change requests per merged PR (E15 -> U13)

OPTIONS
  -i, --input <path>       Pull request event JSON: an array of PRs or an object with a
                           "pull_requests" (alias "prs") array. Use "-" to read stdin.
  -b, --baseline <path>    Earlier snapshot to compare against the input (before/after view).
      --demo               Run the bundled fixtures/before.json -> fixtures/after.json view.
      --json               Print the full machine-readable report as JSON.
      --format <fmt>       human (default) | json | md
      --now <iso>          Observation instant (default: latest timestamp in the dataset,
                           never the wall clock, so output is byte-deterministic).
      --since <iso>        Window start (default: earliest created_at in the dataset).
      --label <text>       Override the dataset label shown in headings.
      --target-lead-days <n>  Target lead time used for the WIP cap (default 3).
      --stale-hours <n>    Idle threshold for stale open PRs (default 24).
      --max-median-queue-wait <hours>  Gate: fail when median queue wait exceeds this.
      --max-avg-wip <n>                Gate: fail when average WIP exceeds this.
      --gate               Enable gate mode with defaults (queue wait 8h, avg WIP 4);
                           any --max-* option also enables gating.
  -h, --help               This text.

EXIT CODES
  0  ok
  2  usage error, unreadable file or malformed input
  3  gate breach (--gate or --max-*)

PRIVACY
  Author, reviewer, actor, login and email fields are counted and discarded at parse time;
  no person appears in stdout, JSON or Markdown. Metrics belong to PRs, queues and stages.
`;

function usageError(message) {
  const err = new InputError(message);
  err.isUsage = true;
  return err;
}

function parseNumber(value, flag) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw usageError(`${flag} expects a non-negative number, got "${value}".`);
  return n;
}

export function parseArgs(argv) {
  const opts = {
    input: null,
    baseline: null,
    demo: false,
    format: 'human',
    now: null,
    since: null,
    label: null,
    targetLeadDays: 3,
    staleHours: 24,
    gate: false,
    maxMedianQueueWait: null,
    maxAvgWip: null,
    help: false,
  };
  const needValue = (flag, i) => {
    if (i + 1 >= argv.length || argv[i + 1] === '') throw usageError(`${flag} requires a value.`);
    return argv[i + 1];
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '--demo') {
      opts.demo = true;
    } else if (arg === '--json') {
      opts.format = 'json';
    } else if (arg === '--gate') {
      opts.gate = true;
    } else if (arg === '-i' || arg === '--input') {
      opts.input = needValue(arg, i);
      i += 1;
    } else if (arg === '-b' || arg === '--baseline') {
      opts.baseline = needValue(arg, i);
      i += 1;
    } else if (arg === '--format') {
      const fmt = needValue(arg, i).toLowerCase();
      i += 1;
      if (!['human', 'json', 'md'].includes(fmt)) {
        throw usageError(`--format expects human, json or md, got "${fmt}".`);
      }
      opts.format = fmt;
    } else if (arg === '--now') {
      opts.now = needValue(arg, i);
      i += 1;
    } else if (arg === '--since') {
      opts.since = needValue(arg, i);
      i += 1;
    } else if (arg === '--label') {
      opts.label = needValue(arg, i);
      i += 1;
    } else if (arg === '--target-lead-days') {
      opts.targetLeadDays = parseNumber(needValue(arg, i), '--target-lead-days');
      i += 1;
    } else if (arg === '--stale-hours') {
      opts.staleHours = parseNumber(needValue(arg, i), '--stale-hours');
      i += 1;
    } else if (arg === '--max-median-queue-wait') {
      opts.maxMedianQueueWait = parseNumber(needValue(arg, i), '--max-median-queue-wait');
      opts.gate = true;
      i += 1;
    } else if (arg === '--max-avg-wip') {
      opts.maxAvgWip = parseNumber(needValue(arg, i), '--max-avg-wip');
      opts.gate = true;
      i += 1;
    } else if (arg.startsWith('-') && arg !== '-') {
      throw usageError(`unknown option "${arg}".`);
    } else if (opts.input == null) {
      opts.input = arg;
    } else {
      throw usageError(`unexpected positional argument "${arg}".`);
    }
  }
  return opts;
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks.map((c) => (typeof c === 'string' ? Buffer.from(c) : c))).toString('utf8');
}

async function loadJson(filePath) {
  let text;
  if (filePath === '-') {
    text = await readStdin();
  } else {
    try {
      text = await readFile(filePath, 'utf8');
    } catch (err) {
      throw new InputError(`cannot read ${filePath}: ${err.message}`);
    }
  }
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new InputError(`invalid JSON in ${filePath === '-' ? 'stdin' : filePath}: ${err.message}`);
  }
}

function fixtureLabel(filePath) {
  return path.basename(filePath, path.extname(filePath));
}

async function reportFromFile(filePath, opts, fallbackLabel) {
  const raw = await loadJson(filePath);
  return buildReport(raw, {
    now: opts.now,
    since: opts.since,
    label: opts.label,
    fallbackLabel: fallbackLabel || fixtureLabel(filePath),
    targetLeadDays: opts.targetLeadDays,
    staleHours: opts.staleHours,
  });
}

function demoOutput(before, after, comparison, format) {
  if (format === 'json') {
    return `${JSON.stringify(
      {
        schema: SCHEMA,
        tool: 'flow-pulse-meter',
        mode: 'demo',
        crt_nodes: [...CRT_NODES],
        before,
        after,
        comparison,
      },
      null,
      2,
    )}\n`;
  }
  if (format === 'md') {
    return (
      '# Flow Pulse Meter — before/after demo\n\n' +
      `${renderMarkdown(before)}\n---\n\n${renderMarkdown(after)}\n---\n\n` +
      '## Before → after bottleneck view\n\n' +
      '| metric | before | after | delta | direction |\n| --- | ---: | ---: | ---: | --- |\n' +
      comparison.rows
        .map((row) => {
          const deltaText =
            row.key === 'bottleneck_stage'
              ? row.share_delta_pct != null
                ? `${row.share_delta_pct > 0 ? '+' : ''}${row.share_delta_pct.toFixed(1)}pp`
                : '—'
              : row.delta_pct != null
                ? `${row.delta_pct > 0 ? '+' : ''}${row.delta_pct.toFixed(1)}%`
                : '—';
          return `| ${row.label} | ${row.before_display} | ${row.after_display} | ${deltaText} | ${row.direction} |`;
        })
        .join('\n') +
      `\n\n**Bottleneck:** ${comparison.bottleneck.note}\n\n**Verdict:** ${comparison.verdict}\n`
    );
  }
  const rule = '='.repeat(78);
  const out = [];
  out.push('Flow Pulse Meter — before/after demo');
  out.push(`CRT nodes ${CRT_NODES.join(' · ')} · schema ${SCHEMA}`);
  out.push('Bundled fixtures: fixtures/before.json → fixtures/after.json');
  out.push('');
  out.push(rule);
  out.push('BEFORE');
  out.push(rule);
  out.push(renderHuman(before).trimEnd());
  out.push('');
  out.push(rule);
  out.push('AFTER');
  out.push(rule);
  out.push(renderHuman(after).trimEnd());
  out.push('');
  out.push(rule);
  out.push(renderComparisonHuman(comparison).trimEnd());
  return `${out.join('\n')}\n`;
}

function singleOutput(report, comparison, format) {
  if (format === 'json') {
    if (!comparison) return `${JSON.stringify(report, null, 2)}\n`;
    return `${JSON.stringify(
      {
        schema: SCHEMA,
        tool: 'flow-pulse-meter',
        mode: 'compare',
        crt_nodes: [...CRT_NODES],
        before: comparison.beforeReport,
        after: report,
        comparison: comparison.comparison,
      },
      null,
      2,
    )}\n`;
  }
  const body = format === 'md' ? renderMarkdown(report) : renderHuman(report);
  if (!comparison) return body;
  let extra;
  if (format === 'md') {
    const cmp = comparison.comparison;
    extra =
      '\n---\n\n## Before → after bottleneck view\n\n' +
      `- before: ${cmp.before_label}\n- after: ${cmp.after_label}\n\n` +
      '| metric | before | after | delta | direction |\n| --- | ---: | ---: | ---: | --- |\n' +
      cmp.rows
        .map((row) => {
          const deltaText =
            row.key === 'bottleneck_stage'
              ? row.share_delta_pct != null
                ? `${row.share_delta_pct > 0 ? '+' : ''}${row.share_delta_pct.toFixed(1)}pp`
                : '—'
              : row.delta_pct != null
                ? `${row.delta_pct > 0 ? '+' : ''}${row.delta_pct.toFixed(1)}%`
                : '—';
          return `| ${row.label} | ${row.before_display} | ${row.after_display} | ${deltaText} | ${row.direction} |`;
        })
        .join('\n') +
      `\n\n**Bottleneck:** ${cmp.bottleneck.note}\n\n**Verdict:** ${cmp.verdict}\n`;
  } else {
    extra = `\n${renderComparisonHuman(comparison.comparison)}`;
  }
  return `${body}${extra}`;
}

function evaluateGate(report, opts) {
  const breaches = [];
  const maxQueue = opts.maxMedianQueueWait ?? (opts.gate && opts.maxAvgWip == null ? 8 : null);
  const maxWip = opts.maxAvgWip ?? (opts.gate && opts.maxMedianQueueWait == null ? 4 : null);
  if (maxQueue != null && report.queue.completed.median_hours != null) {
    if (report.queue.completed.median_hours > maxQueue) {
      breaches.push(
        `median queue wait ${report.queue.completed.median_hours.toFixed(1)}h > max ${maxQueue}h`,
      );
    }
  }
  if (maxWip != null && report.little_law.avg_wip != null) {
    if (report.little_law.avg_wip > maxWip) {
      breaches.push(`avg WIP ${report.little_law.avg_wip.toFixed(1)} > max ${maxWip}`);
    }
  }
  return breaches;
}

export async function main(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  if (opts.help) {
    process.stdout.write(USAGE);
    return 0;
  }

  if (opts.demo) {
    const beforePath = path.join(FIXTURES_DIR, 'before.json');
    const afterPath = path.join(FIXTURES_DIR, 'after.json');
    const before = await reportFromFile(beforePath, opts, 'before');
    const after = await reportFromFile(afterPath, opts, 'after');
    const comparison = compareReports(before, after);
    process.stdout.write(demoOutput(before, after, comparison, opts.format));
    return 0;
  }

  if (!opts.input) {
    throw usageError('no input given — pass --input <file>, a positional file, or --demo.');
  }

  const report = await reportFromFile(opts.input, opts, null);
  let comparison = null;
  if (opts.baseline) {
    const beforeReport = await reportFromFile(opts.baseline, opts, null);
    comparison = { beforeReport, comparison: compareReports(beforeReport, report) };
  }

  process.stdout.write(singleOutput(report, comparison, opts.format));

  if (opts.gate) {
    const breaches = evaluateGate(report, opts);
    if (breaches.length) {
      process.stderr.write(`flow-pulse-meter: gate breach — ${breaches.join('; ')}\n`);
      return 3;
    }
  }
  return 0;
}

const isEntry = (() => {
  try {
    return process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  } catch {
    return false;
  }
})();

if (isEntry) {
  main().then(
    (code) => {
      process.exitCode = code;
    },
    (err) => {
      if (err instanceof InputError) {
        process.stderr.write(`flow-pulse-meter: ${err.message}\n`);
        if (err.isUsage) process.stderr.write('Run with --help for usage.\n');
        process.exitCode = 2;
      } else {
        process.stderr.write(`flow-pulse-meter: unexpected error: ${err && err.stack ? err.stack : err}\n`);
        process.exitCode = 1;
      }
    },
  );
}
