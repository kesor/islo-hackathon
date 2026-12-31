import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { analyze, markdown } from './analysis.mjs';
export function main(args) {
  const help = 'Usage: node cli.mjs analyze --events <file> [--now <ISO>] [--stale-hours 24] [--format json|md]\n       node cli.mjs --demo [--json]\n';
  if (args.includes('--help') || args.includes('-h')) { process.stdout.write(help); return; }
  const demo = args.includes('--demo');
  if (!demo && args.shift() !== 'analyze') throw new Error('Expected analyze or --demo');
  let file, now = demo ? '2026-01-04T00:00:00Z' : undefined, staleHours = 24, format = demo ? 'md' : 'json';
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--demo') continue;
    if (a === '--json') { format = 'json'; continue; }
    if (!['--events', '--now', '--stale-hours', '--format'].includes(a) || !args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`Invalid option ${a}`);
    const v = args[++i];
    if (a === '--events') file = v;
    if (a === '--now') now = v;
    if (a === '--stale-hours') staleHours = Number(v);
    if (a === '--format') format = v;
  }
  if (demo && !file) file = fileURLToPath(new URL('../fixtures/pr-events.json', import.meta.url));
  if (!file) throw new Error('Missing --events');
  if (!['json', 'md'].includes(format)) throw new Error('Invalid format');
  const report = analyze(JSON.parse(readFileSync(file, 'utf8')), { now, staleHours });
  process.stdout.write(format === 'json' ? JSON.stringify(report, null, 2) + '\n' : markdown(report));
}
try { main(process.argv.slice(2)); } catch (error) { console.error(error.message); process.exitCode = 2; }
