#!/usr/bin/env node
// gate-stratifier CLI — deterministic blast-radius tiering + pre-committed
// seeded acceptance sampler with hash-chained SOC 2 CC8.1 / PCI DSS 6.2.3 evidence.
// Zero external dependencies (Node.js >= 18, ESM).

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import {
  buildReport,
  explainChange,
  verifyLedger,
  formatText,
  formatMarkdown,
  formatExplainText,
  buildLedgerRecords,
  ledgerRecordsFromReport,
  ledgerToJsonl,
  parseLedgerJsonl,
  lookupSeedCommitTime,
  canonicalJson,
  REPORT_SCHEMA
} from './lib.mjs';

const TOOL_DIR = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES = path.join(TOOL_DIR, 'fixtures');

const VALUE_FLAGS = new Set([
  'changes', 'policy', 'outcomes', 'seed-commit', 'format',
  'ledger-out', 'ledger-in', 'ledger', 'repo', 'now', 'out'
]);
const BOOL_FLAGS = new Set(['demo', 'json', 'help', 'fail-on-gap', 'pretty', 'version']);
const SUBCOMMANDS = new Set(['run', 'verify', 'explain']);

const HELP = `gate-stratifier — deterministic blast-radius tiering with a pre-committed seeded acceptance sampler
(SOC 2 CC8.1 / PCI DSS 6.2.3 evidence)

USAGE
  node tools/gate-stratifier/cli.mjs --demo [--json]
  node tools/gate-stratifier/cli.mjs run --changes <changes.json> --policy <policy.json>
       [--outcomes <outcomes.json>] [--seed-commit <sha>] [--format json|text|md]
       [--ledger-out <ledger.jsonl>] [--ledger-in <ledger.jsonl>] [--fail-on-gap]
       [--repo <git-dir>] [--now <ISO-8601>]
  node tools/gate-stratifier/cli.mjs verify --ledger <ledger.jsonl>
       [--policy <policy.json>] [--changes <changes.json>] [--format json|text]
  node tools/gate-stratifier/cli.mjs explain <change-id> --changes <changes.json>
       --policy <policy.json> [--outcomes <outcomes.json>] [--format text|json]
  node tools/gate-stratifier/cli.mjs --help

WHAT IT DOES (Theory of Constraints — exploit the human approval gate)
  1. Classifies every change into a deterministic blast-radius tier:
       Tier 2  human escalation (2 reviewers): sensitive path, self-protected path,
               > tier1 size, >= area threshold / >= dependents threshold, failing
               or missing required checks, unreviewed post-approval drift,
               cumulative area creep.
       Tier 1  single domain reviewer: above Tier-0 size/file ceilings.
       Tier 0  automated checks + seeded retrospective acceptance sample: small,
               green, non-sensitive, merged changes (docs-only fast path included).
  2. Draws the audit sample without human choice:
       seed  = sha256(canonical({policy_digest, window:{from,to}, seed_commit}))
       key   = sha256(seed + ':' + change_id); sort ascending; take n.
     seed_commit must be provably committed on or before window.to; otherwise the
     report carries a blocking gap SEED_NOT_PRECOMMITTED and the control statement
     is prefixed "UNCOMMITTED DRAW — NOT AUDIT-READY".
  3. Reports the ACHIEVED one-sided upper escape-rate bound, never the requested one:
       required_n = ceil(ln(1-C)/ln(1-p))
       achieved   = 1 - (1-C)^(1/n)          (zero-escape rule, after clamping)
       with prior-period audit outcomes (x escapes in m audited):
       achieved   = exact Clopper-Pearson one-sided upper limit (bisection on the
                    binomial CDF sum_{k=0..x} C(m,k) p^k (1-p)^(m-k) = 1-C).
  4. Emits the constraint-impact arithmetic (review-minutes avoided on Tier 0,
     minutes spent auditing the sample, net_constraint_minutes_returned), the
     SOC 2 CC8.1 / PCI DSS 6.2.3 evidence map, and a hash-chained ledger.

FLAGS
  --demo            run on the bundled 40-change sample window (fixtures/)
  --json            alias for --format json (for run/verify/explain)
  --format          json (default for run/verify) | text | md
  --seed-commit     pre-committed commit SHA; overrides policy.sampling.seed_commit
  --ledger-out      write the hash-chained evidence ledger (JSONL)
  --ledger-in       verify and extend an existing ledger, continuing its chain
  --fail-on-gap     exit 2 when any blocking gap exists
                    (SEED_NOT_PRECOMMITTED, FAILING_CHECK, ledger verify failure)
  --repo            git directory used to prove seed_commit existed before window.to
  --help            show this help and exit 0
  --version         print the report schema and exit 0

EXIT CODES
  0  report produced (advisory gaps may still be listed)
  1  usage or IO error
  2  blocking gap with --fail-on-gap, or ledger verification mismatch
`;

