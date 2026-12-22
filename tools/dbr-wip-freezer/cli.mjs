#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { analyze } from './model.mjs';

const HELP = `Drum-Buffer-Rope WIP freezer

Usage: node cli.mjs [snapshot.json | -] [options]

  --demo                Compare the bundled before and after snapshots (default)
  --json                Emit JSON instead of the text report
  --freeze-ratio R      Target fraction of open started work to freeze (0–1, default 0.25)
  --buffer-size N       Override the snapshot's buffer target with a whole number (≥ 0)
  --help                Show this help

Use - to read a machine-generated snapshot from standard input.
`;

function numeric(value) {
  if (value === undefined) return undefined;
  return /^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) ? Number(value) : NaN;
}

function readSnapshot(source) {
  try {
    return JSON.parse(readFileSync(source === '-' ? 0 : source, 'utf8'));
  } catch (error) {
    const label = source instanceof URL ? source.pathname.split('/').at(-1) : source;
    throw new Error(`Cannot read snapshot ${label}: ${error.message}`);
  }
}

function describeItem(item) {
  return `  ${item.id}  ${item.title} [${item.kind} · ${item.stage} · ${item.readinessLabel} · ${item.demand} · ${item.ageDays.toFixed(1)}d]`;
}

function describeQueue(name, items) {
  return [`${name} (${items.length})`, ...(items.length ? items.map(describeItem) : ['  None'])].join('\n');
}

function describeRope(label, rope) {
  const detail = rope.reason ?? rope.candidates.map(item => item.id).join(', ');
  return `${label}  ${rope.signal}  ·  ${rope.committed} committed, ${rope.freeSlots} free  ·  ${detail}`;
}

function days(value) {
  return value === null ? 'unavailable' : `${value.toFixed(1)} days`;
}

function format({ name, asOf, freeze, activeQueue, constraint, flow }) {
  const { stage, bufferSize, current, afterFreeze } = constraint;
  const freezeProgress = `${freeze.candidates.length} proposed + ${freeze.alreadyFrozen.length} already frozen`;
  const shortfall = freeze.unfilled ? ` · ${freeze.unfilled} slots protected from freeze` : '';
  return [
    `${name}  ·  ${asOf}`,
    `Freeze target  ${freeze.target}/${freeze.started} (target ${(freeze.ratio * 100).toFixed(1)}%)  ·  ${freezeProgress}${shortfall}`,
    describeQueue('Freeze candidates (lowest priority first)', freeze.candidates),
    describeQueue('Active priority queue after freeze', activeQueue),
    `Constraint  ${stage}  ·  target ${bufferSize}  ·  ${current.atConstraint} at constraint + ${current.inbound} inbound  ·  ${constraint.rate.toFixed(2)} departures/day`,
    describeRope('Rope now', current),
    describeRope('Rope after proposed freeze', afterFreeze),
    `Little's Law  ${flow.currentWip} → ${flow.projectedWip} active WIP  ·  ${flow.rate.toFixed(2)} deliveries/day  ·  ${days(flow.currentLeadDays)} → ${days(flow.projectedLeadDays)}`,
    `Delivered in ${flow.windowDays} days  ${flow.delivered.value} value · ${flow.delivered.failure} failure · ${flow.delivered.unclassified} unclassified`,
  ].join('\n');
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      demo: { type: 'boolean' },
      json: { type: 'boolean' },
      help: { type: 'boolean' },
      'freeze-ratio': { type: 'string' },
      'buffer-size': { type: 'string' },
    },
  });
  if (values.help) {
    process.stdout.write(HELP);
    return;
  }
  if (positionals.length > 1 || (values.demo && positionals.length)) {
    throw new Error('Choose --demo or one snapshot path (use - for standard input)');
  }

  const options = {
    freezeRatio: numeric(values['freeze-ratio']),
    bufferSize: numeric(values['buffer-size']),
  };
  const sources = positionals.length ? positionals : [
    new URL('./fixtures/before.json', import.meta.url),
    new URL('./fixtures/after.json', import.meta.url),
  ];
  const reports = sources.map(source => analyze(readSnapshot(source), options));
  const output = values.json
    ? JSON.stringify(positionals.length ? reports[0] : reports, null, 2)
    : reports.map(format).join('\n\n');
  process.stdout.write(`${output}\n`);
}

try {
  main();
} catch (error) {
  process.stderr.write(`dbr-wip-freezer: ${error.message}\n`);
  process.exitCode = 1;
}
