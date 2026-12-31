const H = 3600000;
export class InputError extends Error {}
const fail = (line, field, message) => { throw new InputError(`line ${line}, ${field}: ${message}`); };
export function timestamp(value, field, line = 'option') {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(Date.parse(value)).toISOString().slice(0,19) !== value.slice(0,19)) fail(line, field, 'expected a valid ISO-8601 UTC timestamp');
  return Date.parse(value);
}
export function parseEvents(source) {
  const rows = [];
  source.split(/\r?\n/).forEach((text, index) => {
    if (!text.trim()) return;
    const line = index + 1; let row;
    try { row = JSON.parse(text); } catch { fail(line, 'json', 'invalid JSON'); }
    if (!row || typeof row !== 'object' || Array.isArray(row)) fail(line, 'json', 'expected object');
    const checkPrivate = obj => { for (const [key, value] of Object.entries(obj)) { if (/^(actor|login)$/i.test(key)) fail(line, key, 'personal identifiers are forbidden'); if (value && typeof value === 'object') checkPrivate(value); } };
    checkPrivate(row);
    for (const key of Object.keys(row)) if (!['pr','repo','pool','event','at','actor_role'].includes(key)) fail(line, key, 'unknown field');
    for (const key of ['repo','pool']) if (typeof row[key] !== 'string' || !row[key].trim()) fail(line, key, 'expected nonempty string');
    if (!((typeof row.pr === 'string' && row.pr.trim()) || (Number.isSafeInteger(row.pr) && row.pr > 0))) fail(line, 'pr', 'expected nonempty string or positive integer');
    if (!['opened','review_requested','changes_requested','commit_pushed','approved','merged','closed'].includes(row.event)) fail(line, 'event', 'unknown event');
    if (!['author','reviewer','bot'].includes(row.actor_role)) fail(line, 'actor_role', 'unknown role');
    rows.push({...row, time: timestamp(row.at, 'at', line), line});
  });
  return rows;
}
const median = values => { if (!values.length) return 0; values.sort((a,b)=>a-b); const m = Math.floor(values.length/2); return values.length%2 ? values[m] : (values[m-1]+values[m])/2; };
export function ledger(rows, options = {}) {
  const now = options.now ?? Date.now(), start = options.start ?? -Infinity, end = Math.min(options.end ?? now, now), stale = options.stale ?? 48;
  if (start > end) throw new InputError('option window: start must not exceed end or now');
  const groups = new Map();
  for (const row of rows) { const key = JSON.stringify([row.repo,String(row.pr)]); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(row); }
  const items = [];
  for (const events of groups.values()) {
    events.sort((a,b)=>a.time-b.time || a.line-b.line);
    const first = events[0]; let court = null, since = null, ended = false, rounds = 0, reviewer = 0, author = 0, openReviewer = 0, openAuthor = 0;
    if (first.event !== 'opened') fail(first.line, 'event', 'first event for PR must be opened');
    const add = (until) => { if (!court) return; const duration = Math.max(0, Math.min(until,end)-Math.max(since,start))/H; if (court === 'reviewer') reviewer += duration; else author += duration; };
    for (const e of events) {
      if (e.pool !== first.pool) fail(e.line, 'pool', 'pool must remain consistent for a PR');
      if (e.time > end) break;
      if (ended) { if (e.event === 'merged' || e.event === 'closed') continue; fail(e.line, 'event', 'court already ended'); }
      if (e.event === 'opened' && court) fail(e.line, 'event', 'duplicate opened');
      let next = court;
      if (e.event === 'opened' || e.event === 'review_requested') next = 'reviewer';
      if (e.event === 'changes_requested') { if (court !== 'author') rounds++; next = 'author'; }
      if (e.event === 'commit_pushed' && court === 'author') next = 'reviewer';
      if (['approved','merged','closed'].includes(e.event)) { next = null; ended = true; }
      if (next !== court) { add(e.time); court = next; since = e.time; }
    }
    add(end);
    if (court) { openReviewer = reviewer; openAuthor = author; }
    if (reviewer + author > 0 || (first.time <= end && first.time >= start)) items.push({pr:first.pr, repo:first.repo, pool:first.pool, reviewer, author, openReviewer, openAuthor, court, since, rounds});
  }
  const sum = (xs, field) => xs.reduce((n,x)=>n+x[field],0);
  const total = sum(items,'reviewer') + sum(items,'author');
  const group = field => [...new Set(items.map(x=>x[field]))].sort().map(name => { const xs = items.filter(x=>x[field]===name), r=sum(xs,'reviewer'), a=sum(xs,'author'), t=r+a; return {[field]:name, prs:xs.length, reviewer_court_share:t?r/t:0, author_court_share:t?a/t:0, median_court_hours:median(xs.map(x=>x.reviewer+x.author)), open_hours:sum(xs,'openReviewer')+sum(xs,'openAuthor'), reviewer_court_hours:r, author_court_hours:a}; });
  const by_pool=group('pool'), by_repo=group('repo');
  const candidates = by_pool.flatMap(x=>['reviewer','author'].map(c=>({court:c,pool_or_repo:x.pool,share:x.open_hours ? sum(items.filter(i=>i.pool===x.pool),c==='reviewer'?'openReviewer':'openAuthor')/x.open_hours : 0, hours:sum(items.filter(i=>i.pool===x.pool),c==='reviewer'?'openReviewer':'openAuthor')}))).sort((a,b)=>b.hours-a.hours || a.pool_or_repo.localeCompare(b.pool_or_repo) || a.court.localeCompare(b.court));
  const top = candidates[0]?.hours > 0 ? candidates[0] : null; if (top) delete top.hours;
  const rounds_distribution = {}; for (const x of items) rounds_distribution[x.rounds]=(rounds_distribution[x.rounds]||0)+1;
  return {window:{start:Number.isFinite(start)?new Date(start).toISOString():null,end:new Date(end).toISOString()},totals:{pr_hours:total,reviewer_court_hours:sum(items,'reviewer'),author_court_hours:sum(items,'author'),open_hours:sum(items,'openReviewer')+sum(items,'openAuthor')},by_pool,by_repo,top_court:top,rounds_distribution,stale_blockers:items.filter(x=>x.court==='reviewer' && (end-x.since)/H>=stale).map(x=>({pr:x.pr,pool:x.pool,court:'reviewer',hours_waiting:(end-x.since)/H})).sort((a,b)=>b.hours_waiting-a.hours_waiting || String(a.pr).localeCompare(String(b.pr)))};
}
export function board(data) { let s='Stale reviewer-court blockers\n'; for (const pool of [...new Set(data.stale_blockers.map(x=>x.pool))].sort()) { s+=`\n${pool}\n`; for (const x of data.stale_blockers.filter(y=>y.pool===pool)) s+=`  PR ${x.pr}: ${x.hours_waiting.toFixed(1)}h\n`; } return s; }
