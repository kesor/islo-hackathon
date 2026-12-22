const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const EPOCH_MONDAY = Date.UTC(1970, 0, 5);
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DEFAULT_HOURS = 'Mon-Fri 09:00-18:00 UTC';
const REQUEST = new Set(['review_requested', 'ready_for_review']);
const ACTION = new Set(['commented', 'reviewed', 'approved', 'changes_requested']);
const TERMINAL = new Set(['merged', 'closed']);
const CUSTOMER = new Set(['customer', 'support', 'feature-request', 'customer-request']);
const FAILURE = new Set(['revert', 'hotfix', 'bug', 'regression', 'bug-fix', 'defect']);
const SESSION_GAP_HOURS = 0.5;
const MIN_SESSION_HOURS = 1 / 6;
const CLIFF_RHO = 0.9;
const FIT_MARGIN = 0.35;
const isoDate = ms => new Date(ms).toISOString().slice(0, 10);
const mean = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
const finite = number => Number.isFinite(number) ? number : null;
const normalizedLabel = label => String(typeof label === 'string' ? label : label?.name ?? '')
  .toLowerCase().trim().replace(/[ _]+/g, '-');

function timestamp(value, field) {
  if (value == null) return null;
  const ms = typeof value === 'string' && /^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/i.test(value) ? Date.parse(value) : NaN;
  if (!Number.isFinite(ms)) throw new Error(`Invalid timestamp in ${field}; use ISO 8601 with a timezone.`);
  return ms;
}

function dateOnly(value) {
  const ms = /^\d{4}-\d\d-\d\d$/.test(value) ? Date.parse(value) : NaN;
  if (!Number.isFinite(ms) || isoDate(ms) !== value) throw new Error('Use YYYY-MM-DD..YYYY-MM-DD for the window.');
  return ms;
}

function labelSet(labels) {
  if (labels == null) return new Set();
  if (!Array.isArray(labels)) throw new Error('Labels must be an array.');
  return new Set(labels.map(normalizedLabel));
}

function matchesLabel(labels, wanted) {
  return [...wanted].some(label => labels.has(label));
}

