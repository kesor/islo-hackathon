// Shared, dependency-free report engine; also embedded in the standalone page.
(function (root) {
  'use strict';
  const day = 86400000;
  function date(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(s) || !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0, 10) !== s) throw Error('Invalid date');
    return Date.parse(s);
  }
  function privateKeys(x) {
    if (!x || typeof x !== 'object') return;
    for (const [k, v] of Object.entries(x)) {
      if (/author|email|name/i.test(k)) throw Error('Personal identity key is not allowed');
      privateKeys(v);
    }
  }
  function report(commits, releases, asOf, threshold = 14) {
    privateKeys(commits); privateKeys(releases);
    if (!Array.isArray(commits) || !Array.isArray(releases)) throw Error('Expected commits and releases arrays');
    const end = date(asOf);
    if (!Number.isFinite(threshold) || threshold < 0) throw Error('Invalid threshold');
    const bySha = new Map();
    for (const c of commits) {
      if (!c || typeof c.sha !== 'string' || !c.sha || bySha.has(c.sha) || typeof c.subject !== 'string' || !Array.isArray(c.paths) || c.paths.some(p => typeof p !== 'string')) throw Error('Invalid or duplicate commit');
      date(c.date); if (c.trailers != null && (typeof c.trailers !== 'object' || Array.isArray(c.trailers))) throw Error('Invalid trailers');
      bySha.set(c.sha, c);
    }
    const tags = new Set();
    const rs = releases.map(r => {
      if (!r || typeof r.tag !== 'string' || !r.tag || tags.has(r.tag) || !Array.isArray(r.shas) || new Set(r.shas).size !== r.shas.length) throw Error('Invalid release');
      tags.add(r.tag); const time = date(r.date);
      for (const sha of r.shas) if (!bySha.has(sha)) throw Error('Unknown SHA');
      return { ...r, time };
    }).sort((a,b) => a.time - b.time || a.tag.localeCompare(b.tag));
    const first = sha => rs.find(r => r.time <= end && r.shas.includes(sha));
    const trailer = (c, key) => {
      const entries = Object.entries(c.trailers || {}); const found = entries.find(([k]) => k.toLowerCase().replace(/\?$/, '') === key.toLowerCase());
      return found ? found[1] : null;
    };
    const defects = [];
    for (const c of commits) {
      const fix = trailer(c, 'Fixes'), revert = trailer(c, 'Reverts');
      if (fix == null && revert == null) continue;
      const origin = revert ?? fix;
      if (typeof origin !== 'string' || !origin) throw Error('Invalid origin');
      const unknown = origin.toLowerCase() === 'unknown';
      if (!unknown && !bySha.has(origin)) throw Error('Unknown SHA');
      const start = unknown ? null : first(origin), fixed = first(c.sha);
      if (start && fixed && fixed.time < start.time) throw Error('Fix release precedes origin release');
      const finish = fixed ? fixed.time : end;
      const dwell = start ? (finish - start.time) / day : null;
      const exposures = start ? rs.filter(r => r.time <= end && r.time >= start.time && r.time < finish).map(r => r.tag) : [];
      defects.push({ fix_sha: c.sha, origin_sha: unknown ? null : origin, origin_release: start?.tag ?? null, fixed_release: fixed?.tag ?? null, dwell_days: dwell, exposures, over_threshold: dwell == null ? null : dwell > threshold });
    }
    defects.sort ( (a,b) => a.fix_sha.localeCompare(b.fix_sha));
    const visible = rs.filter(r => r.time <= end);
    const seen = new Set();
    const rows = visible.map((r,i) => {
      const added = r.shas.filter(s => !seen.has(s)); r.shas.forEach(s => seen.add(s));
      const value = added.filter(s => { const c = bySha.get(s); return !!trailer(c, 'Customer-Request') && trailer(c, 'Fixes') == null && trailer(c, 'Reverts') == null; });
      const live = defects.filter(d => d.exposures.includes(r.tag));
      const interval = ((visible[i+1]?.time ?? end) - r.time) / day;
      return {tag:r.tag, date:r.date, value_commits:value, live_defects:live.length, defect_days:live.length * interval};
    });
    const exposed = rows.filter(r => r.live_defects > 0);
    return { as_of:asOf, threshold_days:threshold, defects, releases:rows, summary:{ exposed_defect_days:rows.reduce((n,r) => n+r.defect_days,0), customer_linked_exposed_release_share:exposed.length ? exposed.filter(r => r.value_commits.length > 0).length / exposed.length : null, unreleased_defects:defects.filter(d => !d.origin_release).length, open_defects:defects.filter(d => !d.fixed_release).length } };
  }
  root.dwellReport = report;
})(typeof globalThis === 'object' ? globalThis : this);
