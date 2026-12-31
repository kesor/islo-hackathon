/** Analyze a freeze using an inclusive observation window. */
export function analyze(input) {
  const time = (value, name, required = false) => {
    if (value == null && !required) return null;
    if (typeof value !== 'string' || !value.trim() || !Number.isFinite(Date.parse(value))) throw new Error(`Invalid or missing ${name}`);
    return Date.parse(value);
  };
  if (!input || typeof input !== 'object') throw new Error('Invalid or missing freeze.at');
  const start = time(input.freeze?.at, 'freeze.at', true);
  const end = time(input.until, 'until') ?? Infinity;
  if (end < start) throw new Error('until must not precede freeze.at');
  if (!Array.isArray(input.freeze?.keys) || !Array.isArray(input.streams)) throw new Error('freeze.keys and streams must be arrays');
  const keys = new Set(input.freeze.keys);
  if (keys.size !== input.freeze.keys.length || [...keys].some(k => typeof k !== 'string' || !k)) throw new Error('freeze.keys must contain unique nonempty strings');
  const seen = new Set();
  const inWindow = t => t != null && t >= start && t <= end;
  let starts = 0, approvals = 0;
  const streams = input.streams.map((s, i) => {
    if (!s || typeof s.key !== 'string' || !s.key || seen.has(s.key)) throw new Error(`Invalid or duplicate streams[${i}].key`);
    seen.add(s.key);
    const opened = time(s.opened_at, `streams[${i}].opened_at`);
    const closed = time(s.closed_at, `streams[${i}].closed_at`);
    if (s.events != null && !Array.isArray(s.events)) throw new Error(`Invalid streams[${i}].events`);
    const events = (s.events ?? []).map((e, j) => ({type: e.type, at: time(e.at, `streams[${i}].events[${j}].at`, true)}));
    const frozen = keys.has(s.key);
    if (!frozen && inWindow(opened)) starts++;
    approvals += events.filter(e => e.type === 'approval' && inWindow(e.at)).length;
    const thawed = frozen && events.some(e => (e.type === 'push' || e.type === 'reopen') && inWindow(e.at));
    let outcome = frozen ? 'held' : 'not_frozen';
    if (thawed) {
      outcome = 'pending';
      if (inWindow(closed)) {
        if (s.state === 'merged') outcome = 'value';
        else if (s.state === 'closed' || s.state === 'abandoned') outcome = 'wasted';
      }
    }
    return {key: s.key, frozen, thawed, outcome};
  });
  for (const key of keys) if (!seen.has(key)) throw new Error(`Missing frozen stream: ${key}`);
  const frozen = keys.size, thawed = streams.filter(s => s.thawed).length;
  const value = streams.filter(s => s.outcome === 'value').length;
  const wasted = streams.filter(s => s.outcome === 'wasted').length;
  const ratio = approvals ? starts / approvals : null;
  const flags = [];
  if (starts > approvals) flags.push('rope_breach');
  if (wasted) flags.push('wasted_thaws');
  return {constraint: input.constraint?.name ?? null, window: {at: input.freeze.at, until: input.until ?? null}, frozen, thawed, value, wasted, starts, approvals, ratio, flags, streams};
}

export function formatText(r) {
  return [`Constraint: ${r.constraint ?? 'unspecified'}`, `Frozen: ${r.frozen} | Thawed: ${r.thawed} | Value: ${r.value} | Wasted: ${r.wasted}`, `New starts: ${r.starts} | Approvals: ${r.approvals} | Rope ratio: ${r.ratio === null ? 'n/a' : r.ratio}`, `Flags: ${r.flags.join(', ') || 'none'}`, ...r.streams.map(s => `${s.key}: ${s.outcome}`)].join('\n');
}

// This module also supports the original direct CLI contract; imports stay browser-safe.
if (typeof process !== 'undefined' && process.argv[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  const {run} = await import('./cli.mjs');
  await run(process.argv.slice(2));
}
