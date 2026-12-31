// Keep the file:// UI standalone while using the same analysis as the CLI.
import {readFile, writeFile} from 'node:fs/promises';
const root = new URL('./', import.meta.url);
const source = (await readFile(new URL('src/fever.mjs', root), 'utf8')).replace(/^export /gm, '');
const path = new URL('ui/index.html', root);
let html = await readFile(path, 'utf8');
html = html.replace(/\/\/ BEGIN SHARED ANALYSIS\n[\s\S]*?\/\/ END SHARED ANALYSIS/, `// BEGIN SHARED ANALYSIS\n${source}// END SHARED ANALYSIS`);
await writeFile(path, html);
await writeFile(new URL('index.html', root), html);
