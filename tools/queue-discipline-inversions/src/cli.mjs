import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {analyze} from './discipline.mjs';

const usage = 'Usage: node cli.mjs <prs.json> [--min-pairs N] [--breach-rate R] [--json]\n       node cli.mjs --demo [--min-pairs N] [--breach-rate R] [--json]';
export function main(args) {
  try {
    if (args.includes('--help')) { console.log(usage); return 0; }
    let file, demo = false, json = false, minPairs = 5, breachRate = 0.2;
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      if (arg === '--json') json = true;
      else if (arg === '--demo') demo = true;
      else if (arg === '--min-pairs' || arg === '--breach-rate') {
        const value = args[++i];
        if (value === undefined || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) throw new Error(`Invalid value for ${arg}`);
        if (arg === '--min-pairs') minPairs = Number(value); else breachRate = Number(value);
      } else if (arg.startsWith('-') || file) throw new Error(`Unexpected argument: ${arg}`);
      else file = arg;
    }
    if (demo === !!file) throw new Error('Provide exactly one input file or --demo');
    const input = JSON.parse(readFileSync(demo ? fileURLToPath(new URL('../fixtures/sample.json', import.meta.url)) : file, 'utf8'));
    const report = analyze(input, {minPairs, breachRate});
    if (json) console.log(JSON.stringify(report, null, 2));
    else for (const a of report.areas) console.log(`${a.area}: ${a.verdict}; PRs ${a.prs}, waiting ${a.open_waiting}, pairs ${a.comparable_pairs}, inversions ${a.inversions} (justified ${a.justified_inversions}, unjustified ${a.unjustified_inversions}), rate ${(a.unjustified_rate * 100).toFixed(1)}%, head-of-line ${a.head_of_line_wait_hours.toFixed(2)}h`);
    return 0;
  } catch (err) { console.error(`${err.message}\n${usage}`); return 2; }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main(process.argv.slice(2));
