import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { report } from './aggregate.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const usage = 'Usage: node cli.mjs --demo | --events FILE --diffs FILE --policy FILE [--json | --html OUT] [--since YYYY-MM-DD] [--exit-on-gap]';
try {
  const args = process.argv.slice(2), opts = {};
  for (let i=0;i<args.length;i++) {
    const arg = args[i];
    if (!['--help','--demo','--events','--diffs','--policy','--json','--html','--since','--exit-on-gap'].includes(arg) || Object.hasOwn(opts,arg)) throw new Error(`Unknown or repeated option: ${arg}`);
    if (['--events','--diffs','--policy','--html','--since'].includes(arg)) { if (!args[i+1] || args[i+1].startsWith('--')) throw new Error(`Missing value for ${arg}`); opts[arg] = args[++i]; } else opts[arg] = true;
  }
  if (opts['--help']) { console.log(usage); }
  else {
    if (opts['--json'] && opts['--html']) throw new Error('Choose --json or --html');
    if (opts['--demo'] && (opts['--events'] || opts['--diffs'] || opts['--policy'])) throw new Error('Demo cannot be combined with input files');
    const read = name => JSON.parse(readFileSync(opts['--demo'] ? join(root,'fixtures',name+'.json') : opts['--'+name], 'utf8'));
    if (!opts['--demo'] && !['--events','--diffs','--policy'].every(k => opts[k])) throw new Error(usage);
    const output = report(read('events'), read('diffs'), read('policy'), opts['--since']);
    const json = JSON.stringify(output, null, 2) + '\n';
    if (opts['--html']) { const template = readFileSync(join(root,'index.html'),'utf8'); writeFileSync(opts['--html'], template.replace('/* EMBEDDED_REPORT */', `window.embeddedReport = ${JSON.stringify(output).replace(/</g,'\\u003c')};`)); }
    else if (opts['--json'] || opts['--demo']) process.stdout.write(json);
    else console.log(`Policy ${output.policy_version}: ${output.attested_count}/${output.mr_count} merged MRs attested; ${output.gaps.length} gaps\n${output.gaps.map(g => `MR ${g.mr_id}: ${g.kind} (${g.detail})`).join('\n')}`);
    if (opts['--exit-on-gap'] && output.gaps.length) process.exitCode = 1;
  }
} catch (error) { console.error(`Error: ${error.message}`); process.exitCode = 2; }
