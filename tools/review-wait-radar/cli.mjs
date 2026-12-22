#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {stdin} from 'node:process';
import {text} from 'node:stream/consumers';
import {analyzeReviewQueue} from './metrics.mjs';

const HELP = `Usage: node cli.mjs [--demo | --input <path|->] [--json]
       node cli.mjs --help

  --demo          Compare the overloaded and paced fixture queues (default)
  --input <path>  Analyze a JSON timeline dataset (use - for stdin)
  --json          Emit an aggregate report as JSON
  --help          Show usage

The README describes the input format and metric definitions.`;

function parseArgs(args) {
  let source;
  let json = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--demo' || arg === '--input') {
      if (source) throw new Error('Choose one of --demo or --input');
      if (arg === '--demo') {
        source = 'demo';
      } else {
        const path = args[++i];
        if (!path || path.startsWith('--')) throw new Error('--input requires a path or - for stdin');
        source = {path};
      }
    } else if (arg === '--json') {
      json = true;
    } else {
      throw new Error('Unknown option: ' + arg);
    }
  }
  return {source: source ?? 'demo', json};
}

function parseDataset(contents, origin) {
  try {
    return JSON.parse(contents);
  } catch {
    throw new Error(origin + ' contains invalid JSON');
  }
}

async function readSource(source) {
  if (source === 'demo') {
    return Promise.all(['before', 'after'].map(async name => {
      const contents = await readFile(new URL('./fixtures/' + name + '.json', import.meta.url), 'utf8');
      return parseDataset(contents, name + ' fixture');
    }));
  }
  const {path} = source;
  const contents = path === '-' ? await text(stdin) : await readFile(path, 'utf8');
  return parseDataset(contents, path === '-' ? 'stdin' : path);
}

const number = new Intl.NumberFormat('en', {maximumFractionDigits: 2});
const percent = new Intl.NumberFormat('en', {style: 'percent', maximumFractionDigits: 1});
const format = value => value === null ? 'n/a' : number.format(value);
const hours = value => value === null ? 'n/a' : format(value) + ' h';
const share = ({share, numerator, denominator}) =>
  (share === null ? 'n/a' : percent.format(share)) + ' (' + numerator + '/' + denominator + ')';

function render(report) {
  const {queue, window, cohort, t1, t2, approvedMean, heavyTail, rolledThroughputYield, littleLaw} = report;
  const lines = [
    queue + '  |  ' + window.start + ' to ' + window.end + ' (end exclusive)',
    '  T1 Queue wait       median ' + hours(t1.medianHours) + '  /  p90 ' + hours(t1.p90Hours) + '  (n=' + t1.count + ')',
    '  T2 Time to approval median ' + hours(t2.medianHours) + '  /  p90 ' + hours(t2.p90Hours) + '  (n=' + t2.count + ')',
    '  Mean request to approval  ' + hours(approvedMean.totalHours),
    '  Requested in window      ' + cohort.requests + '  /  open at cutoff before action ' +
      cohort.openBeforeAction + ', after action ' + cohort.openAfterAction +
      '  /  closed without approval ' + (cohort.closedBeforeAction + cohort.closedAfterAction),
    '  Heavy-tail share (>200 LOC)  ' + share(heavyTail),
    '  Rolled Throughput Yield      ' + share(rolledThroughputYield),
    "  Little's Law (average WIP ÷ departures/day)",
  ];
  const stages = [['Awaiting action', littleLaw.awaitingAction], ['Action to exit', littleLaw.inReview],
    ['Request to exit', littleLaw.fullReview]];
  for (const [label, stage] of stages) {
    lines.push('    ' + label + '  |  average WIP ' + format(stage.averageWip) + '  /  ' +
      format(stage.departuresPerDay) + ' departures/day  /  implied wait ' + hours(stage.impliedWaitHours) +
      ', observed ' + hours(stage.observedDepartureHours) + '  /  entries ' + stage.arrivals +
      ', exits ' + stage.departures + '  /  carried in ' + stage.carryIn + ', out ' + stage.carryOut);
  }
  return lines.join('\n');
}

try {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log(HELP);
  } else {
    const {source, json} = parseArgs(args);
    const data = await readSource(source);
    const report = source === 'demo' ? data.map(analyzeReviewQueue) : analyzeReviewQueue(data);
    console.log(json ? JSON.stringify(report, null, 2) : [report].flat().map(render).join('\n\n'));
  }
} catch (error) {
  console.error('Review Wait Radar: ' + error.message);
  process.exitCode = 1;
}