class UsageError extends Error {}

function parseArgv(argv) {
  const opts = { positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h') { opts.help = true; continue; }
    if (arg === '--') { opts.positional.push(...argv.slice(i + 1)); break; }
    if (arg.startsWith('--')) {
      let name = arg.slice(2);
      let inline = null;
      const eq = name.indexOf('=');
      if (eq !== -1) { inline = name.slice(eq + 1); name = name.slice(0, eq); }
      if (BOOL_FLAGS.has(name)) {
        if (inline !== null) throw new UsageError(`flag --${name} does not take a value`);
        opts[name] = true;
        continue;
      }
      if (VALUE_FLAGS.has(name)) {
        let value = inline;
        if (value === null) {
          i += 1;
          if (i >= argv.length) throw new UsageError(`flag --${name} requires a value`);
          value = argv[i];
        }
        opts[name] = value;
        continue;
      }
      throw new UsageError(`unknown flag --${name}`);
    }
    if (arg.startsWith('-') && arg.length > 1) {
      throw new UsageError(`unknown flag ${arg}`);
    }
    opts.positional.push(arg);
  }
  return opts;
}

function readJson(filePath, label) {
  if (!filePath) throw new UsageError(`missing required ${label} file`);
  if (!existsSync(filePath)) throw new UsageError(`${label} file not found: ${filePath}`);
  let text;
  try {
    text = readFileSync(filePath, 'utf8');
  } catch (e) {
    throw new UsageError(`cannot read ${label} file ${filePath}: ${e.message}`);
  }
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new UsageError(`invalid JSON in ${label} file ${filePath}: ${e.message}`);
  }
}

function readText(filePath, label) {
  if (!filePath) throw new UsageError(`missing required ${label} file`);
  if (!existsSync(filePath)) throw new UsageError(`${label} file not found: ${filePath}`);
  try {
    return readFileSync(filePath, 'utf8');
  } catch (e) {
    throw new UsageError(`cannot read ${label} file ${filePath}: ${e.message}`);
  }
}

