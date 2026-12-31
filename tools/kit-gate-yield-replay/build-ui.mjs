import {readFileSync,writeFileSync} from 'node:fs';
const base=new URL('.',import.meta.url), module=readFileSync(new URL('replay.mjs',base),'utf8').replaceAll('export const ','const ').replaceAll('export function ','function '), template=readFileSync(new URL('ui/template.html',base),'utf8'), html=template.replace('/* REPLAY_MODULE */',module);
for(const path of ['index.html','ui/index.html'])writeFileSync(new URL(path,base),html);
