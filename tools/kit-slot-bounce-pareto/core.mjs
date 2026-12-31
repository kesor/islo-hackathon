// Pure analysis shared by Node and the offline browser interface.
const fail = (field, index, message) => { throw new Error(`prs[${index}].${field}: ${message}`); };
const date = (v, field, i) => { const n = Date.parse(v); if (typeof v !== 'string' || !Number.isFinite(n)) fail(field, i, 'expected ISO timestamp'); return n; };
export function analyze(input, rules, intervention = null, now = new Date().toISOString()) {
  if (!Array.isArray(input)) throw new Error('prs[0]: expected array');
  if (!rules || !Array.isArray(rules.slots) || !rules.slots.every(s => typeof s.name === 'string' && s.name && Array.isArray(s.patterns) && s.patterns.length && s.patterns.every(p => typeof p === 'string' && p))) throw new Error('rules.slots: expected named slots with nonempty patterns');
  if (new Set(rules.slots.map(s => s.name)).size !== rules.slots.length) throw new Error('rules.slots: duplicate name');
  const cutoff = Date.parse(now); if (!Number.isFinite(cutoff)) throw new Error('now: expected ISO timestamp');
  if (intervention) {
    if (!Number.isFinite(Date.parse(intervention.date)) || !rules.slots.some(s => s.name === intervention.treated_slot) || !Array.isArray(intervention.control_slots) || !intervention.control_slots.length || intervention.control_slots.some(s => !rules.slots.some(r => r.name === s) || s === intervention.treated_slot) || !Number.isInteger(intervention.min_n) || intervention.min_n < 1 || typeof intervention.threshold_hours !== 'number' || !Number.isFinite(intervention.threshold_hours) || intervention.threshold_hours < 0) throw new Error('intervention: invalid date, slots, min_n or threshold_hours');
  }
  const rounds = [], prs = [];
  input.forEach((pr, i) => {
    if (!pr || typeof pr !== 'object') fail('record', i, 'expected object');
    const reviews = pr.reviews; const commits = pr.commits;
    if (!Array.isArray(reviews)) fail('reviews', i, 'expected array');
    if (!Array.isArray(commits)) fail('commits', i, 'expected array');
    const times = commits.map((c,j) => { if (!c || typeof c !== 'object') fail(`commits[${j}]`, i, 'expected object'); return date(c.committedDate ?? c.committed_date ?? c.created_at, `commits[${j}].committedDate`, i); }).sort((a,b) => a-b);
    const body = pr.body ?? pr.description ?? '';
    if (typeof body !== 'string') fail('body', i, 'expected string');
    const linked = /(?:https?:\/\/\S+|\b(?:customer|request|issue)\s*#\d+|(?:^|\s)#\d+)/i.test(body);
    const row = { linked, slots: new Set() }; prs.push(row);
    reviews.forEach((r,j) => {
      if (!r || typeof r !== 'object') fail(`reviews[${j}]`, i, 'expected object');
      const state = String(r.state ?? '').toUpperCase().replace(/[ -]/g, '_');
      const t = date(r.submittedAt ?? r.submitted_at ?? r.created_at, `reviews[${j}].submittedAt`, i);
      if (state !== 'CHANGES_REQUESTED' || t > cutoff) return;
      const next = times.find(x => x > t && x <= cutoff);
      if (next === undefined) return; // Open rounds have no observed end.
      const text = r.body ?? r.comment ?? '';
      if (typeof text !== 'string') fail(`reviews[${j}].body`, i, 'expected string');
      const slot = rules.slots.find(s => s.patterns.some(p => text.toLowerCase().includes(p.toLowerCase())))?.name ?? null;
      if (slot) row.slots.add(slot);
      rounds.push({ pr: i, slot, hours: (next-t)/3600000, linked, time: t });
    });
  });
  const eligible = new Set(rules.slots.filter(s => prs.filter(p => p.slots.has(s.name)).length >= 5).map(s => s.name));
  const total = rounds.reduce((s,r) => s+r.hours,0); const linkedHours = rounds.filter(r=>r.linked).reduce((s,r)=>s+r.hours,0);
  let cumulative = 0;
  const slots = rules.slots.filter(s=>eligible.has(s.name)).map(s=>({slot:s.name, pr_count:prs.filter(p=>p.slots.has(s.name)).length, round_hours: rounds.filter(r=>r.slot===s.name).reduce((a,r)=>a+r.hours,0)})).sort((a,b)=>b.round_hours-a.round_hours || a.slot.localeCompare(b.slot));
  const classified = slots.reduce((a,s)=>a+s.round_hours,0);
  // Pareto cumulative shares cover all observed hours; unclassified is an explicit final bucket.
  for (const s of slots) { cumulative += s.round_hours; s.share = total ? s.round_hours/total : 0; s.cumulative_share = total ? cumulative/total : 0; }
  const other = rounds.filter(r=>!eligible.has(r.slot));
  const unclassified = {round_count:other.length, round_hours:total-classified, share:total ? (total-classified)/total : 0, cumulative_share:total ? 1 : 0};
  let evaluation = null;
  if (intervention) {
    const split = Date.parse(intervention.date);
    const stats = name => {
      const periods = [rounds.filter(r=>r.slot===name && r.time<split), rounds.filter(r=>r.slot===name && r.time>=split)];
      return periods.map(rs=>({pr_count:new Set(rs.map(r=>r.pr)).size, round_hours:rs.reduce((a,r)=>a+r.hours,0), mean_hours:rs.length ? rs.reduce((a,r)=>a+r.hours,0)/new Set(rs.map(r=>r.pr)).size : null}));
    };
    const names = [intervention.treated_slot,...intervention.control_slots]; const all = names.map(name=>({slot:name, periods:stats(name)}));
    const adequate = all.every(x=>x.periods.every(p=>p.pr_count>=intervention.min_n));
    const change = x => x.periods[1].mean_hours-x.periods[0].mean_hours;
    const controlChange = adequate ? all.slice(1).reduce((a,x)=>a+change(x),0)/intervention.control_slots.length : null;
    evaluation = {date:intervention.date, min_n:intervention.min_n, threshold_hours:intervention.threshold_hours, slots:all.map((x,i)=>({slot:x.slot, before:x.periods[0], after:x.periods[1], difference_in_differences:adequate && i===0 ? change(x)-controlChange : null, verdict:!adequate ? 'inconclusive' : (i===0 ? change(x)-controlChange <= -intervention.threshold_hours && change(x)-controlChange < 0 : Math.abs(change(x)) >= intervention.threshold_hours && change(x)!==0) ? 'moved' : 'not_moved'}))};
  }
  return {pr_count:input.length, round_count:rounds.length, total_round_hours:total, customer_linked:{round_hours:linkedHours,share:total?linkedHours/total:0}, unlinked:{round_hours:total-linkedHours,share:total?(total-linkedHours)/total:0}, slots, unclassified, intervention:evaluation};
}
