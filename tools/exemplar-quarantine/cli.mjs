#!/usr/bin/env node
/* Exemplar Quarantine Radar — CLI (I/O + rendering only; all logic lives in core.mjs).
 *
 * Zero external dependencies. Node >= 18. ESM. No network calls, ever.
 * No per-person data: `git log -p` identity lines are dropped inside core.parsePatchStream.
 */

import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  InputError,
  SCHEMAS,
  buildCensus,
  buildEmitCheck,
  buildGate,
  buildOverlay,
  isIncluded,
  normalizeOptions,
  renderCensusHuman,
  renderGateHuman,
  renderOverlayHuman,
} from './core.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES = path.join(HERE, 'fixtures');
const DEMO_NOW = '2026-01-15T00:00:00Z';
const MAX_FILE_BYTES = 512 * 1024;

const USAGE = `Exemplar Quarantine Radar — quarantine the workaround before the agent copies it
CRT chain: C20 (agents copy repo workarounds) → C21 (imitation surface) → E10 (exemplars
compound) → U13 (failure demand in review) → E11 (defects escape to customers)

USAGE
  node tools/exemplar-quarantine/cli.mjs census  --repo <dir> [options]
  node tools/exemplar-quarantine/cli.mjs gate    --repo <dir> --diff <file> [options]
  node tools/exemplar-quarantine/cli.mjs overlay --census <file> [--gate <file>] [--diagram <file>]
  node tools/exemplar-quarantine/cli.mjs demo [--json]
  node tools/exemplar-quarantine/cli.mjs --demo

CENSUS OPTIONS
  --repo <dir>             Source tree to census (required). Default include extensions:
                           js,mjs,cjs,jsx,ts,tsx,py; .git, node_modules, dist, build,
                           coverage, *.md and *.min.* are excluded.
  --history <file>         Raw output of \`git log -p --since=12.weeks > history.patch\`.
                           Author/Commit identity lines are dropped at parse time.
  --rules <file>           JSON {patterns:[...]}; ids replace built-ins, new ids append.
  --include <csv>          Replace the include extensions/globs, e.g. "js,ts" or "**/*.rs".
  --teach-files <n>        Teaching threshold: distinct files (default 2).
  --teach-instances <n>    Teaching threshold: instances (default 2).
  --window-weeks <n>       History window for the compounding rate (default 12).
  --emit-check <file>      Write the CI step + eslint selectors + quarantine manifest.
  --out <file>             Write the JSON document to a file.

GATE OPTIONS
  --repo <dir>             Corpus to compare the diff against (required).
  --diff <file>            Unified diff (PR patch, \`git diff origin/main...HEAD\`).
                           Only "+" lines inside hunks are evaluated.
  --fail-on <level>        quarantine (default) | warn | never.
  --rules <file>           Same catalog overrides as census.

COMMON OPTIONS
  --now <iso>              Evaluation instant (deterministic runs, exception decay clock).
  --json                   Print exactly one JSON document on stdout; diagnostics go to stderr.
  --out <file>             (census/gate/overlay) also write the JSON document to a file.
  -h, --help               This text.

OVERLAY OPTIONS
  --census <file>          census JSON document (xq.census.v1), required.
  --gate <file>            gate JSON document (xq.gate.v1) — fills the E11 target.
  --diagram <file>         boxes/diagram-crt.json; only node ids are read, never mutated.

EXIT CODES
  0  ok
  1  gate: findings at or above --fail-on
  2  usage error, missing input or malformed JSON

The tool never reads a person: no author, email, login or username enters any output.
`;

const COMMANDS = new Set(['census', 'gate', 'overlay', 'demo']);

function parseArgs(argv) {
  const opts = { _: [] };
  const withValue = new Set([
    'repo',
    'history',
    'diff',
    'rules',
    'include',
    'teach-files',
    'teach-instances',
    'window-weeks',
    'emit-check',
    'out',
    'fail-on',
    'census',
    'gate',
    'diagram',
    'now',
  ]);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('-')) {
      opts._.push(arg);
      continue;
    }
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
      continue;
    }
    if (arg === '--json') {
      opts.json = true;
      continue;
    }
    if (arg === '--demo') {
      opts.demo = true;
      continue;
    }
    let key = arg.replace(/^--?/, '');
    let value;
    const eq = key.indexOf('=');
    if (eq >= 0) {
      value = key.slice(eq + 1);
      key = key.slice(0, eq);
    }
    if (!withValue.has(key)) throw new InputError(`unknown option: ${arg}`);
    if (value === undefined) {
      value = argv[++i];
      if (value === undefined) throw new InputError(`option --${key} needs a value`);
    }
    opts[key] = value;
  }
  return opts;
}

