import './core.js';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
export const rank = globalThis.rankReviewStreams;
export default rank;
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.length < 1 || args.length > 2 || (args[1] !== undefined && (args[1].trim() === '' || !Number.isFinite(Number(args[1]))))) {
    console.error('Usage: node src/rank.mjs <streams.json> [freezeShare=0.25]');
    process.exitCode = 2;
  } else {
    try {
      const input = JSON.parse(await readFile(args[0], 'utf8'));
      console.log(JSON.stringify(rank(input, args[1] === undefined ? 0.25 : Number(args[1])), null, 2));
    } catch (error) { console.error(error.message); process.exitCode = 1; }
  }
}
