const HOUR_MS = 60 * 60 * 1000;
const HOURS_PER_DAY = 24;
const HUMAN_ACTIONS = new Set(['comment', 'review_comment', 'reviewed', 'changes_requested', 'approved']);
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function timestamp(value, path) {
  if (typeof value === 'string' && TIMESTAMP.test(value)) {
    const time = Date.parse(value);
    const day = new Date(value.slice(0, 10) + 'T00:00:00Z');
    // Date.parse can roll impossible calendar dates into the following month.
    if (Number.isFinite(time) && Number.isFinite(day.getTime()) &&
        day.toISOString().slice(0, 10) === value.slice(0, 10) && value.slice(11, 13) !== '24') {
      return time;
    }
  }
  throw new Error(path + ' must be an ISO 8601 timestamp with a time zone');
}

function changedLines(pr, path) {
  if (pr.additions == null && pr.deletions == null) return null;
  const counts = [pr.additions, pr.deletions];
  if (!counts.every(count => Number.isSafeInteger(count) && count >= 0) ||
      !Number.isSafeInteger(pr.additions + pr.deletions)) {
    throw new Error(path + ' must provide both additions and deletions as nonnegative line counts');
  }
  return pr.additions + pr.deletions;
}

function reviewCycle(pr, path, ids) {
  if (!record(pr) || !Array.isArray(pr.events)) {
    throw new Error(path + ' must be an object with an events array');
  }
  if (!((typeof pr.id === 'string' && pr.id.trim()) || Number.isSafeInteger(pr.id))) {
    throw new Error(path + '.id must be a nonempty string or an integer');
  }
  const id = String(pr.id);
  if (ids.has(id)) throw new Error(path + '.id must be unique within the queue');
  ids.add(id);

  const lines = changedLines(pr, path);
  const closed = pr.closedAt == null ? Infinity : timestamp(pr.closedAt, path + '.closedAt');
  const events = pr.events.map((event, index) => {
    const eventPath = path + '.events[' + index + ']';
    if (!record(event) || typeof event.type !== 'string') {
      throw new Error(eventPath + ' must be an object with an event type');
    }
    if (HUMAN_ACTIONS.has(event.type) && !['human', 'author', 'bot', 'unknown'].includes(event.actor)) {
      throw new Error(eventPath + '.actor must be human, author, bot, or unknown');
    }
    return {type: event.type, actor: event.actor, time: timestamp(event.at, eventPath + '.at')};
  }).sort((a, b) => a.time - b.time);

  const requestIndex = events.findIndex(event => event.type === 'review_requested' && event.time <= closed);
  if (requestIndex === -1) return null;
  const request = events[requestIndex].time;
  let firstAction = null;
  let approval = null;
  let changesRequested = false;
  // Sorting is stable, so input order breaks ties at a shared timestamp.
  for (const event of events.slice(requestIndex + 1)) {
    if (event.time > closed) break;
    if (event.actor !== 'human' || !HUMAN_ACTIONS.has(event.type)) continue;
    firstAction ??= event.time;
    if (event.type === 'approved') {
      approval = event.time;
      break;
    }
    if (event.type === 'changes_requested') changesRequested = true;
  }
  return {request, firstAction, approval, closed, changesRequested, lines};
}

function average(values) {
  return values.length ? values.reduce((total, value) => total + value, 0) / values.length : null;
}

function percentile(sorted, fraction) {
  if (!sorted.length) return null;
  const position = (sorted.length - 1) * fraction;
  const lower = Math.floor(position);
  return sorted[lower] + (sorted[Math.ceil(position)] - sorted[lower]) * (position - lower);
}

function distribution(hours) {
  hours.sort((a, b) => a - b);
  return {count: hours.length, medianHours: percentile(hours, 0.5), p90Hours: percentile(hours, 0.9)};
}