function coreOptions(flags) {
  const raw = {};
  if (flags.include !== undefined) raw.include = flags.include;
  if (flags['teach-files'] !== undefined) raw.teachFiles = flags['teach-files'];
  if (flags['teach-instances'] !== undefined) raw.teachInstances = flags['teach-instances'];
  if (flags['window-weeks'] !== undefined) raw.windowWeeks = flags['window-weeks'];
  if (flags['fail-on'] !== undefined) raw.failOn = flags['fail-on'];
  return raw;
}

function isConfigCandidate(relPath) {
  const base = relPath.split('/').pop() || '';
  if (base === 'package.json') return true;
  if (/^\.eslintrc(\.json)?$/.test(base)) return true;
  if (/^eslint\.config\.[cm]?js$/.test(base)) return true;
  if (/(?:^|\/)\.github\/workflows\/[^/]+\.ya?ml$/.test(relPath)) return true;
  if (/(?:^|\/)ci\.yml$/.test(relPath)) return true;
  return false;
}

async function loadTree(root, opts) {
  const files = {};
  let rootStat;
  try {
    rootStat = await stat(root);
  } catch (err) {
    throw new InputError(`cannot read --repo ${root}: ${err.message}`);
  }
  if (!rootStat.isDirectory()) throw new InputError(`--repo ${root} is not a directory`);

  async function walk(dir, rel) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch (err) {
      throw new InputError(`cannot read ${dir}: ${err.message}`);
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const childRel = rel ? `${rel}/${entry.name}` : entry.name;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (opts.excludedDirs.includes(entry.name)) continue;
        await walk(full, childRel);
        continue;
      }
      if (!entry.isFile()) continue;
      if (!isIncluded(childRel, opts) && !isConfigCandidate(childRel)) continue;
      const info = await stat(full);
      if (info.size > MAX_FILE_BYTES) continue;
      files[childRel] = await readFile(full, 'utf8');
    }
  }
  await walk(root, '');
  return files;
}

async function readText(file, flag) {
  try {
    return await readFile(file, 'utf8');
  } catch (err) {
    throw new InputError(`cannot read ${flag} ${file}: ${err.message}`);
  }
}

async function readJson(file, flag) {
  const text = await readText(file, flag);
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new InputError(`${flag} ${file} is not valid JSON: ${err.message}`);
  }
}

function note(message) {
  process.stderr.write(`exemplar-quarantine: ${message}\n`);
}

function emit(doc, flags, human) {
  if (flags.out) {
    return writeFile(flags.out, JSON.stringify(doc, null, 2) + '\n').then(() => {
      note(`wrote ${flags.out}`);
      process.stdout.write(flags.json ? JSON.stringify(doc, null, 2) + '\n' : human + '\n');
    });
  }
  process.stdout.write(flags.json ? JSON.stringify(doc, null, 2) + '\n' : human + '\n');
  return Promise.resolve();
}

async function cmdCensus(flags) {
  if (!flags.repo) throw new InputError('census requires --repo <dir>');
  const opts = normalizeOptions(coreOptions(flags));
  const files = await loadTree(flags.repo, opts);
  const history = flags.history ? await readText(flags.history, '--history') : '';
  const rules = flags.rules ? await readJson(flags.rules, '--rules') : null;
  const doc = buildCensus({ files, history, rules, repo: flags.repo, now: flags.now, opts: coreOptions(flags) });
  if (flags['emit-check']) {
    const check = buildEmitCheck(doc);
    await writeFile(flags['emit-check'], JSON.stringify(check, null, 2) + '\n');
    note(`wrote emit-check manifest to ${flags['emit-check']} (${check.manifest.quarantined.length} quarantined pattern(s))`);
  }
  await emit(doc, flags, renderCensusHuman(doc));
}

async function cmdGate(flags) {
  const missing = [];
  if (!flags.repo) missing.push('--repo <dir>');
  if (!flags.diff) missing.push('--diff <file>');
  if (missing.length) throw new InputError(`gate requires ${missing.join(' and ')}`);
  const opts = normalizeOptions(coreOptions(flags));
  const files = await loadTree(flags.repo, opts);
  const diffText = await readText(flags.diff, '--diff');
  const rules = flags.rules ? await readJson(flags.rules, '--rules') : null;
  const doc = buildGate({
    files,
    diff: diffText,
    rules,
    repo: flags.repo,
    diffPath: flags.diff,
    now: flags.now,
    opts: coreOptions(flags),
  });
  await emit(doc, flags, renderGateHuman(doc));
  if (doc.exit_code) process.exitCode = doc.exit_code;
}

