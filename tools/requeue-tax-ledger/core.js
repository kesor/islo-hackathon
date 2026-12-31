/* Shared, dependency-free ledger; copied verbatim into index.html. */
function createLedger() {
  const types = new Set(['opened','review_requested','changes_requested','approved','commented','pushed','merged','closed']);
  function date(value, label) {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(value) || !Number.isFinite(Date.parse(value))) throw new Error(`Invalid ${label}`);
    return Date.parse(value);
  }
  function parse(text) {
    const events = [];
    text.split(/\r?\n/).forEach((line, i) => {
      if (!line.trim()) return;
      try {
        const e = JSON.parse(line);
        if (!e || typeof e !== 'object' || Array.isArray(e) || !['string','number'].includes(typeof e.item) || String(e.item).trim() === '' || !types.has(e.type) || !['human','bot','author'].includes(e.actor_kind) || (e.area != null && typeof e.area !== 'string')) throw new Error('invalid event fields');
        const t = date(e.at, 'timestamp');
        events.push({item:String(e.item), at:e.at, t, type:e.type, actor_kind:e.actor_kind, area:e.area || 'Unspecified', order:i});
      } catch (err) { throw new Error(`Line ${i + 1}: ${err.message}`); }
    });
    return events;
  }
  function analyze(events, opts = {}) {
    const now = opts.now ? date(opts.now, 'now') : Date.now();
    const since = opts.since ? date(opts.since, 'since') : -Infinity;
    const until = opts.until ? date(opts.until, 'until') : now;
    if (since > until) throw new Error('since must not be after until');
    const cutoff = Math.min(now, until), groups = new Map();
    for (const e of events) { if (e.t > cutoff) continue; if (!groups.has(e.item)) groups.set(e.item, []); groups.get(e.item).push(e); }
    const rows = [];
    for (const [item, es] of groups) {
      es.sort((a,b) => a.t-b.t || a.order-b.order);
      let wait = null, active = null, phase = 'initial', first = null, requeues = 0, firstH = 0, requeueH = 0, activeH = 0, released = false, censoredH = 0, wasCensored = false, area = es[0].area, hadChange = false;
      const hours = (a,b) => (b-a)/3600000;
      for (const e of es) {
        if (e.actor_kind === 'bot') continue;
        if (e.type === 'review_requested') {
          if (phase === 'fix') continue;
          if (phase === 'initial' && !first) { first = e.at; area = e.area; wait = {t:e.t, kind:'first', fallback:false}; phase = 'review'; }
          else if (phase === 'review' && wait && wait.kind === 'requeue' && wait.fallback) wait = {t:e.t, kind:'requeue', fallback:false};
        } else if (e.type === 'pushed' && phase === 'fix') {
          phase = 'review'; wait = {t:e.t, kind:'requeue', fallback:true}; requeues++;
        } else if (e.actor_kind === 'human' && ['commented','changes_requested','approved'].includes(e.type)) {
          if (wait) { const h = hours(wait.t,e.t); if (wait.kind === 'first') firstH += h; else requeueH += h; wait = null; active = e.t; }
          if (e.type === 'changes_requested' && phase === 'review') { if (active !== null) activeH += hours(active,e.t); active = null; phase = 'fix'; hadChange = true; }
          if (e.type === 'approved' && phase === 'review') { if (active !== null) activeH += hours(active,e.t); active = null; phase = 'approved'; }
        } else if (e.type === 'merged' || e.type === 'closed') {
          if (wait) { censoredH += hours(wait.t,e.t); wasCensored = true; wait = null; }
          if (active !== null) { activeH += hours(active,e.t); active = null; }
          if (e.type === 'merged') released = true;
          phase = 'closed';
        }
      }
      if (wait) censoredH += hours(wait.t,cutoff);
      if (active !== null) activeH += hours(active,cutoff);
      const firstTime = first ? Date.parse(first) : es[0].t;
      if (firstTime < since || firstTime > until || (opts.area && area !== opts.area)) continue;
      rows.push({item, first_request_at:first, requeue_count:requeues, first_entry_wait_h:firstH, requeue_wait_h:requeueH, active_review_h:activeH, censored:wasCensored || !!wait, released, area, censored_wait_h:censoredH, had_change:hadChange});
    }
    rows.sort((a,b) => a.item.localeCompare(b.item, undefined, {numeric:true}));
    const sum = (key, arr=rows) => arr.reduce((s,r)=>s+r[key],0);
    const first = sum('first_entry_wait_h'), requeue = sum('requeue_wait_h'), released = rows.filter(r=>r.released);
    return {aggregate:{pr_count:rows.length, first_round_yield:rows.length ? rows.filter(r=>!r.had_change).length/rows.length : null, requeue_share:first+requeue ? requeue/(first+requeue) : 0, mean_added_lead_days_per_released_pr:released.length ? sum('requeue_wait_h',released)/24/released.length : null, censored_wait_h:sum('censored_wait_h')}, prs:rows.map(({had_change,...r})=>r)};
  }
  return {parse, analyze};
}
if (typeof module !== 'undefined') module.exports = createLedger();
