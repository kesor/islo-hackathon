/* Pure analysis shared by Node and the offline page. */
(function (root) {
  'use strict';
  function time(value, label) {
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value) || !Number.isFinite(Date.parse(value))) throw new Error(`Invalid ${label}: ${value}`);
    return Date.parse(value);
  }
  function analyze(history, from, to, changelog = '') {
    if (!history || !Array.isArray(history.tags) || !Array.isArray(history.prs)) throw new Error('History must contain tags and prs arrays');
    const tags = history.tags.map(t => ({name: t.name, at: time(t.date, `date for tag ${t.name}`)}));
    if (tags.some(t => typeof t.name !== 'string' || !t.name) || new Set(tags.map(t => t.name)).size !== tags.length) throw new Error('Tag names must be unique nonempty strings');
    const start = tags.findIndex(t => t.name === from), end = tags.findIndex(t => t.name === to);
    if (start < 0) throw new Error(`Tag not found: ${from}`);
    if (end < 0) throw new Error(`Tag not found: ${to}`);
    if (end <= start) throw new Error('The to-tag must follow the from-tag');
    if (tags.some((t, i) => i && t.at <= tags[i - 1].at)) throw new Error('Tags must be in strictly increasing date order');
    const prs = history.prs.map(p => {
      if (typeof p.pr !== 'string' || !p.pr || typeof p.subject !== 'string' || !Array.isArray(p.trailers) || p.trailers.some(t => typeof t !== 'string')) throw new Error('Each PR needs pr, subject and trailers');
      const approved = time(p.approved_at, `approval for ${p.pr}`), merged = time(p.merged_at, `merge for ${p.pr}`);
      if (approved > merged) throw new Error(`Approval follows merge for ${p.pr}`);
      const failure = /\b(revert(?:ed|s)?|hot[ -]?fix(?:es)?|repair(?:s|ed)?)\b/i.test(p.subject);
      const refs = p.trailers.some(t => /^\s*refs\s*:\s*\S/i.test(t));
      const id = p.pr.match(/#?(\d+)/)?.[1];
      const linked = refs || (id && new RegExp(`(^|[^\\w])#${id}(?!\\d)`).test(changelog));
      return {id:p.pr, approved, merged, failure, linked: Boolean(linked)};
    });
    const releases = [];
    for (let i = start + 1; i <= end; i++) {
      const cut = tags[i].at, prev = tags[i - 1].at;
      const items = prs.filter(p => p.merged > prev && p.merged <= cut);
      const values = items.filter(p => !p.failure), linked = values.filter(p => p.linked), failures = items.filter(p => p.failure);
      const displaced = linked.filter(p => failures.some(f => f.merged > p.approved && f.merged <= cut));
      const ratio = linked.length ? displaced.length / linked.length : 0;
      releases.push({release:tags[i].name, value_items:values.length, linked_value_items:linked.length, failure_items:failures.length, displaced_value_items:displaced.length, displacement_ratio:ratio, displaced_customer_hours:displaced.reduce((n,p) => n + (cut-p.approved)/3600000, 0), verdict:ratio < .2 ? 'clear' : ratio < .5 ? 'watch' : 'rework-constrained', prs: {clear:values.filter(p => !displaced.includes(p)).map(p => p.id), displaced:displaced.map(p => p.id), failure:failures.map(p => p.id)}});
    }
    return releases;
  }
  root.RTD = {analyze};
})(globalThis);
