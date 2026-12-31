// Rebuild the offline page after changing the shared analysis module or demo fixture.
import {readFileSync, writeFileSync} from 'node:fs';
const dir = new URL('.', import.meta.url);
const template = readFileSync(new URL('ui-template.html',dir),'utf8');
const code = readFileSync(new URL('clock.mjs',dir),'utf8').replace('export function analyze', 'function analyze');
const fixture = JSON.stringify(JSON.parse(readFileSync(new URL('fixtures/events-basic.json',dir),'utf8'))).replaceAll('<','\\u003c');
writeFileSync(new URL('index.html',dir), template.replace('/* INLINE_CLOCK */',() => code).replace('/* INLINE_FIXTURE */',() => fixture));
