/* Flow Pulse Meter — core engine (zero dependencies, pure, deterministic).
 *
 * Measures queue wait (U1), throughput/WIP by Little's Law (E2, E3) and
 * failure demand in review (E15 -> U13) from pull request event JSON.
 * Metrics belong to pull requests, queues and stages — never to people.
 * Person fields (names, logins, emails, avatars) are dropped at parse time.
 *
 * This file is also embedded verbatim in index.html (minus the `export`
 * keywords) by build.mjs so the CLI, tests and browser UI share one engine.
 * Do not use Node APIs or browser APIs here.
 */

export const SCHEMA = 'flow-pulse-meter/v1';
export const TOOL = 'flow-pulse-meter';
export const CRT_NODES = Object.freeze(['U1', 'E2', 'E15']);

/* Bottleneck tie-break priority: the constraint's own queue wins ties. */
export const STAGE_PRIORITY = Object.freeze(['queue_wait', 'review_cycle', 'merge_gate', 'draft']);
export const STAGE_DISPLAY = Object.freeze(['draft', 'queue_wait', 'review_cycle', 'merge_gate']);
export const STAGE_LABELS = Object.freeze({
  draft: 'draft',
  queue_wait: 'queue_wait',
  review_cycle: 'review_cycle',
  merge_gate: 'merge_gate',
});

export const DEFAULT_OPTIONS = Object.freeze({
  targetLeadDays: 3,
  staleHours: 24,
});

const WEEK_MS = 7 * 24 * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;

export class InputError extends Error {
  constructor(message) {
    super(message);
    this.name = 'InputError';
  }
}

/* Keys that identify a person. Values behind them are never copied into the
 * normalised dataset, the report or any renderer — only counted. */
const PERSON_KEYS = new Set([
  'author', 'authors', 'author_login', 'authorlogin', 'author_name', 'authorname',
  'reviewer', 'reviewers', 'reviewer_login', 'reviewerlogin', 'reviewer_name',
  'user', 'users', 'user_name', 'username', 'login', 'logins',
  'email', 'emails', 'email_address', 'avatar', 'avatar_url', 'avatarurl',
  'assignee', 'assignees', 'actor', 'actors', 'committer', 'committers',
  'merged_by', 'mergedby', 'created_by', 'updated_by', 'uploader',
  'requested_reviewers', 'requestedreviewers', 'owner', 'owners',
]);

const EVENT_TYPES = {
  review_requested: 'review_requested',
  review_request: 'review_requested',
  review_requested_event: 'review_requested',
  review_submitted: 'review_submitted',
  review: 'review_submitted',
  reviewed: 'review_submitted',
  pull_request_review: 'review_submitted',
  commented: 'commented',
  comment: 'commented',
  issue_comment: 'commented',
  ready_for_review: 'ready_for_review',
  ready: 'ready_for_review',
  pull_request_ready_for_review: 'ready_for_review',
  merged: 'merged',
  merge: 'merged',
  closed: 'closed',
  close: 'closed',
};

/* ------------------------------------------------------------------ helpers */

export function round1(value) {
  if (value == null || !Number.isFinite(value)) return null;
  const r = Math.round((value + Number.EPSILON) * 10) / 10;
  return Object.is(r, -0) ? 0 : r;
}

export function round2(value) {
  if (value == null || !Number.isFinite(value)) return null;
  const r = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(r, -0) ? 0 : r;
}

