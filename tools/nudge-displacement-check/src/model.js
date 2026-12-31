/* Shared, dependency-free analysis. Identifiers are passed only to the hash function. */
(function (root) {
  'use strict';
  const H = 3600000;
  const date = (value, field, optional = false) => {
    if (optional && (value === null || value === undefined || value === '')) return null;
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(value) || !Number.isFinite(Date.parse(value))) throw Error(`Invalid ${field} timestamp`);
    return Date.parse(value);
  };
  function parse(text) {
    return text.split(/\r?\n/).filter(x => x.trim()).map((line, i) => {
      let p; try { p = JSON.parse(line); } catch { throw Error(`Invalid JSON on line ${i + 1}`); }
      if (!p || typeof p !== 'object' || !['string', 'number'].includes(typeof p.pr) || !String(p.pr) || typeof p.area !== 'string' || !p.area) throw Error(`Invalid PR or area on line ${i + 1}`);
      const request = date(p.review_requested_at, 'review_requested_at');
      const opened = date(p.opened_at, 'opened_at');
      const touch = date(p.first_human_touch_at, 'first_human_touch_at', true);
      const approved = date(p.approved_at, 'approved_at', true);
      const merged = date(p.merged_at, 'merged_at', true);
      if (opened > request || (touch !== null && touch < request) || (approved !== null && approved < request) || (merged !== null && merged < request)) throw Error(`Invalid timeline on line ${i + 1}`);
      if (!Array.isArray(p.labels) || !p.labels.every(x => typeof x === 'string') || !Array.isArray(p.nudges)) throw Error(`Invalid labels or nudges on line ${i + 1}`);
      const nudges = p.nudges.map(n => {
        if (!n || typeof n.marker !== 'string') throw Error(`Invalid nudge on line ${i + 1}`);
        const at = date(n.at, 'nudge');
        if (at < request || (touch !== null && at > touch)) throw Error(`Nudge outside first-touch queue on line ${i + 1}`);
        return { at, marker: n.marker };
      });
      const tags = [...p.labels, typeof p.branch === 'string' ? p.branch : ''].join(' ').toLowerCase();
      const cls = /(?:^|[^a-z])(bug|bugfix|fix|hotfix|defect|repair|failure[-_ ]demand)(?:$|[^a-z])/.test(tags) ? 'failure_demand' : /(?:^|[^a-z])(customer|customer[-_ ]linked|value|feature)(?:$|[^a-z])/.test(tags) ? 'customer_linked' : 'unclassified';
      return { pr: String(p.pr), area: p.area, request, touch, nudges, cls };
    });
  }
  async function analyze(text, options, hash) {
    const { windowHours, minNudges, marker, salt } = options;
    if (!(Number.isFinite(windowHours) && windowHours > 0) || !Number.isSafeInteger(minNudges) || minNudges < 1 || typeof salt !== 'string' || !salt) throw Error('A positive window, positive integer minimum, and nonempty salt are required');
    const prs = parse(text), seen = new Set();
    for (const p of prs) { const key = JSON.stringify([p.area, p.pr]); if (seen.has(key)) throw Error('Duplicate PR in an area'); seen.add(key); }
    const groups = new Map();
    for (const p of prs) {
      if (!groups.has(p.area)) groups.set(p.area, []);
      groups.get(p.area).push(p);
    }
    const areas = [];
    for (const [name, group] of groups) {
      let count = 0, saved = 0, displaced = 0;
      const classes = { customer_linked: 0, failure_demand: 0, unclassified: 0 };
      for (const p of group) for (const n of p.nudges) {
        if (marker !== undefined && n.marker !== marker) continue;
        count++;
        const end = n.at + windowHours * H;
        // A nudge with no touch in the window has no observable saving.
        const saving = p.touch !== null && p.touch <= end ? Math.max(0, (end - p.touch) / H) : 0;
        let added = 0;
        for (const c of group) {
          if (c === p || c.request > end || (c.touch !== null && c.touch <= n.at)) continue;
          // Queue time accumulated within the window is a displacement proxy.
          const delay = Math.max(0, (Math.min(c.touch ?? end, end) - Math.max(c.request, n.at)) / H);
          added += Math.min(delay, saving);
        }
        saved += saving; displaced += added; classes[p.cls] += saving - added;
      }
      const net = saved - displaced;
      areas.push({ area: await hash(salt, name), nudges: count, pr_count: group.length, nudged_wait_saved_h: saved, displaced_wait_added_h: displaced, net_relief_h: net, verdict: count < minNudges ? 'insufficient_n' : net > 1e-9 ? 'relief' : net < -1e-9 ? 'displacement' : 'neutral', by_class: classes });
    }
    areas.sort((a, b) => a.area.localeCompare(b.area));
    return { method: { window: '[nudge_at,nudge_at+window_hours]', window_hours: windowHours, min_nudges: minNudges, marker_filtered: marker !== undefined, note: 'Window-end baseline and control queue time are descriptive proxies, not causal estimates. Overlapping nudge windows are counted separately.' }, areas };
  }
  root.NudgeModel = { parse, analyze };
})(globalThis);