function queueStats(intervals, start, end) {
  let arrivals = 0;
  let departures = 0;
  let carryIn = 0;
  let carryOut = 0;
  let occupiedMs = 0;
  const departedHours = [];
  for (const [from, to] of intervals) {
    if (from >= start && from < end) arrivals++;
    if (to >= start && to < end) {
      departures++;
      departedHours.push((to - from) / HOUR_MS);
    }
    if (from < start && to >= start) carryIn++;
    if (from < end && to >= end) carryOut++;
    occupiedMs += Math.max(0, Math.min(to, end) - Math.max(from, start));
  }
  const durationHours = (end - start) / HOUR_MS;
  const averageWip = occupiedMs / (end - start);
  const departuresPerDay = departures / durationHours * HOURS_PER_DAY;
  return {
    arrivals, departures, carryIn, carryOut, averageWip, departuresPerDay,
    impliedWaitHours: departures ? occupiedMs / HOUR_MS / departures : null,
    observedDepartureHours: average(departedHours),
  };
}

function fraction(numerator, denominator) {
  return {numerator, denominator, share: denominator ? numerator / denominator : null};
}

function analyzeReviewQueue(input) {
  if (!record(input) || !record(input.window) || !Array.isArray(input.prs)) {
    throw new Error('Dataset must contain a window object and a prs array');
  }
  if (input.queue !== undefined && (typeof input.queue !== 'string' || !input.queue.trim())) {
    throw new Error('queue must be a nonempty string when supplied');
  }
  const {window, prs} = input;
  const start = timestamp(window.start, 'window.start');
  const end = timestamp(window.end, 'window.end');
  if (end <= start) throw new Error('window.end must be later than window.start');

  const ids = new Set();
  const awaiting = [];
  const inReview = [];
  const fullReview = [];
  const t1 = [];
  const t2 = [];
  const pairedT1 = [];
  const sizes = [];
  let requests = 0;
  let firstRoundApprovals = 0;
  let openBeforeAction = 0;
  let openAfterAction = 0;
  let closedBeforeAction = 0;
  let closedAfterAction = 0;

  prs.forEach((pr, index) => {
    const cycle = reviewCycle(pr, 'prs[' + index + ']', ids);
    if (!cycle) return;
    const {request, firstAction, approval, closed, changesRequested, lines} = cycle;
    const exit = approval ?? closed;
    awaiting.push([request, firstAction ?? exit]);
    if (firstAction !== null) inReview.push([firstAction, exit]);
    fullReview.push([request, exit]);

    if (request < start || request >= end) return;
    requests++;
    if (lines !== null) sizes.push(lines);
    if (firstAction === null || firstAction >= end) {
      if (closed < end) closedBeforeAction++;
      else openBeforeAction++;
      return;
    }
    const t1Hours = (firstAction - request) / HOUR_MS;
    t1.push(t1Hours);
    if (approval === null || approval >= end) {
      if (closed < end) closedAfterAction++;
      else openAfterAction++;
      return;
    }
    t2.push((approval - firstAction) / HOUR_MS);
    pairedT1.push(t1Hours);
    if (!changesRequested) firstRoundApprovals++;
  });

  const meanT1 = average(pairedT1);
  const meanT2 = average(t2);
  return {
    queue: input.queue ?? 'Review queue',
    window: {start: new Date(start).toISOString(), end: new Date(end).toISOString()},
    cohort: {requests, openBeforeAction, openAfterAction, closedBeforeAction, closedAfterAction},
    t1: distribution(t1),
    t2: distribution(t2),
    approvedMean: {
      t1Hours: meanT1,
      t2Hours: meanT2,
      totalHours: t2.length ? meanT1 + meanT2 : null,
    },
    heavyTail: fraction(sizes.filter(lines => lines > 200).length, sizes.length),
    rolledThroughputYield: fraction(firstRoundApprovals, t2.length),
    littleLaw: {
      awaitingAction: queueStats(awaiting, start, end),
      inReview: queueStats(inReview, start, end),
      fullReview: queueStats(fullReview, start, end),
    },
  };
}

function modelQueue(utilization, serviceHours) {
  if (!Number.isFinite(utilization) || utilization < 0 || !Number.isFinite(serviceHours) || serviceHours <= 0) {
    throw new Error('The model requires nonnegative utilization and positive service time');
  }
  return {
    waitHours: utilization < 1 ? serviceHours * utilization / (1 - utilization) : null,
    arrivalsPerHour: utilization / serviceHours,
    capacityPerHour: 1 / serviceHours,
  };
}

export {analyzeReviewQueue, modelQueue};
