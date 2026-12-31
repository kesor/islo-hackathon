import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import core from './core.js';
const usage = 'Usage: node cli.mjs --mrs FILE --policy FILE [--window-days N] [--format json|text] [--out FILE]\n       node cli.mjs --demo [--json]';
const args = process.argv.slice(2), opts = {};
let usageError = false;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (['--demo', '--json', '--help'].includes(a)) { if (opts[a]) usageError = true; opts[a] = true; }
  else if (['--mrs','--policy','--window-days','--format','--out'].includes(a)) { if (opts[a] || !args[i+1] || args[i+1].startsWith('--')) usageError = true; else opts[a] = args[++i]; }
  else usageError = true;
}
if (opts['--help'] && !usageError) { console.log(usage); process.exit(0); }
if (usageError || (!opts['--demo'] && (!opts['--mrs'] || !opts['--policy'])) || (opts['--demo'] && (opts['--mrs'] || opts['--policy'])) || (opts['--json'] && opts['--format']) || (opts['--format'] && !['text','json'].includes(opts['--format'])) || (opts['--window-days'] && (!/^[1-9]\d*$/.test(opts['--window-days']) || !Number.isSafeInteger(Number(opts['--window-days']))))) { console.error(usage); process.exit(2); }
try {
  const mrsPath = opts['--demo'] ? fileURLToPath(new URL('../fixtures/mrs.json', import.meta.url)) : opts['--mrs'];
  const policyPath = opts['--demo'] ? fileURLToPath(new URL('../fixtures/policy.json', import.meta.url)) : opts['--policy'];
  const mrs = readFileSync(mrsPath), policy = readFileSync(policyPath);
  const report = core.analyze(JSON.parse(mrs), JSON.parse(policy), { windowDays: opts['--window-days'] ? [Number(opts['--window-days'])] : [30,60,90] });
  report.source_sha256 = { mrs: createHash('sha256').update(mrs).digest('hex'), policy: createHash('sha256').update(policy).digest('hex') };
  const json = opts['--json'] || opts['--format'] === 'json';
  const output = json ? JSON.stringify(report, null, 2) + '\n' : report.windows.map(w => `${w.days} days: ${w.total} merges, ${w.lanes.fast} fast, ${w.leaks.total} leaks (${w.leaks.high} high), ${w.follow_ups} associated follow-ups; customer-linked ${w.customer_linked}, fast share ${w.fast_share_customer_value === null ? 'n/a' : (100*w.fast_share_customer_value).toFixed(1)+'%'}, high-tier follow-ups per customer merge ${w.high_tier_failure_per_customer_merge === null ? 'n/a' : w.high_tier_failure_per_customer_merge.toFixed(2)}`).join('\n') + '\n';
  if (opts['--out']) writeFileSync(opts['--out'], output); else process.stdout.write(output);
} catch (error) { console.error('Error: ' + error.message); process.exitCode = 1; }
