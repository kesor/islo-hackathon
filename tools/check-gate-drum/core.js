(function (root) {
'use strict';
const H = 3600000;
function calculate(ci, prs, map = {}, options = {}) {
  if (!Array.isArray(ci) || !Array.isArray(prs) || !map || typeof map !== 'object' || Array.isArray(map)) throw Error('CI and PRs must be arrays and rules must be an object');
  const time = (v, label) => { if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(v) || !Number.isFinite(Date.parse(v))) throw Error('Invalid ' + label); return Date.parse(v); };
  const now = options.now == null ? null : time(options.now, 'now');
  if (options.windowDays != null && (!(Number(options.windowDays) > 0) || !Number.isFinite(Number(options.windowDays)) || now === null)) throw Error('A positive window-days requires --now');
  const startWindow = options.windowDays == null ? -Infinity : now - Number(options.windowDays) * 24 * H;
  const endWindow = now === null ? Infinity : now;
  const pmap = new Map();
  const key = (p, h) => JSON.stringify([p, h]);
  for (const p of prs) {
    if (!p || !Number.isInteger(p.pr_number) || p.pr_number < 1 || typeof p.head_sha !== 'string' || !p.head_sha || typeof p.changelog_linked !== 'boolean') throw Error('Invalid PR');
    const opened = time(p.opened_at, 'opened_at');
    const merged = p.merged_at == null ? null : time(p.merged_at, 'merged_at');
    const closed = p.closed_at == null ? null : time(p.closed_at, 'closed_at');
    if ((merged !== null && merged < opened) || (closed !== null && closed < opened)) throw Error('PR ends before opening');
    const k = key(p.pr_number,p.head_sha); if (pmap.has(k)) throw Error('Duplicate PR head');
    pmap.set(k,{opened, end: merged ?? closed ?? now, linked:p.changelog_linked, open: merged === null && closed === null});
  }
  for (const [id, entry] of Object.entries(map)) if (!entry || !Array.isArray(entry.correction_ids) || !entry.correction_ids.every(x => typeof x === 'string' && x.length)) throw Error('Invalid corrections for rule ' + id);
  const groups = new Map();
  for (const c of ci) {
    if (!c || c.run_id == null) throw Error('Missing run_id');
    if (typeof c.rule_id !== 'string' || !c.rule_id.trim()) throw Error('Missing rule_id in run ' + c.run_id);
    if (!Number.isInteger(c.pr_number) || typeof c.head_sha !== 'string' || !pmap.has(key(c.pr_number,c.head_sha))) throw Error('Unknown PR reference in run ' + c.run_id);
    const started = time(c.started_at,'started_at in run ' + c.run_id), finished = time(c.finished_at,'finished_at in run ' + c.run_id);
    if (finished < started) throw Error('Run ends before start: ' + c.run_id);
    const status = String(c.status).toLowerCase();
    if (!['failure','failed','success','passed'].includes(status)) throw Error('Invalid status in run ' + c.run_id);
    const k = key(c.pr_number,c.head_sha); if (!groups.has(k)) groups.set(k,new Map());
    const rules = groups.get(k); if (!rules.has(c.rule_id)) rules.set(c.rule_id,[]);
    rules.get(c.rule_id).push({started, finished, failed:status === 'failure' || status === 'failed', id:String(c.run_id)});
  }
  const intervals = [], reruns = [], warnings = new Set();
  for (const [k, rules] of groups) {
    const p = pmap.get(k);
    for (const [rule, runs] of rules) {
      runs.sort((a,b) => a.finished-b.finished || a.started-b.started || a.id.localeCompare(b.id));
      let red = null;
      for (const r of runs) {
        if (r.finished < p.opened || (p.end !== null && r.finished > p.end)) continue;
        if (r.failed && red === null) red = r.finished;
        else if (!r.failed && red !== null) { intervals.push({k,rule,start:red,end:r.finished,linked:p.linked}); reruns.push((r.finished-r.started)/H); red = null; }
      }
      if (red !== null) {
        if (p.end === null) throw Error('Open red interval requires --now or PR closed_at');
        if (p.open) warnings.add('Open PR red intervals are censored at --now.');
        else if (p.end !== null) warnings.add('Unresolved red intervals are censored at PR end.');
        intervals.push({k,rule,start:red,end:p.end,linked:p.linked});
      }
    }
  }
  reruns.sort((a,b)=>a-b); const median = reruns.length ? (reruns[Math.floor((reruns.length-1)/2)] + reruns[Math.floor(reruns.length/2)])/2 : null;
  const byRule = new Map(); let overlap = 0, total = 0, unlinked = 0, codified = 0, uncodified = 0, buffer = 0;
  for (const k of groups.keys()) {
    const pieces = intervals.filter(x=>x.k===k).map(x=>({...x,start:Math.max(x.start,startWindow),end:Math.min(x.end,endWindow)})).filter(x=>x.end>x.start);
    for (const x of pieces) if (median !== null) buffer += Math.max(0,(x.end-x.start)/H-median);
    const points = [...new Set(pieces.flatMap(x=>[x.start,x.end]))].sort((a,b)=>a-b);
    for (let i=1;i<points.length;i++) {
      const a=points[i-1], b=points[i], active=pieces.filter(x=>x.start < b && x.end > a); if (!active.length) continue;
      const hours=(b-a)/H; total+=hours; if (!active[0].linked) unlinked+=hours;
      if (active.length>1) { overlap+=hours; continue; }
      const x=active[0], isCodified=Object.hasOwn(map,x.rule) && map[x.rule].correction_ids.length > 0;
      if (!byRule.has(x.rule)) byRule.set(x.rule,{rule_id:x.rule,sole_blocker_hours:0,codified:isCodified,codified_hours:0,uncodified_hours:0,customer_delay_hours:0});
      const row=byRule.get(x.rule); row.sole_blocker_hours+=hours; if (isCodified) {row.codified_hours+=hours;codified+=hours;} else {row.uncodified_hours+=hours;uncodified+=hours;} if(x.linked) row.customer_delay_hours+=hours;
    }
  }
  const rows=[...byRule.values()].sort((a,b)=>b.sole_blocker_hours-a.sole_blocker_hours || (a.rule_id < b.rule_id ? -1 : a.rule_id > b.rule_id ? 1 : 0));
  const sole=codified+uncodified; for (const row of rows) { row.blocked_share=sole ? row.sole_blocker_hours/sole : 0; row.codified_share=row.codified ? 1 : 0; }
  if (!ci.length || !intervals.length) warnings.add('No red intervals found.');
  if (median === null && intervals.length) warnings.add('Buffer unavailable: no successful rerun observed.');
  warnings.add('Rope unavailable: agent-authored starts are not present in the identity-stripped inputs.');
  return {drum:rows[0]?.rule_id ?? null,rules:rows,overlap_hours:overlap,blocked_hours:total,codified_hours:codified,uncodified_hours:uncodified,codified_share:sole ? codified/sole : null,buffer:{median_rerun_hours:median,consumed_hours:median === null ? null : buffer},rope:{agent_pr_starts_per_day:null,reason:'Agent-authored starts are not available in identity-stripped inputs.'},customer_delay_hours_by_rule:Object.fromEntries(rows.map(r=>[r.rule_id,r.customer_delay_hours])),unlinked_share:total ? unlinked/total : null,warnings:[...warnings].sort()};
}
root.CheckGateDrum = {calculate};
})(globalThis);
