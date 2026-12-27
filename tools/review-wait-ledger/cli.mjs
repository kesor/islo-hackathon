#!/usr/bin/env node
/* Review Wait Ledger — CLI (I/O + rendering only; all logic lives in core.mjs).
 *
 * Zero external dependencies. Node >= 18. ESM. No network calls, ever.
 */

import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  InputError,
  DEFAULT_CONFIG,
  DEFAULT_QUEUE_MAP,
  buildReport,
  mergeConfig,
  normalizeSnapshot,
  renderHuman,
  renderMarkdown,
  toMs,
} from './core.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.join(HERE, 'fixtures');

const USAGE = `Review Wait Ledger — T1/T2 turn clock and public stale-queue broadcast

USAGE
  node tools/review-wait-ledger/cli.mjs --input <snapshot.json|dir> [options]
  node tools/review-wait-ledger/cli.mjs --demo [--gate] [--format md]

OPTIONS
  -i, --input <path>       Consolidated snapshot file ({prs:[...]} or a bare array) or a
                           directory of per-PR JSON files (loaded in filename order).
  -q, --queues <path>      Queue map (labels + path globs -> team queue, never a person).
                           Default: queue-map.json next to the input, else one fallback queue.
  -c, --config <path>      Thresholds per turn, wip_cap, gate limits, percentiles.
                           Default: config.json next to the input, else built-in defaults.
      --now <iso>          Evaluation instant for open PRs and staleness.
                           Default: the latest timestamp found in the snapshot
                           (never the wall clock, so runs are byte-deterministic).
      --format <fmt>       human (default) | json | md
      --json               Alias for --format json.
      --section <s>        ledger | board | all   (limits rendered sections; JSON is always whole)
      --gate               CI mode: exit 3 when stale_total > gate.max_stale or
                           open non-draft WIP > gate.max_open_wip.
      --demo               Run the bundled fixtures (38 PRs, 2026-03-02 -> 2026-03-13).
  -h, --help               This text.

EXIT CODES
  0  ok
  2  usage error or malformed input
  3  gate breach (only with --gate)

The tool never reads the wall clock, never calls the network, and never emits an
individual author, reviewer or commenter. Queues, repos and PR numbers only.
`;

function parseArgs(argv) {
  const opts = {
    input: null,
    queues: null,
    config: null,
    now: null,
    format: 'human',
    section: 'all',
    gate: false,
    demo: false,
    help: false,
  };
  const need = (flag, i) => {
    if (i + 1 >= argv.length) throw new InputError(`option ${flag} requires a value`);
    return argv[i + 1];
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const eq = arg.startsWith('--') ? arg.indexOf('=') : -1;
    const flag = eq > 0 ? arg.slice(0, eq) : arg;
    const inlineValue = eq > 0 ? arg.slice(eq + 1) : null;
    const take = (i0) => {
      if (inlineValue !== null) return [inlineValue, i0];
      return [need(flag, i0), i0 + 1];
    };
    switch (flag) {
      case '-i':
      case '--input': {
        const [v, ni] = take(i);
        opts.input = v;
        i = ni;
        break;
      }
      case '-q':
      case '--queues': {
        const [v, ni] = take(i);
        opts.queues = v;
        i = ni;
        break;
      }
      case '-c':
      case '--config': {
        const [v, ni] = take(i);
        opts.config = v;
        i = ni;
        break;
      }
      case '--now': {
        const [v, ni] = take(i);
        opts.now = v;
        i = ni;
        break;
      }
      case '--format': {
        const [v, ni] = take(i);
        opts.format = String(v).toLowerCase();
        i = ni;
        break;
      }
      case '--json':
        opts.format = 'json';
        break;
      case '--section': {
        const [v, ni] = take(i);
        opts.section = String(v).toLowerCase();
        i = ni;
        break;
      }
      case '--gate':
        opts.gate = true;
        break;
      case '--demo':
        opts.demo = true;
        break;
      case '-h':
      case '--help':
        opts.help = true;
        break;
      default:
        throw new InputError(`unknown option ${JSON.stringify(arg)} (try --help)`);
    }
  }
  if (!['human', 'json', 'md'].includes(opts.format)) {
    throw new InputError(`unknown --format ${JSON.stringify(opts.format)} (expected human|json|md)`);
  }
  if (!['ledger', 'board', 'all'].includes(opts.section)) {
    throw new InputError(`unknown --section ${JSON.stringify(opts.section)} (expected ledger|board|all)`);
  }
  if (!opts.help && !opts.demo && !opts.input) {
    throw new InputError('--input <snapshot.json|dir> is required (or use --demo)');
  }
  return opts;
}

async function readJson(file, label) {
  let text;
  try {
    text = await readFile(file, 'utf8');
  } catch (err) {
    throw new InputError(`cannot read ${label} ${file}: ${err.code || err.message}`);
  }
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new InputError(`${label} ${file} is not valid JSON: ${err.message}`);
  }
}

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

const SKIP_IN_DIR = /^(queue-map|config)(\..*)?\.json$/i;

async function loadSnapshot(inputPath) {
  const st = await stat(inputPath).catch(() => null);
  if (!st) throw new InputError(`input path does not exist: ${inputPath}`);
  const raws = [];
  const files = [];
  if (st.isDirectory()) {
    const entries = (await readdir(inputPath)).filter((f) => f.toLowerCase().endsWith('.json') && !SKIP_IN_DIR.test(f));
    entries.sort();
    if (entries.length === 0) throw new InputError(`no JSON snapshot files found in directory ${inputPath}`);
    for (const f of entries) {
      const p = path.join(inputPath, f);
      files.push(p);
      raws.push(await readJson(p, 'snapshot file'));
    }
  } else {
    files.push(inputPath);
    raws.push(await readJson(inputPath, 'snapshot file'));
  }
  const prs = [];
  for (const raw of raws) {
    if (Array.isArray(raw)) prs.push(...raw);
    else if (raw && typeof raw === 'object' && Array.isArray(raw.prs)) prs.push(...raw.prs);
    else if (raw && typeof raw === 'object' && raw.number !== undefined) prs.push(raw);
    else throw new InputError(`snapshot ${files.join(', ')}: expected {prs:[...]}, an array, or a single PR object`);
  }
  return { prs, files };
}

