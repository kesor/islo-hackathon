/* Shared, dependency-free report engine; history is newest first. */
(function (root) {
  'use strict';
  const defaults = {freeze_fraction: 0.25, now: '2026-12-31T00:00:00Z', customer_link_pattern: 'customer', failure_labels: ['revert','hotfix','fix','defect'], freeze_weeks: 4};
  function report(prs, history, config = {}) {
    const c = {...defaults, ...config};
    const bad = message => { throw new Error(message); };
    if (!Array.isArray(prs) || !Array.isArray(history)) bad('PRs and history must be arrays');
    if (!(typeof c.freeze_fraction === 'number' && c.freeze_fraction >= 0 && c.freeze_fraction <= 1) || !(typeof c.freeze_weeks === 'number' && Number.isFinite(c.freeze_weeks) && c.freeze_weeks > 0) || !Number.isFinite(Date.parse(c.now)) || !Array.isArray(c.failure_labels) || !c.failure_labels.every(x => typeof x === 'string') || typeof c.customer_link_pattern !== 'string') bad('Invalid configuration');
    let pattern; try { pattern = new RegExp(c.customer_link_pattern, 'i'); } catch { bad('Invalid customer_link_pattern'); }
    const strings = a => Array.isArray(a) && a.every(x => typeof x === 'string');
    const seen = new Set();
    for (const p of prs) {
      if (!p || !Number.isSafeInteger(p.number) || p.number < 1 || seen.has(p.number) || typeof p.is_draft !== 'boolean' || !Number.isFinite(Date.parse(p.created_at)) || typeof p.head_sha !== 'string' || !p.head_sha || typeof p.base_sha !== 'string' || !p.base_sha || !Array.isArray(p.files) || !p.files.every(f => f && typeof f.path === 'string' && f.path && Number.isFinite(f.added) && f.added >= 0 && Number.isFinite(f.deleted) && f.deleted >= 0) || !strings(p.labels) || !p.kit_fields || typeof p.kit_fields !== 'object' || (p.customer_link != null && typeof p.customer_link !== 'string') || (p.body != null && typeof p.body !== 'string')) bad('Invalid PR');
      seen.add(p.number);
    }
    const shas = new Set();
    for (const h of history) { if (!h || typeof h.sha !== 'string' || !h.sha || shas.has(h.sha) || !Number.isFinite(Date.parse(h.committed_at)) || !strings(h.files) || !strings(h.labels)) bad('Invalid history commit'); shas.add(h.sha); }
    for (const p of prs) if (!shas.has(p.base_sha)) bad('base_sha missing from history: ' + p.base_sha);
    if (prs.filter(p => !p.is_draft).length < 4) { const e = new Error('Fewer than 4 open non-draft PRs'); e.exitCode = 3; throw e; }
    const kit = p => ['intent','verification','blast_radius'].filter(k => typeof p.kit_fields[k] === 'string' ? p.kit_fields[k].trim() : p.kit_fields[k] === true).length;
    const size = p => p.files.reduce((n,f) => n + f.added + f.deleted, 0);
    const sorted = [...prs].sort((a,b) => kit(b)-kit(a) || Number(a.is_draft)-Number(b.is_draft) || size(a)-size(b) || a.number-b.number);
    const count = Math.floor(c.freeze_fraction * prs.length), frozen = new Set(sorted.slice(sorted.length-count).map(p => p.number));
    if (!count) frozen.clear();
    const overlap = (a,b) => [...new Set(a.filter(x => b.includes(x)))].sort();
    const rows = sorted.map((p,i) => {
      const paths = p.files.map(f => f.path), commits = history.slice(0, history.findIndex(h => h.sha === p.base_sha));
      const touching = commits.filter(h => overlap(paths,h.files).length);
      return {pr:p.number, progress_rank:i+1, freeze_candidate:frozen.has(p.number), drift_commits:touching.length, drift_commits_per_frozen_week:touching.length/c.freeze_weeks, overlap_files:[...new Set(touching.flatMap(h => overlap(paths,h.files)))].sort(), customer_linked:pattern.test([p.customer_link || '',p.body || '',...p.labels].join('\n')), failure_labels:p.labels.some(l => c.failure_labels.some(f => l.toLowerCase() === f.toLowerCase()))};
    });
    const collision_pairs = [];
    for (const p of sorted.filter(p => frozen.has(p.number))) for (const a of sorted.filter(p => !frozen.has(p.number))) { const shared_files = overlap(p.files.map(f => f.path), a.files.map(f => f.path)); if (shared_files.length) collision_pairs.push({frozen_pr:p.number, active_pr:a.number, shared_files}); }
    const frozenRows = rows.filter(r => r.freeze_candidate);
    return {freeze_set:rows.filter(r => r.freeze_candidate).map(r => r.pr), rows, collision_pairs, totals:{customer_linked_drift:frozenRows.filter(r => r.customer_linked).reduce((n,r) => n+r.drift_commits,0), failure_demand_drift:frozenRows.filter(r => r.failure_labels).reduce((n,r) => n+r.drift_commits,0), frozen_collision_pairs:collision_pairs.length}};
  }
  root.FreezeBaseDrift = {report, defaults};
})(typeof globalThis === 'object' ? globalThis : this);
