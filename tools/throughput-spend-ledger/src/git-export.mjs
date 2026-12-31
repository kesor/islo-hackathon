#!/usr/bin/env node
// Export existing git metadata; no author or email is requested or emitted.
import { execFileSync } from 'node:child_process';
try {
  const args = process.argv.slice(2);
  if (args.includes('--help')) { console.log('Usage: node src/git-export.mjs [git log revision and date options...] > commits.jsonl'); process.exit(0); }
  const git = (a, extra = {}) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...extra });
  const shas = git(['log', '--format=%H', ...args]).trim().split('\n').filter(Boolean);
  for (const sha of shas) {
    const raw = git(['show', '-s', '--format=%cI%n%s%n%b', sha]);
    const [date, subject, ...body] = raw.split('\n');
    const parsed = git(['interpret-trailers', '--parse'], { input: `${subject}\n\n${body.join('\n')}` });
    const trailers = {};
    for (const line of parsed.split('\n')) { const m = line.match(/^([^:]+):\s*(.*)$/); if (m) { const key = m[1].toLowerCase(); (trailers[key] ||= []).push(m[2]); } }
    const stats = git(['show', '--first-parent', '--format=', '--numstat', '--no-renames', sha, '--']);
    let files_changed = 0, lines_changed = 0;
    for (const line of stats.split('\n')) { const m = line.match(/^(\d+|-)\t(\d+|-)\t/); if (m) { files_changed++; lines_changed += (Number(m[1]) || 0) + (Number(m[2]) || 0); } }
    console.log(JSON.stringify({ sha, date, subject, files_changed, lines_changed, trailers }));
  }
} catch (err) { console.error(`Git export failed: ${err.message}`); process.exitCode = 2; }
