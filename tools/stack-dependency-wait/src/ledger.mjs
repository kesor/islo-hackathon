// Pure ledger logic. Only whitelisted fields are read or returned.
export function buildLedger(input, options = {}) {
  const errors = [];
  const fail = message => { errors.push(message); };
  const stamp = (value, field, id, required = false) => {
    if (value == null && !required) return null;
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 19) !== value.slice(0, 19)) { fail(`MR ${id}: invalid ${field}`); return null; }
    return Date.parse(value);
  };
  if (!Array.isArray(input)) throw new Error('Input must be a JSON array');
  const until = options.until == null ? Date.now() : stamp(options.until, 'until', 'filter', true);
  const since = options.since == null ? -Infinity : stamp(options.since, 'since', 'filter', true);
  if (since != null && until != null && since > until) fail('since must be no later than until');
  const ids = new Map(), heads = new Map();
  const rows = input.map((raw, index) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { fail(`Record ${index + 1}: expected object`); raw = {}; }
    const id = raw.iid;
    if (!Number.isSafeInteger(id) || id <= 0) fail(`Record ${index + 1}: invalid iid`);
    if (ids.has(id)) fail(`Duplicate iid ${id}`);
    const row = { iid: id, ready: stamp(raw.ready_at, 'ready_at', id, true), request: stamp(raw.first_review_request_at, 'first_review_request_at', id), action: stamp(raw.first_non_author_action_at, 'first_non_author_action_at', id), approval: stamp(raw.approved_at, 'approved_at', id), merge: stamp(raw.merged_at, 'merged_at', id), base: raw.base_ref, head: raw.head_ref, area: raw.owner_area, ticket: raw.linked_ticket, body: raw.body };
    for (const field of ['base', 'head', 'area']) if (typeof row[field] !== 'string' || !row[field].trim()) fail(`MR ${id}: invalid ${field}`);
    if (typeof row.body !== 'string') fail(`MR ${id}: invalid body`);
    if (row.ticket != null && (typeof row.ticket !== 'string' || !row.ticket.trim())) fail(`MR ${id}: invalid linked_ticket`);
    if (!Number.isFinite(raw.lines_changed) || raw.lines_changed < 0) fail(`MR ${id}: invalid lines_changed`);
    if (heads.has(row.head)) fail(`Duplicate head_ref ${row.head}`);
    ids.set(id, row); heads.set(row.head, row);
    if (row.action != null && row.action < row.ready) fail(`MR ${id}: action precedes ready`);
    if (row.approval != null && (row.action == null || row.approval < row.action)) fail(`MR ${id}: approval requires an earlier action`);
    if (row.merge != null && row.merge < row.ready) fail(`MR ${id}: merge precedes ready`);
    return row;
  });
  for (const row of rows) {
    const matches = [...String(row.body || '').matchAll(/\bDepends on\s*[!#](\d+)\b/gi)];
    const refs = [...new Set(matches.map(m => Number(m[1])))];
    if (refs.length > 1) fail(`MR ${row.iid}: multiple explicit dependencies`);
    const branch = heads.get(row.base);
    const explicit = refs.length ? ids.get(refs[0]) : null;
    if (refs.length && !explicit) fail(`MR ${row.iid}: missing dependency ${refs[0]}`);
    if (branch && explicit && branch !== explicit) fail(`MR ${row.iid}: conflicting dependencies`);
    row.upstream = explicit || branch || null;
  }
  const state = new Map();
  function visit(row) {
    if (state.get(row) === 1) { fail(`Dependency cycle at MR ${row.iid}`); return; }
    if (state.get(row) === 2) return;
    state.set(row, 1);
    if (row.upstream) visit(row.upstream);
    state.set(row, 2);
  }
  rows.forEach(visit);
  if (errors.length) throw new Error(errors.join('\n'));
  const hours = ms => ms / 3600000;
  const selected = rows.filter(r => r.ready >= since && r.ready <= until).sort((a,b) => a.iid-b.iid);
  const items = selected.map(r => {
    const action = r.action != null && r.action <= until ? r.action : null;
    const approval = r.approval != null && r.approval <= until ? r.approval : null;
    const end = approval ?? until;
    const upstreamMerge = r.upstream && r.upstream.merge != null && r.upstream.merge <= until ? r.upstream.merge : null;
    const open = !!r.upstream && upstreamMerge == null;
    const release = r.upstream ? Math.max(r.ready, upstreamMerge ?? until) : r.ready;
    if (action != null && action < release) fail(`MR ${r.iid}: action precedes dependency release`);
    const hold = hours(Math.max(0, Math.min(end, release) - r.ready));
    const t1 = hours(Math.max(0, (action ?? end) - Math.max(r.ready, release)));
    const t2 = action == null ? 0 : hours(Math.max(0, end - action));
    let root = r, depth = 1; while (root.upstream) { root = root.upstream; depth++; }
    return {iid:r.iid, owner_area:r.area, linked_ticket:r.ticket ?? null, root_iid:root.iid, depth, upstream_iid:r.upstream?.iid ?? null, upstream_open:open, approved:approval != null, dependency_hold_hours:hold, t1_queue_hours:t1, t2_rework_hours:t2, review_cycle_hours:hours(end-r.ready), ready_to_release_hours:open ? null : hours(release-r.ready)};
  });
  if (errors.length) throw new Error(errors.join('\n'));
  const totalsFor = list => {
    const out = {review_cycle_hours:0, dependency_hold_hours:0, t1_queue_hours:0, t2_rework_hours:0, dependency_hold_share:0};
    for (const item of list) for (const k of ['review_cycle_hours','dependency_hold_hours','t1_queue_hours','t2_rework_hours']) out[k] += item[k];
    out.dependency_hold_share = out.review_cycle_hours ? out.dependency_hold_hours / out.review_cycle_hours : 0;
    return out;
  };
  const percentile = (values, p) => { if (!values.length) return null; const a = [...values].sort((x,y)=>x-y), i = (a.length-1)*p, lo = Math.floor(i); return a[lo] + (a[Math.ceil(i)]-a[lo])*(i-lo); };
  const areas = [...new Set(items.map(i=>i.owner_area))].sort().map(owner_area => ({owner_area, ...totalsFor(items.filter(i=>i.owner_area===owner_area))}));
  const stacks = [...new Set(items.map(i=>i.root_iid))].sort((a,b)=>a-b).map(root_iid => { const members = items.filter(i=>i.root_iid===root_iid); return {root_iid, depth:Math.max(...members.map(i=>i.depth)), member_iids:members.map(i=>i.iid), held_hours:members.reduce((s,i)=>s+i.dependency_hold_hours,0)}; });
  const linked = items.filter(i=>i.linked_ticket && i.dependency_hold_hours > 0);
  const totals = totalsFor(items);
  return {as_of:new Date(until).toISOString(), totals, by_owner_area:areas, stacks, customer_linked:{held_count:linked.length, held_hours:linked.reduce((s,i)=>s+i.dependency_hold_hours,0), held_hours_share:totals.dependency_hold_hours ? linked.reduce((s,i)=>s+i.dependency_hold_hours,0)/totals.dependency_hold_hours : 0, median_ready_to_release_hours:percentile(items.filter(i=>i.linked_ticket && i.ready_to_release_hours != null).map(i=>i.ready_to_release_hours),.5)}, held_hours_percentiles:{p50:percentile(items.map(i=>i.dependency_hold_hours),.5),p85:percentile(items.map(i=>i.dependency_hold_hours),.85),p95:percentile(items.map(i=>i.dependency_hold_hours),.95)}, mrs:items, data_errors:[]};
}
