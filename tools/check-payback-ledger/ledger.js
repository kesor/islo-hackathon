(function (root) {
  'use strict';
  const defaults = { minutes_per_thread: 12, minutes_per_check_pr: 45, horizon_days: 180 };
  const fail = m => { throw new Error(m); };
  const date = (v, field) => { if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(v) || !Number.isFinite(Date.parse(v))) fail(`invalid ${field}`); return new Date(v).toISOString(); };
  const id = (v, field) => { if ((typeof v !== 'string' && typeof v !== 'number') || String(v).trim() === '') fail(`missing or invalid ${field}`); return String(v); };
  function calculate(input, options = {}) {
    const a = { ...defaults, ...options };
    for (const k of Object.keys(defaults)) if (typeof a[k] !== 'number' || !Number.isFinite(a[k]) || a[k] < 0 || (k === 'horizon_days' && (!Number.isInteger(a[k]) || a[k] === 0))) fail(`invalid ${k}`);
    if (!Array.isArray(input.prs)) fail('prs must be an array');
    if (!Array.isArray(input.threads)) fail('threads must be an array');
    if (input.checks != null && !Array.isArray(input.checks)) fail('checks must be an array');
    const prs = new Map();
    for (const p of input.prs) {
      if (!p || typeof p !== 'object' || Array.isArray(p)) fail('invalid PR');
      for (const key of Object.keys(p)) if (/author/i.test(key) && key !== 'author_hash') fail(`disallowed author field ${key}`);
      const iid = id(p.iid, 'iid'); if (prs.has(iid)) fail(`duplicate iid ${iid}`);
      const merged = date(p.merged_at, 'merged_at');
      for (const key of ['changed_files', 'check_paths_touched', 'review_thread_ids']) if (p[key] != null && (!Array.isArray(p[key]) || p[key].some(x => typeof x !== 'string' && typeof x !== 'number'))) fail(`invalid ${key}`);
      if (p.customer_linked != null && typeof p.customer_linked !== 'boolean') fail('invalid customer_linked');
      if (p.review_minutes_total != null && (typeof p.review_minutes_total !== 'number' || !Number.isFinite(p.review_minutes_total) || p.review_minutes_total < 0)) fail('invalid review_minutes_total');
      prs.set(iid, { iid, merged, customer: p.customer_linked === true, cost: p.review_minutes_total, paths: p.check_paths_touched || [], files: p.changed_files || [] });
    }
    const glob = s => new RegExp('^' + s.split('').map((c, i) => c === '*' ? (s[i - 1] === '*' ? '' : s[i + 1] === '*' ? '.*' : '[^/]*') : c === '?' ? '[^/]' : /[\\^$+.()|{}\[\]]/.test(c) ? '\\' + c : c).join('') + '$');
    const patterns = (input.check_paths || []).map(glob);
    let checks = input.checks;
    if (checks == null) {
      const found = new Map();
      for (const p of [...prs.values()].sort((x,y) => x.merged.localeCompare(y.merged) || x.iid.localeCompare(y.iid))) {
        for (const path of new Set([...p.paths, ...p.files].filter(x => patterns.some(re => re.test(x))))) if (!found.has(path)) found.set(path, {check_id:path, introduced_pr_iid:p.iid});
      }
      checks = [...found.values()];
    }
    const seen = new Set();
    const definitions = checks.map(c => { const check_id = id(c.check_id, 'check_id'); if (seen.has(check_id)) fail(`duplicate check_id ${check_id}`); seen.add(check_id); const introduced = prs.get(id(c.introduced_pr_iid, 'introduced_pr_iid')); if (!introduced) fail(`unknown introduced_pr_iid for ${check_id}`); return {check_id, introduced}; }).sort((x,y) => x.check_id.localeCompare(y.check_id));
    const threads = []; const threadIds = new Set();
    for (const t of input.threads) {
      if (!t || typeof t !== 'object') fail('invalid thread');
      for (const key of Object.keys(t)) if (/author/i.test(key) && key !== 'author_hash') fail(`disallowed author field ${key}`);
      const tid = id(t.thread_id, 'thread_id'); if (threadIds.has(tid)) fail(`duplicate thread_id ${tid}`); threadIds.add(tid);
      const pr = prs.get(id(t.pr_iid, 'pr_iid')); if (!pr) fail(`unknown pr_iid for thread ${tid}`);
      const created = date(t.created_at, 'created_at'); const fingerprint = id(t.body_fingerprint, 'body_fingerprint');
      if (t.matched_check_id != null && !seen.has(String(t.matched_check_id))) fail(`unknown matched_check_id for thread ${tid}`);
      threads.push({tid, pr, created, fingerprint, check: t.matched_check_id == null ? null : String(t.matched_check_id)});
    }
    threads.sort((x,y) => x.pr.merged.localeCompare(y.pr.merged) || x.created.localeCompare(y.created) || x.tid.localeCompare(y.tid));
    const end = prs.size ? [...prs.values()].map(p => p.merged).sort().at(-1) : null;
    const start = end ? new Date(Date.parse(end) - a.horizon_days * 86400000).toISOString() : null;
    const rows = definitions.filter(c => c.introduced.merged >= start && c.introduced.merged <= end).map(c => {
      const cost = c.introduced.cost ?? a.minutes_per_check_pr; const fingerprints = new Set(); const events = [];
      for (const t of threads) if (t.check === c.check_id && t.pr.merged > c.introduced.merged && t.pr.merged <= end && !fingerprints.has(t.fingerprint)) { fingerprints.add(t.fingerprint); events.push({date:t.pr.merged, customer_linked:t.pr.customer}); }
      const freed = events.length * a.minutes_per_thread; const customer = events.filter(e => e.customer_linked).length * a.minutes_per_thread;
      const paid = events.length > 0 && freed >= cost;
      const payback = paid ? events[a.minutes_per_thread === 0 ? 0 : Math.max(0, Math.ceil(cost / a.minutes_per_thread) - 1)].date : null;
      return {check_id:c.check_id, check_cost_minutes:cost, freed_minutes:freed, freed_customer_minutes:customer, freed_failure_minutes:freed-customer, net_minutes:freed-cost, payback_date:payback, status:!events.length ? 'never_fired' : paid ? 'paid_back' : 'open', introduced_at:c.introduced.merged, events};
    });
    const totals = {check_cost_minutes:0, freed_minutes:0, freed_customer_minutes:0, freed_failure_minutes:0, net_minutes:0};
    for (const row of rows) for (const k of Object.keys(totals)) totals[k] += row[k];
    return {schema_version:1, window:{start,end}, assumptions:a, checks:rows, totals};
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {calculate, defaults};
  else root.CheckPaybackLedger = {calculate, defaults};
})(typeof globalThis !== 'undefined' ? globalThis : this);
