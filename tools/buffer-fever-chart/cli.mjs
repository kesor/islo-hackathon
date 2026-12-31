#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { analyze, EmptyWindowError } from './src/fever.mjs';

const usage = `Usage: node cli.mjs <items.json> [--buffer-hours N] [--planned-offset-hours N] [--window-days N] [--zone-green N] [--zone-red N] [--format text|json] [--html out.html]\n       node cli.mjs --demo [--json] [options]\n\n--json is an alias for --format json. --help shows this message.`;
async function main(args) {
  let path, format = 'text', html;
  const options = {};
  const numeric = {'--buffer-hours':'bufferHours', '--planned-offset-hours':'plannedOffsetHours', '--window-days':'windowDays', '--zone-green':'zoneGreen', '--zone-red':'zoneRed'};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help') { console.log(usage); return; }
    if (arg === '--demo') { if (path) throw Error('Only one input may be supplied'); path = fileURLToPath(new URL('./fixtures/batch-spiral.json', import.meta.url)); }
    else if (arg === '--json') format = 'json';
    else if (arg in numeric) { const value = args[++i]; if (value === undefined || !value.trim() || !Number.isFinite(Number(value))) throw Error(`Invalid value for ${arg}`); options[numeric[arg]] = Number(value); }
    else if (arg === '--format') { format = args[++i]; if (!['text','json'].includes(format)) throw Error('Format must be text or json'); }
    else if (arg === '--html') { html = args[++i]; if (!html || html.startsWith('--')) throw Error('Missing HTML output path'); }
    else if (arg.startsWith('-')) throw Error(`Unknown option: ${arg}`);
    else { if (path) throw Error('Only one input may be supplied'); path = arg; }
  }
  if (!path) throw Error(usage);
  const input = JSON.parse(await readFile(path, 'utf8'));
  const report = analyze(input, options);
  if (html) {
    const template = await readFile(new URL('./ui/index.html', import.meta.url), 'utf8');
    const serialized = JSON.stringify({report, items: input.map(({id, released_at}) => ({id, released_at})), zones: {green: options.zoneGreen ?? 1/3, red: options.zoneRed ?? 2/3}}).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    await writeFile(html, template.replace('/* EMBEDDED_REPORT */ null', `/* EMBEDDED_REPORT */ ${serialized}`));
  }
  if (format === 'json') console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`Buffer: ${report.buffer_hours} hours\nRecommendation: ${report.recommendation}\n${report.rule}`);
    for (const w of report.windows) console.log(`${w.start} – ${w.end}: n=${w.n}, red=${w.red_share === null ? 'n/a' : (100*w.red_share).toFixed(1)+'%'}, value red=${w.value_red_share === null ? 'n/a' : (100*w.value_red_share).toFixed(1)+'%'}, shipped entries from red=${w.shipped_value_from_red}`);
  }
}
main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = error instanceof EmptyWindowError ? 2 : 1; });