export function percentile(values, p) {
  if (!Array.isArray(values) || values.length === 0) return null;
  const sorted = values
    .filter((v) => typeof v === 'number' && Number.isFinite(v))
    .sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const q = Math.min(1, Math.max(0, Number.isFinite(p) ? p : 0));
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * q;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function mean(values) {
  const list = values.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (list.length === 0) return null;
  let total = 0;
  for (const v of list) total += v;
  return total / list.length;
}

export function fmtNum(value, digits = 1) {
  if (value == null || !Number.isFinite(value)) return '—';
  if (digits === 0) return String(Math.round(value));
  return value.toFixed(digits);
}

export function fmtHours(value) {
  if (value == null || !Number.isFinite(value)) return '—';
  return `${value.toFixed(1)}h`;
}

export function fmtPct(value) {
  if (value == null || !Number.isFinite(value)) return '—';
  return `${value.toFixed(1)}%`;
}

export function fmtSigned(value, digits = 1, suffix = '') {
  if (value == null || !Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${Math.abs(value).toFixed(digits)}${suffix}`;
}

export function truncTitle(title, max = 52) {
  const t = String(title == null ? '(untitled)' : title).replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return `${t.slice(0, Math.max(1, max - 1))}…`;
}

export function iso(ms) {
  return new Date(ms).toISOString();
}

function cleanTextLabel(value, max = 120) {
  const s = String(value == null ? '' : value)
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, ' ')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
  return s;
}

function cleanLabel(value, max = 40) {
  const s = String(value == null ? '' : value)
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, ' ')
    .replace(/[^\w .:/-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
  return s || 'unassigned';
}

/* --------------------------------------------------------------- timestamps */

export function parseTimestamp(value, context = 'timestamp') {
  if (value == null || value === '') return null;
  let ms;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new InputError(`Invalid ${context}: ${String(value)}`);
    ms = value > 1e11 ? value : value * 1000;
  } else if (typeof value === 'string') {
    let s = value.trim();
    if (!s) return null;
    if (/^\d+$/.test(s)) {
      const n = Number(s);
      ms = n > 1e11 ? n : n * 1000;
    } else {
      if (/^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?$/.test(s)) {
        s = s.replace(' ', 'T');
        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) s += 'T00:00:00';
        s += 'Z';
      }
      ms = Date.parse(s);
    }
  } else if (value instanceof Date) {
    ms = value.getTime();
  } else {
    throw new InputError(`Invalid ${context}: ${JSON.stringify(value)}`);
  }
  if (!Number.isFinite(ms)) throw new InputError(`Invalid ${context}: ${JSON.stringify(value)}`);
  return ms;
}

function optTimestamp(value, context) {
  if (value == null || value === '') return null;
  return parseTimestamp(value, context);
}

/* -------------------------------------------------------------- normalising */

function countPersonFields(value) {
  let count = 0;
  if (Array.isArray(value)) {
    for (const item of value) count += countPersonFields(item);
    return count;
  }
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (PERSON_KEYS.has(key.toLowerCase())) count += 1;
      count += countPersonFields(value[key]);
    }
  }
  return count;
}

function coerceList(raw) {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') {
    if (Array.isArray(raw.pull_requests)) return raw.pull_requests;
    if (Array.isArray(raw.pullRequests)) return raw.pullRequests;
    if (Array.isArray(raw.prs)) return raw.prs;
    if (Array.isArray(raw.items)) return raw.items;
  }
  throw new InputError(
    'Expected a JSON array of pull requests or an object with a "pull_requests" (alias "prs") array.',
  );
}

function normaliseReviewState(rawState) {
  const s = String(rawState == null ? '' : rawState)
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  if (s === 'approved' || s === 'approve') return 'approved';
  if (s === 'changes_requested' || s === 'requested_changes' || s === 'request_changes' || s === 'changesrequested') {
    return 'changes_requested';
  }
  if (s === 'commented' || s === 'comment' || s === 'reviewed' || s === 'pending') return 'commented';
  if (s === 'dismissed' || s === 'dismiss') return 'dismissed';
  return s || 'commented';
}

function normaliseEventType(rawType) {
  const s = String(rawType == null ? '' : rawType)
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  return EVENT_TYPES[s] || 'other';
}

function normaliseQueueValue(value) {
  if (typeof value !== 'string') return null;
  const cleaned = cleanLabel(value);
  return cleaned === 'unassigned' ? null : cleaned;
}

function normaliseEvents(raw, number, warnings) {
  const list = raw.events ?? raw.timeline ?? raw.activities ?? [];
  if (!Array.isArray(list)) {
    throw new InputError(`PR #${number}: "events" must be an array.`);
  }
  const out = [];
  list.forEach((ev, index) => {
    if (!ev || typeof ev !== 'object' || Array.isArray(ev)) {
      warnings.push(`PR #${number}: skipped event at index ${index} (not an object).`);
      return;
    }
    if (ev.by_author === true || ev.from_author === true || ev.is_author === true) return;
    const type = normaliseEventType(ev.type ?? ev.event ?? ev.kind ?? ev.name);
    if (type === 'other') return;
    const atRaw = ev.at ?? ev.created_at ?? ev.timestamp ?? ev.submitted_at ?? ev.time ?? ev.date;
    if (atRaw == null || atRaw === '') {
      warnings.push(`PR #${number}: skipped ${type} event without a timestamp.`);
      return;
    }
    const atMs = parseTimestamp(atRaw, `PR #${number} ${type} event timestamp`);
    const event = { type, at: iso(atMs), _ms: atMs, _i: index };
    if (type === 'review_submitted') {
      const reviewState = normaliseReviewState(
        ev.state ?? ev.review_state ?? ev.reviewState ?? (ev.review && ev.review.state),
      );
      event.state = reviewState;
    }
    if (type === 'review_requested') {
      const q = normaliseQueueValue(ev.queue ?? ev.team ?? ev.queue_name ?? ev.queueName);
      if (q) event.queue = q;
    }
    out.push(event);
  });
  out.sort((a, b) => (a._ms - b._ms) || (a._i - b._i));
  return out.map(({ type, at, state, queue }) => {
    const clean = { type, at };
    if (state !== undefined) clean.state = state;
    if (queue !== undefined) clean.queue = queue;
    return clean;
  });
}

function deriveQueue(raw, events) {
  const direct = normaliseQueueValue(raw.queue ?? raw.team ?? raw.queue_name ?? raw.queueName);
  if (direct) return direct;
  const requested = events.find((e) => e.type === 'review_requested' && e.queue);
  if (requested) return requested.queue;
  const labels = Array.isArray(raw.labels)
    ? raw.labels.map((l) => (typeof l === 'string' ? l : l && l.name))
    : [];
  for (const label of labels) {
    if (typeof label !== 'string') continue;
    const m = /^(?:queue|team|squad|stream)[:/]\s*(.+)$/i.exec(label.trim());
    if (m) {
      const q = normaliseQueueValue(m[1]);
      if (q) return q;
    }
  }
  return 'unassigned';
}

function numOrNull(value) {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function normalizePr(raw, index, warnings) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new InputError(`Pull request at index ${index} is not an object.`);
  }
  const numberRaw = raw.number ?? raw.pr_number ?? raw.prNumber ?? raw.id;
  let number = numberRaw == null || numberRaw === '' ? index + 1 : Number(numberRaw);
  if (!Number.isFinite(number)) number = index + 1;
  number = Math.trunc(number);
  const ctx = `PR #${number}`;

  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : '(untitled)';
  const rawState = String(raw.state ?? raw.status ?? '').trim().toLowerCase();
  const draft = raw.draft === true || raw.is_draft === true || raw.isDraft === true || rawState === 'draft';

  const events = normaliseEvents(raw, number, warnings);

  const createdRaw = raw.created_at ?? raw.createdAt ?? raw.opened_at ?? raw.openedAt ?? raw.created;
  const readyRaw = raw.ready_for_review_at ?? raw.ready_at ?? raw.readyForReviewAt ?? raw.readyForReview;
  const mergedRaw = raw.merged_at ?? raw.mergedAt ?? (typeof raw.merged === 'boolean' ? null : raw.merged);
  const closedRaw = raw.closed_at ?? raw.closedAt ?? (typeof raw.closed === 'boolean' ? null : raw.closed);

  let createdMs = optTimestamp(createdRaw, `${ctx} created_at`);
  let readyMs = optTimestamp(readyRaw, `${ctx} ready_for_review_at`);
  let mergedMs = optTimestamp(mergedRaw, `${ctx} merged_at`);
  let closedMs = optTimestamp(closedRaw, `${ctx} closed_at`);

  if (mergedMs == null) {
    const ev = events.find((e) => e.type === 'merged');
    if (ev) mergedMs = parseTimestamp(ev.at, `${ctx} merged event`);
  }
  if (closedMs == null) {
    const ev = events.find((e) => e.type === 'closed');
    if (ev) closedMs = parseTimestamp(ev.at, `${ctx} closed event`);
  }
  if (readyMs == null) {
    const ev = events.find((e) => e.type === 'ready_for_review');
    if (ev) readyMs = parseTimestamp(ev.at, `${ctx} ready_for_review event`);
  }

  if (createdMs == null) {
    const candidates = [readyMs, mergedMs, closedMs, ...events.map((e) => parseTimestamp(e.at))]
      .filter((v) => v != null);
    if (candidates.length === 0) {
      throw new InputError(
        `${ctx}: no created_at or event timestamps — cannot place this pull request on the flow timeline.`,
      );
    }
    createdMs = Math.min(...candidates);
    warnings.push(`${ctx}: missing created_at; using earliest known timestamp ${iso(createdMs)}.`);
  }

  let state;
  if (mergedMs != null) {
    state = 'merged';
  } else if (rawState === 'merged') {
    warnings.push(`${ctx}: state "merged" without merged_at; treated as closed-unmerged.`);
    state = 'closed';
  } else if (rawState === 'closed' || rawState === 'declined' || rawState === 'cancelled' || rawState === 'canceled') {
    state = 'closed';
  } else {
    state = 'open';
  }

  if (state === 'closed' && closedMs == null) {
    const eventTimes = events.map((e) => parseTimestamp(e.at));
    closedMs = eventTimes.length ? Math.max(...eventTimes, createdMs) : createdMs;
    warnings.push(`${ctx}: closed without closed_at; using last known timestamp ${iso(closedMs)}.`);
  }
  if (mergedMs != null && mergedMs < createdMs) {
    throw new InputError(`${ctx}: merged_at precedes created_at — the timeline is impossible.`);
  }
  if (closedMs != null && closedMs < createdMs) {
    warnings.push(`${ctx}: closed_at precedes created_at; clamped to created_at.`);
    closedMs = createdMs;
  }

  if (readyMs == null && !draft) readyMs = createdMs;
  if (readyMs != null && readyMs < createdMs) {
    warnings.push(`${ctx}: ready_for_review_at precedes created_at; clamped to created_at.`);
    readyMs = createdMs;
  }
  if (readyMs == null && mergedMs != null) {
    warnings.push(`${ctx}: merged without a ready-for-review marker; flow starts at created_at.`);
    readyMs = createdMs;
  }
  const endForCheck = mergedMs ?? (state === 'closed' ? closedMs : null);
  if (readyMs != null && endForCheck != null && readyMs > endForCheck) {
    warnings.push(
      `${ctx}: ready_for_review_at is after ${state === 'merged' ? 'merged_at' : 'closed_at'}; flow starts at created_at.`,
    );
    readyMs = createdMs;
  }

  return {
    number,
    title,
    state,
    draft,
    queue: deriveQueue(raw, events),
    created_at: iso(createdMs),
    ready_at: readyMs == null ? null : iso(readyMs),
    merged_at: mergedMs == null ? null : iso(mergedMs),
    closed_at: closedMs == null ? null : iso(closedMs),
    additions: numOrNull(raw.additions ?? raw.additions_count ?? raw.additionsCount),
    deletions: numOrNull(raw.deletions ?? raw.deletions_count ?? raw.deletionsCount),
    changed_files: numOrNull(raw.changed_files ?? raw.changedFiles ?? raw.files_changed),
    events,
  };
}

export function normalizeDataset(raw) {
  const list = coerceList(raw);
  if (list.length === 0) {
    throw new InputError('Dataset contains no pull requests — nothing to measure.');
  }
  const warnings = [];
  const droppedPersonFields = countPersonFields(raw);
  const prs = list.map((item, index) => normalizePr(item, index, warnings));

  const seen = new Map();
  for (const pr of prs) {
    if (seen.has(pr.number)) {
      warnings.push(`PR #${pr.number}: duplicate number in input — both entries are analysed.`);
    }
    seen.set(pr.number, (seen.get(pr.number) || 0) + 1);
  }

  let minCreatedMs = Infinity;
  let maxTimestampMs = -Infinity;
  const bump = (ms) => {
    if (ms == null || !Number.isFinite(ms)) return;
    if (ms < minCreatedMs) minCreatedMs = ms;
    if (ms > maxTimestampMs) maxTimestampMs = ms;
  };
  for (const pr of prs) {
    bump(parseTimestamp(pr.created_at));
    bump(pr.ready_at ? parseTimestamp(pr.ready_at) : null);
    bump(pr.merged_at ? parseTimestamp(pr.merged_at) : null);
    bump(pr.closed_at ? parseTimestamp(pr.closed_at) : null);
    for (const ev of pr.events) bump(parseTimestamp(ev.at));
  }

  let label = 'dataset';
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && typeof raw.label === 'string' && raw.label.trim()) {
    label = cleanTextLabel(raw.label, 120) || 'dataset';
  }

  return {
    label,
    prs,
    warnings,
    droppedPersonFields,
    minCreatedMs,
    maxTimestampMs,
  };
}