async function cmdOverlay(flags) {
  if (!flags.census) throw new InputError('overlay requires --census <census.json>');
  const censusDoc = await readJson(flags.census, '--census');
  const gateDoc = flags.gate ? await readJson(flags.gate, '--gate') : null;
  const diagram = flags.diagram ? await readJson(flags.diagram, '--diagram') : null;
  if (!flags.diagram) {
    note('no --diagram supplied: overlay target ids were not validated against a diagram');
  }
  const doc = buildOverlay({ census: censusDoc, gate: gateDoc, diagram, now: flags.now });
  if (flags.diagram && doc.crt_nodes_missing.length) {
    note(`diagram is missing CRT node id(s): ${doc.crt_nodes_missing.join(', ')} — their overlays were dropped`);
  }
  await emit(doc, flags, renderOverlayHuman(doc));
}

async function loadFixtureTree() {
  const root = path.join(FIXTURES, 'sample-repo');
  const opts = normalizeOptions({});
  const files = await loadTree(root, opts);
  return { files, opts };
}

async function buildDemo(flags) {
  const { files } = await loadFixtureTree();
  const history = await readText(path.join(FIXTURES, 'sample-history.patch'), '--history');
  const diagram = await readJson(path.join(FIXTURES, 'sample-diagram.json'), '--diagram');
  const now = flags.now || DEMO_NOW;
  const repo = 'fixtures/sample-repo';
  const census = buildCensus({ files, history, repo, now });
  const gates = {};
  for (const name of ['copy', 'clean', 'warn']) {
    const diffText = await readText(path.join(FIXTURES, `sample-diff-${name}.patch`), '--diff');
    gates[name] = buildGate({
      files,
      diff: diffText,
      repo,
      diffPath: `fixtures/sample-diff-${name}.patch`,
      now,
      failOn: 'quarantine',
    });
  }
  const gate = gates.copy;
  const overlay = buildOverlay({ census, gate, diagram, now });
  return { census, gates, gate, overlay, now };
}

async function cmdDemo(flags) {
  const { census, gates, gate, overlay, now } = await buildDemo(flags);
  if (flags.json) {
    const doc = {
      schema: 'xq.demo.v1',
      schema_version: { census: SCHEMAS.census, gate: SCHEMAS.gate, overlay: SCHEMAS.overlay },
      now,
      generated_at: census.generated_at,
      census,
      gates,
      gate,
      overlay,
    };
    await emit(doc, flags, '');
    return;
  }
  const lines = [];
  lines.push('════════════════════════════════════════════════════════════════════════');
  lines.push(' 1 · CORPUS CENSUS');
  lines.push('════════════════════════════════════════════════════════════════════════');
  lines.push(renderCensusHuman(census));
  lines.push('');
  lines.push('════════════════════════════════════════════════════════════════════════');
  lines.push(' 2 · DIFF GATE (a PR that copies three exemplars)');
  lines.push('════════════════════════════════════════════════════════════════════════');
  lines.push(renderGateHuman(gate));
  lines.push('');
  lines.push('OTHER SAMPLE DIFFS');
  for (const name of ['clean', 'warn']) {
    const g = gates[name];
    lines.push(
      `  ${g.diff} → ${g.verdict.toUpperCase()} · ${g.counts.total} finding(s) · exit ${g.exit_code} at fail-on=quarantine`,
    );
  }
  lines.push('');
  lines.push('════════════════════════════════════════════════════════════════════════');
  lines.push(' 3 · COMPOUNDING & CRT OVERLAY SIDECAR');
  lines.push('════════════════════════════════════════════════════════════════════════');
  lines.push(renderOverlayHuman(overlay));
  await emit({ census, gates, gate, overlay }, flags, lines.join('\n'));
}

async function main(argv) {
  const flags = parseArgs(argv);
  if (flags.help) {
    process.stdout.write(USAGE);
    return;
  }
  let command = flags._[0];
  if (!command && flags.demo) command = 'demo';
  if (!command) throw new InputError(`no command given — try --help`);
  if (!COMMANDS.has(command)) throw new InputError(`unknown command: ${command}`);
  if (flags._.length > 1) throw new InputError(`unexpected argument: ${flags._[1]}`);
  if (command === 'census') return cmdCensus(flags);
  if (command === 'gate') return cmdGate(flags);
  if (command === 'overlay') return cmdOverlay(flags);
  return cmdDemo(flags);
}

main(process.argv.slice(2)).catch((err) => {
  if (err instanceof InputError) {
    process.stderr.write(`exemplar-quarantine: ${err.message}\n`);
    process.exitCode = 2;
    return;
  }
  process.stderr.write(`exemplar-quarantine: unexpected failure: ${err && err.stack ? err.stack : err}\n`);
  process.exitCode = 2;
});
