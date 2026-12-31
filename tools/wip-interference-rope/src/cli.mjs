import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { analyze } from './analyze.mjs';

const help = `WIP Interference Rope\n  node cli.mjs --demo [--json] [--threshold N]\n  node src/cli.mjs analyze <file|JSON-array> [--threshold N] [--json]\n  node src/cli.mjs git <repo> --base <ref> <branch...> [--threshold N] [--json]`;
function git(repo, ...args) { return execFileSync('git', ['-C', repo, ...args], {encoding:'utf8', stdio:['ignore','pipe','pipe']}); }
function gitStreams(repo, base, branches) {
  if (!base || !branches.length) throw new Error('git requires --base and at least one branch');
  return branches.map(branch => {
    // Resolve refs before using them as revisions, and pass only object IDs to git.
    const baseOid = git(repo, 'rev-parse', '--verify', '--end-of-options', `${base}^{commit}`).trim();
    const branchOid = git(repo, 'rev-parse', '--verify', '--end-of-options', `${branch}^{commit}`).trim();
    const mergeBase = git(repo, 'merge-base', baseOid, branchOid).trim();
    const raw = git(repo, 'diff', '--numstat', '-z', '--no-renames', mergeBase, branchOid, '--');
    const files = {};
    for (const record of raw.split('\0').filter(Boolean)) {
      const match = /^(\d+|-)\t(\d+|-)\t([\s\S]+)$/.exec(record);
      if (!match || match[1] === '-' || match[2] === '-') throw new Error(`${branch}: binary or invalid numstat entry cannot be measured`);
      Object.defineProperty(files, match[3], {value: Number(match[1]) + Number(match[2]), enumerable:true, configurable:true});
    }
    const timestamps = git(repo, 'log', '--format=%ct', `${mergeBase}..${branchOid}`, '--').trim().split('\n').filter(Boolean).map(Number);
    const oldest = timestamps.length ? Math.min(...timestamps) : Number(git(repo, 'show', '-s', '--format=%ct', branchOid).trim());
    return {id: branch, state:'open', age_days: Math.max(0, (Date.now() / 1000 - oldest) / 86400), files};
  });
}
export function main(argv = process.argv.slice(2)) {
  try {
    if (argv.includes('--help')) { console.log(help); return 0; }
    const args = [], options = { threshold: 0.05, json: false, base: null };
    for (let i = 0; i < argv.length; i++) {
      const a = argv[i];
      if (a === '--json') options.json = true;
      else if (a === '--threshold' || a === '--base') { if (!argv[i+1] || argv[i+1].startsWith('--')) throw new Error(`${a} requires a value`); const v = argv[++i]; if (a === '--base') options.base = v; else options.threshold = Number(v); }
      else if (a.startsWith('--') && a !== '--demo') throw new Error(`Unknown option: ${a}`);
      else args.push(a);
    }
    let streams;
    if (args[0] === '--demo' && args.length === 1 && !options.base) streams = JSON.parse(readFileSync(new URL('../fixtures/streams.json', import.meta.url), 'utf8'));
    else if (args[0] === 'analyze' && args.length === 2 && !options.base) streams = JSON.parse(args[1].trimStart().startsWith('[') ? args[1] : readFileSync(args[1], 'utf8'));
    else if (args[0] === 'git' && args.length >= 3) streams = gitStreams(args[1], options.base, args.slice(2));
    else throw new Error('Invalid arguments. Use --help for usage.');
    const result = analyze(streams, options.threshold);
    if (options.json) console.log(JSON.stringify(result, null, 2));
    else { console.log(`Streams: ${result.summary.streams}; independent: ${result.summary.independent}; held: ${result.summary.held} (${result.summary.held_share}); held value-linked: ${result.summary.held_value_linked}; held untraced: ${result.summary.untraced}; overlap churn: ${result.summary.overlap_churn}`); for (const c of result.clusters) console.log(`Admit ${c.admit.id}; hold ${c.hold.map(s => `${s.id} (${s.overlap_churn} churn)`).join(', ')}`); }
    return 0;
  } catch (err) { console.error(`Error: ${err.message}`); return 1; }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main();
