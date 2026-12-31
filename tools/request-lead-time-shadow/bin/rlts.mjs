#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const {analyze}=createRequire(import.meta.url)('../lib/core.js');
const usage='Usage: rlts.mjs (--input export.json | --git repo --since YYYY-MM-DD | --demo) [--format json|md] [--release tag] [--json]';
function gitData(repo,since){
 const git=(...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8'});
 const raw=git('log','--all','--since='+since,'--format=%H%x00%cI%x00%B%x00%x1e');
 const changes=raw.split('\x1e').map(s=>s.trim()).filter(Boolean).map(s=>{const [id,date,body]=s.split('\0'); const request=body.match(/^Request:\s*(\S+)/im)?.[1]; const fix=body.match(/^Fixes:\s*([a-f0-9]+)/im)?.[1] || body.match(/This reverts commit\s+([a-f0-9]+)/i)?.[1]; return {id,opened_at:date,first_touch_at:date,merged_at:date,queue_station:'review',kind:fix?( /This reverts commit/i.test(body)?'revert':'fix'):'value',request_id:request||null,fixes_sha:fix||null};});
 const requests=[...new Set(changes.filter(c=>c.request_id).map(c=>c.request_id))].map(id=>({id,opened_at:changes.filter(c=>c.request_id===id).map(c=>c.opened_at).sort()[0]}));
 const tags=git('tag','--list').split('\n').filter(Boolean);
 const releases=tags.map(tag=>{const date=git('log','-1','--format=%cI',tag).trim(); const ids=new Set(git('rev-list',tag).trim().split('\n')); return {tag,released_at:date,contains_changes:changes.filter(c=>ids.has(c.id)).map(c=>c.id)};});
 return {requests,changes,releases};
}
export function main(args=process.argv.slice(2)){
 try {let input,repo,since,format='md',release,demo=false; for(let i=0;i<args.length;i++){const a=args[i]; if(a==='--help'){console.log(usage);return 0;} if(a==='--demo') demo=true; else if(a==='--json') format='json'; else if(['--input','--git','--since','--format','--release'].includes(a)){const v=args[++i];if(!v||v.startsWith('--')) throw new Error('Missing value for '+a); if(a==='--input') input=v; if(a==='--git') repo=v; if(a==='--since') since=v; if(a==='--format') format=v; if(a==='--release') release=v;} else if(a!=='--demo') throw new Error('Unknown option: '+a);}
 if(Number(Boolean(input))+Number(Boolean(repo))+Number(demo)!==1 || (repo&&!/^\d{4}-\d{2}-\d{2}$/.test(since||'')) || (!repo&&since) || !['json','md'].includes(format)) throw new Error(usage);
 const data=repo?gitData(repo,since):JSON.parse(readFileSync(demo?fileURLToPath(new URL('../fixtures/export-small.json',import.meta.url)):input,'utf8')); const out=analyze(data,release); if(!out.requests.length){console.error('No traceable released requests');return 3;}
 if(format==='json') console.log(JSON.stringify(out,null,2)); else {console.log('# Request Lead-Time Shadow\n\n| Request | Release | Lead days | Shadow hours | Shadow share | Sources |\n|---|---|---:|---:|---:|---|'); for(const r of out.requests) console.log(`| ${r.id} | ${r.release} | ${r.lead_time_days.toFixed(2)} | ${r.shadow_hours.toFixed(2)} | ${(r.shadow_share*100).toFixed(1)}% | ${r.shadow_sources.join(', ')} |`); console.log(`\nTraced requests: ${out.totals.traced_requests}; untraced changes: ${out.totals.untraced_changes}; value changes: ${out.totals.value_changes}; failure changes: ${out.totals.failure_changes}`); } return 0;
 } catch(e){console.error(e.message);return 2;}
}
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) process.exitCode=main();