function maxTimestamp(prs) {
  let max = -Infinity;
  for (const p of prs) {
    for (const k of ['created_at', 'ready_for_review_at', 'merged_at', 'closed_at']) {
      if (p[k]) {
        const ms = Date.parse(p[k]);
        if (Number.isFinite(ms)) max = Math.max(max, ms);
      }
    }
    for (const e of p.events || []) {
      if (Number.isFinite(e.at)) max = Math.max(max, e.at);
    }
  }
  return Number.isFinite(max) ? max : null;
}

function siblingIfPresent(inputPath, st, name) {
  const dir = st && st.isDirectory() ? inputPath : path.dirname(inputPath);
  return path.join(dir, name);
}

export async function run(argv, io = {}) {
  const stdout = io.stdout || ((s) => process.stdout.write(s));
  const stderr = io.stderr || ((s) => process.stderr.write(s));

  const opts = parseArgs(argv);
  if (opts.help) {
    stdout(USAGE);
    return 0;
  }

  let inputPath = opts.input;
  let queuesPath = opts.queues;
  let configPath = opts.config;
  if (opts.demo) {
    inputPath = path.join(FIXTURES_DIR, 'repo-snapshot.json');
    queuesPath = queuesPath || path.join(FIXTURES_DIR, 'queue-map.json');
    configPath = configPath || path.join(FIXTURES_DIR, 'config.json');
  }

  const st = await stat(inputPath).catch(() => null);
  if (!st) throw new InputError(`input path does not exist: ${inputPath}`);

  if (!queuesPath) {
    const guess = siblingIfPresent(inputPath, st, 'queue-map.json');
    if (await exists(guess)) queuesPath = guess;
  }
  if (!configPath) {
    const guess = siblingIfPresent(inputPath, st, 'config.json');
    if (await exists(guess)) configPath = guess;
  }

  const queueMap = queuesPath ? await readJson(queuesPath, 'queue map') : DEFAULT_QUEUE_MAP;
  const config = mergeConfig(configPath ? await readJson(configPath, 'config') : DEFAULT_CONFIG);

  const { prs: rawPrs, files } = await loadSnapshot(inputPath);
  const { prs, warnings } = normalizeSnapshot(rawPrs, queueMap);

  let asOfMs;
  let asOfSource = 'explicit';
  if (opts.now) {
    asOfMs = toMs(opts.now, '--now');
  } else {
    const max = maxTimestamp(prs);
    if (max === null) throw new InputError('snapshot has no timestamps; pass --now <iso>');
    asOfMs = max;
    asOfSource = 'snapshot_max';
  }

  const result = buildReport({
    prs,
    warnings,
    asOf: asOfMs,
    config,
    inputs: {
      snapshot: files.length === 1 ? path.basename(files[0]) : `${path.basename(inputPath)}/ (${files.length} files)`,
      queues: queuesPath ? path.basename(queuesPath) : '(built-in fallback queue)',
      config: configPath ? path.basename(configPath) : '(built-in defaults)',
      as_of_source: asOfSource,
    },
  });

  let rendered;
  if (opts.format === 'json') {
    rendered = JSON.stringify(result, null, 2);
  } else if (opts.format === 'md') {
    rendered = renderMarkdown(result, { section: opts.section });
  } else {
    rendered = renderHuman(result, { section: opts.section });
  }
  stdout(rendered + '\n');

  if (opts.gate) {
    const gate = config.gate || {};
    const stale = result.board.stale_total;
    const openWip = result.ledger.open_snapshot.open_non_draft;
    const breaches = [];
    if (gate.max_stale !== null && gate.max_stale !== undefined && stale > gate.max_stale) {
      breaches.push(`stale_total ${stale} > gate.max_stale ${gate.max_stale}`);
    }
    if (gate.max_open_wip !== null && gate.max_open_wip !== undefined && openWip > gate.max_open_wip) {
      breaches.push(`open_non_draft ${openWip} > gate.max_open_wip ${gate.max_open_wip}`);
    }
    if (breaches.length > 0) {
      stderr(`GATE BREACH (exit 3): ${breaches.join('; ')}\n`);
      stderr('Stop starting, start finishing: the review pool is the constraint — release no new work.\n');
      return 3;
    }
    stderr(
      `GATE PASS: stale_total ${stale} <= gate.max_stale ${
        gate.max_stale === null || gate.max_stale === undefined ? '(disabled)' : gate.max_stale
      }; open_non_draft ${openWip} <= gate.max_open_wip ${
        gate.max_open_wip === null || gate.max_open_wip === undefined ? '(disabled)' : gate.max_open_wip
      }\n`,
    );
  }
  return 0;
}

export async function main() {
  try {
    const code = await run(process.argv.slice(2));
    process.exitCode = code;
  } catch (err) {
    if (err && err.name === 'InputError') {
      process.stderr.write(`error: ${err.message}\n`);
      process.stderr.write('Run with --help for usage.\n');
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${err && err.stack ? err.stack : err}\n`);
      process.exitCode = 2;
    }
  }
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  main();
}
