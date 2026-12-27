#!/usr/bin/env node
/**
 * dbr-release-rope CLI — a thin argv + file wrapper around lib/dbr.mjs.
 *
 * Usage:
 *   node tools/dbr-release-rope/cli.mjs analyze --prs fixtures/prs-export.json \
 *        [--issues fixtures/issues-export.json] [--config fixtures/dbr-config.json] \
 *        [--format json|text] [--out report.json]
 *   node tools/dbr-release-rope/cli.mjs --demo [--format text|json]
 *   node tools/dbr-release-rope/cli.mjs --help
 *
 * Exit codes: 0 ok · 2 usage/parse error · 3 zero PR records.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyze, renderText, UsageError, EmptyInputError } from './lib/dbr.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const FIXTURES = resolve(HERE, 'fixtures');

const USAGE = `dbr-release-rope — Drum-Buffer-Rope release rope: constraint-paced WIP freeze & start-permit board

USAGE
  node tools/dbr-release-rope/cli.mjs analyze --prs <file> [options]
  node tools/dbr-release-rope/cli.mjs --demo [--format text|json]
  node tools/dbr-release-rope/cli.mjs --help

FLAGS
  --prs <file>              required; PR export JSON (gh pr list --json shape + review/commit/CI timeline)
  --issues <file>           optional; issues export JSON (labels, dependsOn, customerLink, readySince, estimatedLines)
  --config <file>           optional; config JSON overriding any default knob
  --now <iso>               optional; observation clock. Default: max timestamp present in the export
  --freeze-fraction <n>     optional; 0..0.5, overrides config.freezeFraction (default 0.25)
  --target-flow-days <n>    optional; overrides config.targetFlowDays (default 5)
  --buffer-multiplier <n>   optional; overrides config.bufferMultiplier (default 2.0)
  --drum-window-days <n>    optional; overrides config.drumWindowDays (default 28)
  --format <json|text>      output format (default json)
  --out <file>              write the report to a file instead of stdout
  --demo                    run the bundled before/after fixtures
  --help                    this text

EXIT CODES
  0  analysis completed (warnings may be present in report.warnings)
  2  usage error, unknown flag, or unparseable / missing required JSON
  3  inputs parsed but contained zero PR records

WHAT IT COMPUTES
  drum    merges/day of the review-to-merge constraint, measured over the trailing window
  buffer  open work in front of the constraint, in drum beats -> queue days vs a p75-derived target
  freeze  bottom ~25% of in-flight streams by Finish Priority Index, with finish-line and
          dependency-pinned guards that can never be frozen
  rope    floor(drum * targetFlowDays) concurrent streams; start permits issue only into slack

Ranks streams, never people. Author fields are stripped at parse time and never reach the output.
`;

function parseArgs(argv) {
  const flags = { _: [] };
  const takesValue = new Set([
    '--prs', '--issues', '--config', '--now', '--freeze-fraction', '--target-flow-days',
    '--buffer-multiplier', '--drum-window-days', '--format', '--out',
  ]);
  const booleans = new Set(['--help', '-h', '--demo']);

  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (booleans.has(a)) {
      flags[a === '-h' ? '--help' : a] = true;
      continue;
    }
    if (a.startsWith('--') && a.includes('=')) {
      const idx = a.indexOf('=');
      const k = a.slice(0, idx);
      if (!takesValue.has(k)) throw new UsageError(`unknown flag: ${k}`);
      flags[k] = a.slice(idx + 1);
      continue;
    }
    if (takesValue.has(a)) {
      if (i + 1 >= argv.length) throw new UsageError(`flag ${a} needs a value`);
      flags[a] = argv[i + 1];
      i += 1;
      continue;
    }
    if (a.startsWith('-') && a !== '-') throw new UsageError(`unknown flag: ${a}`);
    flags._.push(a);
  }
  return flags;
}

function readJson(path, label) {
  let raw;
  try {
    raw = readFileSync(path, 'utf8');
  } catch (err) {
    throw new UsageError(`cannot read ${label} file ${path}: ${err.message}`);
  }
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new UsageError(`${label} file ${path} is not valid JSON: ${err.message}`);
  }
}

function numericOverride(name, value) {
  const n = Number(value);
  if (!Number.isFinite(n)) throw new UsageError(`${name} must be a number, got ${JSON.stringify(value)}`);
  return n;
}

export function runCli(argv, io = { stdout: null, stderr: null }) {
  const out = io.stdout || ((s) => process.stdout.write(s));
  const err = io.stderr || ((s) => process.stderr.write(s));

  let flags;
  try {
    flags = parseArgs(argv);
  } catch (e) {
    err(`${e.message}\nRun with --help for usage.\n`);
    return 2;
  }

  if (flags['--help']) {
    out(USAGE);
    return 0;
  }

  const cmd = flags._[0];
  if (cmd !== undefined && cmd !== 'analyze') {
    err(`unknown command: ${cmd}\nRun with --help for usage.\n`);
    return 2;
  }

  const format = (flags['--format'] || 'json').toLowerCase();
  if (format !== 'json' && format !== 'text') {
    err(`unknown --format: ${flags['--format']} (expected json or text)\n`);
    return 2;
  }

  let prsPath;
  let issuesPath;
  let configPath;
  if (flags['--demo']) {
    prsPath = resolve(FIXTURES, 'prs-export.json');
    issuesPath = resolve(FIXTURES, 'issues-export.json');
    configPath = resolve(FIXTURES, 'dbr-config.json');
  } else {
    if (!flags['--prs']) {
      err('missing required flag --prs <file>\nRun with --help for usage.\n');
      return 2;
    }
    prsPath = flags['--prs'];
    issuesPath = flags['--issues'];
    configPath = flags['--config'];
  }

  let report;
  try {
    const prs = readJson(prsPath, 'PR export');
    const issues = issuesPath ? readJson(issuesPath, 'issues export') : [];
    const configFile = configPath ? readJson(configPath, 'config') : {};
    if (configFile === null || typeof configFile !== 'object' || Array.isArray(configFile)) {
      throw new UsageError('config file must contain a JSON object');
    }
    const config = { ...configFile };
    if (flags['--freeze-fraction'] !== undefined) config.freezeFraction = numericOverride('--freeze-fraction', flags['--freeze-fraction']);
    if (flags['--target-flow-days'] !== undefined) config.targetFlowDays = numericOverride('--target-flow-days', flags['--target-flow-days']);
    if (flags['--buffer-multiplier'] !== undefined) config.bufferMultiplier = numericOverride('--buffer-multiplier', flags['--buffer-multiplier']);
    if (flags['--drum-window-days'] !== undefined) config.drumWindowDays = numericOverride('--drum-window-days', flags['--drum-window-days']);

    report = analyze({ prs, issues, config, now: flags['--now'] });
  } catch (e) {
    if (e instanceof EmptyInputError) {
      err(`${e.message}\n`);
      return 3;
    }
    if (e instanceof UsageError) {
      err(`${e.message}\n`);
      return 2;
    }
    err(`unexpected failure: ${e && e.stack ? e.stack : e}\n`);
    return 2;
  }

  const payload = format === 'json' ? `${JSON.stringify(report, null, 2)}\n` : `${renderText(report)}\n`;

  if (flags['--out']) {
    try {
      writeFileSync(flags['--out'], payload, 'utf8');
    } catch (e) {
      err(`cannot write ${flags['--out']}: ${e.message}\n`);
      return 2;
    }
    out(`wrote ${flags['--out']} (${format}, ${payload.length} bytes)\n`);
    return 0;
  }

  out(payload);
  return 0;
}

const invokedDirectly = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (invokedDirectly) {
  process.exitCode = runCli(process.argv.slice(2));
}