/* ----------------------------------------------------------- per-PR analysis */

function eventMs(ev) {
  return parseTimestamp(ev.at);
}

export function analyzePr(pr, asOfMs) {
  const createdMs = parseTimestamp(pr.created_at);
  const readyRawMs = pr.ready_at ? parseTimestamp(pr.ready_at) : null;
  const mergedRawMs = pr.merged_at ? parseTimestamp(pr.merged_at) : null;
  const closedRawMs = pr.closed_at ? parseTimestamp(pr.closed_at) : null;

  const events = pr.events
    .map((ev, index) => ({ ...ev, _ms: eventMs(ev), _i: index }))
    .filter((ev) => ev._ms <= asOfMs)
    .sort((a, b) => (a._ms - b._ms) || (a._i - b._i));

  const mergedMs = mergedRawMs != null && mergedRawMs <= asOfMs ? mergedRawMs : null;
  const closedMs =
    mergedMs == null && pr.state === 'closed' && closedRawMs != null && closedRawMs <= asOfMs
      ? closedRawMs
      : null;
  const state = mergedMs != null ? 'merged' : closedMs != null ? 'closed' : 'open';

  const readyMs = readyRawMs != null && readyRawMs <= asOfMs ? readyRawMs : null;
  const exitMs = mergedMs != null ? mergedMs : closedMs != null ? closedMs : null;
  const endMs = exitMs != null ? exitMs : asOfMs;

  const flowEvents =
    readyMs == null
      ? []
      : events.filter((ev) => ev._ms >= readyMs && ev._ms <= endMs);
  const humanEvents = flowEvents.filter((ev) => ev.type === 'review_submitted' || ev.type === 'commented');
  const reviewEvents = flowEvents.filter((ev) => ev.type === 'review_submitted');

  const firstHumanMs = humanEvents.length ? humanEvents[0]._ms : null;
  const firstReviewMs = reviewEvents.length ? reviewEvents[0]._ms : null;
  const lastHumanMs = humanEvents.length ? humanEvents[humanEvents.length - 1]._ms : null;
  const approvedEvent = reviewEvents.find((ev) => ev.state === 'approved');
  const approvedMs = approvedEvent ? approvedEvent._ms : null;
  const reviewRounds = reviewEvents.length;
  const changeRequests = reviewEvents.filter((ev) => ev.state === 'changes_requested').length;

  const queueWaitH =
    mergedMs != null && readyMs != null
      ? Math.max(0, (firstHumanMs != null && firstHumanMs <= mergedMs ? firstHumanMs : mergedMs) - readyMs) / 3600000
      : null;

  const leadHours = exitMs != null ? (exitMs - createdMs) / 3600000 : null;
  const flowHours = mergedMs != null && readyMs != null ? (mergedMs - readyMs) / 3600000 : null;

  let stageRaw = null;
  if (mergedMs != null) {
    const flowStart = readyMs != null ? readyMs : createdMs;
    const draftH = Math.max(0, (flowStart - createdMs) / 3600000);
    const firstTouch = firstHumanMs != null && firstHumanMs <= mergedMs ? firstHumanMs : mergedMs;
    const queueH = Math.max(0, (firstTouch - flowStart) / 3600000);
    let cycleH = 0;
    let gateH = 0;
    if (firstTouch < mergedMs) {
      let cycleEnd = mergedMs;
      if (approvedMs != null && approvedMs >= firstTouch && approvedMs <= mergedMs) cycleEnd = approvedMs;
      cycleH = Math.max(0, (cycleEnd - firstTouch) / 3600000);
      gateH = Math.max(0, (mergedMs - cycleEnd) / 3600000);
    }
    stageRaw = { draft: draftH, queue_wait: queueH, review_cycle: cycleH, merge_gate: gateH };
  }

  const openAgeH = state === 'open' && readyMs != null ? Math.max(0, (asOfMs - readyMs) / 3600000) : null;
  const idleH =
    state === 'open' && readyMs != null
      ? Math.max(0, (asOfMs - (lastHumanMs != null ? lastHumanMs : readyMs)) / 3600000)
      : null;

  return {
    number: pr.number,
    title: pr.title,
    state,
    draft: pr.draft,
    queue: pr.queue,
    created_at: pr.created_at,
    ready_at: readyMs != null ? iso(readyMs) : null,
    merged_at: mergedMs != null ? iso(mergedMs) : null,
    closed_at: state === 'closed' && closedMs != null ? iso(closedMs) : null,
    _createdMs: createdMs,
    _readyMs: readyMs,
    _mergedMs: mergedMs,
    _closedMs: closedMs,
    _exitMs: exitMs,
    _firstHumanMs: firstHumanMs,
    _firstReviewMs: firstReviewMs,
    _lastHumanMs: lastHumanMs,
    _approvedMs: approvedMs,
    lead_time_hours: leadHours,
    flow_time_hours: flowHours,
    queue_wait_hours: queueWaitH,
    open_age_hours: openAgeH,
    idle_hours: idleH,
    waiting_for_first_human: state === 'open' && readyMs != null && firstHumanMs == null,
    review_rounds: reviewRounds,
    change_requests: changeRequests,
    first_pass: state === 'merged' ? changeRequests === 0 : null,
    _stageRaw: stageRaw,
  };
}

export function toPublicPr(a) {
  return {
    number: a.number,
    title: a.title,
    state: a.state,
    queue: a.queue,
    draft: a.draft,
    created_at: a.created_at,
    ready_at: a.ready_at,
    merged_at: a.merged_at,
    closed_at: a.closed_at,
    lead_time_hours: round1(a.lead_time_hours),
    flow_time_hours: round1(a.flow_time_hours),
    queue_wait_hours: round1(a.queue_wait_hours),
    open_age_hours: round1(a.open_age_hours),
    idle_hours: round1(a.idle_hours),
    waiting_for_first_human: a.waiting_for_first_human,
    review_rounds: a.review_rounds,
    change_requests: a.change_requests,
    first_pass: a.first_pass,
    stage_hours: a._stageRaw
      ? {
          draft: round1(a._stageRaw.draft),
          queue_wait: round1(a._stageRaw.queue_wait),
          review_cycle: round1(a._stageRaw.review_cycle),
          merge_gate: round1(a._stageRaw.merge_gate),
        }
      : null,
  };
}

/* ---------------------------------------------------------------- aggregates */

function makeStats(values) {
  const clean = values.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (clean.length === 0) {
    return { n: 0, median_hours: null, p75_hours: null, p90_hours: null, mean_hours: null, max_hours: null };
  }
  const sorted = [...clean].sort((a, b) => a - b);
  return {
    n: sorted.length,
    median_hours: round1(percentile(sorted, 0.5)),
    p75_hours: round1(percentile(sorted, 0.75)),
    p90_hours: round1(percentile(sorted, 0.9)),
    mean_hours: round1(mean(sorted)),
    max_hours: round1(sorted[sorted.length - 1]),
  };
}

function intervalOverlapMs(startMs, endMs, clipStart, clipEnd) {
  const s = Math.max(startMs, clipStart);
  const e = Math.min(endMs, clipEnd);
  return e > s ? e - s : 0;
}

function weightedWip(analyses, clipStart, clipEnd) {
  if (clipEnd <= clipStart) return 0;
  let total = 0;
  for (const a of analyses) {
    const start = a._createdMs;
    const end = a._exitMs != null ? a._exitMs : clipEnd;
    total += intervalOverlapMs(start, end, clipStart, clipEnd);
  }
  return total / (clipEnd - clipStart);
}

