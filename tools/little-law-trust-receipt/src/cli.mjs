import './logic.js';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const help = `Usage: node cli.mjs --events FILE --start ISO --end ISO [--customer-field NAME] [--max-censored 0.20] [--min-sample 20] [--tolerance 0.01] [--json]\n       node cli.mjs --demo [--json]\n`;
try {
  const args = process.argv.slice(2), opts = {}, flags = new Set(['--json', '--help', '--demo']);
  const values = new Set(['--events','--start','--end','--customer-field','--max-censored','--min-sample','--tolerance']);
  for (let i = 0; i < args.length; i++) { const a = args[i]; if (flags.has(a)) opts[a] = true; else if (values.has(a) && i + 1 < args.length && !args[i+1].startsWith('--')) opts[a] = args[++i]; else throw new Error(`Unknown option or missing value: ${a}`); }
  if (opts['--help']) { process.stdout.write(help); process.exit(0); }
  if (opts['--demo']) { opts['--events'] = fileURLToPath(new URL('../fixtures/clean-window.csv', import.meta.url)); opts['--start'] = '2026-01-01T00:00:00Z'; opts['--end'] = '2026-02-01T00:00:00Z'; }
  if (!opts['--events'] || !opts['--start'] || !opts['--end']) throw new Error('Required: --events, --start and --end');
  const result = globalThis.TrustReceipt.receipt(await readFile(opts['--events'], 'utf8'), {start: opts['--start'], end: opts['--end'], customerField: opts['--customer-field'], maxCensored: opts['--max-censored'] === undefined ? undefined : Number(opts['--max-censored']), minSample: opts['--min-sample'] === undefined ? undefined : Number(opts['--min-sample']), tolerance: opts['--tolerance'] === undefined ? undefined : Number(opts['--tolerance'])});
  if (opts['--json']) console.log(JSON.stringify(result, null, 2));
  else { console.log(`${result.verdict}${result.failed_checks.length ? ': ' + result.failed_checks.join(', ') : ''}\nDownstream gate: ${result.downstream_gate}\nArrivals: ${result.arrivals}; censored: ${(result.censored_share * 100).toFixed(1)}%; Little residual: ${result.little_residual.toPrecision(3)}`); if (result.released_numbers) console.log(`T1: ${result.released_numbers.T1_days ?? 'unavailable'} days; T2: ${result.released_numbers.T2_days ?? 'unavailable'} days; WIP: ${result.released_numbers.WIP_avg}`); }
  process.exitCode = result.verdict === 'TRUSTED' ? 0 : 2;
} catch (err) { console.error(`Error: ${err.message}\n${help}`); process.exitCode = 1; }
