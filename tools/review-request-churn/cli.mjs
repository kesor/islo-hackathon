#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {createHash, randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';

const dir=dirname(fileURLToPath(import.meta.url));
const fail=field=>{throw new Error(field)};
const read=(file,field)=>{try{return JSON.parse(readFileSync(file,'utf8'))}catch{fail(field)}};
const date=(v,field)=>{if(typeof v!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(v)||!Number.isFinite(Date.parse(v))) fail(field); return Date.parse(v)};
const validArea=v=>typeof v==='string' && v.length>0 && v.length<=100 && !/[<>\x00-\x1f]/.test(v) && !v.startsWith('@');
const round=n=>Math.round(n*1e9)/1e9;
const types=new Set(['review_requested','review_request_removed','reviewed','commented','ready_for_review','convert_to_draft']);
const percentile=(a,p)=>{if(!a.length)return 0; a=[...a].sort((x,y)=>x-y); return a[Math.max(0,Math.ceil(a.length*p)-1)]};
const median=a=>{a=[...a].sort((x,y)=>x-y);return a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2};
function owners(text){return text.split(/\r?\n/).map(x=>x.replace(/#.*/, '').trim()).filter(Boolean).map(line=>{const parts=line.split(/\s+/); if(parts.length!==2||!validArea(parts[1])) fail('codeowners'); const pat=parts[0].replace(/^\//,''); const re=pat.split('').map(c=>c==='*'?'.*':c==='?'?'.':/[\\^$+?.()|{}\[\]]/.test(c)?'\\'+c:c).join(''); return [new RegExp('^'+re+'(?:/.*)?$'),parts[1]]})}
function infer(paths,rules){let found; for(const p of paths||[])for(const [re,area] of rules)if(re.test(p))found=area;return found||'Unknown'}
export function build(input,{tracker={},rules=[],salt='',windowDays}={}){
 const prs=Array.isArray(input)?input:[input]; if(!prs.length)fail('events'); if(!tracker||typeof tracker!=='object'||Array.isArray(tracker))fail('tracker');
 for(const [key,v] of Object.entries(tracker)){if(!/^\d+$/.test(key)||!v||typeof v!=='object'||Array.isArray(v))fail('tracker'); if(v.customer_linked!==undefined&&typeof v.customer_linked!=='boolean')fail('customer_linked'); if(v.kind!==undefined&&!['value','failure'].includes(v.kind))fail('kind')}
 const ids=new Set(); const normalized=prs.map(p=>{if(!p||typeof p!=='object'||Array.isArray(p))fail('pr'); if(!Number.isSafeInteger(p.pr_number)||p.pr_number<=0||ids.has(p.pr_number))fail('pr_number');ids.add(p.pr_number); const opened=date(p.opened_at,'opened_at'); const ready=p.ready_at==null?null:date(p.ready_at,'ready_at');if(ready!==null&&ready<opened)fail('ready_at'); if(!validArea(p.author_area))fail('author_area'); if(p.paths!==undefined&&(!Array.isArray(p.paths)||p.paths.some(x=>typeof x!=='string')))fail('paths'); if(!Array.isArray(p.events))fail('events');
 const author=typeof p.author==='string'?createHash('sha256').update(salt+'\0'+p.author).digest('hex'):null;
 const events=p.events.map((e,i)=>{if(!e||typeof e!=='object'||!types.has(e.type))fail('type');const at=date(e.at,'at');if(at<opened)fail('at');if(e.requested_area!=null&&!validArea(e.requested_area))fail('requested_area'); const raw=e.actor??e.reviewer??e.login; if(raw!=null&&typeof raw!=='string')fail('actor'); const actor=raw==null?null:createHash('sha256').update(salt+'\0'+raw).digest('hex');return {type:e.type,at,area:e.requested_area||infer(p.paths,rules),human:e.is_bot!==true&&e.is_author!==true&&!(author&&actor===author),i}}).sort((a,b)=>a.at-b.at||a.i-b.i);return {number:p.pr_number,opened,ready,events,classification:tracker[p.pr_number]||{}}});
 const latest=Math.max(...normalized.flatMap(p=>[p.opened,...p.events.map(e=>e.at)])); const selected=windowDays?normalized.filter(p=>p.opened>=latest-windowDays*86400000):normalized;
 const areas=new Map(), rows=[];
 for(const p of selected){let draft=p.ready===null||p.ready>p.opened, current=null, last=p.opened, done=false, hops=0, churn=0,t1=0;let pending=0; const segments=[], eventTypes=[];
 const advance=at=>{if(current&&!draft){const duration=at-last;pending+=duration;t1+=duration}last=at};
 const abandon=()=>{if(current){hops++;churn+=pending;segments.push({area:current,churn:pending,t1:pending});current=null;pending=0}};
 // ready_at is an implicit transition, unless an explicit transition already set the state.
 const timeline=[...p.events];if(p.ready!==null)timeline.push({type:'_initial_ready',at:p.ready,i:-1});timeline.sort((a,b)=>a.at-b.at||a.i-b.i);
 for(const e of timeline){if(done)break;advance(e.at);if(e.type==='_initial_ready'){draft=false;continue}eventTypes.push(e.type);
 if(e.type==='convert_to_draft'){draft=true;continue}if(e.type==='ready_for_review'){draft=false;continue}
 if(e.type==='review_requested'){if(current)abandon(); current=e.area;pending=0}
 else if(e.type==='review_request_removed'){abandon()}
 else if((e.type==='reviewed'||e.type==='commented')&&e.human&&!draft&&current){segments.push({area:current,churn:0,t1:pending});done=true}
 }
 // Pending requests are censored; only completed T1 journeys are reported.
 if(!done)continue;
 const h=x=>round(x/3600000);const classification=p.classification;rows.push({pr_number:p.number,hops,churn_hours:h(churn),t1_hours:h(t1),churn_share:t1?round(churn/t1):0,event_types:eventTypes,customer_linked:classification.customer_linked??null,kind:classification.kind??null});
 const touched=new Set(segments.map(s=>s.area));for(const area of touched){if(!areas.has(area))areas.set(area,{area,prs:new Set(),hops:[],churn:0,t1:0,customer:0,known:0,unknown:0,value:0,failure:0,churns:[]});const a=areas.get(area);a.prs.add(p.number);a.churns.push(segments.filter(s=>s.area===area).reduce((sum,s)=>sum+s.churn,0)/3600000);a.hops.push(segments.filter(s=>s.area===area&&s.churn>=0).length-(segments.at(-1).area===area?1:0));for(const s of segments.filter(s=>s.area===area)){a.churn+=s.churn;a.t1+=s.t1;if(classification.customer_linked===true)a.customer+=s.churn;if(classification.kind==='value')a.value+=s.churn;if(classification.kind==='failure')a.failure+=s.churn}if(classification.customer_linked===undefined)a.unknown++;else a.known++}
 }
 const areaRows=[...areas.values()].map(a=>({area:a.area,pr_count:a.prs.size,median_hops:median(a.hops),p90_churn_hours:round(percentile(a.churns,.9)),total_churn_hours:round(a.churn/3600000),t1_hours:round(a.t1/3600000),churn_share:a.t1?round(a.churn/a.t1):0,customer_linked_churn_hours:a.known?round(a.customer/3600000):null,customer_linked_churn_share:a.unknown?null:(a.t1&&a.churn?round(a.customer/a.churn):0),unknown_count:a.unknown,value_churn_hours:round(a.value/3600000),failure_churn_hours:round(a.failure/3600000)})).sort((a,b)=>b.total_churn_hours-a.total_churn_hours||a.area.localeCompare(b.area));
 const total=rows.reduce((s,r)=>s+r.churn_hours,0),totalT1=rows.reduce((s,r)=>s+r.t1_hours,0);return {headline:{total_churn_hours:round(total),t1_hours:round(totalT1),churn_share:totalT1?round(total/totalT1):0,top_areas:areaRows.slice(0,3).map(a=>a.area)},areas:areaRows,prs:rows.sort((a,b)=>a.pr_number-b.pr_number)};
}
function main(){const args=process.argv.slice(2),opts={};for(let i=0;i<args.length;i++){const k=args[i];if(['--demo','--json','--help'].includes(k))opts[k]=true;else if(['--events','--codeowners','--tracker','--window-days','--format','--salt'].includes(k)){if(!args[i+1]||args[i+1].startsWith('--'))fail(k);opts[k]=args[++i]}else fail('argument')}
 if(opts['--help']){console.log('Usage: node cli.mjs --events FILE [--codeowners FILE] [--tracker FILE] [--window-days N] [--format text|json|html] [--salt STRING]\n       node cli.mjs --demo [--json]');return}
 const format=opts['--json']?'json':opts['--format']||'text';if(!['text','json','html'].includes(format))fail('format');const days=opts['--window-days']===undefined?undefined:Number(opts['--window-days']);if(days!==undefined&&(!Number.isFinite(days)||days<=0))fail('window-days');if(!opts['--events']&&!opts['--demo'])fail('events');let rules=[];if(opts['--codeowners']){try{rules=owners(readFileSync(opts['--codeowners'],'utf8'))}catch{fail('codeowners')}}
 const input=read(opts['--events']||join(dir,'fixtures','three-hop-reassign.json'),'events');const tracker=opts['--tracker']?read(opts['--tracker'],'tracker'):{};const report=build(input,{tracker,rules,salt:opts['--salt']??randomBytes(16).toString('hex'),windowDays:days});
 if(format==='json')console.log(JSON.stringify(report,null,2));else if(format==='html'){const html=readFileSync(join(dir,'index.html'),'utf8');console.log(html.replace('/* EMBED_REPORT */',`loadReport(${JSON.stringify(report).replace(/</g,'\\u003c')});`))}else{console.log(`Review request churn: ${report.headline.total_churn_hours} h of ${report.headline.t1_hours} h T1 (${round(report.headline.churn_share*100)}%)`);for(const a of report.areas)console.log(`${a.area}: ${a.pr_count} PRs, ${a.total_churn_hours} h churn, ${a.t1_hours} h T1, customer-linked ${a.customer_linked_churn_hours??'unknown'} h, unknown ${a.unknown_count}`);for(const p of report.prs)console.log(`#${p.pr_number}: ${p.hops} hops, ${p.churn_hours} h churn, ${p.t1_hours} h T1, ${round(p.churn_share*100)}% churn`)} }
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){try{main()}catch(e){const fields=new Set(['pr','pr_number','opened_at','ready_at','author_area','paths','events','type','at','requested_area','actor','tracker','customer_linked','kind','codeowners','argument','format','window-days','--events','--codeowners','--tracker','--window-days','--format','--salt']);console.error(`Invalid field: ${fields.has(e.message)?e.message:'input'}`);process.exitCode=2}}
