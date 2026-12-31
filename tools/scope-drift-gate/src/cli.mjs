import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { analyze, history } from './gate.mjs';
const usage = 'Usage: node cli.mjs MR.json [--format json|md] [--history FILE] [--out PATH]\n       node cli.mjs --demo [--json] [--help]\n';
function markdown(r, h) {
  let s = `# Scope Drift Gate\n\nVerdict: **${r.verdict}**\n\nDeclared areas: ${r.declared_areas.join(', ') || 'none'}\n\nChanged areas: ${r.changed_areas.join(', ') || 'none'}\n\nUndeclared areas: ${r.undeclared_areas.join(', ') || 'none'}\n\nUndeclared lines: ${r.undeclared_lines} / ${r.total_lines} (${(r.undeclared_share * 100).toFixed(1)}%)\n\nPull-out candidates:\n${r.pull_out_candidates.map(p => `- ${p}\n`).join('') || '- none\n'}`;
  if (h) s += `\n## Merged weeks (UTC Monday)\n\n| Week | Ready | Split | Needs intent | Undeclared lines | Total lines | Share |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: |\n${h.map(w => `| ${w.week} | ${w.ready} | ${w.split} | ${w['needs-intent']} | ${w.undeclared_lines} | ${w.total_lines} | ${(w.undeclared_share * 100).toFixed(1)}% |\n`).join('')}`;
  return s;
}
try {
  const args = process.argv.slice(2); let file, format = 'json', hist, out, demo = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help') { process.stdout.write(usage); process.exit(0); }
    else if (arg === '--demo') demo = true;
    else if (arg === '--json') format = 'json';
    else if (['--format', '--history', '--out'].includes(arg)) { const value = args[++i]; if (!value || value.startsWith('--')) throw new Error(`${arg} requires a value`); if (arg === '--format') format = value; else if (arg === '--history') hist = value; else out = value; }
    else if (arg.startsWith('-') || file) throw new Error(`unexpected argument: ${arg}`);
    else file = arg;
  }
  if (!['json', 'md'].includes(format) || (demo && file) || (!demo && !file)) throw new Error(usage.trim());
  const mr = JSON.parse(readFileSync(demo ? fileURLToPath(new URL('../fixtures/mr-ready.json', import.meta.url)) : file, 'utf8'));
  const result = analyze(mr), h = hist ? history(JSON.parse(readFileSync(hist, 'utf8'))) : undefined;
  const output = format === 'json' ? JSON.stringify(h ? {...result, history: h} : result, null, 2) + '\n' : markdown(result, h);
  if (out) writeFileSync(out, output); else process.stdout.write(output);
  process.exitCode = {ready: 0, split: 1, 'needs-intent': 2}[result.verdict];
} catch (error) { console.error(`scope-drift-gate: ${error.message}`); process.exitCode = 3; }
