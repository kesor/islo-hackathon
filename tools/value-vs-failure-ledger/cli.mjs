#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { analyze, isDate } from './ledger.mjs';
import { readGit } from './git.mjs';

const usage = `Usage:
  node cli.mjs --demo [--json] [--as-of YYYY-MM-DD]
  node cli.mjs --git-repo <path> [--json] [--as-of YYYY-MM-DD]
               [--ref <branch-or-revision>] [--tag-pattern <glob>] [--metadata <file>]
  node cli.mjs --help

Analyze first-parent landings and release tags using existing issue links and trailers.
Supply an optional metadata JSON export keyed by issue and PR references.
`;

function parse(args) {
  const flags = new Set(['--help', '--demo', '--json']);
  const options = new Set(['--git-repo', '--as-of', '--ref', '--tag-pattern', '--metadata']);
  const result = new Map();
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (result.has(flag)) throw new Error(`Repeated option ${flag}`);
    if (flags.has(flag)) {
      result.set(flag, true);
    } else if (options.has(flag)) {
      const value = args[++i];
      if (!value || value.startsWith('--')) throw new Error(`Missing value for ${flag}`);
      result.set(flag, value);
    } else {
      throw new Error(`Unknown option ${flag}`);
    }
  }
  return result;
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const formatCost = amount => amount === null ? 'unobserved' : usd.format(amount);
const quantity = (count, singular, plural = singular + 's') => `${count} ${count === 1 ? singular : plural}`;

function printReport(report) {
  for (const stream of report.streams) {
    const { counts, costUsd, costCoverage } = stream;
    console.log(`\n${stream.name} · as of ${stream.asOf}`);
    if (stream.partialHistory) console.log('  Partial history (shallow checkout)');
    console.log(`  ${quantity(stream.changes, 'landing')} · ${Object.entries(counts).map(([key, count]) => `${count} ${key}`).join(' · ')}`);
    const ratio = stream.valueToFailureRatio === null
      ? 'undefined (zero Failure Demand)' : `${stream.valueToFailureRatio.toFixed(2)}:1`;
    console.log(`  Value-to-Failure ratio ${ratio}`);
    console.log(`  ${quantity(stream.releasedRequests, 'released customer request')} · ${quantity(stream.shippedHypotheses, 'shipped hypothesis', 'shipped hypotheses')} · ${quantity(stream.validatedOutcomes, 'validated outcome')}`);
    console.log(`  Monetary Throughput ${formatCost(stream.monetaryThroughputUsd)} (${stream.measuredOutcomes}/${stream.validatedOutcomes} outcomes have sales and TVC)`);
    console.log(`  Recorded cost ${formatCost(costUsd.total)} (CI ${formatCost(costUsd.ci)}, review ${formatCost(costUsd.review)}, AI ${formatCost(costUsd.ai)})`);
    console.log(`  Cost coverage CI ${costCoverage.ci}, review ${costCoverage.review}, AI ${costCoverage.ai}, all three ${costCoverage.complete}/${stream.changes} landings`);
    console.log(`  ${quantity(stream.expiredHypotheses.length, 'expired hypothesis', 'expired hypotheses')}`);
    for (const item of stream.expiredHypotheses) console.log(`    ${item.ref} · due ${item.deadline}`);
    for (const release of stream.releases) {
      console.log(`  ${release.name ?? 'Unreleased'} · ${quantity(release.changes, 'landing')} · ${quantity(release.releasedRequests, 'customer request')} · ${quantity(release.validatedOutcomes, 'validated outcome')} · Throughput ${formatCost(release.monetaryThroughputUsd)} · cost ${formatCost(release.costUsd.total)}`);
    }
  }
}

function main(args) {
  const options = parse(args);
  if (!args.length || options.has('--help')) {
    console.log(usage);
    return;
  }
  const demo = options.has('--demo');
  const repo = options.get('--git-repo');
  if (demo === Boolean(repo)) throw new Error('Choose --demo or --git-repo <path>');
  const asOf = options.get('--as-of');
  if (asOf !== undefined && !isDate(asOf)) throw new Error('Invalid --as-of date (use YYYY-MM-DD)');
  const metadataPath = options.get('--metadata');
  const ref = options.get('--ref');
  const tagPattern = options.get('--tag-pattern');
  if (demo && (metadataPath || ref || tagPattern)) {
    throw new Error('--metadata, --ref and --tag-pattern require --git-repo');
  }

  const report = { schemaVersion: 1, streams: [] };
  if (demo) {
    const fixture = JSON.parse(readFileSync(new URL('./fixtures/release-streams.json', import.meta.url), 'utf8'));
    report.streams = fixture.streams.map(stream => analyze({ ...stream, asOf: asOf ?? stream.asOf }, fixture.metadata));
  } else {
    const metadata = metadataPath ? JSON.parse(readFileSync(metadataPath, 'utf8')) : {};
    if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata) ||
        (metadata.project !== undefined && typeof metadata.project !== 'string')) {
      throw new Error('Metadata must be an object with an optional project string');
    }
    const stream = readGit(repo, { asOf: asOf ?? new Date().toISOString().slice(0, 10), ref, tagPattern });
    report.streams = [analyze({ ...stream, project: metadata.project ?? stream.project }, metadata)];
  }

  if (options.has('--json')) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    printReport(report);
  }
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(`value-vs-failure-ledger: ${error.stderr?.trim() || error.message}`);
  process.exitCode = 1;
}
