import './core.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
const dir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const usage = `Usage: node cli.mjs --input export.json [--as-of ISO] [--min-weeks 3] [--threshold 0.9] [--failure-pattern regex] [--format text|json] [--html out.html]\n       node cli.mjs --demo [--json]`;
try {
  const args = process.argv.slice(2), opts = {}; let input, format = 'text', html, demo = false;
  for (let i=0; i<args.length; i++) {
    const a=args[i];
    if (a === '--help') { console.log(usage); process.exit(0); }
    if (a === '--demo') { demo=true; continue; }
    if (a === '--json') { format='json'; continue; }
    if (!['--input','--as-of','--min-weeks','--threshold','--failure-pattern','--format','--html'].includes(a) || i+1>=args.length || args[i+1].startsWith('--')) throw Error(`Invalid argument: ${a}`);
    const v=args[++i];
    if (a==='--input') input=v; else if (a==='--as-of') opts.asOf=v; else if (a==='--min-weeks') opts.minWeeks=v; else if (a==='--threshold') opts.threshold=v; else if (a==='--failure-pattern') opts.failurePattern=v; else if (a==='--format') format=v; else html=v;
  }
  if (format !== 'json' && format !== 'text') throw Error('format must be text or json');
  if (demo && !input) { input=resolve(dir,'fixtures/steady-flow.json'); opts.asOf ||= '2025-02-17T00:00:00Z'; }
  if (!input) throw Error('Missing --input');
  const result=globalThis.WipKnee.analyze(JSON.parse(readFileSync(input,'utf8')),opts);
  if (html) {
    const template=readFileSync(resolve(dir,'index.html'),'utf8');
    const data=JSON.stringify(result).replace(/</g,'\\u003c');
    writeFileSync(html,template.replace('/* EMBEDDED_RESULT */', `window.EMBEDDED_RESULT = ${data};`));
  }
  if (format==='json') console.log(JSON.stringify(result,null,2));
  else console.log(result.status==='ok' ? `WIP cap: ${result.cap}\nCurrent WIP: ${result.current_wip}\nStarts to hold: ${result.starts_to_hold}\nPast-knee weeks: ${result.past_knee_weeks}\nFailure share: ${result.failure_share === null ? 'n/a' : (result.failure_share*100).toFixed(1)+'%'}` : 'Insufficient evidence: no cap (need supported bands with positive value throughput).');
  if (result.status!=='ok') process.exitCode=2;
} catch (e) { console.error(`Error: ${e.message}`); process.exitCode=1; }
