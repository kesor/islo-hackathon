/* Shared, dependency-free analysis engine; also embedded in index.html. */
(function (root) {
  'use strict';
  function fail(id, message) { throw new Error(`PR ${id}: ${message}`); }
  function parseDiff(diff, id, field) {
    const hunks = []; let h = null; let file = '';
    for (const line of diff.replace(/\r\n/g, '\n').split('\n')) {
      if (line.startsWith('diff --git ')) { file = line.slice(11); h = null; }
      else if (line.startsWith('@@ ')) { h = { file, header: line, lines: [] }; hunks.push(h); }
      else if (h && /^[+-]/.test(line)) h.lines.push(line);
      else if (h && (line.startsWith(' ') || line === '' || line.startsWith('\\ No newline'))) { /* context */ }
      else if (line.startsWith('GIT binary patch') || line.startsWith('Binary files ')) fail(id, `${field}: binary diffs are unsupported`);
      else if (h && !line.startsWith('index ') && !line.startsWith('--- ') && !line.startsWith('+++ ')) fail(id, `${field}: malformed hunk`);
      else if (!h && /^[+-]/.test(line) && !line.startsWith('--- ') && !line.startsWith('+++ ')) fail(id, `${field}: change outside a hunk`);
    }
    if (diff.trim() && !hunks.length) fail(id, `${field}: expected unified diff hunks`);
    return hunks.map(x => ({...x, count: x.lines.length, exact: JSON.stringify([...x.lines].sort()), relaxed: JSON.stringify(x.lines.map(l => l[0] + l.slice(1).replace(/\s/g, '')).sort())}));
  }
  function validate(records) {
    if (!Array.isArray(records)) throw new Error('Input must be a JSON array');
    const ids = new Set();
    return records.map((r, i) => {
      const id = r && r.pr_id != null ? String(r.pr_id) : `(record ${i + 1})`;
      if (!r || typeof r !== 'object' || Array.isArray(r)) fail(id, 'record must be an object');
      if (!((typeof r.pr_id === 'string' && r.pr_id.trim()) || (Number.isSafeInteger(r.pr_id) && r.pr_id >= 0))) fail(id, 'invalid pr_id');
      if (ids.has(id)) fail(id, 'duplicate pr_id'); ids.add(id);
      if (typeof r.tier !== 'string' || !r.tier.trim()) fail(id, 'tier must be a nonempty string');
      if (!Array.isArray(r.approvals)) fail(id, 'approvals must be an array');
      if (typeof r.merged_at !== 'string' || !Number.isFinite(Date.parse(r.merged_at))) fail(id, 'invalid merged_at');
      if (typeof r.linked_customer_outcome !== 'boolean') fail(id, 'linked_customer_outcome must be boolean');
      for (const a of r.approvals) {
        if (!a || typeof a.at !== 'string' || !Number.isFinite(Date.parse(a.at)) || Date.parse(a.at) > Date.parse(r.merged_at) || typeof a.head_sha !== 'string' || !/^[a-f0-9]{7,64}$/i.test(a.head_sha) || typeof a.reviewer_key !== 'string' || !/^[a-f0-9]{16,128}$/i.test(a.reviewer_key)) fail(id, 'approval requires an at timestamp no later than merge, head_sha, and opaque hexadecimal reviewer_key');
      }
      for (const k of ['approved_diff', 'merged_diff']) if (typeof r[k] !== 'string') fail(id, `${k} must be a string`);
      return { record: r, approved: parseDiff(r.approved_diff, id, 'approved_diff'), merged: parseDiff(r.merged_diff, id, 'merged_diff') };
    });
  }
  function analyze(records, options = {}) {
    const parsed = validate(records);
    const days = options.windowDays;
    if (days != null && (!Number.isInteger(days) || days <= 0)) throw new Error('window-days must be a positive integer');
    const rate = options.linesPerHour;
    if (rate != null && (!Number.isFinite(rate) || rate <= 0)) throw new Error('lines-per-hour must be positive');
    const end = parsed.length ? Math.max(...parsed.map(x => Date.parse(x.record.merged_at))) : null;
    const start = end == null ? null : days ? end - days * 86400000 : Math.min(...parsed.map(x => Date.parse(x.record.merged_at)));
    const rows = parsed.filter(x => Date.parse(x.record.merged_at) >= start).map(({record:r, approved, merged}) => {
      const total = merged.reduce((n, h) => n + h.count, 0);
      const used = new Set(); let whitespace = false; const unmatched = []; let carried = 0;
      const matches = new Map();
      for (const kind of ['exact', 'relaxed']) {
        merged.forEach((h, index) => {
          if (matches.has(index)) return;
          const j = approved.findIndex((a, i) => !used.has(i) && a[kind] === h[kind]);
          if (j >= 0) { used.add(j); matches.set(index, j); if (kind === 'relaxed') whitespace = true; }
        });
      }
      merged.forEach((h, index) => { if (matches.has(index)) carried += h.count; else unmatched.push(h); });
      const removed = approved.filter((_, i) => !used.has(i)).reduce((n, h) => n + h.count, 0);
      const changed = unmatched.reduce((n,h) => n+h.count, 0);
      const delta = Math.max(changed, removed);
      let status;
      if (!r.approvals.length) status = 'unapproved';
      else if (r.approved_diff === r.merged_diff) status = 'clean';
      else if (!delta) status = 'carried';
      else if (!carried || delta > total / 2) status = 're-review-full';
      else status = 'partial-carry';
      const review = status === 'unapproved' || status === 're-review-full' ? total : status === 'partial-carry' ? changed : 0;
      const carryLines = status === 'unapproved' || status === 're-review-full' ? 0 : carried;
      return { pr_id:r.pr_id, tier:r.tier, status, delta_lines:status === 'clean' ? 0 : delta, carried_lines:carryLines, re_review_lines:review, avoidable_review_lines:carryLines, whitespace_only:whitespace && delta === 0 && status === 'carried', linked_customer_outcome:r.linked_customer_outcome, hunks_needing_review:(status === 'partial-carry' ? unmatched : status === 're-review-full' || status === 'unapproved' ? merged : []).map(h => ({file:h.file, header:h.header, lines:h.lines})) };
    });
    const tiers = [...new Set(rows.map(r => r.tier))].sort().map(tier => {
      const rs = rows.filter(r => r.tier === tier); const avoidable = rs.reduce((n,r) => n+r.avoidable_review_lines, 0);
      return {tier, pr_count:rs.length, carried_share:rs.filter(r => r.status === 'clean' || r.status === 'carried').length / rs.length, avoidable_review_lines:avoidable, avoidable_review_hours:rate ? avoidable/rate : null, customer_linked_share:rs.filter(r => r.linked_customer_outcome).length/rs.length};
    });
    return {window:{from:start == null ? null : new Date(start).toISOString(), to:end == null ? null : new Date(end).toISOString(), pr_count:rows.length}, lines_per_hour:rate ?? null, prs:rows, tiers};
  }
  root.Ledger = { analyze };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Ledger;
})(typeof globalThis !== 'undefined' ? globalThis : this);
