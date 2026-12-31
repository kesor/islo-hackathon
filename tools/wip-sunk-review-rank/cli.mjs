#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { rank } from './src/rank.mjs';
const args = process.argv.slice(2);
const help = 'Usage: node cli.mjs [--demo | <streams.json>] [--json] [--share <0..1>]\n       node cli.mjs --help';
if (args.length === 1 && args[0] === '--help') { console.log(help); }
else {
  let file, json = false, share = 0.25, error;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--json' && !json) json = true;
    else if (a === '--demo' && !file) file = new URL('./fixtures/streams.json', import.meta.url);
    else if (a === '--share' && i + 1 < args.length && args[i + 1].trim() && Number.isFinite(Number(args[i + 1]))) share = Number(args[++i]);
    else if (!a.startsWith('-') && !file) file = a;
    else { error = true; break; }
  }
  if (!file || error) { console.error(help); process.exitCode = 2; }
  else try {
    const result = rank(JSON.parse(await readFile(file, 'utf8')), share);
    if (json) console.log(JSON.stringify(result, null, 2));
    else {
      console.log(`Open streams: ${result.open_count} | Freeze: ${result.freeze_count} | Stranded review minutes: ${result.stranded_review_minutes}`);
      for (const s of result.streams) console.log(`${s.frozen ? 'FREEZE' : 'MOVE  '}  ${s.id}  ${(s.completion * 100).toFixed(1)}%  sunk ${s.sunk_review_minutes}m  remaining ${s.remaining_review_minutes}m`);
    }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
