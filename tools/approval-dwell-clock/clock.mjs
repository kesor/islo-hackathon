// Pure timeline analysis, shared by the command line and the standalone page.
const NAMES = ['T1', 'T2', 'A1', 'A2', 'CI'];
const TYPES = new Set(['review_requested', 'review_submitted', 'approved', 'changes_requested', 'commit_pushed', 'ci_completed', 'merged', 'closed']);
const ROLES = new Set(['author', 'reviewer', 'bot']);
const HOUR = 3600000;
function instant(value, label) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d)$/.test(value) || !Number.isFinite(Date.parse(value))) throw new Error(`Invalid ${label}: expected an ISO timestamp with timezone`);
  return Date.parse(value);
}
function percentile(values, p) {
  if (!values.length) return 0;
  const a = [...values].sort((x, y) => x - y), i = (a.length - 1) * p, lo = Math.floor(i);
  return a[lo] + (a[Math.ceil(i)] - a[lo]) * (i - lo);
}
function round(n, digits = 6) { return Number(n.toFixed(digits)); }
export function analyze(input, { asOf, windowDays = 30, staleHours = 24 } = {}) {
  const now = instant(asOf, 'as-of');
  if (!Number.isFinite(windowDays) || windowDays <= 0 || !Number.isFinite(staleHours) || staleHours < 0) throw new Error('Window must be positive and stale threshold nonnegative');
  const prs = Array.isArray(input) ? input : input && Array.isArray(input.prs) ? input.prs : null;
  if (!prs) throw new Error('Input must be an array or an object with a prs array');
  const from = now - windowDays * 24 * HOUR;
  const merged = [], board = [], seen = new Set();
  let unclassified = 0, ignored = 0;
  for (const pr of prs) {
    if (!pr || !Number.isSafeInteger(pr.iid) || pr.iid < 1 || seen.has(pr.iid) || !Array.isArray(pr.events) || (pr.draft !== undefined && typeof pr.draft !== 'boolean')) throw new Error('Each item needs a unique positive integer iid, an events array, and a boolean draft if supplied');
    seen.add(pr.iid);
    const start = instant(pr.created_at, 'created_at');
    const merge = pr.merged_at == null ? null : instant(pr.merged_at, 'merged_at');
    const close = pr.closed_at == null ? null : instant(pr.closed_at, 'closed_at');
    if ((merge !== null && merge < start) || (close !== null && close < start)) throw new Error('An end timestamp precedes creation');
    const events = pr.events.map((e, index) => {
      if (!e || !TYPES.has(e.type) || !ROLES.has(e.actor_role)) throw new Error('Invalid event type or role');
      const time = instant(e.timestamp ?? e.created_at, 'event timestamp');
      if (time < start) throw new Error('An event precedes creation');
      return { ...e, time, index };
    }).sort((a,b) => a.time - b.time || a.index - b.index);
    if (start > now) continue;
    const eventMerge = events.find(e => e.type === 'merged' && e.time <= now)?.time ?? null;
    const eventClose = events.find(e => e.type === 'closed' && e.time <= now)?.time ?? null;
    const endedMerge = merge !== null && merge <= now ? merge : eventMerge;
    const endedClose = close !== null && close <= now ? close : eventClose;
    const end = Math.min(now, endedMerge ?? Infinity, endedClose ?? Infinity);
    const isMerged = endedMerge !== null && endedMerge <= (endedClose ?? Infinity);
    if (!events.length) { unclassified++; continue; }
    let state = 'T1', last = start, approvedAt = null, pending = false;
    let pieces = [];
    const advance = t => { if (t > last) pieces.push({ state, duration: (t - last) / HOUR }); last = t; };
    for (const e of events) {
      if (e.time > end) { if (e.type === 'approved' && isMerged && e.time > endedMerge && e.time <= now) ignored++; continue; }
      advance(e.time);
      switch (e.type) {
        case 'review_submitted': if (e.actor_role === 'reviewer' && state === 'T1') state = 'T2'; break;
        case 'changes_requested': if (e.actor_role === 'reviewer') { state = 'A1'; approvedAt = null; } break;
        case 'approved': if (e.actor_role === 'reviewer') { approvedAt = e.time; state = pending ? 'CI' : 'A2'; } break;
        case 'commit_pushed':
          if (approvedAt !== null) {
            // An approval superseded by a push did not clear the final change.
            pieces = pieces.map(p => p.state === 'A2' || p.state === 'CI' ? { ...p, state: 'T2' } : p);
            approvedAt = null;
          }
          pending = e.ci_status === 'pending'; if (state !== 'T1') state = 'T2'; break;
        case 'ci_completed': pending = ['pending', 'failure', 'failed', 'error'].includes(e.status); if (approvedAt !== null) state = pending ? 'CI' : 'A2'; break;
      }
    }
    advance(end);
    const hours = Object.fromEntries(NAMES.map(name => [name, pieces.filter(p => p.state === name).reduce((sum,p) => sum+p.duration,0)]));
    if (isMerged && endedMerge > from && endedMerge <= now) merged.push({ hours, lead: (endedMerge - start) / HOUR });
    if (!isMerged && endedClose === null && approvedAt !== null && now >= approvedAt) {
      const idle = (now - approvedAt) / HOUR;
      if (idle >= staleHours) board.push({ iid: pr.iid, approved_at: new Date(approvedAt).toISOString(), idle_h: round(idle), blocker_kind: state === 'CI' ? 'ci' : 'merge-slot' });
    }
  }
  board.sort((a,b) => b.idle_h - a.idle_h || a.iid - b.iid);
  const total = merged.reduce((s,p) => s + p.lead, 0);
  const states = Object.fromEntries(NAMES.map(name => {
    const vals = merged.map(p => p.hours[name]);
    return [name, { share_pct: total ? round(vals.reduce((a,b) => a+b,0) / total * 100) : 0, p50_h: round(percentile(vals,.5)), p85_h: round(percentile(vals,.85)) }];
  }));
  const rate = merged.length / windowDays;
  const avgDwell = Object.fromEntries(NAMES.map(name => [name, merged.length ? merged.reduce((s,p) => s+p.hours[name],0)/merged.length : 0]));
  return { window: { from: new Date(from).toISOString(), to: new Date(now).toISOString() }, states,
    littles_law: { arrival_rate_per_day: round(rate, 12), avg_wip_by_state: Object.fromEntries(NAMES.map(n => [n,round(rate * avgDwell[n] / 24,12)])), avg_dwell_h: Object.fromEntries(NAMES.map(n => [n,round(avgDwell[n],12)])) },
    merged_lead_time: { p50_h: round(percentile(merged.map(p=>p.lead),.5)), p85_h: round(percentile(merged.map(p=>p.lead),.85)), approved_idle_share_pct: states.A2.share_pct },
    approved_idle_board: board, unclassified_count: unclassified,
    notes: [`${merged.length} classified merges in the window; cohort estimates assume stable flow.`, 'WIP is rate multiplied by cohort mean dwell in days; it is not a direct snapshot.', `${ignored} approval event(s) after merge ignored.`] };
}