function peakWip(analyses, clipStart, clipEnd) {
  const points = [];
  for (const a of analyses) {
    const start = Math.max(a._createdMs, clipStart);
    const rawEnd = a._exitMs != null ? a._exitMs : clipEnd;
    const end = Math.min(rawEnd, clipEnd);
    if (end > start) {
      points.push([start, 1]);
      points.push([end, -1]);
    }
  }
  points.sort((x, y) => (x[0] - y[0]) || (x[1] - y[1]));
  let running = 0;
  let peak = 0;
  for (const [, delta] of points) {
    running += delta;
    if (running > peak) peak = running;
  }
  return peak;
}

function wipAt(analyses, atMs) {
  let count = 0;
  for (const a of analyses) {
    if (a._createdMs <= atMs && (a._exitMs == null || a._exitMs > atMs)) count += 1;
  }
  return count;
}

/* -------------------------------------------------------------- bottleneck */

export function computeBottleneck(mergedAnalyses) {
  const totals = {};
  const values = {};
  for (const stage of STAGE_DISPLAY) {
    totals[stage] = 0;
    values[stage] = [];
  }
  for (const a of mergedAnalyses) {
    if (!a._stageRaw) continue;
    for (const stage of STAGE_DISPLAY) {
      const v = a._stageRaw[stage];
      totals[stage] += v;
      values[stage].push(v);
    }
  }
  const totalLead = STAGE_DISPLAY.reduce((acc, s) => acc + totals[s], 0);
  let stage = 'none';
  let best = 0;
  if (totalLead > 0) {
    for (const candidate of STAGE_PRIORITY) {
      if (totals[candidate] > best + 1e-9) {
        best = totals[candidate];
        stage = candidate;
      }
    }
    if (stage === 'none') stage = STAGE_PRIORITY[0];
  }
  const stages = STAGE_DISPLAY.map((s) => ({
    stage: s,
    label: STAGE_LABELS[s],
    total_hours: round1(totals[s]),
    share_pct: totalLead > 0 ? round1((totals[s] / totalLead) * 100) : 0,
    median_hours: round1(percentile(values[s], 0.5)),
    p75_hours: round1(percentile(values[s], 0.75)),
    n: values[s].length,
  }));
  const top = stages.find((s) => s.stage === stage) || null;
  return {
    stage,
    share_pct: top ? top.share_pct : 0,
    total_hours: top ? top.total_hours : 0,
    total_lead_hours: round1(totalLead),
    stages,
    n: mergedAnalyses.length,
  };
}

/* ---------------------------------------------------------- failure demand */

export function computeFailureDemand(mergedAnalyses) {
  const n = mergedAnalyses.length;
  if (n === 0) {
    return {
      n: 0,
      first_pass_count: 0,
      first_pass_yield_pct: null,
      prs_with_change_requests: 0,
      change_requests_total: 0,
      avg_review_rounds: null,
      review_rounds_total: 0,
    };
  }
  const firstPass = mergedAnalyses.filter((a) => a.change_requests === 0).length;
  const withCr = mergedAnalyses.filter((a) => a.change_requests > 0).length;
  const crTotal = mergedAnalyses.reduce((acc, a) => acc + a.change_requests, 0);
  const roundsTotal = mergedAnalyses.reduce((acc, a) => acc + a.review_rounds, 0);
  return {
    n,
    first_pass_count: firstPass,
    first_pass_yield_pct: round1((firstPass / n) * 100),
    prs_with_change_requests: withCr,
    change_requests_total: crTotal,
    review_rounds_total: roundsTotal,
    avg_review_rounds: round2(roundsTotal / n),
  };
}

/* ------------------------------------------------------------ observations */

