(function (root) {
  'use strict';
  const defaults = { minSupport: 3, minConfidence: 0.5, maxPartners: 5, fixWindowDays: 14 };
  const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  function files(value, name) {
    if (!Array.isArray(value) || value.some(x => typeof x !== 'string' || !x)) throw new Error(`${name} must be an array of nonempty file paths`);
    return [...new Set(value)].sort(cmp);
  }
  function history(input) {
    if (!Array.isArray(input)) throw new Error('History must be an array');
    return input.map((c, i) => {
      if (!c || typeof c.sha !== 'string' || !c.sha || typeof c.date !== 'string' || !Number.isFinite(Date.parse(c.date)) || typeof c.subject !== 'string') throw new Error(`Invalid history commit at index ${i}`);
      return { sha: c.sha, date: c.date, subject: c.subject, files: files(c.files, `Commit ${i} files`) };
    }).filter(c => c.files.length <= 40).sort((a, b) => Date.parse(a.date) - Date.parse(b.date) || cmp(a.sha, b.sha));
  }
  function pr(input) {
    if (!input || (typeof input.id !== 'string' && typeof input.id !== 'number')) throw new Error('PR must have an id');
    return { id: input.id, changed_files: files(input.changed_files, 'PR changed_files') };
  }
  function rules(commits, opts) {
    const totals = new Map(), pairs = new Map();
    for (const c of commits) for (const f of c.files) {
      totals.set(f, (totals.get(f) || 0) + 1);
      if (!pairs.has(f)) pairs.set(f, new Map());
      for (const p of c.files) if (f !== p) pairs.get(f).set(p, (pairs.get(f).get(p) || 0) + 1);
    }
    const result = new Map();
    for (const f of [...totals.keys()].sort(cmp)) {
      const candidates = [...pairs.get(f)].map(([partner, support]) => ({partner, support, confidence: support / totals.get(f)}))
        .filter(x => x.support >= opts.minSupport && x.confidence >= opts.minConfidence)
        .sort((a,b) => b.confidence - a.confidence || b.support - a.support || cmp(a.partner,b.partner)).slice(0, opts.maxPartners);
      result.set(f, candidates);
    }
    return result;
  }
  function omissions(changed, model) {
    const touched = new Set(changed), byPartner = new Map();
    for (const f of changed) for (const rule of model.get(f) || []) if (!touched.has(rule.partner)) {
      if (!byPartner.has(rule.partner)) byPartner.set(rule.partner, []);
      byPartner.get(rule.partner).push({file:f, ...rule});
    }
    return [...byPartner].sort((a,b) => cmp(a[0],b[0])).map(([partner, entries]) => {
      entries.sort((a,b) => b.confidence-a.confidence || b.support-a.support || cmp(a.file,b.file));
      return {partner, touched_by: entries.map(x => x.file).sort(cmp), confidence: entries[0].confidence, support: entries[0].support};
    });
  }
  function calibration(commits, opts, fullRules) {
    let cases = 0, caught = 0;
    const fired = new Set();
    for (let i=0; i<commits.length; i++) {
      const c = commits[i]; if (c.files.length < 2) continue;
      const model = rules(commits.filter((_, j) => i !== j), opts);
      for (const withheld of c.files) {
        cases++;
        const visible = c.files.filter(f => f !== withheld);
        const found = omissions(visible, model).some(x => x.partner === withheld);
        if (found) caught++;
        for (const f of visible) if ((model.get(f) || []).some(x => x.partner === withheld)) fired.add(JSON.stringify([f,withheld]));
      }
    }
    const never = [];
    for (const [f, partners] of fullRules) for (const p of partners) if (!fired.has(JSON.stringify([f,p.partner]))) never.push({file:f, partner:p.partner, confidence:p.confidence, support:p.support});
    return {catch_rate: cases ? caught / cases : 0, caught, cases, rules_never_fired: never};
  }
  function escapes(commits, opts) {
    const attributions = [];
    for (let i=0; i<commits.length; i++) {
      const c = commits[i];
      if (/\b(?:fix|hotfix|revert)\b/i.test(c.subject)) continue;
      const model = rules(commits.slice(0,i), opts), predicted = omissions(c.files, model);
      const present = new Set(c.files);
      for (let j=i+1; j<commits.length; j++) {
        const fix = commits[j], delta = Date.parse(fix.date)-Date.parse(c.date);
        if (delta > opts.fixWindowDays * 86400000) break;
        if (delta <= 0 || !/\b(?:fix|hotfix|revert)\b/i.test(fix.subject)) continue;
        const ff = new Set(fix.files);
        for (const o of predicted) if (!present.has(o.partner) && ff.has(o.partner) && o.touched_by.some(f => ff.has(f))) {
          attributions.push({commit:c.sha, fix_commit:fix.sha, partner:o.partner, touched_by:o.touched_by.filter(f => ff.has(f))});
        }
      }
    }
    const merged = commits.filter(c => !/\b(?:fix|hotfix|revert)\b/i.test(c.subject)).length;
    const count = new Set(attributions.map(x => x.commit)).size;
    return {count, merged_changes:merged, share:merged ? count/merged : 0, attributions};
  }
  function analyze(rawHistory, rawPr, options = {}) {
    const opts = {...defaults, ...options};
    if (!Number.isInteger(opts.minSupport) || opts.minSupport < 1 || !Number.isFinite(opts.minConfidence) || opts.minConfidence < 0 || opts.minConfidence > 1 || !Number.isInteger(opts.maxPartners) || opts.maxPartners < 1 || !Number.isFinite(opts.fixWindowDays) || opts.fixWindowDays < 0) throw new Error('Invalid thresholds');
    const commits = history(rawHistory), model = rules(commits, opts), p = rawPr == null ? null : pr(rawPr);
    const found = p ? omissions(p.changed_files, model) : [];
    return {schema:'co-change-sentinel/v1', pr_id:p ? p.id : null, touched:p ? p.changed_files : [], omissions:found, rolled_yield_receipt:p ? {complete:found.length === 0, omitted_count:found.length} : null, calibration:calibration(commits,opts,model), escaped_demand:escapes(commits,opts)};
  }
  root.CoChangeSentinel = {analyze};
})(typeof globalThis === 'object' ? globalThis : this);
