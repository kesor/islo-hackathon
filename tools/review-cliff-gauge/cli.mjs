#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';
import { analyze, parseGitLog } from './lib.mjs';

const HELP = `Usage: node cli.mjs <timelines.json | -> [options]
       node cli.mjs --demo [--json]

Read a GitHub or GitLab timeline export and model the shared review queue.

  --demo                      Run the bundled on-cliff fixture
  --json                      Alias for --format json
  --format json|md|csv         Report format (default md)
  --changelog FILE             Read PR references from a release changelog
  --git-log FILE               Read merge fallback from git log --format='%cI%x09%s'
  --window YYYY-MM-DD..YYYY-MM-DD  Inclusive UTC calendar dates
  --working-hours SPEC         Default: Mon-Fri 09:00-18:00 UTC
  --slo-hours HOURS            Queue wait target (default 4)
  --large-pr-lines LINES       Split above this size (default 240)
  --customer-ref-regex REGEX   Identify customer demand in PR titles and bodies
  --rereview-reduction PCT     Cut repeat rounds by this percent (default 50)
  --added-capacity NUMBER      Additional effective reviewers (default 1)
  --html FILE                  Save a self-contained offline dashboard
  --fail-on on-cliff|at-knee   Exit 1 if the reported verdict matches
  --help                       Show usage

Returns 0 for a successful analysis, 1 for --fail-on, and 2 for invalid input.
`;

const VALUE_FLAGS = new Map([
  ['--format', 'format'], ['--changelog', 'changelog'], ['--window', 'window'],
  ['--slo-hours', 'sloHours'], ['--working-hours', 'workingHours'], ['--large-pr-lines', 'largePrLines'],
  ['--customer-ref-regex', 'customerRefRegex'], ['--git-log', 'gitLog'], ['--html', 'html'],
  ['--fail-on', 'failOn'], ['--rereview-reduction', 'rereviewReduction'], ['--added-capacity', 'addedCapacity'],
]);

function parseArgs(args) {
  const options = { format: 'md' };
  for (let index = 0; index < args.length; index++) {
    const argument = args[index];
    if (argument.startsWith('--') && /^(?:per-|by-|group-by|rank|leaderboard)|(?:reviewer|author|individual|person|actor|user)/i.test(argument.slice(2))) {
      throw new Error('Individual breakdowns are unavailable. Input and reports describe a shared review queue.');
    }
    if (argument === '--help' || argument === '-h') options.help = true;
    else if (argument === '--demo') options.demo = true;
    else if (argument === '--json') options.format = 'json';
    else if (VALUE_FLAGS.has(argument)) {
      const value = args[++index];
      if (value == null || !value.trim() || value.startsWith('--')) throw new Error(`Supply a value for ${argument}.`);
      options[VALUE_FLAGS.get(argument)] = value;
    } else if (argument === '-' || !argument.startsWith('-')) {
      if (options.input) throw new Error('Supply one timeline file.');
      options.input = argument;
    } else throw new Error('Unknown option. Run --help for usage.');
  }
  if (options.help) return options;
  if (Boolean(options.demo) === Boolean(options.input)) throw new Error('Supply one timeline file, stdin (-), or --demo.');
  if (!['json', 'md', 'csv'].includes(options.format)) throw new Error('Format must be json, md, or csv.');
  if (options.failOn && !['on-cliff', 'at-knee'].includes(options.failOn)) throw new Error('--fail-on expects on-cliff or at-knee.');
  for (const field of ['sloHours', 'largePrLines', 'rereviewReduction', 'addedCapacity']) {
    if (options[field] != null) options[field] = Number(options[field]);
  }
  if (options.rereviewReduction != null) options.rereviewReduction /= 100;
  return options;
}

async function readInput(path, label) {
  try {
    if (path === '-') {
      const chunks = [];
      for await (const chunk of process.stdin) chunks.push(chunk);
      return Buffer.concat(chunks).toString('utf8');
    }
    return await readFile(path, 'utf8');
  } catch {
    throw new Error(`Could not read ${label}.`);
  }
}

const number = value => value == null ? '—' : Number(value.toFixed(3)).toString();
const displayWait = (value, state) => state === 'unstable' ? 'unbounded' : number(value);