function prReferences(changelog) {
  return new Set([...changelog.matchAll(/(?:[#!]|\/(?:pull|merge_requests)\/)(\d+)\b/g)].map(match => Number(match[1])));
}

export function closingIssueReferences(body) {
  const reference = String.raw`(?:https?:\/\/[^\s,;()]+\/(?:issues|work_items)\/\d+|(?:[\w.-]+\/)*[\w.-]+#\d+|#\d+)`;
  const list = new RegExp(String.raw`\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s*:?\s+(${reference}(?:(?:\s*,\s*(?:and\s+)?|\s+and\s+)${reference})*)`, 'gi');
  const refs = [];
  for (const [, matches] of body.matchAll(list)) {
    for (const [raw] of matches.matchAll(new RegExp(reference, 'gi'))) {
      if (/^https?:/i.test(raw)) {
        try {
          const url = new URL(raw);
          const match = /^\/(.+?)(?:\/-)?\/(?:issues|work_items)\/(\d+)$/.exec(url.pathname);
          if (match) refs.push({ number: Number(match[2]), project: match[1].toLowerCase(), host: url.hostname });
        } catch {
          // Malformed links carry no issue metadata.
        }
      } else {
        const [project, number] = raw.split('#');
        refs.push({ number: Number(number), project: project.toLowerCase(), host: '' });
      }
    }
  }
  return refs;
}

function issueKey(number, project = '') {
  return `${String(project).toLowerCase()}#${number}`;
}

function classify(pr, issues, changelogRefs, customerRef) {
  const labels = labelSet(pr.labels);
  const title = typeof pr.title === 'string' ? pr.title : '';
  const body = typeof pr.body === 'string' ? pr.body : '';
  if (matchesLabel(labels, FAILURE) || /^(?:revert\b|hotfix\b|(?:fix|regression)(?:\([^)]*\))?!?:)/i.test(title)) return 'failure';
  if (matchesLabel(labels, CUSTOMER) || changelogRefs.has(pr.number) || customerRef?.test(`${title}\n${body}`)) return 'customer';
  const linked = new Map(issues);
  if (pr.linked_issues != null && !Array.isArray(pr.linked_issues)) throw new Error('Linked issues must be an array.');
  for (const issue of pr.linked_issues ?? []) {
    const labels = labelSet(issue?.labels);
    if (issue?.closes === true && matchesLabel(labels, CUSTOMER)) return 'customer';
    linked.set(issueKey(issue?.number, issue?.project), labels);
  }
  for (const { number, project } of closingIssueReferences(body)) {
    const matches = linked.get(issueKey(number, project));
    if (matches && matchesLabel(matches, CUSTOMER)) return 'customer';
  }
  return 'unclassified';
}

function actorHasher(cryptoProvider) {
  const salt = [...cryptoProvider.getRandomValues(new Uint8Array(32))].join(',');
  const encoder = new TextEncoder();
  const cache = new Map();
  return async (actor, isBot) => {
    if (isBot || typeof actor !== 'string' || !actor.trim() || /\[bot\]$|^(?:bot[:_-]|github-actions$|dependabot$|renovate$)/i.test(actor)) return null;
    if (!cache.has(actor)) {
      const digest = cryptoProvider.subtle.digest('SHA-256', encoder.encode(`${salt}:${actor}`));
      cache.set(actor, digest.then(bytes => [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('')));
    }
    return cache.get(actor);
  };
}

export async function loadTimelines(input, options = {}) {
  let source;
  try {
    source = typeof input === 'string' ? JSON.parse(input) : input;
  } catch {
    throw new Error('Timeline input must be valid JSON.');
  }
  const rows = Array.isArray(source) ? source : source?.pull_requests;
  if (!Array.isArray(rows)) throw new Error('Timeline input must contain an array of pull requests.');
  if (source.issues != null && !Array.isArray(source.issues)) throw new Error('Issues must be an array.');
  let customerRef;
  if (options.customerRefRegex) {
    try { customerRef = new RegExp(options.customerRefRegex, 'i'); }
    catch { throw new Error('Invalid customer reference regular expression.'); }
  }
  const cryptoProvider = options.crypto ?? globalThis.crypto;
  if (!cryptoProvider?.subtle) throw new Error('SHA-256 is unavailable in this environment. Open the page from disk or a secure origin.');
  const hashActor = actorHasher(cryptoProvider);
  const changelogRefs = prReferences(options.changelog ?? '');
  const issues = new Map((source.issues ?? []).map(issue => [issueKey(issue?.number, issue?.project), labelSet(issue?.labels)]));
  const numbers = new Set();
  return Promise.all(rows.map(async pr => {
    if (!Number.isSafeInteger(pr?.number) || pr.number < 1 || numbers.has(pr.number)) {
      throw new Error('Each pull request must have a unique positive integer number.');
    }
    numbers.add(pr.number);
    if (pr.events != null && !Array.isArray(pr.events)) throw new Error('Pull request events must be an array.');
    for (const count of [pr.additions ?? 0, pr.deletions ?? 0]) {
      if (!Number.isSafeInteger(count) || count < 0) throw new Error('Additions and deletions must be nonnegative integers.');
    }
    const lines = (pr.additions ?? 0) + (pr.deletions ?? 0);
    if (!Number.isSafeInteger(lines)) throw new Error('Total changed lines exceed the supported range.');
    const author = await hashActor(pr.author_hash ?? pr.author, false);
    const events = await Promise.all((pr.events ?? []).map(async event => {
      if (!event || typeof event.type !== 'string' || event.at == null) throw new Error('Events require a type and timestamp.');
      const type = event.type.toLowerCase();
      const at = timestamp(event.at, 'events');
      const bot = event.is_bot === true || /bot|^app$/i.test(event.actor_type ?? '');
      const actor = ACTION.has(type) ? await hashActor(event.actor_hash ?? event.actor, bot) : null;
      return { type, at, actor: actor && actor !== author ? actor : null };
    }));
    const created = timestamp(pr.created_at, 'created_at');
    const merged = timestamp(pr.merged_at, 'merged_at') ?? options.mergeTimes?.get(pr.number) ?? null;
    const closed = timestamp(pr.closed_at, 'closed_at');
    for (const [type, at] of [['merged', merged], ['closed', closed]]) {
      if (at != null) events.push({ type, at, actor: null });
    }
    return {
      number: pr.number,
      created,
      lines,
      demand: classify(pr, issues, changelogRefs, customerRef),
      events: events.sort((a, b) => a.at - b.at || eventOrder(a.type) - eventOrder(b.type)),
    };
  }));
}

function eventOrder(type) {
  if (type === 'reopened') return 0;
  if (REQUEST.has(type)) return 1;
  if (ACTION.has(type)) return 2;
  return 3;
}

export function parseGitLog(log) {
  const merges = new Map();
  for (const line of log.split(/\r?\n/)) {
    const [at, subject] = line.split('\t');
    if (!subject) continue;
    const match = subject.match(/^(?:Merge (?:pull|merge) request [#!](\d+)\b)|\([#!](\d+)\)$/i);
    if (!match) continue;
    const number = Number(match[1] ?? match[2]);
    if (!merges.has(number)) merges.set(number, timestamp(at, 'git log'));
  }
  return merges;
}

function clockTime(value) {
  const [hours, minutes = 0] = value.split(':').map(Number);
  if (hours > 24 || minutes >= 60 || (hours === 24 && minutes)) throw new Error('Invalid working hour.');
  return hours + minutes / 60;
}

export function workingCalendar(spec = DEFAULT_HOURS) {
  const match = /^(\S+)\s+(\d{1,2}(?::\d\d)?)-(\d{1,2}(?::\d\d)?)\s+UTC$/i.exec(spec.trim());
  if (!match) throw new Error('Use working hours such as "Mon-Fri 09:00-18:00 UTC".');
  const [, days, start, end] = match;
  const opens = clockTime(start);
  const closes = clockTime(end);
  if (opens >= closes) throw new Error('Working hours must end on the same day after opening.');
  const active = new Set();
  for (const range of days.toLowerCase().split(',')) {
    const parts = range.split('-');
    const indexes = parts.map(day => DAY_NAMES.findIndex(name => name.toLowerCase() === day));
    if (indexes.includes(-1) || indexes.length > 2) throw new Error('Working days must use Mon, Tue, Wed, Thu, Fri, Sat or Sun.');
    const [first, last = first] = indexes;
    for (let day = first; ; day = (day + 1) % 7) {
      active.add(day);
      if (day === last) break;
    }
  }
  const shiftHours = closes - opens;
  const hoursPerWeek = shiftHours * active.size;
  const offset = at => {
    const day = Math.floor((at - EPOCH_MONDAY) / DAY);
    const week = Math.floor(day / 7);
    const weekday = day - 7 * week;
    const completed = [...active].filter(index => index < weekday).length;
    const today = (at - (EPOCH_MONDAY + day * DAY)) / HOUR;
    const elapsed = active.has(weekday) ? Math.min(shiftHours, Math.max(0, today - opens)) : 0;
    return week * hoursPerWeek + completed * shiftHours + elapsed;
  };
  return {
    spec: spec.trim(), hoursPerWeek, shiftHours,
    between: (from, to) => Math.max(0, offset(to) - offset(from)),
    activeBucket(at) {
      const day = Math.floor((at - EPOCH_MONDAY) / DAY);
      if (!active.has((day % 7 + 7) % 7)) return null;
      const elapsed = (at - (EPOCH_MONDAY + day * DAY)) / HOUR - opens;
      if (elapsed < 0 || elapsed >= shiftHours) return null;
      const bucket = Math.floor(elapsed);
      return { key: `${day}:${bucket}`, hours: Math.min(1, shiftHours - bucket) };
    },
  };
}

function analysisWindow(timelines, spec) {
  if (spec != null) {
    const [first, last, extra] = spec.split('..');
    if (!last || extra !== undefined) throw new Error('Use YYYY-MM-DD..YYYY-MM-DD for the window.');
    const start = dateOnly(first);
    const end = dateOnly(last) + DAY;
    if (start >= end) throw new Error('Window end must be on or after its start.');
    return { start, end };
  }
  let earliest = Infinity;
  let latest = -Infinity;
  for (const pr of timelines) {
    if (pr.created != null) {
      earliest = Math.min(earliest, pr.created);
      latest = Math.max(latest, pr.created);
    }
    for (const { at } of pr.events) {
      earliest = Math.min(earliest, at);
      latest = Math.max(latest, at);
    }
  }
  if (!Number.isFinite(earliest)) throw new Error('No timeline dates are available. Supply an explicit window.');
  return { start: Math.floor(earliest / DAY) * DAY, end: (Math.floor(latest / DAY) + 1) * DAY };
}

function quantile(values, probability) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * probability;
  const lower = Math.floor(position);
  return sorted[lower] + (sorted[Math.ceil(position)] - sorted[lower]) * (position - lower);
}

function scv(values) {
  const average = mean(values);
  if (!average) return 0;
  return mean(values.map(value => ((value - average) / average) ** 2));
}

function reviewRounds(pr, window, calendar, availability) {
  const rounds = [];
  let current;
  let closed = false;
  let firstAction;
  let firstApproval;
  for (const event of pr.events) {
    if (event.at >= window.end) break;
    if (TERMINAL.has(event.type)) {
      if (current) current.end = event.at;
      current = undefined;
      closed = true;
    } else if (event.type === 'reopened') {
      closed = false;
    } else if (!closed && event.type === 'converted_to_draft') {
      if (current) current.end = event.at;
      current = undefined;
    } else if (!closed && REQUEST.has(event.type) && (!current || current.firstAction != null)) {
      if (current) current.end = event.at;
      current = { start: event.at, end: window.end, firstAction: null, sessions: new Map() };
      rounds.push(current);
    } else if (!closed && event.actor && ACTION.has(event.type)) {
      if (event.at >= window.start) {
        const bucket = calendar.activeBucket(event.at);
        if (bucket) {
          if (!availability.has(event.actor)) availability.set(event.actor, new Map());
          availability.get(event.actor).set(bucket.key, bucket.hours);
        }
      }
      if (!current) continue;
      current.firstAction ??= event.at;
      firstAction ??= event.at;
      if (event.type === 'approved') firstApproval ??= event.at;
      if (event.at < window.start) continue;
      const actorSessions = current.sessions.get(event.actor) ?? [];
      const last = actorSessions.at(-1);
      if (last && event.at - last.end <= SESSION_GAP_HOURS * HOUR) last.end = event.at;
      else actorSessions.push({ start: event.at, end: event.at });
      current.sessions.set(event.actor, actorSessions);
    }
  }
  for (const round of rounds) {
    round.service = [...round.sessions.values()].flat().reduce((total, session) =>
      total + Math.max(MIN_SESSION_HOURS, calendar.between(session.start, session.end)), 0);
    delete round.sessions;
  }
  const t2 = firstAction != null && firstApproval != null ? calendar.between(firstAction, firstApproval) : null;
  return { rounds, t2 };
}

function weekStart(at) {
  return EPOCH_MONDAY + Math.floor((at - EPOCH_MONDAY) / (7 * DAY)) * 7 * DAY;
}

export function customerQueueLedger(records, shiftHours) {
  let linked = 0;
  let customerHours = 0;
  let failureHours = 0;
  let unclassifiedHours = 0;
  for (const { demand, t1 } of records) {
    if (demand === 'customer') {
      linked++;
      customerHours += t1 ?? 0;
    } else if (demand === 'failure') failureHours += t1 ?? 0;
    else unclassifiedHours += t1 ?? 0;
  }
  return {
    customer_linked_prs: linked, customer_days_in_queue: customerHours / shiftHours,
    failure_demand_queue_hours: failureHours, unclassified_queue_hours: unclassifiedHours,
  };
}

export function estimateQueueParams(timelines, options = {}) {
  const calendar = workingCalendar(options.workingHours);
  const window = analysisWindow(timelines, options.window);
  const hours = calendar.between(window.start, window.end);
  if (!hours) throw new Error('The window contains no working hours.');
  const availability = new Map();
  const records = [];
  const starts = [];
  const service = [];
  const waits = [];
  const initialWaits = [];
  const t2s = [];
  const weekly = new Map();
  let repeatRounds = 0;
  let queueHours = 0;
  for (const pr of timelines) {
    const { rounds, t2 } = reviewRounds(pr, window, calendar, availability);
    for (const [index, round] of rounds.entries()) {
      queueHours += calendar.between(Math.max(window.start, round.start), round.firstAction ?? round.end);
      if (round.start < window.start) continue;
      starts.push(round.start);
      if (index > 0) repeatRounds++;
      const t1 = round.firstAction == null ? null : calendar.between(round.start, round.firstAction);
      if (t1 != null) waits.push(t1);
      if (round.service > 0) service.push({ hours: round.service, lines: pr.lines, demand: pr.demand });
      const week = weekStart(round.start);
      const row = weekly.get(week) ?? { week: isoDate(week), review_rounds: 0, starts: 0, customer_queue_hours: 0 };
      row.review_rounds++;
      if (index === 0) {
        row.starts++;
        records.push({ demand: pr.demand, t1 });
        if (t1 != null) initialWaits.push(t1);
        if (t2 != null) t2s.push(t2);
        if (pr.demand === 'customer') row.customer_queue_hours += t1 ?? 0;
      }
      weekly.set(week, row);
    }
  }
  starts.sort((a, b) => a - b);
  const gaps = starts.slice(1).map((start, index) => calendar.between(starts[index], start));
  const capacityHours = [...availability.values()].flatMap(buckets => [...buckets.values()]).reduce((sum, hours) => sum + hours, 0);
  const weeks = hours / calendar.hoursPerWeek;
  const observedWeekly = [];
  for (let week = weekStart(window.start); week < window.end; week += 7 * DAY) {
    observedWeekly.push(weekly.get(week) ?? { week: isoDate(week), review_rounds: 0, starts: 0, customer_queue_hours: 0 });
  }
  return {
    window: { start: isoDate(window.start), end: isoDate(window.end - DAY), working_hours: hours, calendar: calendar.spec },
    hoursPerWeek: calendar.hoursPerWeek, weeks, cEffective: capacityHours / hours,
    lambda: starts.length / hours, ca2: scv(gaps), cs2: scv(service.map(sample => sample.hours)),
    meanService: mean(service.map(sample => sample.hours)), shiftHours: calendar.shiftHours,
    initialStarts: records.length, roundStarts: starts.length, repeatRounds, service,
    observedT1: quantile(initialWaits, 0.5), observedT1p85: quantile(initialWaits, 0.85),
    observedT2: quantile(t2s, 0.5), observedRoundMean: mean(waits), observedWip: queueHours / hours,
    customer: customerQueueLedger(records, calendar.shiftHours), weekly: observedWeekly,
  };
}

// Erlang B recursion avoids factorial overflow. Adjacent server counts interpolate a measured fractional pool.
function integerErlangC(servers, rho) {
  let blocking = 1;
  const load = servers * rho;
  for (let server = 1; server <= servers; server++) blocking = load * blocking / (server + load * blocking);
  return blocking / (1 - rho + rho * blocking);
}

export function erlangC(capacity, rho) {
  if (!Number.isFinite(capacity) || capacity <= 0 || !Number.isFinite(rho) || rho < 0) return NaN;
  if (rho >= 1) return 1;
  const lower = Math.max(1, Math.floor(capacity));
  const fraction = Math.max(0, capacity - lower);
  const probability = integerErlangC(lower, rho);
  if (!fraction) return probability;
  return probability + fraction * (integerErlangC(lower + 1, rho) - probability);
}

export function allenCunneenWq(capacity, rho, meanService, ca2 = 1, cs2 = 1) {
  if (!capacity || !meanService) return NaN;
  if (rho >= 1) return Infinity;
  return erlangC(capacity, rho) * meanService / (capacity * (1 - rho)) * (ca2 + cs2) / 2;
}

export function solveLambdaMax(capacity, meanService, ca2, cs2, sloHours) {
  if (!(capacity > 0 && meanService > 0 && sloHours >= 0)) return null;
  let low = 0;
  let high = 1;
  for (let step = 0; step < 52; step++) {
    const middle = (low + high) / 2;
    if (allenCunneenWq(capacity, middle, meanService, ca2, cs2) <= sloHours) low = middle;
    else high = middle;
  }
  return low * capacity / meanService;
}

function sensitivity(capacity, rho, meanService, ca2, cs2) {
  if (rho >= 1) return Infinity;
  const step = Math.min(1e-5, (1 - rho) / 4);
  const from = Math.max(0, rho - step);
  return (allenCunneenWq(capacity, rho + step, meanService, ca2, cs2)
    - allenCunneenWq(capacity, from, meanService, ca2, cs2)) / (rho + step - from);
}

function evaluate(capacity, lambda, meanService, ca2, cs2) {
  const rho = capacity > 0 && meanService > 0 ? lambda * meanService / capacity : NaN;
  return { rho, wait: allenCunneenWq(capacity, rho, meanService, ca2, cs2), slope: sensitivity(capacity, rho, meanService, ca2, cs2) };
}

export function verdict({ rho, slope, meanService, predicted, observed }) {
  const ratio = predicted > 0 && Number.isFinite(predicted) && observed != null ? observed / predicted : null;
  const structural = Number.isFinite(rho) ? rho >= CLIFF_RHO ? 'on-cliff' : slope > 3 * meanService ? 'at-knee' : 'below-knee' : null;
  if (rho >= 1) return { status: 'on-cliff', structural, ratio, explanation: 'Estimated demand meets or exceeds effective review capacity. The model has no finite steady-state wait.' };
  if (!structural || observed == null) return { status: 'insufficient-data', structural, ratio, explanation: 'A fit verdict needs observed first review actions, service, and active review capacity in the window.' };
  if ((ratio != null && Math.abs(ratio - 1) > FIT_MARGIN + 1e-10) || (predicted === 0 && observed > 0)) {
    const explanation = observed > predicted
      ? 'Observed first-review wait exceeds the model. Check for hidden review requests, direct-message routing, or time when measured capacity is unavailable.'
      : 'Observed first-review wait is lower than the model. Check calendar coverage, batchy arrivals, and how activity estimates service time.';
    return { status: 'model-misfit', structural, ratio, explanation };
  }
  const explanations = {
    'below-knee': 'The wait curve rises by at most three mean service times per unit increase in utilization.',
    'at-knee': 'The wait curve rises by more than three mean service times per unit increase in utilization.',
    'on-cliff': 'Estimated utilization is at least 90%. Small demand or capacity changes have a large effect on queue wait.',
  };
  return { status: structural, structural, ratio, explanation: explanations[structural] };
}

function scenarioOptions(options) {
  const { largePrLines = 240, rereviewReduction = 0.5, addedCapacity = 1 } = options;
  if (!Number.isSafeInteger(largePrLines) || largePrLines < 1) throw new Error('Large PR lines must be a positive integer.');
  if (!Number.isFinite(rereviewReduction) || rereviewReduction < 0 || rereviewReduction > 1) throw new Error('Re-review reduction must be between 0% and 100%.');
  if (!Number.isFinite(addedCapacity) || addedCapacity < 0 || addedCapacity > 100) throw new Error('Added capacity must be between 0 and 100.');
  return { largePrLines, rereviewReduction, addedCapacity };
}

function splitMixture(service, threshold) {
  let weight = 0;
  let total = 0;
  let squares = 0;
  let affected = 0;
  for (const sample of service) {
    const pieces = Math.max(1, Math.ceil(sample.lines / threshold));
    const hours = pieces === 1 ? sample.hours : Math.max(MIN_SESSION_HOURS, sample.hours / pieces);
    weight += pieces;
    total += pieces * hours;
    squares += pieces * hours ** 2;
    if (pieces > 1) affected++;
  }
  const average = weight ? total / weight : null;
  return { average, cs2: average ? Math.max(0, squares / weight / average ** 2 - 1) : 0, multiplier: service.length ? weight / service.length : 1, affected };
}

export function applyLevers(scenario, options = {}) {
  const { largePrLines, rereviewReduction, addedCapacity } = scenarioOptions(options);
  const { cEffective, lambda, meanService, ca2, cs2, service, repeatFraction, customerDays } = scenario;
  const baseline = evaluate(cEffective, lambda, meanService, ca2, cs2);
  const split = splitMixture(service, largePrLines);
  const changes = [
    { name: 'Split large PRs', c: cEffective, rate: lambda * split.multiplier, s: split.average, variability: split.cs2, affected_round_samples: split.affected },
    { name: 'Cut re-reviews', c: cEffective, rate: lambda * (1 - repeatFraction * rereviewReduction), s: meanService, variability: cs2 },
    { name: 'Add capacity', c: cEffective + addedCapacity, rate: lambda, s: meanService, variability: cs2 },
  ];
  return changes.map(({ name, c, rate, s, variability, affected_round_samples }) => {
    const { rho, wait, slope } = evaluate(c, rate, s, ca2, variability);
    const delta = finite(baseline.wait - wait);
    return {
      name, rho: finite(rho), predicted_wq_hours: finite(wait), wait_state: waitState(wait), delta_hours: delta,
      sensitivity_hours_per_rho: finite(slope), c_effective: c, lambda_per_hour: rate,
      mean_service_hours: s, cs2: variability,
      ...(affected_round_samples === undefined ? {} : { affected_round_samples }),
      customer_days_saved: delta == null ? null : baseline.wait > 0 ? delta / baseline.wait * customerDays : 0,
    };
  });
}

function waitState(wait) {
  return Number.isFinite(wait) ? 'finite' : wait === Infinity ? 'unstable' : 'unavailable';
}

export function projectLevers(report, options = {}) {
  const levers = applyLevers(report.scenario, options);
  const best = levers.filter(lever => lever.customer_days_saved > 0)
    .sort((a, b) => b.customer_days_saved - a.customer_days_saved)[0];
  return {
    levers,
    customer: {
      ...report.customer, best_lever: best?.name ?? null,
      customer_days_saved_by_best_lever: best?.customer_days_saved ?? (levers.some(lever => lever.customer_days_saved != null) ? 0 : null),
    },
  };
}

export function makeReport(timelines, options = {}) {
  const controls = scenarioOptions(options);
  const sloHours = options.sloHours ?? 4;
  if (!Number.isFinite(sloHours) || sloHours <= 0) throw new Error('SLO hours must be positive.');
  const params = estimateQueueParams(timelines, options);
  const { cEffective, lambda, meanService, ca2, cs2, observedT1, observedWip, hoursPerWeek } = params;
  const { rho, wait, slope } = evaluate(cEffective, lambda, meanService, ca2, cs2);
  const fit = verdict({ rho, slope, meanService, predicted: wait, observed: observedT1 });
  const maxRate = solveLambdaMax(cEffective, meanService, ca2, cs2, sloHours);
  const actualStarts = params.initialStarts / params.weeks;
  const startFraction = params.roundStarts ? params.initialStarts / params.roundStarts : 0;
  const maxStarts = maxRate == null ? null : maxRate * hoursPerWeek * startFraction;
  const predictedWip = finite(lambda * wait);
  const scenario = {
    cEffective, lambda, meanService, ca2, cs2,
    service: params.service.map(({ hours, lines }) => ({ hours, lines })),
    repeatFraction: params.roundStarts ? params.repeatRounds / params.roundStarts : 0,
    customerDays: params.customer.customer_days_in_queue,
  };
  const curve = Array.from({ length: 100 }, (_, index) => {
    const utilization = index / 100;
    return {
      rho: utilization, wq_hours: finite(allenCunneenWq(cEffective, utilization, meanService, ca2, cs2)),
      above_knee: meanService > 0 && sensitivity(cEffective, utilization, meanService, ca2, cs2) > 3 * meanService,
    };
  });
  const report = {
    window: params.window,
    pool: {
      c_effective: cEffective, lambda_per_hour: lambda, mean_service_hours: meanService, ca2, cs2, rho: finite(rho),
      review_rounds: params.roundStarts, initial_starts: params.initialStarts, rereview_rounds: params.repeatRounds, service_samples: params.service.length,
    },
    wait: {
      predicted_wq_hours: finite(wait), state: waitState(wait), observed_t1_median_hours: observedT1,
      observed_t1_p85_hours: params.observedT1p85, observed_t2_median_hours: params.observedT2,
      fit_ratio: fit.ratio, sensitivity_hours_per_rho: finite(slope),
      littles_law_wip_check: {
        predicted_L: predictedWip, observed_open_review_wip: observedWip,
        observed_round_wait_mean_hours: params.observedRoundMean,
        empirical_lambda_times_mean_wait: finite(params.observedRoundMean == null ? NaN : lambda * params.observedRoundMean),
        ratio_observed_to_predicted: predictedWip > 0 ? observedWip / predictedWip : null,
      },
    },
    verdict: fit.status, utilization_verdict: fit.structural, verdict_explanation: fit.explanation,
    rope: {
      slo_hours: sloHours, lambda_max_per_week: maxRate == null ? null : maxRate * hoursPerWeek,
      actual_per_week: lambda * hoursPerWeek, sustainable_starts_per_week: maxStarts,
      actual_starts_per_week: actualStarts, excess_starts_per_week: maxStarts == null ? null : Math.max(0, actualStarts - maxStarts),
    },
    customer: params.customer, curve, weekly: params.weekly, scenario, controls,
  };
  return { ...report, ...projectLevers(report, controls) };
}

export async function analyze(input, options = {}) {
  return makeReport(await loadTimelines(input, options), options);
}
