/* Review Wait Ledger — core pure functions.
 *
 * Zero dependencies. Node >= 18 ESM. No I/O, no network, no clock reads:
 * every function is deterministic given (input, as_of, config).
 *
 * PRIVACY CONTRACT
 *   Identities (author / reviewer / commenter logins) are consumed at parse
 *   time only, to derive the boolean "self" flag (did the actor act as the PR
 *   own author?) and the human/bot classifier. After normalizeSnapshot() no
 *   login string exists anywhere in memory, and no output produced by this
 *   module contains an identity key or value. The flag is named `self` (never
 *   `author`) precisely so that the word cannot leak into a grouping key.
 */

export const SCHEMA = 'review-wait-ledger/v1';

export const TURN_ORDER = ['t1_queue_wait', 't2_review_turn', 't2_author_turn', 'merge_gate'];

export const LANE_LABELS = {
  t1_queue_wait: 'T1 queue wait',
  t2_review_turn: 'T2 review turn',
  t2_author_turn: 'T2 author turn',
  merge_gate: 'Merge gate',
};

export const LANE_PHRASES = {
  t1_queue_wait: 'in queue',
  t2_review_turn: 'in review turn',
  t2_author_turn: 'in author turn',
  merge_gate: 'in merge gate',
};

export const BUCKET_KEYS = ['draft', ...TURN_ORDER, 'open_to_close'];

export const FALLBACK_QUEUE = 'unowned-queue';

export const DEFAULT_CONFIG = Object.freeze({
  thresholds_hours: { t1_queue_wait: 8, t2_review_turn: 12, t2_author_turn: 24, merge_gate: 4 },
  wip_cap: 6,
  gate: { max_stale: 8, max_open_wip: 12 },
  percentiles: [50, 75, 90],
});

export const DEFAULT_QUEUE_MAP = Object.freeze({ queues: [], fallback: FALLBACK_QUEUE });

export const MS_PER_HOUR = 3600000;
export const MS_PER_DAY = 86400000;

export class InputError extends Error {
  constructor(message) {
    super(message);
    this.name = 'InputError';
    this.exitCode = 2;
  }
}

/* ------------------------------------------------------------------ numbers */

export function round1(x) {
  return Math.round((Number(x) + Number.EPSILON) * 10) / 10;
}

export function round2(x) {
  return Math.round((Number(x) + Number.EPSILON) * 100) / 100;
}

export function round3(x) {
  return Math.round((Number(x) + Number.EPSILON) * 1000) / 1000;
}

/** Nearest-rank percentile. idx = max(0, ceil(p/100*n) - 1). null for empty. */
export function percentile(values, p) {
  if (!Array.isArray(values) || values.length === 0) return null;
  const sorted = values
    .filter((v) => typeof v === 'number' && Number.isFinite(v))
    .slice()
    .sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const idx = Math.max(0, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.min(idx, sorted.length - 1)];
}