export function buildReport(raw, options = {}) {
  const ds = normalizeDataset(raw);
  const opts = { ...DEFAULT_OPTIONS, ...options };

  const asOfMs = opts.now != null ? parseTimestamp(opts.now, '--now') : ds.maxTimestampMs;
  const windowStartMs = opts.since != null ? parseTimestamp(opts.since, '--since') : ds.minCreatedMs;
  if (!Number.isFinite(asOfMs) || !Number.isFinite(windowStartMs)) {
    throw new InputError('Could not determine the observation window from the dataset timestamps.');
  }
  if (asOfMs < windowStartMs) {
    throw new InputError(`Observation instant ${iso(asOfMs)} precedes the window start ${iso(windowStartMs)}.`);
  }
  if (asOfMs === windowStartMs) {
    throw new InputError('Observation window has zero length (all timestamps identical) — nothing to measure.');
  }
  const windowMs = asOfMs - windowStartMs;
  const windowHours = windowMs / 3600000;
  const windowDays = windowMs / DAY_MS;
  const weeks = windowMs / WEEK_MS;

  // Point-in-time snapshot: pull requests created after the observation instant are not visible.
  const analyses = ds.prs
    .map((pr) => analyzePr(pr, asOfMs))
    .filter((a) => a._createdMs <= asOfMs)
    .sort((a, b) => a.number - b.number);

  const inWindow = (ms) => ms != null && ms >= windowStartMs && ms <= asOfMs;

  const mergedAll = analyses.filter((a) => a.state === 'merged');
  const mergedInWindow = mergedAll.filter((a) => inWindow(a._mergedMs));
  const closedUnmerged = analyses.filter((a) => a.state === 'closed');
  const openAll = analyses.filter((a) => a.state === 'open');
  const openDrafts = openAll.filter((a) => a._readyMs == null);
  const openReady = openAll.filter((a) => a._readyMs != null);

  const counts = {
    total: analyses.length,
    merged: mergedInWindow.length,
    merged_total: mergedAll.length,
    open: openAll.length,
    open_ready: openReady.length,
    open_draft: openDrafts.length,
    closed_unmerged: closedUnmerged.length,
  };

  /* ---- queue wait (merged PRs in window: ready -> first human action) */
  const completedQueueValues = mergedInWindow
    .map((a) => a.queue_wait_hours)
    .filter((v) => v != null);
  const completedQueue = makeStats(completedQueueValues);

  const openQueueValues = openReady.map((a) => a.open_age_hours).filter((v) => v != null);
  const openIdleValues = openReady.map((a) => a.idle_hours).filter((v) => v != null);
  const staleList = openReady.filter(
    (a) => a.idle_hours != null && a.idle_hours >= opts.staleHours,
  );
  const oldestOpen = [...openReady]
    .sort((a, b) => (b.idle_hours - a.idle_hours) || (b.open_age_hours - a.open_age_hours) || (a.number - b.number))
    .slice(0, 3)
    .map((a) => ({
      number: a.number,
      title: truncTitle(a.title, 48),
      queue: a.queue,
      open_age_hours: round1(a.open_age_hours),
      idle_hours: round1(a.idle_hours),
      waiting_for_first_human: a.waiting_for_first_human,
    }));

  const queue = {
    completed: completedQueue,
    open: {
      n: openReady.length,
      waiting_for_first_human: openReady.filter((a) => a.waiting_for_first_human).length,
      stale_threshold_hours: opts.staleHours,
      stale_n: staleList.length,
      median_age_hours: round1(percentile(openQueueValues, 0.5)),
      p75_age_hours: round1(percentile(openQueueValues, 0.75)),
      max_age_hours: openQueueValues.length ? round1(Math.max(...openQueueValues)) : null,
      median_idle_hours: round1(percentile(openIdleValues, 0.5)),
      max_idle_hours: openIdleValues.length ? round1(Math.max(...openIdleValues)) : null,
      oldest: oldestOpen,
    },
  };

  /* ---- throughput + weekly buckets */
  const bucketCount = Math.max(1, Math.ceil(windowMs / WEEK_MS));
  const buckets = [];
  for (let i = 0; i < bucketCount; i += 1) {
    const start = windowStartMs + i * WEEK_MS;
    const end = Math.min(start + WEEK_MS, asOfMs);
    const isLast = i === bucketCount - 1;
    const inside = (ms) => (isLast ? ms >= start && ms <= end : ms >= start && ms < end);
    const opened = analyses.filter((a) => inside(a._createdMs)).length;
    const mergedHere = mergedInWindow.filter((a) => inside(a._mergedMs)).length;
    const wipEnd = wipAt(analyses, end);
    buckets.push({
      index: i,
      start: iso(start),
      end: iso(end),
      opened,
      merged: mergedHere,
      wip_end: wipEnd,
    });
  }
  const mergedCount = mergedInWindow.length;
  const throughputPerWeek = mergedCount / weeks;
  const throughputPerDay = mergedCount / windowDays;

  const throughput = {
    merged_in_window: mergedCount,
    per_week: round2(throughputPerWeek),
    per_day: round2(throughputPerDay),
    weekly_buckets: buckets,
  };

  /* ---- Little's Law over lead time (created -> merged) */
  const avgWipRaw = weightedWip(analyses, windowStartMs, asOfMs);
  const midMs = windowStartMs + windowMs / 2;
  const wipFirst = weightedWip(analyses, windowStartMs, midMs);
  const wipSecond = weightedWip(analyses, midMs, asOfMs);
  const wipDelta = wipFirst > 0 ? ((wipSecond - wipFirst) / wipFirst) * 100 : null;
  const wipDirection =
    wipDelta == null ? 'stable' : wipDelta > 8 ? 'rising' : wipDelta < -8 ? 'falling' : 'stable';

  const lambdaHour = mergedCount / windowHours;
  const leadValues = mergedInWindow.map((a) => a.lead_time_hours).filter((v) => v != null);
  const flowValues = mergedInWindow.map((a) => a.flow_time_hours).filter((v) => v != null);
  const observedMeanLead = mean(leadValues);
  const observedMedianLead = percentile(leadValues, 0.5);
  const observedMeanFlow = mean(flowValues);
  const observedMedianFlow = percentile(flowValues, 0.5);

  const predictedLeadHours = lambdaHour > 0 && avgWipRaw > 0 ? avgWipRaw / lambdaHour : null;
  let deviationPct = null;
  if (predictedLeadHours != null && observedMeanLead != null && observedMeanLead > 0) {
    deviationPct = ((predictedLeadHours - observedMeanLead) / observedMeanLead) * 100;
  }
  let status = 'no_throughput';
  if (predictedLeadHours != null && deviationPct != null) {
    if (deviationPct > 15) status = 'queue_building';
    else if (deviationPct < -15) status = 'queue_draining';
    else status = 'aligned';
  }
  const STATUS_LABELS = {
    queue_building: 'queue building',
    queue_draining: 'queue draining',
    aligned: 'WIP and throughput agree',
    no_throughput: 'no throughput in window',
  };
  const STATUS_NOTES = {
    queue_building:
      'resident WIP exceeds what the current exit rate clears inside the observed lead time',
    queue_draining:
      'the exit rate clears more than the resident WIP normally holds — the queue is shrinking or the window cuts in-flight work',
    aligned: 'time-weighted WIP = throughput × lead time inside ±15%',
    no_throughput: 'no merged pull requests inside the window, so Little’s Law cannot be evaluated',
  };

  const little = {
    formula: 'WIP = throughput × lead time',
    avg_wip: round1(avgWipRaw),
    peak_wip: peakWip(analyses, windowStartMs, asOfMs),
    open_wip_end: wipAt(analyses, asOfMs),
    throughput_per_week: round2(throughputPerWeek),
    throughput_per_hour: lambdaHour,
    implied_lead_hours: round1(predictedLeadHours),
    implied_lead_days: predictedLeadHours != null ? round1(predictedLeadHours / 24) : null,
    observed_mean_lead_hours: round1(observedMeanLead),
    observed_median_lead_hours: round1(observedMedianLead),
    observed_mean_flow_hours: round1(observedMeanFlow),
    observed_median_flow_hours: round1(observedMedianFlow),
    deviation_pct: round1(deviationPct),
    wip_status: status,
    wip_status_label: STATUS_LABELS[status],
    wip_status_note: STATUS_NOTES[status],
    wip_trend: {
      first_half: round1(wipFirst),
      second_half: round1(wipSecond),
      delta_pct: round1(wipDelta),
      direction: wipDirection,
    },
  };

  const lead_time = makeStats(leadValues);

  /* ---- bottleneck stage decomposition (merged in window) */
  const bottleneck = computeBottleneck(mergedInWindow);

  /* ---- failure demand (merged in window) */
  const failure_demand = computeFailureDemand(mergedInWindow);

  /* ---- recommendation */
  const targetLeadDays = Number.isFinite(Number(opts.targetLeadDays)) ? Number(opts.targetLeadDays) : 3;
  const lambdaDay = mergedCount / windowDays;
  const wipCap = mergedCount > 0 ? Math.max(1, Math.ceil(lambdaDay * targetLeadDays)) : null;
  const openWipEnd = little.open_wip_end;
  const capBreach = wipCap != null ? Math.max(0, openWipEnd - wipCap) : null;
  const queueCutHours = completedQueue.median_hours != null ? completedQueue.median_hours / 2 : null;
  const projectedMedianLead =
    completedQueue.median_hours != null && lead_time.median_hours != null
      ? round1(Math.max(0, lead_time.median_hours - queueCutHours))
      : null;

  const actions = [];
  if (bottleneck.stage === 'queue_wait') {
    actions.push(
      'Exploit U1: publish one public queue board per queue and request attention in the open (no private DMs); aim for a first human response inside 4h.',
    );
  } else if (bottleneck.stage === 'review_cycle') {
    actions.push(
      'Elevate E15 → U13: require a full kit before review (explicit intent, blast radius, verification proof) so the review turn converges in one round.',
    );
  } else if (bottleneck.stage === 'merge_gate') {
    actions.push(
      'Exploit E2: make the merge gate explicit and stratified by change risk so approved work leaves the queue without a second uniform gate.',
    );
  } else if (bottleneck.stage === 'draft') {
    actions.push(
      'Subordinate: a pull request still in draft after 24h is WIP parked ahead of the constraint — split it or park it off the board.',
    );
  } else {
    actions.push('Measure first: no merged pull requests in this window — capture merge and review timestamps before changing anything.');
  }
  if (wipCap != null) {
    if (capBreach > 0) {
      actions.push(
        `Rope: cap ready WIP at ${wipCap} (ceil(${fmtNum(throughputPerWeek, 2)} merged/week × ${fmtNum(targetLeadDays, 1)}d / 7)); ${openWipEnd} open now — freeze ${capBreach} starts and finish the oldest first.`,
      );
    } else {
      actions.push(
        `Rope: hold total WIP at or below ${wipCap} (ceil(${fmtNum(throughputPerWeek, 2)} merged/week × ${fmtNum(targetLeadDays, 1)}d / 7)); ${openWipEnd} open at the snapshot — subordinated to the constraint.`,
      );
    }
  }
  if (
    failure_demand.first_pass_yield_pct != null &&
    failure_demand.first_pass_yield_pct < 80
  ) {
    actions.push(
      `Subordinate E15 → U13: first-pass yield is ${fmtPct(failure_demand.first_pass_yield_pct)}; ${failure_demand.prs_with_change_requests} of ${failure_demand.n} merged PRs bounced on change requests (${failure_demand.change_requests_total} total) — make readiness part of the definition of done.`,
    );
  }
  if (status === 'queue_building') {
    actions.push(
      `Little's Law: ${fmtNum(little.avg_wip, 1)} WIP at ${fmtNum(throughputPerWeek, 2)}/week implies ${fmtHours(little.implied_lead_hours)} lead time versus ${fmtHours(little.observed_mean_lead_hours)} observed — stop starting until the implied lead time meets the observed one.`,
    );
  } else if (status === 'aligned') {
    actions.push(
      `Protect the constraint: WIP (${fmtNum(little.avg_wip, 1)}) and throughput (${fmtNum(throughputPerWeek, 2)}/week) imply ${fmtHours(little.implied_lead_hours)}, inside 15% of the ${fmtHours(little.observed_mean_lead_hours)} observed lead time — keep the rope tight and re-measure where the constraint moved.`,
    );
  }

  const recommendation = {
    target_lead_days: round1(targetLeadDays),
    wip_cap: wipCap,
    open_wip_at_snapshot: openWipEnd,
    wip_cap_breach: capBreach,
    queue_wait_cut_hours: round1(queueCutHours),
    projected_median_lead_hours: projectedMedianLead,
    actions,
  };

  /* ---- headline */
  const headlineParts = [];
  if (completedQueue.median_hours != null) {
    headlineParts.push(
      `median queue wait ${fmtHours(completedQueue.median_hours)} (p75 ${fmtHours(completedQueue.p75_hours)})`,
    );
  } else {
    headlineParts.push('no merged queue-wait samples in window');
  }
  headlineParts.push(`throughput ${fmtNum(throughputPerWeek, 2)} merged PRs/week`);
  headlineParts.push(`avg WIP ${fmtNum(little.avg_wip, 1)} (peak ${little.peak_wip})`);
  if (predictedLeadHours != null && observedMeanLead != null) {
    headlineParts.push(
      `Little's Law implies ${fmtHours(little.implied_lead_hours)} lead time vs ${fmtHours(little.observed_mean_lead_hours)} observed → ${STATUS_LABELS[status]}`,
    );
  } else {
    headlineParts.push(`Little's Law: ${STATUS_LABELS[status]}`);
  }
  if (bottleneck.stage !== 'none') {
    headlineParts.push(`bottleneck ${bottleneck.stage} (${fmtPct(bottleneck.share_pct)} of lead time)`);
  } else {
    headlineParts.push('no merged flow to decompose');
  }
  const headline = headlineParts.join(' · ');

  return {
    schema: SCHEMA,
    tool: TOOL,
    crt_nodes: [...CRT_NODES],
    label: (() => {
      if (opts.label != null) return cleanTextLabel(opts.label, 120) || ds.label;
      if (ds.label === 'dataset' && opts.fallbackLabel != null) {
        return cleanTextLabel(opts.fallbackLabel, 120) || 'dataset';
      }
      return ds.label;
    })(),
    as_of: iso(asOfMs),
    window: {
      start: iso(windowStartMs),
      end: iso(asOfMs),
      hours: round1(windowHours),
      days: round1(windowDays),
      weeks: round2(weeks),
    },
    counts,
    inputs: {
      pull_requests: ds.prs.length,
      dropped_person_fields: ds.droppedPersonFields,
      flow_start: 'ready_for_review_at (created_at when not a draft)',
      wip_convention: 'created_at → merged_at / closed_at / as_of',
      percentile: 'linear interpolation between closest ranks',
    },
    warnings: [...ds.warnings],
    queue,
    throughput,
    lead_time,
    little_law: little,
    bottleneck,
    failure_demand,
    recommendation,
    headline,
    prs: analyses.map(toPublicPr),
  };
}

