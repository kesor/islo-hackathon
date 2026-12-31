import { writeFileSync } from 'node:fs';
let seed=103; function rand(){seed=(1664525*seed+1013904223)>>>0; return seed/4294967296;}
function make(weeks, shift){ const records=[]; for(let w=0;w<weeks;w++){ const date=new Date(Date.UTC(2026,0,5+w*7)).toISOString(); const failures=w>=16&&shift ? 12 : 4+((w+Math.floor(rand()*2)*2)%2); for(let i=0;i<20;i++) records.push({sha:`fixture-${w}-${i}`,date,subject:i<failures?'fix: repair':'feat: deliver',body:i%3===0?'Customer-Outcome: requested capability':''}); } return records; }
for (const [name,weeks,shift] of [['shift-after-check',32,true],['stable-noise',32,false],['thin-baseline',12,false]]) writeFileSync(new URL(`./${name}.json`,import.meta.url),JSON.stringify(make(weeks,shift),null,2)+'\n');
