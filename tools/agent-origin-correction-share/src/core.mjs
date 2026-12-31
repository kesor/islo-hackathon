import { execFileSync } from 'node:child_process';

const fail = field => { throw new Error(`Invalid ${field}`); };
const date = (v, field) => { if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d(?:T.*Z)?$/.test(v) || !Number.isFinite(Date.parse(v))) fail(field); return Date.parse(v); };
const array = (v, field) => { if (!Array.isArray(v)) fail(field); return v; };
const key = (v, field) => { if (typeof v !== 'string' || !/^[a-zA-Z0-9_.-]{1,80}$/.test(v)) fail(field); return v; };

export function gitEvents(repo, reviews, regex) {
  let re; try { re = new RegExp(regex, 'im'); } catch { fail('agent-trailer-regex'); }
  const data = structuredClone(reviews);
  array(data.prs, 'prs');
  for (const [i, pr] of data.prs.entries()) for (const [j, round] of array(pr.rounds, `prs[${i}].rounds`).entries()) for (const [k, commit] of array(round.commits, `prs[${i}].rounds[${j}].commits`).entries()) {
    const field = `prs[${i}].rounds[${j}].commits[${k}].sha`;
    if (typeof commit.sha !== 'string' || !/^[a-f0-9]{7,40}$/i.test(commit.sha)) fail(field);
    let message; try { message = execFileSync('git', ['-C', repo, 'show', '-s', '--format=%B', commit.sha], {encoding:'utf8', stdio:['ignore','pipe','pipe']}); } catch { fail(field); }
    commit.origin = re.test(message) ? 'agent' : 'human';
  }
  return data;
}

export function analyze(data, {windowDays=30, minPrs=10}={}) {
  if (!data || typeof data !== 'object') fail('events');
  if (!Number.isInteger(windowDays) || windowDays < 1) fail('window-days');
  if (!Number.isInteger(minPrs) || minPrs < 1) fail('min-prs');
  const prs = array(data.prs, 'prs');
  const checks = array(data.checks_codified, 'checks_codified').map((c,i) => ({pattern:key(c.pattern_key, `checks_codified[${i}].pattern_key`), time:date(c.merged_at, `checks_codified[${i}].merged_at`)})).sort((a,b)=>a.time-b.time || a.pattern.localeCompare(b.pattern));
  const rounds=[]; const merges=[]; const ids = new Set();
  prs.forEach((p,i)=>{
    const f=`prs[${i}]`; const id=key(String(p.id ?? ''), `${f}.id`); if(ids.has(id)) fail(`${f}.id`); ids.add(id);
    if (typeof p.value !== 'boolean') fail(`${f}.value`); if (typeof p.reverted !== 'boolean') fail(`${f}.reverted`);
    const merged = p.merged_at === null ? null : date(p.merged_at, `${f}.merged_at`); if(merged !== null && p.value && !p.reverted) merges.push(merged);
    array(p.rounds, `${f}.rounds`).forEach((r,j)=>{
      const g=`${f}.rounds[${j}]`; const time=date(r.at, `${g}.at`); if(typeof r.forced !== 'boolean') fail(`${g}.forced`);
      const commits=array(r.commits, `${g}.commits`); if(r.forced && !commits.length) fail(`${g}.commits`);
      const patterns=new Map(); commits.forEach((c,k)=>{ const h=`${g}.commits[${k}]`; if(!['agent','human'].includes(c.origin)) fail(`${h}.origin`); const keys=array(c.pattern_keys, `${h}.pattern_keys`); if(!keys.length) fail(`${h}.pattern_keys`); keys.forEach((v,l)=>{const name=key(v,`${h}.pattern_keys[${l}]`); if(!patterns.has(name)) patterns.set(name,new Set()); patterns.get(name).add(c.origin);}); });
      if(r.forced) rounds.push({id,time,patterns});
    });
  });
  const codified = new Set(checks.map(c=>c.pattern)); const clusters = new Map();
  for(const r of rounds) for(const [pattern,origins] of r.patterns) if(!codified.has(pattern) && origins.has('agent')) clusters.set(pattern,(clusters.get(pattern)||0)+1);
  const uncodified_clusters=[...clusters].map(([pattern_key,rounds])=>({pattern_key,rounds})).sort((a,b)=>b.rounds-a.rounds || a.pattern_key.localeCompare(b.pattern_key));
  // Select the earliest check whose pattern actually appears in a correction.
  const check=checks.find(c=>rounds.some(r=>r.patterns.has(c.pattern)));
  const empty={prs:0,rounds:0,agent_rounds:0,share:null,surviving_value_prs:0};
  if(!check) return {verdict:rounds.some(r=>[...r.patterns.values()].some(o=>o.has('agent'))) ? 'no_check_codified' : 'not_agent_origin', pattern_key:null, check_merged_at:null, before:{...empty}, after:{...empty}, share_before:null, share_after:null, uncodified_clusters};
  const span=windowDays*86400000;
  function window(start,end) {
    const relevant=rounds.filter(r=>r.time>=start && r.time<end && r.patterns.has(check.pattern));
    const agent=relevant.filter(r=>r.patterns.get(check.pattern).has('agent')).length;
    return {prs:new Set(relevant.map(r=>r.id)).size,rounds:relevant.length,agent_rounds:agent,share:relevant.length ? agent/relevant.length : null,surviving_value_prs:merges.filter(t=>t>=start && t<end).length};
  }
  const before=window(check.time-span,check.time), after=window(check.time,check.time+span);
  const allAgent=rounds.some(r=>[...r.patterns.values()].some(o=>o.has('agent')));
  const verdict=!allAgent ? 'not_agent_origin' : before.prs<minPrs || after.prs<minPrs || before.share===null || after.share===null ? 'insufficient_sample' : after.share<before.share ? 'reduced' : 'not_reduced';
  return {verdict,pattern_key:check.pattern,check_merged_at:new Date(check.time).toISOString(),window_days:windowDays,min_prs:minPrs,before,after,share_before:before.share,share_after:after.share,uncodified_clusters};
}
