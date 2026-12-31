(function (root) {
  'use strict';
  const defaults = Array.from({length: 11}, (_, i) => i * 5);
  function fail(path, message) { throw new Error(path + ': ' + message); }
  function object(value, path, keys) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) fail(path, 'expected object');
    for (const key of Object.keys(value)) if (!keys.includes(key)) fail(path + '.' + key, 'unexpected or person field');
  }
  function date(value, path) { if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value) || !Number.isFinite(Date.parse(value))) fail(path, 'expected ISO timestamp'); return Date.parse(value); }
  function calculate(snapshot, fractions = defaults, threshold = 2) {
    object(snapshot, '$', ['as_of', 'streams']);
    const asOf = date(snapshot.as_of, '$.as_of');
    if (!Array.isArray(snapshot.streams)) fail('$.streams', 'expected array');
    if (!Array.isArray(fractions) || !fractions.length || fractions.some((n, i) => !Number.isFinite(n) || n < 0 || n > 50 || (i && n <= fractions[i - 1]))) fail('fractions', 'expected increasing percentages from 0 to 50');
    if (!Number.isInteger(threshold) || threshold < 0) fail('threshold', 'expected nonnegative integer');
    const ids = new Set();
    const streams = snapshot.streams.map((s, i) => {
      const p = '$.streams[' + i + ']'; object(s, p, ['stream_id', 'opened_at', 'lines_changed', 'customer_ref', 'kit_complete', 'review_events']);
      if (typeof s.stream_id !== 'string' || !s.stream_id.trim()) fail(p + '.stream_id', 'expected nonempty string');
      if (ids.has(s.stream_id)) fail(p + '.stream_id', 'duplicate'); ids.add(s.stream_id);
      const opened = date(s.opened_at, p + '.opened_at'); if (opened > asOf) fail(p + '.opened_at', 'after as_of');
      if (!Number.isInteger(s.lines_changed) || s.lines_changed < 0) fail(p + '.lines_changed', 'expected nonnegative integer');
      if (s.customer_ref !== null && (typeof s.customer_ref !== 'string' || !s.customer_ref.trim())) fail(p + '.customer_ref', 'expected nonempty string or null');
      if (typeof s.kit_complete !== 'boolean') fail(p + '.kit_complete', 'expected boolean');
      if (!Array.isArray(s.review_events)) fail(p + '.review_events', 'expected array');
      let rounds = 0;
      s.review_events.forEach((e, j) => { const ep = p + '.review_events[' + j + ']'; object(e, ep, ['at', 'kind']); const t = date(e.at, ep + '.at'); if (t < opened || t > asOf) fail(ep + '.at', 'outside snapshot lifetime'); if (!['review_requested', 'changes_requested', 'approved'].includes(e.kind)) fail(ep + '.kind', 'unknown event'); if (e.kind === 'changes_requested') rounds++; });
      const linked = s.customer_ref !== null;
      return { id: s.stream_id, linked, rounds, protected: s.kit_complete && rounds > threshold, score: (linked ? 1 : 0) / (1 + s.lines_changed / 100 + rounds) };
    });
    const eligible = streams.filter(s => !s.protected).sort((a, b) => a.score - b.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const total = streams.length, linked = streams.filter(s => s.linked).length;
    const baseline = linked && total ? linked / total : null;
    const sweep = fractions.map(f => { const frozen = eligible.slice(0, Math.floor(total * f / 100)); const fl = frozen.filter(s => s.linked).length; return { freeze_fraction: f, frozen_count: frozen.length, frozen_sunk_rounds: frozen.reduce((n, s) => n + s.rounds, 0), frozen_customer_share: linked && frozen.length ? fl / frozen.length : null, active_customer_share: linked && total > frozen.length ? (linked - fl) / (total - frozen.length) : null }; });
    let knee = null;
    for (let i = 1; i < sweep.length; i++) { const a = sweep[i - 1], b = sweep[i]; if (baseline !== null && b.active_customer_share !== null && baseline - b.active_customer_share > 0.1 + 1e-12 && b.frozen_count > a.frozen_count && b.frozen_sunk_rounds - a.frozen_sunk_rounds > b.frozen_count - a.frozen_count) { knee = b.freeze_fraction; break; } }
    const notes = ['Sunk rounds count changes_requested events; remaining cost proxy is 1 + lines_changed/100 + sunk rounds.', 'Customer shares are proportions of frozen and active streams respectively; an empty group has no share.', 'Protected complete-kit streams above threshold: ' + (total - eligible.length) + '.'];
    if (!linked) notes.push('No customer references: customer shares and knee are unavailable.');
    if (sweep.some(s => s.frozen_count < Math.floor(total * s.freeze_fraction / 100))) notes.push('Protected exemptions limit at least one requested freeze count.');
    return {as_of: snapshot.as_of, streams_total: total, sweep, knee_fraction: knee, notes};
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {calculate, defaults};
  else root.FreezeCurve = {calculate, defaults};
})(typeof globalThis !== 'undefined' ? globalThis : this);