/* ----------------------------------------------------------------- compare */

const COMPARE_METRICS = [
  {
    key: 'throughput_per_week',
    label: 'throughput (merged/week)',
    unit: 'num2',
    higherIsBetter: true,
    get: (r) => r.throughput.per_week,
  },
  {
    key: 'median_queue_wait_hours',
    label: 'median queue wait',
    unit: 'hours',
    higherIsBetter: false,
    get: (r) => r.queue.completed.median_hours,
  },
  {
    key: 'p75_queue_wait_hours',
    label: 'p75 queue wait',
    unit: 'hours',
    higherIsBetter: false,
    get: (r) => r.queue.completed.p75_hours,
  },
  {
    key: 'avg_wip',
    label: 'avg WIP',
    unit: 'num1',
    higherIsBetter: false,
    get: (r) => r.little_law.avg_wip,
  },
  {
    key: 'peak_wip',
    label: 'peak WIP',
    unit: 'num0',
    higherIsBetter: false,
    get: (r) => r.little_law.peak_wip,
  },
  {
    key: 'open_wip_end',
    label: 'open WIP at snapshot',
    unit: 'num0',
    higherIsBetter: false,
    get: (r) => r.little_law.open_wip_end,
  },
  {
    key: 'median_lead_hours',
    label: 'median lead time',
    unit: 'hours',
    higherIsBetter: false,
    get: (r) => r.lead_time.median_hours,
  },
  {
    key: 'median_flow_hours',
    label: 'median flow time (ready→merge)',
    unit: 'hours',
    higherIsBetter: false,
    get: (r) => r.little_law.observed_median_flow_hours,
  },
  {
    key: 'first_pass_yield_pct',
    label: 'first-pass yield',
    unit: 'pct',
    higherIsBetter: true,
    get: (r) => r.failure_demand.first_pass_yield_pct,
  },
  {
    key: 'change_requests_total',
    label: 'change requests',
    unit: 'num0',
    higherIsBetter: false,
    get: (r) => r.failure_demand.change_requests_total,
  },
];

function formatMetric(value, unit) {
  if (value == null || !Number.isFinite(value)) return '—';
  if (unit === 'hours') return fmtHours(value);
  if (unit === 'pct') return fmtPct(value);
  if (unit === 'num0') return fmtNum(value, 0);
  if (unit === 'num2') return fmtNum(value, 2);
  return fmtNum(value, 1);
}

export function compareReports(before, after) {
  if (!before || !after || before.schema !== SCHEMA || after.schema !== SCHEMA) {
    throw new InputError('compareReports expects two reports produced by buildReport().');
  }
  const rows = [];
  const stageRow = {
    key: 'bottleneck_stage',
    label: 'bottleneck stage',
    before: before.bottleneck.stage,
    after: after.bottleneck.stage,
    before_display: before.bottleneck.stage,
    after_display: after.bottleneck.stage,
    delta: null,
    delta_pct: null,
    direction: before.bottleneck.stage === after.bottleneck.stage ? 'same' : 'shifted',
    before_share_pct: before.bottleneck.share_pct,
    after_share_pct: after.bottleneck.share_pct,
    share_delta_pct: round1(after.bottleneck.share_pct - before.bottleneck.share_pct),
  };
  rows.push(stageRow);

  let better = 0;
  let worse = 0;
  for (const metric of COMPARE_METRICS) {
    const b = metric.get(before);
    const a = metric.get(after);
    const bothNumeric = typeof b === 'number' && typeof a === 'number' && Number.isFinite(b) && Number.isFinite(a);
    const delta = bothNumeric ? a - b : null;
    const deltaPct = bothNumeric && b !== 0 ? ((a - b) / Math.abs(b)) * 100 : null;
    let direction = 'changed';
    if (b == null && a == null) direction = 'same';
    else if (bothNumeric) {
      if (Math.abs(delta) < 1e-9) direction = 'same';
      else direction = metric.higherIsBetter ? (delta > 0 ? 'better' : 'worse') : (delta > 0 ? 'worse' : 'better');
    }
    if (direction === 'better') better += 1;
    if (direction === 'worse') worse += 1;
    rows.push({
      key: metric.key,
      label: metric.label,
      unit: metric.unit,
      before: typeof b === 'number' ? round2(b) : b,
      after: typeof a === 'number' ? round2(a) : a,
      before_display: formatMetric(b, metric.unit),
      after_display: formatMetric(a, metric.unit),
      delta: delta != null ? round2(delta) : null,
      delta_pct: deltaPct != null ? round1(deltaPct) : null,
      direction,
    });
  }

  const shifted = before.bottleneck.stage !== after.bottleneck.stage;
  const shareDeltaPct = round1(after.bottleneck.share_pct - before.bottleneck.share_pct);
  const bottleneckNote = shifted
    ? `shifted: ${before.bottleneck.stage} (${fmtPct(before.bottleneck.share_pct)}) → ${after.bottleneck.stage} (${fmtPct(after.bottleneck.share_pct)})`
    : `unchanged: ${after.bottleneck.stage} (${fmtPct(before.bottleneck.share_pct)} → ${fmtPct(after.bottleneck.share_pct)})`;

  const find = (key) => rows.find((r) => r.key === key);
  const t = find('throughput_per_week');
  const q = find('median_queue_wait_hours');
  const l = find('median_lead_hours');
  const w = find('avg_wip');
  const f = find('first_pass_yield_pct');

  const verdictParts = [];
  verdictParts.push(
    `throughput ${t.delta_pct != null ? fmtSigned(t.delta_pct, 1, '%') : '—'} (${t.before_display} → ${t.after_display} merged/week)`,
  );
  verdictParts.push(
    `median queue wait ${q.delta_pct != null ? fmtSigned(q.delta_pct, 1, '%') : '—'} (${q.before_display} → ${q.after_display})`,
  );
  verdictParts.push(
    `median lead time ${l.delta_pct != null ? fmtSigned(l.delta_pct, 1, '%') : '—'} (${l.before_display} → ${l.after_display})`,
  );
  verdictParts.push(
    `avg WIP ${w.delta_pct != null ? fmtSigned(w.delta_pct, 1, '%') : '—'} (${w.before_display} → ${w.after_display})`,
  );
  if (f.before != null || f.after != null) {
    verdictParts.push(`first-pass yield ${f.before_display} → ${f.after_display}`);
  }
  const verdict = `${after.label} vs ${before.label}: ${verdictParts.join(', ')}; bottleneck ${bottleneckNote}.`;

  return {
    schema: SCHEMA,
    tool: TOOL,
    crt_nodes: [...CRT_NODES],
    before_label: before.label,
    after_label: after.label,
    rows,
    bottleneck: {
      before_stage: before.bottleneck.stage,
      after_stage: after.bottleneck.stage,
      before_share_pct: before.bottleneck.share_pct,
      after_share_pct: after.bottleneck.share_pct,
      share_delta_pct: shareDeltaPct,
      shifted,
      note: bottleneckNote,
    },
    improved_count: better,
    worsened_count: worse,
    verdict,
  };
}

