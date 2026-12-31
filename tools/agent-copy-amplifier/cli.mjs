#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { analyze } = createRequire(import.meta.url)('./core.js');
export { analyze };
export async function main(args) {
  const usage = 'Usage: node cli.mjs <input.json> [--json] | --demo [--json] | --help';
  if (args.length === 1 && args[0] === '--help') { console.log(usage); return 0; }
  let json = false, path, demo = false, format;
  for (let i=0; i<args.length; i++) {
    const arg=args[i];
    if (arg === '--json' && !json && !format) json=true;
    else if (arg === '--format' && !format && !json && ['json','text'].includes(args[i+1])) { format=args[++i]; json=format==='json'; }
    else if (arg === '--demo' && !demo) demo=true;
    else if (!arg.startsWith('-') && !path) path=arg;
    else { console.error(usage); return 2; }
  }
  if (demo === !!path) { console.error(usage); return 2; }
  try {
    const input = JSON.parse(await readFile(demo ? new URL('./fixtures/sample.json', import.meta.url) : path, 'utf8'));
    const report=analyze(input);
    if (json) console.log(JSON.stringify(report,null,2));
    else {
      console.log('signature\tsource\tagent_copies\thuman_copies\tamplification\tfailure_units');
      for (const r of report.rows) console.log([r.signature,r.source,r.agent_copies,r.human_copies,r.amplification,r.failure_demand_units].map(v => String(v).replace(/[\t\r\n]/g,' ')).join('\t'));
    }
    return 0;
  } catch (e) { console.error('Error: ' + e.message); return 1; }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = await main(process.argv.slice(2));
