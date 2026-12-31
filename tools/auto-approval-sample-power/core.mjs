import {createHash} from 'node:crypto';

export const required = (p,c) => Math.ceil(Math.log1p(-c)/Math.log1p(-p));
export function power(N,d,m) {
  if (!N || !d || !m) return 0;
  if (m>N-d) return 1;
  let sum=0; for(let i=0;i<m;i++) sum+=Math.log1p(-d/(N-i));
  return -Math.expm1(sum);
}
export function minimumRate(N,p,c) {
  if (!N) return null;
  const d=Math.ceil(N*p); let lo=0,hi=1;
  while(hi-lo>1e-7) {const mid=(lo+hi)/2; if(power(N,d,Math.round(N*mid))>=c) hi=mid; else lo=mid;}
  return hi;
}
export const sampleScore = (sha,seed) => parseInt(createHash('sha256').update(sha+String(seed)).digest('hex').slice(0,8),16)/0xffffffff;
export const sampled = (sha,seed,r) => sampleScore(sha,seed) < r;
export function verdict(N,m,k,hours,freed,share) {return !N?'n/a':m<k?'under-powered':hours>freed*share?'over-budget':'adequate';}
export function week(date) {const x=new Date(date); x.setUTCHours(0,0,0,0); x.setUTCDate(x.getUTCDate()-(x.getUTCDay()+6)%7); return x.toISOString().slice(0,10);}
function glob(pattern) {let s='^'; for(let i=0;i<pattern.length;i++){let c=pattern[i]; if(c==='*'){if(pattern[i+1]==='*'){i++; if(pattern[i+1]==='/'){i++;s+='(?:.*/)?';} else s+='.*';} else s+='[^/]*';} else if(c==='?') s+='[^/]'; else s+=c.replace(/[\\^$+?.()|{}\[\]]/g,'\\$&');} return new RegExp(s+'$');}
export function tierOf(commit,rules) {let rank=0; const levels=['low','standard','high']; for(const rule of rules.rules) if((rule.paths||[]).some(p=>commit.files.some(f=>glob(p).test(f))) || (rule.markers||[]).some(m=>(commit.content||'').includes(m))) rank=Math.max(rank,levels.indexOf(rule.tier)); return levels[rank];}
export function validate(rules,plan) {
 if(!rules || !Number.isInteger(rules.version) || !Array.isArray(rules.rules) || rules.rules.some(x=>!['low','standard','high'].includes(x.tier) || !Array.isArray(x.paths||[]) || !Array.isArray(x.markers||[]) || [...(x.paths||[]),...(x.markers||[])].some(y=>typeof y!=='string'))) throw Error('invalid rules');
 const p={r:0.1,p_target:0.05,c:0.95,window_days:14,review_minutes:20,max_sample_share:0.5,seed:'',...plan};
 if(!plan || typeof plan!=='object' || ![p.r,p.p_target,p.c,p.window_days,p.review_minutes,p.max_sample_share].every(Number.isFinite) || p.r<0 || p.r>1 || p.p_target<=0 || p.p_target>=1 || p.c<=0 || p.c>=1 || p.window_days<0 || p.review_minutes<0 || p.max_sample_share<0 || p.max_sample_share>1 || !['string','number'].includes(typeof p.seed)) throw Error('invalid plan'); return p;
}
export function analyze(history,rules,plan,approvals=[],releaseShas=null,meta={}) {
 const p=validate(rules,plan), levels=['low','standard','high'];
 for(const h of history) if(!h || !/^[0-9a-f]{7,64}$/i.test(h.sha||'') || !Number.isFinite(Date.parse(h.date)) || !Number.isInteger(h.parents) || !Array.isArray(h.files) || h.files.some(x=>typeof x!=='string')) throw Error('invalid history');
 const events=new Map(); for(const a of approvals){if(!a.sha || !a.type || !Number.isFinite(Date.parse(a.timestamp))) throw Error('invalid approvals'); const old=events.get(a.sha); if(!old || Date.parse(a.timestamp)>Date.parse(old.timestamp)) events.set(a.sha,a);}
 const merges=history.filter(h=>h.parents>1); const matches=(x,h)=>x.toLowerCase().startsWith(h.sha.toLowerCase()) || h.sha.toLowerCase().startsWith(x.toLowerCase());
 const releaseSet=releaseShas && new Set(releaseShas);
 for(const h of merges){h.tier=tierOf(h,rules); const e=events.get(h.sha); h.auto=e ? /^(auto|auto-approved|auto_approved)$/i.test(e.type) : h.tier==='low'; h.released=releaseSet===null?null:releaseSet.has(h.sha); h.escape=false;
  for(const later of history){const delta=Date.parse(later.date)-Date.parse(h.date); if(delta<=0 || delta>p.window_days*86400000) continue; const msg=later.message||''; const refs=[...msg.matchAll(/(?:\bRevert(?:s|ed)?\b[^\n]*?\b|^\s*(?:Fixes|Reverts):\s*)([0-9a-f]{7,64})\b/gim)].map(x=>x[1]); if(refs.some(x=>matches(x,h)) || (/\bhotfix\b/i.test(msg) && later.files.some(f=>h.files.includes(f)))) {h.escape=true;break;}}
 }
 const inRange=h=>(!meta.since || h.date.slice(0,10)>=meta.since)&&(!meta.until || h.date.slice(0,10)<=meta.until);
 const relevant=merges.filter(inRange); const weeks=[...new Set(relevant.map(h=>week(h.date)))].sort(); const rows=[],suppressed=[],ledger=[]; const k=required(p.p_target,p.c);
 for(const w of weeks) for(const tier of levels){const group=relevant.filter(h=>week(h.date)===w && h.tier===tier && h.auto), N=group.length; if(N>0 && N<5){suppressed.push({week:w,tier,suppressed:'small-group'});continue;} const selected=group.filter(h=>sampled(h.sha,p.seed,p.r)); const m=selected.length,d=group.filter(h=>h.escape).length, hours=m*p.review_minutes/60,freed=N*p.review_minutes/60; const released=releaseSet===null?null:group.filter(h=>h.released).length;
 rows.push({week:w,tier,auto_lane_merges:N,sampled_merges:m,sampled_shas:selected.map(h=>h.sha),sample_scores:group.map(h=>sampleScore(h.sha,p.seed)),sample_rate:p.r,required_sample_size:k,powered:N?m>=k:null,detection_probability_at_observed_escapes:power(N,d,Math.round(N*p.r)),minimum_rate_for_power:minimumRate(N,p.p_target,p.c),escapes_observed:d,escapes_reached_release:releaseSet===null?null:group.filter(h=>h.escape&&h.released).length,sample_review_hours:hours,constraint_hours_freed_by_auto_lane:freed,released_auto_lane_changes:released,released_per_constraint_hour:released===null||!hours?null:released/hours,verdict:verdict(N,m,k,hours,freed,p.max_sample_share)});
 for(const h of group.filter(h=>h.escape)) ledger.push({sha:h.sha,date:h.date,tier,reached_release:h.released}); }
 return {repo:meta.repo||'fixture',window:{since:meta.since||null,until:meta.until||null},plan:p,rows,suppressed,escape_ledger:ledger};
}