/* ---------------------------------------------------------------- rendering */

function pad(text, width, align = 'left') {
  const s = String(text);
  if (s.length >= width) return s;
  return align === 'right' ? `${' '.repeat(width - s.length)}${s}` : `${s}${' '.repeat(width - s.length)}`;
}

function wrapText(text, width) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) current = word;
    else if (current.length + 1 + word.length <= width) current += ` ${word}`;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

function renderPulseLines(report) {
  return wrapText(report.headline, 104).map((line) => `  ${line}`);
}

export function renderHuman(report) {
  const r = report;
  const out = [];
  out.push('Flow Pulse Meter — Queue Wait & Throughput Snapshot');
  out.push(`CRT nodes ${r.crt_nodes.join(' · ')} · schema ${r.schema}`);
  out.push(`dataset: ${r.label}`);
  out.push(
    `as of ${r.as_of} · window ${r.window.start.slice(0, 10)} → ${r.window.end.slice(0, 10)} (${fmtNum(r.window.days, 1)} days, ${fmtNum(r.window.weeks, 2)} weeks)`,
  );
  out.push(
    `PRs ${r.counts.total} · merged ${r.counts.merged} · open ${r.counts.open} (${r.counts.open_ready} ready, ${r.counts.open_draft} draft) · closed-unmerged ${r.counts.closed_unmerged}`,
  );
  if (r.inputs.dropped_person_fields > 0) {
    out.push(
      `privacy: ${r.inputs.dropped_person_fields} person field(s) neutralised at parse — names, handles and addresses are never stored`,
    );
  }
  out.push('');
  out.push('PULSE');
  out.push(...renderPulseLines(r));
  out.push('');

  out.push('QUEUE WAIT — ready for review → first human action (merged PRs in window)');
  const q = r.queue.completed;
  if (q.n === 0) {
    out.push('  no merged pull requests in window — queue wait not measurable yet');
  } else {
    out.push(`  ${pad('n', 6)}${pad('median', 12, 'right')}${pad('p75', 12, 'right')}${pad('p90', 12, 'right')}${pad('mean', 12, 'right')}${pad('max', 12, 'right')}`);
    out.push(
      `  ${pad(q.n, 6)}${pad(fmtHours(q.median_hours), 12, 'right')}${pad(fmtHours(q.p75_hours), 12, 'right')}${pad(fmtHours(q.p90_hours), 12, 'right')}${pad(fmtHours(q.mean_hours), 12, 'right')}${pad(fmtHours(q.max_hours), 12, 'right')}`,
    );
  }
  const oq = r.queue.open;
  out.push('');
  out.push('OPEN QUEUE AT SNAPSHOT');
  out.push(
    `  ready in flight ${oq.n} · waiting for first human action ${oq.waiting_for_first_human} · stale ≥${fmtNum(oq.stale_threshold_hours, 0)}h ${oq.stale_n} · median age ${fmtHours(oq.median_age_hours)} · median idle ${fmtHours(oq.median_idle_hours)}`,
  );
  for (const item of oq.oldest) {
    out.push(
      `  oldest #${item.number} [${item.queue}] age ${fmtHours(item.open_age_hours)} · idle ${fmtHours(item.idle_hours)}${item.waiting_for_first_human ? ' · waiting for first human action' : ''} — "${item.title}"`,
    );
  }
  out.push('');

  out.push('THROUGHPUT & WIP — 7-day buckets from window start');
  const maxMerged = Math.max(1, ...r.throughput.weekly_buckets.map((b) => b.merged));
  out.push(`  ${pad('week of', 14)}${pad('opened', 8, 'right')}${pad('merged', 8, 'right')}${pad('wip_end', 9, 'right')}  merged`);
  for (const b of r.throughput.weekly_buckets) {
    const barLen = Math.round((b.merged / maxMerged) * 20);
    out.push(
      `  ${pad(b.start.slice(0, 10), 14)}${pad(b.opened, 8, 'right')}${pad(b.merged, 8, 'right')}${pad(b.wip_end, 9, 'right')}  ${'█'.repeat(barLen)}`,
    );
  }
  out.push(
    `  ${pad('total', 14)}${pad(r.throughput.weekly_buckets.reduce((a, b) => a + b.opened, 0), 8, 'right')}${pad(r.throughput.merged_in_window, 8, 'right')}${pad(r.little_law.open_wip_end, 9, 'right')}  → ${fmtNum(r.throughput.per_week, 2)} merged PRs/week · ${fmtNum(r.throughput.per_day, 2)}/day`,
  );
  out.push('');

  const ll = r.little_law;
  out.push("LITTLE'S LAW — WIP = throughput × lead time (created → merged)");
  out.push(`  ${pad('avg WIP (time-weighted)', 30)}${pad(fmtNum(ll.avg_wip, 1), 10, 'right')}`);
  out.push(`  ${pad('peak WIP', 30)}${pad(fmtNum(ll.peak_wip, 0), 10, 'right')}`);
  out.push(`  ${pad('WIP at snapshot', 30)}${pad(fmtNum(ll.open_wip_end, 0), 10, 'right')}`);
  out.push(
    `  ${pad('WIP trend', 30)}${pad(`first half ${fmtNum(ll.wip_trend.first_half, 1)} → second half ${fmtNum(ll.wip_trend.second_half, 1)}`, 0)}${ll.wip_trend.delta_pct != null ? ` (${fmtSigned(ll.wip_trend.delta_pct, 1, '%')}, ${ll.wip_trend.direction})` : ''}`,
  );
  out.push(
    `  ${pad('throughput', 30)}${pad(`${fmtNum(ll.throughput_per_week, 2)}/week`, 10, 'right')} (${ll.throughput_per_hour.toFixed(4)}/hour)`,
  );
  out.push(
    `  ${pad('implied lead time', 30)}${pad(ll.implied_lead_hours != null ? fmtHours(ll.implied_lead_hours) : '—', 10, 'right')}${ll.implied_lead_days != null ? ` (${fmtNum(ll.implied_lead_days, 1)} days)` : ''}`,
  );
  out.push(
    `  ${pad('observed mean lead time', 30)}${pad(fmtHours(ll.observed_mean_lead_hours), 10, 'right')}${ll.observed_mean_lead_hours != null ? ` (${fmtNum(ll.observed_mean_lead_hours / 24, 1)} days)` : ''}`,
  );
  out.push(`  ${pad('observed median lead time', 30)}${pad(fmtHours(ll.observed_median_lead_hours), 10, 'right')}`);
  out.push(`  ${pad('observed median flow time', 30)}${pad(fmtHours(ll.observed_median_flow_hours), 10, 'right')} (ready → merge)`);
  out.push(`  ${pad('status', 30)}${ll.wip_status_label} — ${ll.wip_status_note}${ll.deviation_pct != null ? ` (${fmtSigned(ll.deviation_pct, 1, '%')} vs observed)` : ''}`);
  out.push('');

  const bn = r.bottleneck;
  out.push('BOTTLENECK SNAPSHOT — merged PRs in window, non-overlapping stage hours');
  out.push(`  ${pad('stage', 16)}${pad('total h', 12, 'right')}${pad('share', 10, 'right')}${pad('median', 12, 'right')}${pad('p75', 12, 'right')}`);
  for (const s of bn.stages) {
    const marker = s.stage === bn.stage ? '   ← constraint' : '';
    out.push(
      `  ${pad(s.stage, 16)}${pad(fmtHours(s.total_hours), 12, 'right')}${pad(fmtPct(s.share_pct), 10, 'right')}${pad(fmtHours(s.median_hours), 12, 'right')}${pad(fmtHours(s.p75_hours), 12, 'right')}${marker}`,
    );
  }
  out.push(
    `  ${pad('all stages', 16)}${pad(fmtHours(bn.total_lead_hours), 12, 'right')}${pad(fmtPct(bn.total_lead_hours > 0 ? 100 : 0), 10, 'right')}${pad(fmtHours(r.lead_time.median_hours), 12, 'right')}${pad(fmtHours(r.lead_time.p75_hours), 12, 'right')}`,
  );
  out.push('');

  const fd = r.failure_demand;
  out.push('FAILURE DEMAND IN REVIEW (E15 → U13)');
  if (fd.n === 0) {
    out.push('  no merged pull requests in window — first-pass yield not measurable yet');
  } else {
    out.push(
      `  ${pad('first-pass yield', 28)}${pad(fmtPct(fd.first_pass_yield_pct), 8, 'right')} (${fd.first_pass_count} of ${fd.n} merged PRs reached approval with no change request)`,
    );
    out.push(`  ${pad('PRs with change requests', 28)}${pad(fd.prs_with_change_requests, 8, 'right')}`);
    out.push(`  ${pad('change requests total', 28)}${pad(fd.change_requests_total, 8, 'right')}`);
    out.push(`  ${pad('avg review rounds', 28)}${pad(fmtNum(fd.avg_review_rounds, 2), 8, 'right')}`);
  }
  out.push('');

  const rec = r.recommendation;
  out.push(`RECOMMENDATION — target lead time ${fmtNum(rec.target_lead_days, 1)} days`);
  out.push(
    `  ${pad('WIP cap', 22)}${rec.wip_cap != null ? rec.wip_cap : '—'}${rec.wip_cap != null ? `  (ceil(${fmtNum(r.throughput.per_week, 2)} merged/week × ${fmtNum(rec.target_lead_days, 1)}d / 7))` : ''}`,
  );
  out.push(
    `  ${pad('open at snapshot', 22)}${rec.open_wip_at_snapshot}${rec.wip_cap_breach > 0 ? `  → freeze ${rec.wip_cap_breach} starts, finish the oldest first` : ''}`,
  );
  if (rec.queue_wait_cut_hours != null && rec.projected_median_lead_hours != null) {
    out.push(
      `  ${pad('queue-cut projection', 22)}cut median queue wait by ${fmtHours(rec.queue_wait_cut_hours)} → median lead ${fmtHours(r.lead_time.median_hours)} → ${fmtHours(rec.projected_median_lead_hours)} (throughput held)`,
    );
  }
  out.push('  actions:');
  rec.actions.forEach((a, i) => {
    const lines = wrapText(a, 100);
    lines.forEach((line, j) => out.push(`  ${j === 0 ? `${i + 1}.` : ' '} ${line}`));
  });
  out.push('');
  out.push('No individual people are parsed, stored or printed — metrics belong to pull requests, queues and stages.');
  return `${out.join('\n')}\n`;
}