function markdown(report) {
  const { window, pool, wait, rope, customer, levers } = report;
  const wip = wait.littles_law_wip_check;
  return `# Review Cliff Gauge

**${report.verdict}** · ${window.start} through ${window.end} · ${window.calendar}

${report.verdict_explanation}

| Queue measure | Estimate |
| --- | ---: |
| Utilization | ${pool.rho == null ? '—' : `${number(pool.rho * 100)}%`} |
| Effective review capacity | ${number(pool.c_effective)} |
| Arriving rounds per working hour | ${number(pool.lambda_per_hour)} |
| Mean service hours per round | ${number(pool.mean_service_hours)} |
| Arrival SCV (Ca²) | ${number(pool.ca2)} |
| Service SCV (Cs²) | ${number(pool.cs2)} |
| Predicted queue wait, hours | ${displayWait(wait.predicted_wq_hours, wait.state)} |
| Observed T1 median / p85, hours | ${number(wait.observed_t1_median_hours)} / ${number(wait.observed_t1_p85_hours)} |
| Observed T2 median, hours | ${number(wait.observed_t2_median_hours)} |
| Observed T1 / predicted wait | ${number(wait.fit_ratio)} |
| Little's Law predicted / observed waiting WIP | ${number(wip.predicted_L)} / ${number(wip.observed_open_review_wip)} |
| Observed round arrival rate × mean wait | ${number(wip.empirical_lambda_times_mean_wait)} |

## Release pace for a ${number(rope.slo_hours)} working-hour SLO

- ${number(rope.lambda_max_per_week)} sustainable vs ${number(rope.actual_per_week)} actual review rounds per week.
- ${number(rope.sustainable_starts_per_week)} sustainable vs ${number(rope.actual_starts_per_week)} actual first starts per week.
- **${number(rope.excess_starts_per_week)} excess starts per week** at the observed mix of first starts and repeat rounds.

## Review levers

| Lever | Utilization | Wait hours | Hours saved | Wait slope | Customer-days saved |
| --- | ---: | ---: | ---: | ---: | ---: |
${levers.map(lever => `| ${lever.name} | ${lever.rho == null ? '—' : `${number(lever.rho * 100)}%`} | ${displayWait(lever.predicted_wq_hours, lever.wait_state)} | ${number(lever.delta_hours)} | ${number(lever.sensitivity_hours_per_rho)} | ${number(lever.customer_days_saved)} |`).join('\n')}

## Demand in the review queue

- ${customer.customer_linked_prs} customer-linked PRs spent ${number(customer.customer_days_in_queue)} working customer-days waiting for first review.
- ${number(customer.failure_demand_queue_hours)} working hours waited on failure demand and ${number(customer.unclassified_queue_hours)} on unclassified demand.
- ${customer.best_lever ?? 'No positive modeled lever'} projects ${number(customer.customer_days_saved_by_best_lever)} customer-days saved. Savings assume the modeled change in wait applies to the measured customer queue time.
`;
}

function csv(report) {
  const lines = ['metric,value'];
  const quote = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
  function add(path, value) {
    if (value != null && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) add(path ? `${path}.${key}` : key, child);
    } else lines.push(`${quote(path)},${quote(value)}`);
  }
  const { scenario, ...metrics } = report;
  add('', metrics);
  return `${lines.join('\n')}\n`;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(HELP);
    return;
  }
  const path = options.demo ? new URL('./fixtures/on-cliff.json', import.meta.url) : options.input;
  const [input, changelog, gitLog] = await Promise.all([
    readInput(path, 'timeline input'), options.changelog ? readInput(options.changelog, 'changelog') : '',
    options.gitLog ? readInput(options.gitLog, 'git log') : '',
  ]);
  const report = await analyze(input, { ...options, changelog, mergeTimes: parseGitLog(gitLog), crypto: webcrypto });
  if (options.html) {
    const template = await readInput(new URL('./index.html', import.meta.url), 'offline dashboard');
    const embedded = JSON.stringify(report).replaceAll('<', '\\u003c');
    const placeholder = '<script type="application/json" id="initial-report">null</script>';
    if (!template.includes(placeholder)) throw new Error('The offline dashboard template is missing its report slot.');
    try { await writeFile(options.html, template.replace(placeholder, () => placeholder.replace('>null<', `>${embedded}<`))); }
    catch { throw new Error('Could not write the offline dashboard.'); }
  }
  const { scenario, ...metrics } = report;
  process.stdout.write(options.format === 'json' ? `${JSON.stringify(metrics, null, 2)}\n` : options.format === 'csv' ? csv(report) : markdown(report));
  process.exitCode = report.verdict === options.failOn ? 1 : 0;
}

try {
  await main();
} catch (error) {
  process.stderr.write(`review-cliff-gauge: ${error.message}\n`);
  process.exitCode = 2;
}