export function mean(values) {
  const xs = (values || []).filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (xs.length === 0) return null;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

export function toMs(value, what = 'timestamp') {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.floor(value);
  if (typeof value === 'string' && value.trim() !== '') {
    const ms = Date.parse(value);
    if (Number.isFinite(ms)) return ms;
  }
  throw new InputError(`${what}: not a valid ISO-8601 timestamp (${JSON.stringify(value)})`);
}

export function toIso(ms) {
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/* ------------------------------------------------------------------- config */

export function mergeConfig(config) {
  const c = config && typeof config === 'object' ? config : {};
  return {
    thresholds_hours: { ...DEFAULT_CONFIG.thresholds_hours, ...(c.thresholds_hours || {}) },
    wip_cap: c.wip_cap ?? DEFAULT_CONFIG.wip_cap,
    gate: { ...DEFAULT_CONFIG.gate, ...(c.gate || {}) },
    percentiles:
      Array.isArray(c.percentiles) && c.percentiles.length > 0
        ? c.percentiles.slice()
        : DEFAULT_CONFIG.percentiles.slice(),
  };
}

/* -------------------------------------------------------------- queue routing */

function globToRegExp(glob) {
  let s = String(glob).replace(/[.+^${}()|[\]\\]/g, '\\$&');
  s = s.replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*');
  return new RegExp('^' + s + '$');
}

export function resolveQueue(labels, files, queueMap = DEFAULT_QUEUE_MAP) {
  const queues = Array.isArray(queueMap && queueMap.queues) ? queueMap.queues : [];
  const fallback = (queueMap && queueMap.fallback) || FALLBACK_QUEUE;
  const ls = Array.isArray(labels) ? labels : [];
  const fs = Array.isArray(files) ? files : [];
  for (const q of queues) {
    const qLabels = Array.isArray(q.labels) ? q.labels : [];
    if (qLabels.some((l) => ls.includes(l))) return q.id || fallback;
  }
  for (const q of queues) {
    const qPaths = Array.isArray(q.paths) ? q.paths : [];
    if (qPaths.length === 0) continue;
    const regs = qPaths.map(globToRegExp);
    if (fs.some((f) => regs.some((r) => r.test(f)))) return q.id || fallback;
  }
  return fallback;
}

/* ---------------------------------------------------------------- normalize */

function looksLikeBot(login) {
  if (typeof login !== 'string' || login === '') return null;
  if (/\[bot\]$/i.test(login)) return true;
  if (/^(bot|ci|ci-bot|github-actions)$/i.test(login)) return true;
  if (/[-_](bot|automation|actions)$/i.test(login)) return true;
  return false;
}

function normalizeActorType(raw, login) {
  const t = typeof raw.actor_type === 'string' ? raw.actor_type.toLowerCase() : null;
  if (t === 'bot' || t === 'automation') return 'bot';
  if (t === 'human' || t === 'author' || t === 'reviewer' || t === 'user') return 'human';
  const bot = looksLikeBot(login);
  if (bot === true) return 'bot';
  return 'human';
}

function normalizeEvent(raw, ctx) {
  if (!raw || typeof raw !== 'object') {
    throw new InputError(`PR #${ctx.number}: event must be an object`);
  }
  const at = toMs(raw.at, `PR #${ctx.number} event timestamp`);
  const login = typeof raw.actor === 'string' ? raw.actor : typeof raw.by === 'string' ? raw.by : null;
  const actor_type = normalizeActorType(raw, login);

  let self = raw.self === true || raw.by_author === true;
  // role shorthand used by de-identified snapshots (e.g. index.html embedded data)
  if (typeof raw.actor_type === 'string' && raw.actor_type.toLowerCase() === 'author') self = true;
  if (!self && actor_type === 'human' && login && ctx.selfLogin && login === ctx.selfLogin) self = true;

  const out = { type: String(raw.type || '').trim().toLowerCase(), at, actor_type, self: actor_type === 'human' && self };
  if (typeof raw.review_state === 'string') out.review_state = raw.review_state.toLowerCase();
  if (typeof raw.conclusion === 'string') out.conclusion = raw.conclusion.toLowerCase();
  if (out.type === '') throw new InputError(`PR #${ctx.number}: event is missing a type`);
  return out;
}

function normalizePr(raw, index, queueMap) {
  if (!raw || typeof raw !== 'object') {
    throw new InputError(`PR at index ${index} is not an object`);
  }
  const number = Number.isFinite(Number(raw.number)) ? Number(raw.number) : null;
  if (number === null) throw new InputError(`PR at index ${index} has no numeric "number"`);
  const createdMs = toMs(raw.created_at, `PR #${number} created_at`);
  const state = String(raw.state || '').trim().toLowerCase();
  if (!['open', 'merged', 'closed'].includes(state)) {
    throw new InputError(
      `PR #${number} has unknown state ${JSON.stringify(raw.state)} (expected open|merged|closed)`,
    );
  }
  const readyRaw = raw.ready_for_review_at ?? null;
  const readyMs = readyRaw === null || readyRaw === undefined ? null : toMs(readyRaw, `PR #${number} ready_for_review_at`);
  const mergedMs = raw.merged_at ? toMs(raw.merged_at, `PR #${number} merged_at`) : null;
  const closedMs = raw.closed_at ? toMs(raw.closed_at, `PR #${number} closed_at`) : null;

  const ctx = {
    number,
    selfLogin: typeof raw.author === 'string' ? raw.author : null,
  };
  const events = (Array.isArray(raw.events) ? raw.events : []).map((e) => normalizeEvent(e, ctx));
  // stable sort by timestamp, preserving declaration order for equal timestamps
  events.forEach((e, i) => {
    e._i = i;
  });
  events.sort((a, b) => a.at - b.at || a._i - b._i);
  events.forEach((e) => {
    delete e._i;
  });

  const labels = (Array.isArray(raw.labels) ? raw.labels : []).filter((l) => typeof l === 'string');
  const files = (Array.isArray(raw.files) ? raw.files : []).filter((f) => typeof f === 'string');
  const queue = typeof raw.queue === 'string' && raw.queue !== '' ? raw.queue : resolveQueue(labels, files, queueMap);

  return {
    number,
    title: typeof raw.title === 'string' ? raw.title : '',
    state,
    is_draft: raw.is_draft === true,
    created_at: toIso(createdMs),
    ready_for_review_at: readyMs === null ? null : toIso(readyMs),
    merged_at: mergedMs === null ? null : toIso(mergedMs),
    closed_at: closedMs === null ? null : toIso(closedMs),
    labels,
    files,
    queue,
    events,
  };
}

/**
 * normalizeSnapshot(raw, queueMap) -> { prs, warnings }
 * raw may be {prs:[...]}, a bare array of PRs, or a single PR object.
 * Identities are dropped here, before any metric is computed.
 */
export function normalizeSnapshot(raw, queueMap = DEFAULT_QUEUE_MAP) {
  const warnings = [];
  let list;
  if (Array.isArray(raw)) list = raw;
  else if (raw && typeof raw === 'object' && Array.isArray(raw.prs)) list = raw.prs;
  else if (raw && typeof raw === 'object' && raw.number !== undefined) list = [raw];
  else throw new InputError('snapshot must be an array of PRs or an object with a "prs" array');

  const seen = new Set();
  const prs = list.map((pr, i) => {
    const n = normalizePr(pr, i, queueMap);
    if (seen.has(n.number)) throw new InputError(`PR #${n.number} appears more than once in the snapshot`);
    seen.add(n.number);
    if (n.state === 'closed' && !n.closed_at) {
      warnings.push(`PR #${n.number} is closed without closed_at; using the evaluation instant as its end`);
    }
    return n;
  });
  prs.sort((a, b) => a.number - b.number);
  return { prs, warnings };
}

/* ------------------------------------------------------------- turn machine */

const TERMINAL_OK = (ms) => Number.isFinite(ms);

/**
 * classifyTurns(pr, asOf, config) -> analysis
 *
 * Splits the PR's open lifetime into exactly one of five non-overlapping
 * buckets — draft | t1_queue_wait | t2_review_turn | t2_author_turn |
 * merge_gate — so that the bucket hours always sum to the lifetime.
 */
export function classifyTurns(pr, asOf, config = DEFAULT_CONFIG) {
  const cfg = mergeConfig(config);
  const asOfMs = toMs(asOf, 'as_of');
  const number = pr.number;
  const warnings = [];

  const createdMs = toMs(pr.created_at, `PR #${number} created_at`);

  let endMs;
  if (pr.state === 'merged') {
    if (!pr.merged_at) throw new InputError(`PR #${number} is merged but has no merged_at timestamp`);
    endMs = toMs(pr.merged_at, `PR #${number} merged_at`);
  } else if (pr.state === 'closed') {
    endMs = pr.closed_at ? toMs(pr.closed_at, `PR #${number} closed_at`) : asOfMs;
  } else {
    endMs = asOfMs;
  }
  if (endMs < createdMs) throw new InputError(`PR #${number} ends before it was created`);

  const readyMs = pr.ready_for_review_at ? toMs(pr.ready_for_review_at, `PR #${number} ready_for_review_at`) : null;

  // Only events inside the PR's own life can move the clock.
  const events = (pr.events || [])
    .map((e) => ({ ...e, at: typeof e.at === 'number' ? e.at : toMs(e.at, `PR #${number} event timestamp`) }))
    .filter((e) => e.at >= createdMs && e.at <= endMs);

  const realEventCount = events.length;
  const hasReadyEvent = events.some((e) => e.type === 'ready_for_review');
  const startedAsDraft =
    (readyMs !== null && readyMs > createdMs) || hasReadyEvent || (pr.is_draft === true && readyMs === null);

  let turn = startedAsDraft ? 'draft' : 't1_queue_wait';

  // A ready_for_review_at marker is authoritative even when the timeline omits the event.
  if (readyMs !== null && readyMs >= createdMs && readyMs <= endMs) {
    if (!events.some((e) => e.type === 'ready_for_review' && e.at === readyMs)) {
      events.push({ type: 'ready_for_review', at: readyMs, actor_type: 'human', self: true, _synth: true });
      events.sort((a, b) => a.at - b.at || (a._synth ? 1 : 0) - (b._synth ? 1 : 0));
    }
  }

  const bucketsMs = { draft: 0, t1_queue_wait: 0, t2_review_turn: 0, t2_author_turn: 0, merge_gate: 0 };
  let segStartMs = createdMs;
  let turnStartMs = createdMs;
  let reworkRounds = 0;
  let firstHumanTouch = false;
  let ciState = 'none';

  const close = (atMs) => {
    bucketsMs[turn] += Math.max(0, atMs - segStartMs);
    segStartMs = atMs;
  };
  const transition = (atMs, next) => {
    if (next === turn) return;
    close(atMs);
    turn = next;
    turnStartMs = atMs;
  };

  for (const ev of events) {
    const at = ev.at;
    const human = ev.actor_type !== 'bot';
    switch (ev.type) {
      case 'ready_for_review':
        if (turn === 'draft') transition(at, 't1_queue_wait');
        break;
      case 'convert_to_draft':
        transition(at, 'draft');
        break;
      case 'review_requested':
        // routing metadata only: never ends T1
        if (human && turn === 't2_author_turn' && ev.self) transition(at, 't2_review_turn');
        break;
      case 'check_run':
        if (ev.conclusion) ciState = ev.conclusion;
        break;
      case 'review': {
        if (!human) break;
        if (turn === 'draft') break;
        if (!firstHumanTouch) firstHumanTouch = true;
        const rs = ev.review_state || 'commented';
        if (rs === 'changes_requested') {
          reworkRounds += 1;
          transition(at, 't2_author_turn');
        } else if (rs === 'approved') {
          transition(at, 'merge_gate');
        } else if (turn === 't1_queue_wait') {
          transition(at, 't2_review_turn');
        }
        break;
      }
      case 'comment': {
        if (!human || ev.self) break;
        if (turn === 'draft') break;
        if (!firstHumanTouch) firstHumanTouch = true;
        if (turn === 't1_queue_wait') transition(at, 't2_review_turn');
        break;
      }
      case 'commit':
        if (turn === 't2_author_turn' && human && ev.self) transition(at, 't2_review_turn');
        break;
      default:
        break;
    }
  }

  if (realEventCount === 0 && turn === 't1_queue_wait' && pr.state === 'open') {
    warnings.push(
      `PR #${number} has no events after ready_for_review; treated as still in T1 queue wait since ${toIso(readyMs ?? createdMs)}`,
    );
  }

  close(endMs);

  const h = (ms) => round1(ms / MS_PER_HOUR);
  const buckets_h = {
    draft: h(bucketsMs.draft),
    t1_queue_wait: h(bucketsMs.t1_queue_wait),
    t2_review_turn: h(bucketsMs.t2_review_turn),
    t2_author_turn: h(bucketsMs.t2_author_turn),
    merge_gate: h(bucketsMs.merge_gate),
    open_to_close: h(endMs - createdMs),
  };

  // The turn state machine is authoritative: an open PR is draft-shaped only while its
  // current turn is 'draft' (is_draft / convert_to_draft put it there; a ready_for_review
  // event takes it out again). A stale raw is_draft flag can never pin a ready PR in draft.
  const is_draft_now = turn === 'draft';
  const phase_age_h = h(endMs - turnStartMs);
  const ready_age_h = h(endMs - (readyMs !== null && readyMs <= endMs ? readyMs : createdMs));
  const threshold = turn === 'draft' ? null : cfg.thresholds_hours[turn] ?? null;
  const stale = pr.state === 'open' && !is_draft_now && threshold !== null && phase_age_h > threshold;

  return {
    number,
    title: pr.title || '',
    queue: pr.queue || FALLBACK_QUEUE,
    state: pr.state,
    is_draft_raw: pr.is_draft === true,
    is_draft_now,
    created_at: toIso(createdMs),
    ready_at: readyMs === null ? toIso(createdMs) : toIso(readyMs),
    ended_at: toIso(endMs),
    buckets_h,
    turn,
    phase_age_h,
    ready_age_h,
    rework_rounds: reworkRounds,
    ci_state: ciState,
    first_human_touch: firstHumanTouch,
    stale,
    stale_threshold_h: threshold,
    warnings,
  };
}

function toAnalyses(prs, asOf, config) {
  const list = Array.isArray(prs) ? prs : [];
  return list.map((p) => (p && p.buckets_h ? p : classifyTurns(p, asOf, config)));
}

/* ------------------------------------------------------------------- ledger */

function bucketStats(values, percentiles) {
  const xs = values.filter((v) => typeof v === 'number' && Number.isFinite(v));
  const pct = {};
  for (const p of percentiles) pct[String(p)] = percentile(xs, p);
  return {
    n: xs.length,
    total_h: round1(xs.reduce((a, b) => a + b, 0)),
    median_h: percentile(xs, 50),
    p75_h: percentile(xs, 75),
    p90_h: percentile(xs, 90),
    pct,
  };
}

export function computeLittleLaw(prsOrAnalyses, asOf) {
  const asOfMs = toMs(asOf, 'as_of');
  const analyses = toAnalyses(prsOrAnalyses, asOf, DEFAULT_CONFIG);
  const merged = analyses.filter((a) => a.state === 'merged');
  const openNonDraft = analyses.filter((a) => a.state === 'open' && !a.is_draft_now);

  const createdMs = analyses.map((a) => toMs(a.created_at, 'created_at'));
  const earliest = createdMs.length ? Math.min(...createdMs) : asOfMs;
  const window_days = round2(Math.max(0, (asOfMs - earliest) / MS_PER_DAY));
  const arrival_rate_per_day = window_days > 0 ? round2(analyses.length / window_days) : 0;

  const mean_sojourn_h = merged.length ? round1(mean(merged.map((a) => a.buckets_h.open_to_close))) : null;
  const predicted_wip =
    mean_sojourn_h === null ? null : round2((arrival_rate_per_day * mean_sojourn_h) / 24);
  const observed_wip = openNonDraft.length;

  let drift = 0;
  let verdict = 'consistent';
  if (predicted_wip !== null) {
    const denom = Math.max(observed_wip, 1);
    drift = round2((observed_wip - predicted_wip) / denom);
    if (Math.abs(observed_wip - predicted_wip) / denom > 0.25) {
      verdict = observed_wip > predicted_wip ? 'wip_drift_high' : 'wip_drift_low';
    }
  }

  const t1Values = merged.map((a) => a.buckets_h.t1_queue_wait);
  const t1_median_h = percentile(t1Values, 50) ?? 0;
  const wip_removed_if_t1_halved = round2((arrival_rate_per_day * (t1_median_h / 2)) / 24);

  return {
    window_days,
    arrival_rate_per_day,
    mean_sojourn_h,
    predicted_wip,
    observed_wip,
    drift,
    verdict,
    wip_removed_if_t1_halved,
    t1_median_h,
    arrivals: analyses.length,
    merged_in_window: merged.length,
  };
}

export function computeLedger(prs, asOf, config = DEFAULT_CONFIG) {
  const cfg = mergeConfig(config);
  const pcts = cfg.percentiles;
  const analyses = toAnalyses(prs, asOf, cfg);
  const merged = analyses.filter((a) => a.state === 'merged');
  const open = analyses.filter((a) => a.state === 'open');
  const openDraft = open.filter((a) => a.is_draft_now);
  const openNonDraft = open.filter((a) => !a.is_draft_now);

  const by_bucket = {};
  for (const key of BUCKET_KEYS) {
    by_bucket[key] = bucketStats(merged.map((a) => a.buckets_h[key]), pcts);
  }

  const totals = {
    t1: round1(merged.reduce((s, a) => s + a.buckets_h.t1_queue_wait, 0)),
    t2_review: round1(merged.reduce((s, a) => s + a.buckets_h.t2_review_turn, 0)),
    t2_author: round1(merged.reduce((s, a) => s + a.buckets_h.t2_author_turn, 0)),
    merge_gate: round1(merged.reduce((s, a) => s + a.buckets_h.merge_gate, 0)),
  };
  const totalTurns = totals.t1 + totals.t2_review + totals.t2_author + totals.merge_gate;
  const share = (v) => (totalTurns > 0 ? round3(v / totalTurns) : 0);
  const wait_share = {
    t1: share(totals.t1),
    t2_review: share(totals.t2_review),
    t2_author: share(totals.t2_author),
    merge_gate: share(totals.merge_gate),
  };

  const rounds = merged.map((a) => a.rework_rounds);
  const multiRound = rounds.filter((r) => r >= 1).length;

  const queueIds = Array.from(new Set(analyses.map((a) => a.queue))).sort();
  const by_queue = queueIds.map((q) => {
    const qMerged = merged.filter((a) => a.queue === q);
    const qOpen = openNonDraft.filter((a) => a.queue === q);
    const t1 = qMerged.map((a) => a.buckets_h.t1_queue_wait);
    const t2 = qMerged.map((a) => a.buckets_h.t2_review_turn + a.buckets_h.t2_author_turn);
    return {
      queue: q,
      is_fallback: q === FALLBACK_QUEUE,
      merged_prs: qMerged.length,
      t1_median_h: percentile(t1, 50),
      t1_p90_h: percentile(t1, 90),
      t2_median_h: percentile(t2, 50),
      lifetime_p90_h: percentile(
        qMerged.map((a) => a.buckets_h.open_to_close),
        90,
      ),
      rework_rounds_median: percentile(
        qMerged.map((a) => a.rework_rounds),
        50,
      ),
      open_now: qOpen.length,
      stale_now: qOpen.filter((a) => a.stale).length,
      multi_round_share: qMerged.length
        ? round2(qMerged.filter((a) => a.rework_rounds >= 1).length / qMerged.length)
        : 0,
    };
  });

  const wip_by_turn = {};
  for (const t of TURN_ORDER) wip_by_turn[t] = 0;
  for (const a of openNonDraft) {
    wip_by_turn[a.turn] = (wip_by_turn[a.turn] || 0) + 1;
  }

  const wip_by_queue = {};
  for (const q of queueIds) wip_by_queue[q] = 0;
  for (const a of openNonDraft) wip_by_queue[a.queue] = (wip_by_queue[a.queue] || 0) + 1;

  const openT1Ages = openNonDraft
    .filter((a) => a.turn === 't1_queue_wait')
    .map((a) => a.phase_age_h)
    .sort((a, b) => a - b);

  const completed = {
    n: merged.length,
    median_h: percentile(
      merged.map((a) => a.buckets_h.open_to_close),
      50,
    ),
    p75_h: percentile(
      merged.map((a) => a.buckets_h.open_to_close),
      75,
    ),
    p90_h: percentile(
      merged.map((a) => a.buckets_h.open_to_close),
      90,
    ),
    t1_median_h: percentile(
      merged.map((a) => a.buckets_h.t1_queue_wait),
      50,
    ),
    t1_p90_h: percentile(
      merged.map((a) => a.buckets_h.t1_queue_wait),
      90,
    ),
    t2_median_h: percentile(
      merged.map((a) => a.buckets_h.t2_review_turn + a.buckets_h.t2_author_turn),
      50,
    ),
    t2_p90_h: percentile(
      merged.map((a) => a.buckets_h.t2_review_turn + a.buckets_h.t2_author_turn),
      90,
    ),
  };

  return {
    completed,
    by_bucket,
    wait_share,
    multi_round_share: merged.length ? round2(multiRound / merged.length) : 0,
    rework_rounds: {
      median: percentile(rounds, 50),
      p90: percentile(rounds, 90),
      total: rounds.reduce((a, b) => a + b, 0),
    },
    by_queue,
    open_snapshot: {
      open_non_draft: openNonDraft.length,
      open_draft: openDraft.length,
      closed_unmerged: analyses.filter((a) => a.state === 'closed').length,
      wip_by_turn,
      wip_by_queue,
    },
    open_t1_ages_h: openT1Ages,
    wip_cap: cfg.wip_cap,
    little_law: computeLittleLaw(analyses, asOf),
  };
}

/* -------------------------------------------------------------------- board */

export function truncTitle(title, max = 56) {
  const s = String(title ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (s.length <= max) return s;
  return s.slice(0, max - 3).trimEnd() + '...';
}

export function buildBoard(prs, asOf, config = DEFAULT_CONFIG) {
  const cfg = mergeConfig(config);
  const asOfMs = toMs(asOf, 'as_of');
  const analyses = toAnalyses(prs, asOf, cfg);
  const openNonDraft = analyses.filter((a) => a.state === 'open' && !a.is_draft_now);

  const lanes = TURN_ORDER.map((turn) => {
    const threshold = cfg.thresholds_hours[turn] ?? null;
    const items = openNonDraft
      .filter((a) => a.turn === turn)
      .sort((a, b) => b.phase_age_h - a.phase_age_h || a.number - b.number)
      .map((a) => ({
        ref: `#${a.number}`,
        number: a.number,
        title_truncated_56: truncTitle(a.title, 56),
        queue: a.queue,
        is_unowned: a.queue === FALLBACK_QUEUE,
        turn,
        phase_age_h: a.phase_age_h,
        ready_age_h: a.ready_age_h,
        rework_rounds: a.rework_rounds,
        ci_state: a.ci_state,
        threshold_h: threshold,
        stale: a.stale,
        priority: a.stale ? 'stale' : 'active',
      }));
    return {
      turn,
      label: LANE_LABELS[turn],
      threshold_h: threshold,
      count: items.length,
      stale_count: items.filter((i) => i.stale).length,
      oldest_phase_age_h: items.length ? Math.max(...items.map((i) => i.phase_age_h)) : 0,
      items,
      stale_items: items.filter((i) => i.stale),
    };
  });

  const board = {
    as_of: toIso(asOfMs),
    stale_total: lanes.reduce((s, l) => s + l.stale_count, 0),
    lanes,
    digest_text: '',
  };
  board.digest_text = buildDigest(board);
  return board;
}

function fmtH(x) {
  const r = Math.round(Number(x) * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

export function buildDigest(board) {
  const lines = [];
  lines.push(`Review Wait Ledger — public stale-queue digest (as of ${board.as_of})`);
  let n = 0;
  for (const lane of board.lanes) {
    for (const item of lane.stale_items) {
      n += 1;
      lines.push(
        `[${lane.label} >${fmtH(lane.threshold_h)}h] ${item.ref} ${item.queue} — ${fmtH(item.phase_age_h)}h ${
          LANE_PHRASES[lane.turn]
        } ("${item.title_truncated_56}")`,
      );
    }
  }
  if (n === 0) {
    lines.push('No stale PRs in any lane at this instant.');
  } else {
    lines.push(
      `${n} stale PR${n === 1 ? '' : 's'} across ${board.lanes.filter((l) => l.stale_count > 0).length} lane${
        board.lanes.filter((l) => l.stale_count > 0).length === 1 ? '' : 's'
      }. One aggregated broadcast to the public team channel — no direct messages.`,
    );
  }
  lines.push('No individual reviewers are named. Queues only.');
  return lines.join('\n');
}

/* ------------------------------------------------------------- what-if lever */

export function simulateT1Cut(ledger, opts = {}) {
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const reduceT1Fraction = clamp(Number(opts.reduceT1Fraction ?? 0.5), 0, 0.95);
  const arrivalMultiplier = clamp(Number(opts.arrivalMultiplier ?? 1), 0.1, 5);
  const t1ThresholdH = Number(opts.t1ThresholdH ?? 8);

  const ll = ledger.little_law || {};
  const medianT1 = Number(ll.t1_median_h ?? 0);
  const meanSojourn = Number(ll.mean_sojourn_h ?? 0);
  const lambda = Number(ll.arrival_rate_per_day ?? 0) * arrivalMultiplier;

  const newSojourn = Math.max(0, meanSojourn - medianT1 * reduceT1Fraction);
  const predictedWip = round2((lambda * newSojourn) / 24);
  const wipAvoided = round2((lambda * medianT1 * reduceT1Fraction) / 24);

  const ages = (ledger.open_t1_ages_h || []).map((a) => a * (1 - reduceT1Fraction));
  const staleCount = ages.filter((a) => a > t1ThresholdH).length;
  const under = ages.filter((a) => a <= t1ThresholdH).length;
  const pctUnderThreshold = ages.length === 0 ? 100 : round1((under / ages.length) * 100);

  return {
    reduceT1Fraction,
    arrivalMultiplier,
    t1ThresholdH,
    predictedWip,
    wipAvoided,
    staleCount,
    openT1Count: ages.length,
    pctUnderThreshold,
    counterfactualSojournH: round1(newSojourn),
  };
}

/* ------------------------------------------------------------------ report */

export function buildReport({ prs, warnings = [], asOf, config = DEFAULT_CONFIG, inputs = {} }) {
  const cfg = mergeConfig(config);
  const asOfMs = toMs(asOf, 'as_of');
  const ledger = computeLedger(prs, asOfMs, cfg);
  const board = buildBoard(prs, asOfMs, cfg);
  const allWarnings = [...warnings];
  for (const pr of prs) {
    const a = classifyTurns(pr, asOfMs, cfg);
    for (const w of a.warnings) allWarnings.push(w);
  }
  const uniq = Array.from(new Set(allWarnings));
  return {
    schema: SCHEMA,
    generated_at: toIso(asOfMs),
    as_of: toIso(asOfMs),
    inputs: {
      snapshot: inputs.snapshot ?? null,
      queues: inputs.queues ?? null,
      config: inputs.config ?? null,
      pr_count: prs.length,
      queue_count: ledger.by_queue.length,
      event_count: prs.reduce((s, p) => s + (p.events ? p.events.length : 0), 0),
      as_of_source: inputs.as_of_source ?? 'explicit',
    },
    ledger,
    board,
    privacy: {
      identities_emitted: false,
      note: 'Author and reviewer logins are consumed at parse time to derive boolean actor roles and dropped before any metric is computed. Every grouping key is a queue id, PR number, repo name, or turn name.',
    },
    warnings: uniq,
  };
}

/* ----------------------------------------------------------------- renders */

function pad(s, n) {
  const str = String(s);
  return str.length >= n ? str : str + ' '.repeat(n - str.length);
}
function padL(s, n) {
  const str = String(s);
  return str.length >= n ? str : ' '.repeat(n - str.length) + str;
}
function fmtNum(v, digits = 1) {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return '—';
  const n = Number(v);
  return Number.isInteger(n) ? String(n) : n.toFixed(digits);
}
function fmtPct(x) {
  return `${(Number(x) * 100).toFixed(1)}%`;
}

export function headlineSentence(result) {
  const l = result.ledger;
  const t1 = l.wait_share.t1;
  const medT1 = l.completed.t1_median_h;
  const stale = result.board.stale_total;
  if (l.completed.n === 0) {
    return `No merged PRs yet — ${l.open_snapshot.open_non_draft} PRs are open and ${stale} of them are past their turn threshold.`;
  }
  return `${fmtPct(t1)} of a merged PR's open life is spent waiting for someone to look at it for the first time (median T1 ${fmtNum(
    medT1,
  )}h of ${fmtNum(l.completed.median_h)}h total); ${stale} open PR${stale === 1 ? '' : 's'} ${
    stale === 1 ? 'sits' : 'sit'
  } past their turn threshold right now.`;
}

function sectionFlags(opts) {
  const section = (opts && opts.section) || 'all';
  return { wantLedger: section !== 'board', wantBoard: section !== 'ledger', section };
}

export function renderHuman(result, opts = {}) {
  const { wantLedger, wantBoard } = sectionFlags(opts);
  const l = result.ledger;
  const b = result.board;
  const ll = l.little_law;
  const out = [];
  out.push('Review Wait Ledger — T1/T2 Turn Clock & Public Stale-Queue Broadcast');
  out.push(`as of ${result.as_of} · schema ${result.schema}`);
  out.push(
    `${result.inputs.pr_count} PRs · ${l.completed.n} merged · ${l.open_snapshot.open_non_draft} open · ${l.open_snapshot.open_draft} draft · ${l.open_snapshot.closed_unmerged} closed-unmerged`,
  );
  out.push('');
  out.push(`READ THIS FIRST: ${headlineSentence(result)}`);
  out.push('');

  if (wantLedger) {
    out.push('WAIT LEDGER (merged PRs, hours)');
    out.push('  bucket               n    total   median      p75      p90   share of open life');
    const shareOf = {
      draft: null,
      t1_queue_wait: l.wait_share.t1,
      t2_review_turn: l.wait_share.t2_review,
      t2_author_turn: l.wait_share.t2_author,
      merge_gate: l.wait_share.merge_gate,
      open_to_close: null,
    };
    for (const key of BUCKET_KEYS) {
      const s = l.by_bucket[key];
      out.push(
        `  ${pad(key, 19)}${padL(s.n, 3)}${padL(fmtNum(s.total_h), 9)}${padL(fmtNum(s.median_h), 9)}${padL(
          fmtNum(s.p75_h),
          9,
        )}${padL(fmtNum(s.p90_h), 9)}   ${shareOf[key] === null ? '' : fmtPct(shareOf[key])}`,
      );
    }
    out.push('');
    out.push(
      `  failure demand: rework rounds median ${fmtNum(l.rework_rounds.median)} · p90 ${fmtNum(
        l.rework_rounds.p90,
      )} · total ${l.rework_rounds.total} · multi-round share of merged ${fmtPct(l.multi_round_share)}`,
    );
    out.push('');
    out.push('PER-QUEUE LEDGER (queue is the unit of accountability)');
    out.push('  queue                merged   T1 med   T1 p90   T2 med  life p90  rework med  open  stale');
    for (const q of l.by_queue) {
      out.push(
        `  ${pad(q.queue, 20)}${padL(q.merged_prs, 7)}${padL(fmtNum(q.t1_median_h), 9)}${padL(
          fmtNum(q.t1_p90_h),
          9,
        )}${padL(fmtNum(q.t2_median_h), 9)}${padL(fmtNum(q.lifetime_p90_h), 10)}${padL(
          fmtNum(q.rework_rounds_median),
          12,
        )}${padL(q.open_now, 6)}${padL(q.stale_now, 7)}`,
      );
    }
    out.push('');
    out.push("LITTLE'S LAW  (WIP = arrival rate × sojourn time)");
    out.push(
      `  arrivals ${fmtNum(ll.arrival_rate_per_day, 2)}/day over ${fmtNum(ll.window_days, 2)} days · mean sojourn ${fmtNum(
        ll.mean_sojourn_h,
      )}h · predicted WIP ${fmtNum(ll.predicted_wip, 2)} vs observed ${ll.observed_wip} → ${ll.verdict} (drift ${fmtNum(
        ll.drift,
        2,
      )})`,
    );
    out.push(
      `  cutting median T1 (${fmtNum(ll.t1_median_h)}h) in half removes ${fmtNum(
        ll.wip_removed_if_t1_halved,
        2,
      )} PRs of inventory at the same arrival rate · WIP cap ${l.wip_cap} · open non-draft ${l.open_snapshot.open_non_draft}`,
    );
    out.push('');
  }

  if (wantBoard) {
    out.push(`PUBLIC QUEUE BOARD — ${b.stale_total} stale of ${l.open_snapshot.open_non_draft} open non-draft PRs`);
    for (const lane of b.lanes) {
      out.push(
        `  ${lane.label} (threshold ${fmtH(lane.threshold_h)}h) — ${lane.count} open, ${lane.stale_count} stale, oldest ${fmtH(
          lane.oldest_phase_age_h,
        )}h`,
      );
      for (const item of lane.items) {
        out.push(
          `    ${item.stale ? 'STALE' : 'ok   '} ${pad(item.ref, 7)}${pad(item.queue, 18)}${padL(
            fmtH(item.phase_age_h) + 'h',
            8,
          )}  ci:${pad(item.ci_state, 8)}${item.is_unowned ? ' [unowned queue]' : ''} ${item.title_truncated_56}`,
        );
      }
      if (lane.count === 0) out.push('    (empty)');
    }
    out.push('');
    out.push('PUBLIC DIGEST (paste into the team channel)');
    for (const line of b.digest_text.split('\n')) out.push('  ' + line);
    out.push('');
  }

  if (result.warnings.length) {
    out.push('WARNINGS');
    for (const w of result.warnings) out.push('  - ' + w);
    out.push('');
  }
  out.push(
    'CRT: R2/C11 unowned queue · C26/C15 hidden DM routing → U1a T1 starvation + U1b iteration rounds → U1 nobody owns end-to-end wait → U13 failure demand · U2/U5 batch spiral → U15/E40/E51 PR volume without customer-value throughput',
  );
  out.push('No individual reviewers or authors are named anywhere in this output. Queues only.');
  return out.join('\n');
}

export function renderMarkdown(result, opts = {}) {
  const { wantLedger, wantBoard } = sectionFlags(opts);
  const l = result.ledger;
  const b = result.board;
  const ll = l.little_law;
  const out = [];
  out.push(`## Review Wait Ledger — as of ${result.as_of}`);
  out.push('');
  out.push(`_${headlineSentence(result)}_`);
  out.push('');

  if (wantBoard) {
    out.push('### Public stale-queue digest (paste-ready)');
    out.push('');
    out.push('```');
    out.push(b.digest_text);
    out.push('```');
    out.push('');
  }

  if (wantLedger) {
    out.push('### Turn clock (merged PRs, hours)');
    out.push('');
    out.push('| bucket | n | total | median | p75 | p90 | share of open life |');
    out.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
    const shareOf = {
      draft: '—',
      t1_queue_wait: fmtPct(l.wait_share.t1),
      t2_review_turn: fmtPct(l.wait_share.t2_review),
      t2_author_turn: fmtPct(l.wait_share.t2_author),
      merge_gate: fmtPct(l.wait_share.merge_gate),
      open_to_close: '—',
    };
    for (const key of BUCKET_KEYS) {
      const s = l.by_bucket[key];
      out.push(
        `| ${key} | ${s.n} | ${fmtNum(s.total_h)} | ${fmtNum(s.median_h)} | ${fmtNum(s.p75_h)} | ${fmtNum(s.p90_h)} | ${shareOf[key]} |`,
      );
    }
    out.push('');
    out.push('### Per-queue ledger');
    out.push('');
    out.push('| queue | merged | T1 median | T1 p90 | T2 median | lifetime p90 | rework median | open | stale |');
    out.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
    for (const q of l.by_queue) {
      out.push(
        `| ${q.queue}${q.is_fallback ? ' _(unowned)_' : ''} | ${q.merged_prs} | ${fmtNum(q.t1_median_h)} | ${fmtNum(
          q.t1_p90_h,
        )} | ${fmtNum(q.t2_median_h)} | ${fmtNum(q.lifetime_p90_h)} | ${fmtNum(
          q.rework_rounds_median,
        )} | ${q.open_now} | ${q.stale_now} |`,
      );
    }
    out.push('');
    out.push("### Little's Law");
    out.push('');
    out.push(`- arrival rate: **${fmtNum(ll.arrival_rate_per_day, 2)} PR/day** over ${fmtNum(ll.window_days, 2)} days`);
    out.push(
      `- mean sojourn (merged): **${fmtNum(ll.mean_sojourn_h)}h** → predicted WIP **${fmtNum(ll.predicted_wip, 2)}**`,
    );
    out.push(
      `- observed open non-draft WIP: **${ll.observed_wip}** → verdict **${ll.verdict}** (drift ${fmtNum(ll.drift, 2)})`,
    );
    out.push(
      `- halving median T1 (${fmtNum(ll.t1_median_h)}h) avoids **${fmtNum(
        ll.wip_removed_if_t1_halved,
        2,
      )} PRs** of inventory (ΔWIP = λ·ΔT1)`,
    );
    out.push(`- WIP cap (rope): ${l.wip_cap}; open non-draft WIP now: ${l.open_snapshot.open_non_draft}`);
    out.push('');
  }

  if (wantBoard) {
    out.push('### Queue board');
    out.push('');
    for (const lane of b.lanes) {
      out.push(
        `**${lane.label}** — threshold ${fmtH(lane.threshold_h)}h · ${lane.count} open · ${lane.stale_count} stale`,
      );
      out.push('');
      if (lane.items.length === 0) {
        out.push('_empty_');
      } else {
        out.push('| PR | queue | phase age | threshold | rework | CI | flag | title |');
        out.push('| --- | --- | ---: | ---: | ---: | --- | --- | --- |');
        for (const item of lane.items) {
          out.push(
            `| ${item.ref} | ${item.queue}${item.is_unowned ? ' (unowned)' : ''} | ${fmtH(item.phase_age_h)}h | ${fmtH(
              item.threshold_h,
            )}h | ${item.rework_rounds} | ${item.ci_state} | ${item.stale ? '**STALE**' : 'ok'} | ${item.title_truncated_56.replace(
              /\|/g,
              '/',
            )} |`,
          );
        }
      }
      out.push('');
    }
  }

  out.push('---');
  out.push('');
  out.push(
    'CRT nodes: `R2`/`C11` unowned queue · `C26`/`C15` hidden DM routing → `U1a` T1 queue starvation + `U1b` T2 iteration rounds → `U1` nobody owns end-to-end wait → `U13` failure demand · `U2`/`U5` batch-size spiral → `U15`/`E40`/`E51` PR volume without customer-value throughput.',
  );
  out.push('');
  out.push('No individual reviewers or authors are named in this ledger. Queue is the unit of accountability.');
  return out.join('\n');
}

export const renderPlain = renderHuman;

export default {
  SCHEMA,
  TURN_ORDER,
  LANE_LABELS,
  BUCKET_KEYS,
  DEFAULT_CONFIG,
  InputError,
  percentile,
  round1,
  round2,
  normalizeSnapshot,
  classifyTurns,
  computeLedger,
  computeLittleLaw,
  buildBoard,
  buildDigest,
  buildReport,
  simulateT1Cut,
  renderHuman,
  renderMarkdown,
  headlineSentence,
  resolveQueue,
  truncTitle,
};
