#!/usr/bin/env node
/* Value Demand Ledger — CLI (all I/O lives here; analysis is pure in ledger.mjs).
 *
 * Zero external dependencies. Node >= 18. ESM. No network access. No wall-clock values.
 * Measures releases, hypotheses, queues and shared customer outcomes — never individuals.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  SCHEMA_VERSION,
  buildLedger,
  renderSummary,
  toCsv,
} from './ledger.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.join(HERE, 'fixtures');
const DEFAULT_FIXTURE = 'synthetic-saas';

const USAGE = `Value Demand Ledger — Cleared Customer Value vs. Failure-Demand Chargebacks

USAGE
  node tools/value-demand-ledger/cli.mjs --fixture <name> [options]
  node tools/value-demand-ledger/cli.mjs --demo [options]
  node tools/value-demand-ledger/cli.mjs --git-log <path> --pulls <path> [other inputs] [options]

INPUTS
      --fixture <name>       load fixtures/<name>/ (bundled: synthetic-saas)
      --git-log <path>       git log extract with 0x1F/0x1E separators and --name-only
      --pulls <path>         PR export JSON array
      --requests <path>      customer request export JSON array
      --hypotheses <path>    hypothesis registry JSON array
      --outcomes <path>      outcome observation CSV
      --changelog <path>     changelog markdown with [req-...]/[hyp-...] anchors

OPTIONS
      --settlement-days <n>  settlement window in days, inclusive, 3..365 (default 14)
      --as-of <YYYY-MM-DD>   observation instant; later merges excluded
                             (default: max(merged_at)+1d, or fixture as_of)
      --since <YYYY-MM-DD>   include entries merged on/after
      --until <YYYY-MM-DD>   include entries merged on/before
      --format summary|json|csv   output format (default summary)
      --json                 alias for --format json
      --out <path>           write output to file instead of stdout
      --no-color             disable ANSI colour (auto when stdout is not a TTY)
      --demo                 alias for --fixture synthetic-saas
  -h, --help                 show this help and exit 0

EXIT CODES
  0  success (including an empty dataset)
  2  usage error: unknown flag, missing value, invalid number/date, no input source
  3  input error: missing/unreadable file, malformed JSON, unparseable git log or CSV

The ledger never reads author identity, never contacts the network, never reads the wall
clock, and emits byte-identical output for identical inputs.`;

class UsageError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UsageError';
    this.exitCode = 2;
  }
}

class InputError extends Error {
  constructor(message) {
    super(message);
    this.name = 'InputError';
    this.exitCode = 3;
  }
}

function isRealDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const t = Date.UTC(y, m - 1, d);
  const dt = new Date(t);
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function parseArgs(argv) {
  const opts = {
    fixture: null,
    demo: false,
    gitLog: null,
    pulls: null,
    requests: null,
    hypotheses: null,
    outcomes: null,
    changelog: null,
    settlementDays: null,
    asOf: null,
    since: null,
    until: null,
    format: 'summary',
    out: null,
    noColor: false,
    help: false,
  };

  const valueFlags = new Set([
    '--fixture',
    '--git-log',
    '--pulls',
    '--requests',
    '--hypotheses',
    '--outcomes',
    '--changelog',
    '--settlement-days',
    '--as-of',
    '--since',
    '--until',
    '--format',
    '--out',
  ]);

  for (let i = 0; i < argv.length; i++) {
    const raw = argv[i];
    if (raw === '--') {
      if (i + 1 < argv.length) throw new UsageError(`unexpected argument: ${argv[i + 1]}`);
      break;
    }
    if (!raw.startsWith('-')) throw new UsageError(`unexpected argument: ${raw}`);

    let flag = raw;
    let inline = null;
    const eq = raw.indexOf('=');
    if (eq > 0) {
      flag = raw.slice(0, eq);
      inline = raw.slice(eq + 1);
    }

    if (flag === '--help' || flag === '-h') {
      if (inline !== null) throw new UsageError(`option ${flag} does not take a value`);
      opts.help = true;
      continue;
    }
    if (flag === '--demo') {
      if (inline !== null) throw new UsageError(`option ${flag} does not take a value`);
      opts.demo = true;
      continue;
    }
    if (flag === '--json') {
      if (inline !== null) throw new UsageError(`option ${flag} does not take a value`);
      opts.format = 'json';
      continue;
    }
    if (flag === '--no-color') {
      if (inline !== null) throw new UsageError(`option ${flag} does not take a value`);
      opts.noColor = true;
      continue;
    }

    if (!valueFlags.has(flag)) throw new UsageError(`unknown option: ${flag}`);
    let value;
    if (inline !== null) {
      value = inline;
      i += 0;
    } else {
      if (i + 1 >= argv.length) throw new UsageError(`option ${flag} requires a value`);
      value = argv[++i];
    }
    if (value === undefined || value === '' || (inline === null && value.startsWith('--'))) {
      throw new UsageError(`option ${flag} requires a value`);
    }

    switch (flag) {
      case '--fixture':
        opts.fixture = value;
        break;
      case '--git-log':
        opts.gitLog = value;
        break;
      case '--pulls':
        opts.pulls = value;
        break;
      case '--requests':
        opts.requests = value;
        break;
      case '--hypotheses':
        opts.hypotheses = value;
        break;
      case '--outcomes':
        opts.outcomes = value;
        break;
      case '--changelog':
        opts.changelog = value;
        break;
      case '--settlement-days': {
        if (!/^\d+$/.test(value)) throw new UsageError(`invalid --settlement-days: ${value}`);
        const n = Number(value);
        if (!Number.isInteger(n) || n < 3 || n > 365) {
          throw new UsageError(`--settlement-days must be an integer in 3..365 (got ${value})`);
        }
        opts.settlementDays = n;
        break;
      }
      case '--as-of':
        if (!isRealDate(value)) throw new UsageError(`invalid --as-of date: ${value}`);
        opts.asOf = value;
        break;
      case '--since':
        if (!isRealDate(value)) throw new UsageError(`invalid --since date: ${value}`);
        opts.since = value;
        break;
      case '--until':
        if (!isRealDate(value)) throw new UsageError(`invalid --until date: ${value}`);
        opts.until = value;
        break;
      case '--format': {
        const fmt = String(value).toLowerCase();
        if (!['summary', 'json', 'csv'].includes(fmt)) {
          throw new UsageError(`invalid --format: ${value} (expected summary|json|csv)`);
        }
        opts.format = fmt;
        break;
      }
      case '--out':
        opts.out = value;
        break;
      default:
        throw new UsageError(`unknown option: ${flag}`);
    }
  }
  return opts;
}

function readTextFile(filePath, label) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    throw new InputError(`cannot read ${label || 'file'} ${filePath}: ${err.message}`);
  }
}

function readJsonFile(filePath, label) {
  const text = readTextFile(filePath, label);
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new InputError(`malformed JSON in ${label || 'file'} ${filePath}: ${err.message}`);
  }
}

function maybeReadFixture(baseDir, name) {
  const dir = path.join(FIXTURES_DIR, name);
  let stat;
  try {
    stat = fs.statSync(dir);
  } catch {
    throw new InputError(`fixture not found: ${name} (looked in ${dir})`);
  }
  if (!stat.isDirectory()) throw new InputError(`fixture is not a directory: ${dir}`);

  const inputs = {
    fixtureName: name,
    gitLog: null,
    pulls: null,
    requests: null,
    hypotheses: null,
    outcomes: null,
    changelog: null,
    asOf: null,
  };
  let meta = {};
  const metaPath = path.join(dir, 'fixture.json');
  if (fs.existsSync(metaPath)) {
    meta = readJsonFile(metaPath, 'fixture metadata');
    if (meta && typeof meta === 'object') {
      if (typeof meta.as_of === 'string') inputs.asOf = meta.as_of;
    }
  }

  const gitPath = path.join(dir, 'git-log.txt');
  if (fs.existsSync(gitPath)) inputs.gitLog = readTextFile(gitPath, 'git log');
  const pullsPath = path.join(dir, 'pulls.json');
  if (fs.existsSync(pullsPath)) inputs.pulls = readJsonFile(pullsPath, 'pulls');
  const requestsPath = path.join(dir, 'requests.json');
  if (fs.existsSync(requestsPath)) inputs.requests = readJsonFile(requestsPath, 'requests');
  const hypothesesPath = path.join(dir, 'hypotheses.json');
  if (fs.existsSync(hypothesesPath)) inputs.hypotheses = readJsonFile(hypothesesPath, 'hypotheses');
  const outcomesPath = path.join(dir, 'outcomes.csv');
  if (fs.existsSync(outcomesPath)) inputs.outcomes = readTextFile(outcomesPath, 'outcomes CSV');
  const changelogPath = path.join(dir, 'changelog.md');
  if (fs.existsSync(changelogPath)) inputs.changelog = readTextFile(changelogPath, 'changelog');

  return { inputs, meta };
}

function main(argv) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    if (err instanceof UsageError) {
      process.stderr.write(`value-demand-ledger: ${err.message}\n\n${USAGE}\n`);
      return 2;
    }
    throw err;
  }

  if (opts.help) {
    process.stdout.write(USAGE + '\n');
    return 0;
  }

  try {
    const inputs = {
      fixtureName: null,
      gitLog: null,
      pulls: null,
      requests: null,
      hypotheses: null,
      outcomes: null,
      changelog: null,
      asOf: null,
    };

    const fixtureName = opts.demo ? DEFAULT_FIXTURE : opts.fixture;
    let fixtureMeta = {};
    if (fixtureName) {
      const loaded = maybeReadFixture(FIXTURES_DIR, fixtureName);
      Object.assign(inputs, loaded.inputs);
      fixtureMeta = loaded.meta || {};
    }

    // Explicit file flags override fixture values / act as the sole inputs.
    if (opts.gitLog !== null) inputs.gitLog = readTextFile(opts.gitLog, 'git log');
    if (opts.pulls !== null) inputs.pulls = readJsonFile(opts.pulls, 'pulls');
    if (opts.requests !== null) inputs.requests = readJsonFile(opts.requests, 'requests');
    if (opts.hypotheses !== null) inputs.hypotheses = readJsonFile(opts.hypotheses, 'hypotheses');
    if (opts.outcomes !== null) inputs.outcomes = readTextFile(opts.outcomes, 'outcomes CSV');
    if (opts.changelog !== null) inputs.changelog = readTextFile(opts.changelog, 'changelog');

    const hasChangeSource =
      Boolean(fixtureName) || opts.gitLog !== null || opts.pulls !== null;
    if (!hasChangeSource) {
      throw new UsageError(
        'no input source: supply --fixture <name>, --demo, --git-log <path> or --pulls <path>'
      );
    }

    const settlementDays =
      opts.settlementDays !== null
        ? opts.settlementDays
        : Number.isFinite(Number(fixtureMeta.settlement_days))
          ? Number(fixtureMeta.settlement_days)
          : 14;
    if (!Number.isInteger(settlementDays) || settlementDays < 3 || settlementDays > 365) {
      throw new InputError(`fixture settlement_days out of range 3..365: ${fixtureMeta.settlement_days}`);
    }

    const asOf = opts.asOf || inputs.asOf || null;

    let ledger;
    try {
      ledger = buildLedger(inputs, {
        settlementDays,
        asOf,
        since: opts.since,
        until: opts.until,
      });
    } catch (err) {
      throw new InputError(err && err.message ? err.message : String(err));
    }

    if (ledger.schema !== SCHEMA_VERSION) {
      throw new InputError('internal schema mismatch');
    }

    let output;
    if (opts.format === 'json') {
      output = JSON.stringify(ledger, null, 2) + '\n';
    } else if (opts.format === 'csv') {
      output = toCsv(ledger);
    } else {
      output = renderSummary(ledger) + '\n';
    }

    if (opts.out) {
      try {
        fs.writeFileSync(opts.out, output, 'utf8');
      } catch (err) {
        throw new InputError(`cannot write ${opts.out}: ${err.message}`);
      }
    } else {
      process.stdout.write(output);
    }
    return 0;
  } catch (err) {
    if (err instanceof UsageError) {
      process.stderr.write(`value-demand-ledger: ${err.message}\n\n${USAGE}\n`);
      return 2;
    }
    if (err instanceof InputError) {
      process.stderr.write(`value-demand-ledger: ${err.message}\n`);
      return 3;
    }
    process.stderr.write(`value-demand-ledger: ${err && err.message ? err.message : String(err)}\n`);
    return 3;
  }
}

const exitCode = main(process.argv.slice(2));
process.exitCode = exitCode;
