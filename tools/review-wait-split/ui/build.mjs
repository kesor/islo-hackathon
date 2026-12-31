import {readFile,writeFile} from 'node:fs/promises';
const lib=await readFile(new URL('../lib/compute.mjs',import.meta.url),'utf8');
const template=await readFile(new URL('./template.html',import.meta.url),'utf8');
const html=template.replace('/* COMPUTE_LIBRARY */',lib.replaceAll('export function ','function '));
await writeFile(new URL('./index.html',import.meta.url),html);
await writeFile(new URL('../index.html',import.meta.url),html);
