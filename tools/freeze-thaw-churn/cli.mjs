import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {analyze, formatText} from './freeze-thaw-churn.mjs';

export async function run(args) {
  if (args.includes('--help')) {
    console.log('Usage: node cli.mjs <input.json> [--json] | --demo [--json]');
    return;
  }
  const json = args.includes('--json');
  const positional = args.filter(a => a !== '--json');
  if (positional.length !== 1 || (positional[0].startsWith('--') && positional[0] !== '--demo')) {
    console.error('Usage: node cli.mjs <input.json> [--json] | --demo [--json]');
    process.exitCode = 2;
    return;
  }
  try {
    const source = positional[0] === '--demo' ? new URL('./fixtures/sample-freeze.json', import.meta.url) : positional[0];
    const result = analyze(JSON.parse(await readFile(source, 'utf8')));
    console.log(json ? JSON.stringify(result, null, 2) : formatText(result));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run(process.argv.slice(2));