function resolveSeedCommitTimes(seedCommit, changesDoc, repoDir) {
  if (!seedCommit) return null;
  // lib reads changesDoc.seed_commits first; only consult git when absent.
  const fromDoc = lookupSeedCommitTime(seedCommit, changesDoc, null);
  if (fromDoc) return null;
  try {
    const out = execFileSync('git', ['-C', repoDir, 'show', '-s', '--format=%cI', seedCommit], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();
    if (out) return { [seedCommit]: out };
  } catch (e) {
    // Unverifiable via git: leave the timestamp unknown so the report is honest.
  }
  return null;
}

function formatOf(opts, fallback) {
  if (opts.json) return 'json';
  if (typeof opts.format === 'string') {
    const f = opts.format.toLowerCase();
    if (!['json', 'text', 'md'].includes(f)) throw new UsageError(`unsupported --format "${opts.format}" (use json|text|md)`);
    return f;
  }
  return fallback;
}

function resolvePaths(opts) {
  if (opts.demo) {
    return {
      changesPath: path.join(FIXTURES, 'changes.sample.json'),
      policyPath: path.join(FIXTURES, 'policy.sample.json'),
      outcomesPath: path.join(FIXTURES, 'outcomes.sample.json')
    };
  }
  return {
    changesPath: opts.changes || null,
    policyPath: opts.policy || null,
    outcomesPath: opts.outcomes || null
  };
}

function cmdRun(opts) {
  const paths = resolvePaths(opts);
  if (!paths.changesPath || !paths.policyPath) {
    throw new UsageError('run requires --changes <file> and --policy <file> (or use --demo)');
  }
  const changesDoc = readJson(paths.changesPath, 'changes');
  const policy = readJson(paths.policyPath, 'policy');
  const outcomes = paths.outcomesPath ? readJson(paths.outcomesPath, 'outcomes') : null;
  const repoDir = opts.repo || process.cwd();
  const seedOverride = typeof opts['seed-commit'] === 'string' ? opts['seed-commit'] : null;
  const seedCommit = seedOverride || (policy && policy.sampling && typeof policy.sampling.seed_commit === 'string' ? policy.sampling.seed_commit : null);
  const seedCommitTimes = resolveSeedCommitTimes(seedCommit, changesDoc, repoDir);

  const report = buildReport({
    changesDoc,
    policy,
    outcomes,
    seedCommitOverride: seedOverride,
    seedCommitTimes,
    now: typeof opts.now === 'string' ? opts.now : null
  });

  // Ledger handling.
  let ledgerRecords = ledgerRecordsFromReport(report);
  let ledgerInRecords = null;
  if (opts['ledger-in']) {
    const text = readText(opts['ledger-in'], 'ledger-in');
    const parsed = parseLedgerJsonl(text);
    if (parsed.errors.length) {
      const errResult = { schema: 'gate-stratifier/verify@1', ok: false, gaps: [{ code: 'LEDGER_TAMPERED', severity: 'blocking', detail: `invalid JSON at line ${parsed.errors[0].line}: ${parsed.errors[0].detail}` }] };
      process.stderr.write(canonicalJson(errResult) + '\n');
      process.exitCode = 2;
      return;
    }
    const check = verifyLedger({ records: parsed.records });
    if (!check.ok) {
      process.stderr.write(canonicalJson(check) + '\n');
      process.exitCode = 2;
      return;
    }
    ledgerInRecords = parsed.records;
    const extended = buildLedgerRecords(report, ledgerInRecords);
    ledgerRecords = extended.records;
    report.ledger_head = extended.ledger_head;
  }

  if (opts['ledger-out'] || (opts['ledger-in'] && !opts['ledger-out'])) {
    const outPath = opts['ledger-out'] || opts['ledger-in'];
    try {
      writeFileSync(outPath, ledgerToJsonl(ledgerRecords));
    } catch (e) {
      throw new UsageError(`cannot write ledger ${outPath}: ${e.message}`);
    }
  }

  if (opts.out) {
    try {
      writeFileSync(opts.out, canonicalJson(report) + '\n');
    } catch (e) {
      throw new UsageError(`cannot write --out ${opts.out}: ${e.message}`);
    }
  }

  const fmt = formatOf(opts, opts.demo ? 'text' : 'json');
  if (fmt === 'json') process.stdout.write(canonicalJson(report) + '\n');
  else if (fmt === 'md') process.stdout.write(formatMarkdown(report));
  else process.stdout.write(formatText(report));

  if (opts['fail-on-gap'] && report.gaps.some((g) => g.severity === 'blocking')) {
    process.exitCode = 2;
  }
}

function cmdVerify(opts) {
  const ledgerPath = opts.ledger;
  if (!ledgerPath) throw new UsageError('verify requires --ledger <ledger.jsonl>');
  const text = readText(ledgerPath, 'ledger');
  const parsed = parseLedgerJsonl(text);
  const policy = opts.policy ? readJson(opts.policy, 'policy') : null;
  const changesDoc = opts.changes ? readJson(opts.changes, 'changes') : null;
  if (parsed.errors.length) {
    const result = {
      schema: 'gate-stratifier/verify@1',
      ok: false,
      records: parsed.records.length,
      valid_records: 0,
      first_break: { index: 0, code: 'LEDGER_MALFORMED_JSON', detail: `invalid JSON at line ${parsed.errors[0].line}: ${parsed.errors[0].detail}`, prev_hash_intact_up_to: -1 },
      ledger_head: null,
      policy: null,
      replayed: null,
      gaps: [{ code: 'LEDGER_TAMPERED', severity: 'blocking', detail: `invalid JSON at line ${parsed.errors[0].line}` }]
    };
    emitVerify(result, opts);
    process.exitCode = 2;
    return;
  }
  const seedCommit = policy && policy.sampling && typeof policy.sampling.seed_commit === 'string' ? policy.sampling.seed_commit : null;
  const seedCommitTimes = resolveSeedCommitTimes(seedCommit, changesDoc, opts.repo || process.cwd());
  const result = verifyLedger({ records: parsed.records, policy, changesDoc, seedCommitTimes });
  emitVerify(result, opts);
  if (!result.ok) process.exitCode = 2;
}

function emitVerify(result, opts) {
  const fmt = formatOf(opts, 'json');
  if (fmt === 'json') {
    process.stdout.write(canonicalJson(result) + '\n');
    return;
  }
  const lines = [];
  lines.push(`GATE STRATIFIER VERIFY — ${result.ok ? 'OK' : 'FAILED'}`);
  lines.push(`Records: ${result.records} (${result.valid_records} valid)`);
  lines.push(`Ledger head: ${result.ledger_head}`);
  if (result.first_break) lines.push(`First break: index ${result.first_break.index} [${result.first_break.code}] ${result.first_break.detail} (prev_hash intact up to ${result.first_break.prev_hash_intact_up_to})`);
  if (result.policy) lines.push(`Policy digest match: ${result.policy.match === null ? 'n/a' : result.policy.match}`);
  if (result.replayed) lines.push(`Replay: ${result.replayed.matches} reproduced, ${result.replayed.mismatches.length} mismatch(es)`);
  for (const m of (result.replayed ? result.replayed.mismatches : [])) lines.push(`  - ${m.id}: recorded tier ${m.recorded_tier} -> replayed ${m.replayed_tier}`);
  for (const g of result.gaps) lines.push(`Gap [${g.severity}] ${g.code}: ${g.detail}`);
  process.stdout.write(lines.join('\n') + '\n');
}

function cmdExplain(opts) {
  const id = opts.positional[0];
  if (!id) throw new UsageError('explain requires a change id, e.g. explain PR#412 --changes ... --policy ...');
  const paths = resolvePaths(opts);
  if (!paths.changesPath || !paths.policyPath) throw new UsageError('explain requires --changes <file> and --policy <file> (or use --demo)');
  const changesDoc = readJson(paths.changesPath, 'changes');
  const policy = readJson(paths.policyPath, 'policy');
  const outcomes = paths.outcomesPath ? readJson(paths.outcomesPath, 'outcomes') : null;
  const seedOverride = typeof opts['seed-commit'] === 'string' ? opts['seed-commit'] : null;
  const seedCommit = seedOverride || (policy && policy.sampling && typeof policy.sampling.seed_commit === 'string' ? policy.sampling.seed_commit : null);
  const seedCommitTimes = resolveSeedCommitTimes(seedCommit, changesDoc, opts.repo || process.cwd());
  const ex = explainChange({ changesDoc, policy, changeId: id, outcomes, seedCommitOverride: seedOverride, seedCommitTimes });
  if (!ex) throw new UsageError(`change id "${id}" not found in ${paths.changesPath}`);
  const fmt = formatOf(opts, 'text');
  if (fmt === 'json' || fmt === 'md') process.stdout.write(canonicalJson(ex) + '\n');
  else process.stdout.write(formatExplainText(ex));
}

function main() {
  let opts;
  try {
    opts = parseArgv(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`error: ${e.message}\nRun with --help for usage.\n`);
    process.exitCode = 1;
    return;
  }
  if (opts.version) {
    process.stdout.write(REPORT_SCHEMA + '\n');
    return;
  }
  if (opts.help) {
    process.stdout.write(HELP);
    return;
  }
  let sub = 'run';
  const positional = opts.positional.slice();
  if (positional.length && SUBCOMMANDS.has(positional[0])) {
    sub = positional.shift();
  } else if (positional.length && !opts.demo) {
    process.stderr.write(`error: unknown command "${positional[0]}"\nRun with --help for usage.\n`);
    process.exitCode = 1;
    return;
  }
  opts.positional = positional;
  try {
    if (sub === 'run') cmdRun(opts);
    else if (sub === 'verify') cmdVerify(opts);
    else if (sub === 'explain') cmdExplain(opts);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`error: ${e.message}\nRun with --help for usage.\n`);
      process.exitCode = 1;
      return;
    }
    process.stderr.write(`error: ${e && e.message ? e.message : String(e)}\n`);
    process.exitCode = 1;
  }
}

main();