export function renderComparisonHuman(comparison) {
  const c = comparison;
  const out = [];
  out.push('BEFORE → AFTER BOTTLENECK VIEW');
  out.push(`  before: ${c.before_label}`);
  out.push(`  after:  ${c.after_label}`);
  out.push('');
  out.push(`  ${pad('metric', 32)}${pad('before', 16, 'right')}${pad('after', 16, 'right')}${pad('delta', 14, 'right')}  direction`);
  for (const row of c.rows) {
    const deltaText =
      row.key === 'bottleneck_stage'
        ? (row.share_delta_pct != null ? fmtSigned(row.share_delta_pct, 1, 'pp') : '—')
        : row.delta_pct != null
          ? fmtSigned(row.delta_pct, 1, '%')
          : row.delta != null
            ? fmtSigned(row.delta, 2)
            : '—';
    out.push(
      `  ${pad(row.label, 32)}${pad(row.before_display, 16, 'right')}${pad(row.after_display, 16, 'right')}${pad(deltaText, 14, 'right')}  ${row.direction}`,
    );
  }
  out.push('');
  out.push(`  Bottleneck: ${c.bottleneck.note}`);
  const verdictLines = wrapText(c.verdict, 100);
  verdictLines.forEach((line, i) => {
    out.push(i === 0 ? `  Verdict: ${line}` : `           ${line}`);
  });
  out.push('');
  return `${out.join('\n')}\n`;
}

export function renderMarkdown(report) {
  const r = report;
  const lines = [];
  lines.push(`# Flow Pulse Meter — ${r.label}`);
  lines.push('');
  lines.push(`- Schema: \`${r.schema}\` · CRT nodes: ${r.crt_nodes.map((n) => `\`${n}\``).join(', ')}`);
  lines.push(`- As of: \`${r.as_of}\` · Window: \`${r.window.start.slice(0, 10)}\` → \`${r.window.end.slice(0, 10)}\` (${fmtNum(r.window.weeks, 2)} weeks)`);
  lines.push(`- PRs: ${r.counts.total} · merged ${r.counts.merged} · open ${r.counts.open} (${r.counts.open_ready} ready, ${r.counts.open_draft} draft) · closed-unmerged ${r.counts.closed_unmerged}`);
  lines.push('');
  lines.push(`> ${r.headline}`);
  lines.push('');
  lines.push('## Queue wait (ready → first human action, merged PRs)');
  lines.push('');
  lines.push('| n | median | p75 | p90 | mean | max |');
  lines.push('| ---: | ---: | ---: | ---: | ---: | ---: |');
  lines.push(
    `| ${r.queue.completed.n} | ${fmtHours(r.queue.completed.median_hours)} | ${fmtHours(r.queue.completed.p75_hours)} | ${fmtHours(r.queue.completed.p90_hours)} | ${fmtHours(r.queue.completed.mean_hours)} | ${fmtHours(r.queue.completed.max_hours)} |`,
  );
  lines.push('');
  lines.push('## Little\'s Law (WIP = throughput × lead time)');
  lines.push('');
  lines.push('| quantity | value |');
  lines.push('| --- | ---: |');
  lines.push(`| avg WIP (time-weighted) | ${fmtNum(r.little_law.avg_wip, 1)} |`);
  lines.push(`| peak WIP | ${r.little_law.peak_wip} |`);
  lines.push(`| WIP at snapshot | ${r.little_law.open_wip_end} |`);
  lines.push(`| throughput | ${fmtNum(r.throughput.per_week, 2)}/week |`);
  lines.push(`| implied lead time | ${fmtHours(r.little_law.implied_lead_hours)} |`);
  lines.push(`| observed mean lead time | ${fmtHours(r.little_law.observed_mean_lead_hours)} |`);
  lines.push(`| status | ${r.little_law.wip_status_label} |`);
  lines.push('');
  lines.push('## Bottleneck snapshot');
  lines.push('');
  lines.push('| stage | total h | share | median | p75 |');
  lines.push('| --- | ---: | ---: | ---: | ---: |');
  for (const s of r.bottleneck.stages) {
    lines.push(
      `| ${s.stage}${s.stage === r.bottleneck.stage ? ' (constraint)' : ''} | ${fmtHours(s.total_hours)} | ${fmtPct(s.share_pct)} | ${fmtHours(s.median_hours)} | ${fmtHours(s.p75_hours)} |`,
    );
  }
  lines.push('');
  lines.push('## Failure demand in review (E15 → U13)');
  lines.push('');
  lines.push(`- first-pass yield: **${fmtPct(r.failure_demand.first_pass_yield_pct)}** (${r.failure_demand.first_pass_count} of ${r.failure_demand.n} merged PRs)`);
  lines.push(`- change requests: ${r.failure_demand.change_requests_total} across ${r.failure_demand.prs_with_change_requests} PRs · avg review rounds ${fmtNum(r.failure_demand.avg_review_rounds, 2)}`);
  lines.push('');
  lines.push('## Recommendation');
  lines.push('');
  lines.push(`- WIP cap for ${fmtNum(r.recommendation.target_lead_days, 1)}-day target: **${r.recommendation.wip_cap ?? '—'}** · open at snapshot: ${r.recommendation.open_wip_at_snapshot}`);
  r.recommendation.actions.forEach((a, i) => lines.push(`${i + 1}. ${a}`));
  lines.push('');
  lines.push('_No individual people are parsed, stored or printed — metrics belong to pull requests, queues and stages._');
  return `${lines.join('\n')}\n`;
}
