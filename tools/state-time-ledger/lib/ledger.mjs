const NAMES = ['draft', 'awaiting_first_touch', 'awaiting_review', 'awaiting_author', 'approved_unmerged'];
const HIDDEN = new Set(['draft', 'approved_unmerged']);
const HOUR = 3600000;
function time(value, label) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value) || !Number.isFinite(Date.parse(value))) throw new Error(`Invalid timestamp: ${label}`);
  const ms = Date.parse(value);
  const datePart = value.slice(0, 10).split('-').map(Number);
  const days = new Date(Date.UTC(datePart[0], datePart[1], 0)).getUTCDate();
  if (datePart[1] < 1 || datePart[1] > 12 || datePart[2] < 1 || datePart[2] > days) throw new Error(`Invalid timestamp: ${label}`);
  return ms;
}
function linked(pr) {
  return (Array.isArray(pr.customer_ids) && pr.customer_ids.some(x => typeof x === 'string' && x.trim())) || (Array.isArray(pr.labels) && pr.labels.some(x => typeof x === 'string' && /^customer(?:[:/\-])\S+/i.test(x)));
}
// Intervals retain no identity or event actor data.
export function intervalsFor(pr) {
  if (!pr || typeof pr !== 'object' || !Array.isArray(pr.events)) throw new Error('Each PR needs an events array');
  const start = time(pr.created_at, 'created_at');
  if (pr.draft !== undefined && typeof pr.draft !== 'boolean') throw new Error('draft must be boolean');
  let state = pr.draft ? 'draft' : 'awaiting_first_touch', since = start, touched = false, terminal = null;
  const intervals = [];
  let previous = start;
  for (const event of pr.events) {
    if (!event || typeof event !== 'object') throw new Error('Invalid event');
    const at = time(event.at, 'event.at');
    if (at < previous || terminal) throw new Error('Events must be ordered and precede closure');
    previous = at;
    if (!['ready_for_review', 'convert_to_draft', 'review_requested', 'review', 'commit', 'merged', 'closed'].includes(event.type)) throw new Error(`Invalid event type: ${event.type}`);
    if (event.by_author !== undefined && typeof event.by_author !== 'boolean') throw new Error('by_author must be boolean');
    if (event.type === 'review' && (!['commented', 'changes_requested', 'approved'].includes(event.state) || typeof event.by_author !== 'boolean')) throw new Error('Invalid review');
    let next = state;
    if (event.type === 'ready_for_review' && state === 'draft') next = touched ? 'awaiting_review' : 'awaiting_first_touch';
    if (event.type === 'convert_to_draft') next = 'draft';
    if (event.type === 'review' && !event.by_author && state !== 'draft') {
      touched = true;
      next = event.state === 'approved' ? 'approved_unmerged' : event.state === 'changes_requested' ? 'awaiting_author' : 'awaiting_review';
    }
    if (event.type === 'commit' && (state === 'awaiting_author' || state === 'approved_unmerged')) next = 'awaiting_review';
    if (event.type === 'merged' || event.type === 'closed') { terminal = {type: event.type, at}; next = null; }
    if (next !== state) { intervals.push({state, start: since, end: at}); state = next; since = at; }
  }
  if (!terminal) intervals.push({state, start: since, end: null});
  return {intervals, terminal, created: start, customer_linked: !!linked(pr)};
}
export function ledger(input, options = {}) {
  const prs = Array.isArray(input) ? input : input?.prs;
  if (!Array.isArray(prs) || !prs.length) throw new Error('Input must contain a nonempty prs array');
  const records = prs.map(intervalsFor);
  const times = records.flatMap(r => [r.created, ...r.intervals.flatMap(i => i.end === null ? [i.start] : [i.start, i.end])]);
  const from = options.from ? time(options.from, 'from') : Math.min(...times);
  const to = options.to ? time(options.to, 'to') : Math.max(...times);
  if (to <= from) throw new Error('Window end must be after start');
  const duration = (to - from) / HOUR;
  const states = NAMES.map(name => ({name, lane: HIDDEN.has(name) ? 'hidden' : 'board', hours: 0, customer_linked_hours: 0, edge_hours: 0, arrivals: 0, completed_hours: 0}));
  const throughput = {merged: 0, customer_linked: 0, closed_unmerged: 0, open_at_end: 0};
  for (const r of records) {
    if (r.terminal && r.terminal.at >= from && r.terminal.at < to) {
      if (r.terminal.type === 'merged') { throughput.merged++; if (r.customer_linked) throughput.customer_linked++; }
      else throughput.closed_unmerged++;
    }
    if (r.created < to && (!r.terminal || r.terminal.at >= to)) throughput.open_at_end++;
    for (const i of r.intervals) {
      const end = i.end ?? Infinity;
      const hours = Math.max(0, Math.min(end, to) - Math.max(i.start, from)) / HOUR;
      if (!hours) continue;
      const s = states.find(x => x.name === i.state);
      s.hours += hours;
      if (r.customer_linked) s.customer_linked_hours += hours;
      if (i.start < from || end > to) s.edge_hours += hours;
      else { s.arrivals++; s.completed_hours += hours; }
    }
  }
  const total = states.reduce((a, s) => a + s.hours, 0);
  for (const s of states) {
    s.share_of_active = total ? s.hours / total : 0;
    s.avg_wip = s.hours / duration;
    s.arrivals_per_hour = s.arrivals / duration;
    s.mean_dwell_hours = s.arrivals ? s.completed_hours / s.arrivals : 0;
    s.littles_gap_hours = s.hours - s.arrivals_per_hour * s.mean_dwell_hours * duration;
    delete s.arrivals; delete s.completed_hours;
  }
  const board_hours = states.filter(s => s.lane === 'board').reduce((n,s) => n+s.hours,0);
  const hidden_wip_hours = total - board_hours;
  const hidden_linked = states.filter(s => s.lane === 'hidden').reduce((n,s) => n+s.customer_linked_hours,0);
  const largest_state = total ? states.reduce((a,b) => a.hours >= b.hours ? a : b).name : null;
  return {window: {from: new Date(from).toISOString(), to: new Date(to).toISOString(), hours: duration}, throughput, states, board_hours, hidden_wip_hours, hidden_share_of_active: total ? hidden_wip_hours / total : 0, hidden_customer_linked_share: hidden_wip_hours ? hidden_linked / hidden_wip_hours : 0, first_touch_hours_per_merge: throughput.merged ? states.find(s => s.name === 'awaiting_first_touch').hours / throughput.merged : null, largest_state, verdict: total ? `${largest_state.replaceAll('_', ' ')} holds the most PR-hours; ${Math.round(100 * hidden_wip_hours / total)}% of active hours are hidden from the review board.` : 'No active PR-hours in this window.'};
}
