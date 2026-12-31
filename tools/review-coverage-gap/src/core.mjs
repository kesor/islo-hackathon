// Pure calculation shared with the standalone browser page.
export class InputError extends Error {}
const fail = message => { throw new InputError(message); };
const forbidden = /(?:author|reviewer|login|username|user_id|assignee|person)/i;
function checkKeys(value, id) {
  if (!value || typeof value !== 'object') return;
  for (const [key, v] of Object.entries(value)) {
    if (forbidden.test(key)) fail(`Forbidden key ${key} in record ${id}`);
    checkKeys(v, id);
  }
}
function instant(s, label) {
  if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/.test(s) || !Number.isFinite(Date.parse(s))) fail(`Invalid timestamp ${label}`);
  return Date.parse(s);
}
const round = n => Math.round((n + Number.EPSILON) * 100) / 100;
const cmp = (a,b) => a < b ? -1 : a > b ? 1 : 0;
const weekdays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function minute(s, end = false) {
  if (typeof s !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(s)) fail('Invalid shift time');
  const [h,m] = s.split(':').map(Number);
  if (h === 24 && !end) fail('Invalid shift start');
  return h * 60 + m;
}
function prepare(calendar) {
  if (!calendar || !Array.isArray(calendar.pools)) fail('calendar.pools must be an array');
  checkKeys(calendar, 'calendar');
  const pools = new Map();
  for (const pool of calendar.pools) {
    if (!pool || typeof pool.pool !== 'string' || !pool.pool.trim() || pools.has(pool.pool) || !Array.isArray(pool.bands) || !pool.bands.length) fail('Invalid or duplicate calendar pool');
    const bands = pool.bands.map(b => {
      if (!b || typeof b.timezone !== 'string' || !Array.isArray(b.days) || !b.days.length || b.days.some(d => !weekdays.includes(d))) fail(`Invalid band in ${pool.pool}`);
      const start = minute(b.start), end = minute(b.end, true);
      if (end <= start) fail('Shift end must follow start on the same day');
      let formatter;
      try { formatter = new Intl.DateTimeFormat('en-US', {timeZone:b.timezone, weekday:'short', hour:'2-digit', minute:'2-digit', hourCycle:'h23'}); formatter.format(0); } catch { fail(`Invalid timezone ${b.timezone}`); }
      return {start,end,days:new Set(b.days),formatter};
    });
    pools.set(pool.pool, bands);
  }
  return pools;
}
function isOpen(t, bands) {
  return bands.some(b => {
    const p = Object.fromEntries(b.formatter.formatToParts(t).map(x => [x.type,x.value]));
    const m = Number(p.hour)*60+Number(p.minute);
    return b.days.has(p.weekday) && m >= b.start && m < b.end;
  });
}
function openMillis(start, end, bands) {
  let total = 0;
  // Bands are minute-aligned in local time; UTC minute boundaries preserve DST transitions.
  for (let t=start; t<end;) {
    const next = Math.min(end, Math.floor(t/60000)*60000+60000);
    if (isOpen(t,bands)) total += next-t;
    t=next;
  }
  return total;
}
export function analyze(prs, calendar, asOf) {
  if (!Array.isArray(prs)) fail('PRs must be an array');
  const pools = prepare(calendar);
  const cutoff = asOf === undefined ? null : instant(asOf,'as-of');
  const seen = new Set();
  const rows = prs.map(pr => {
    const id = pr && pr.id;
    checkKeys(pr, String(id ?? '?'));
    if (!pr || !['string','number'].includes(typeof id) || String(id).trim() === '' || seen.has(String(id))) fail(`Invalid or duplicate PR id ${id}`);
    seen.add(String(id));
    if (typeof pr.pool !== 'string' || !pools.has(pr.pool)) fail(`Unknown pool in record ${id}`);
    if (!(pr.customer_link === null || typeof pr.customer_link === 'string' || typeof pr.customer_link === 'boolean')) fail(`Invalid customer_link in record ${id}`);
    const start = instant(pr.review_requested_at, `request in ${id}`);
    if (pr.first_human_action_at !== null && typeof pr.first_human_action_at !== 'string') fail(`Invalid first action in record ${id}`);
    const action = pr.first_human_action_at === null ? null : instant(pr.first_human_action_at, `action in ${id}`);
    const merged = pr.merged_at === null ? null : instant(pr.merged_at, `merge in ${id}`);
    if ((action !== null && action < start) || (merged !== null && (merged < start || (action !== null && merged < action)))) fail(`Reversed timestamps in record ${id}`);
    if (action === null && cutoff === null) fail(`as-of is required for censored record ${id}`);
    const end = action ?? cutoff;
    if (end < start) fail(`Reversed timestamps in record ${id}`);
    if (end-start > 366*5*86400000) fail(`Wait exceeds five years in record ${id}`);
    const wall = round((end-start)/3600000), queue = round(openMillis(start,end,pools.get(pr.pool))/3600000);
    const gap = round(wall-queue), share = wall ? round(gap/wall) : 0;
    return {id, pool:pr.pool, customer_linked:!!pr.customer_link, censored:action===null, t1_wall_h:wall, t1_queue_h:queue, t1_gap_h:gap, gap_share:share, class:action===null?'censored':gap > queue?'calendar_bound':'queue_bound'};
  }).sort((a,b)=>cmp(a.pool,b.pool)||cmp(String(a.id),String(b.id)));
  const summaries = [...new Set(rows.map(r=>r.pool))].map(pool => {
    const group = rows.filter(r=>r.pool===pool), completed = group.filter(r=>!r.censored).map(r=>r.t1_wall_h).sort((a,b)=>a-b), n=completed.length;
    const wall=group.reduce((s,r)=>s+r.t1_wall_h,0), gap=group.reduce((s,r)=>s+r.t1_gap_h,0);
    return {pool,n:group.length,censored:group.length-n,median_t1_h:n?round(n%2?completed[(n-1)/2]:(completed[n/2-1]+completed[n/2])/2):null,gap_share:wall?round(gap/wall):0,customer_linked_gap_days:round(group.filter(r=>r.customer_linked).reduce((s,r)=>s+r.t1_gap_h,0)/24)};
  });
  return {pools:summaries, prs:rows};
}
