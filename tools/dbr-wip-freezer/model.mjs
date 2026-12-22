export const DEFAULT_FREEZE_RATIO = 0.25;

const DAY_MS = 86_400_000;
const KINDS = ['branch', 'pr', 'epic'];
const STAGES = ['backlog', 'upstream', 'review', 'validation', 'frozen', 'closed'];
const DEMAND = ['value', 'failure', 'unclassified'];
const VERIFICATION = ['ready', 'passed', 'pending', 'failed'];
const READINESS = ['No evidence', 'Verification only', 'Customer linked', 'Full kit'];

function object(value, path) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${path} must be an object`);
  }
  return value;
}

function nonempty(value, path) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${path} must be a nonempty string`);
  }
  return value;
}

function choice(value, allowed, path) {
  if (!allowed.includes(value)) {
    throw new Error(`${path} must be one of ${allowed.join(', ')}`);
  }
  return value;
}

function count(value, path, minimum = 0) {
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new Error(`${path} must be a whole number of at least ${minimum}`);
  }
  return value;
}

function timestamp(value, path) {
  const iso = typeof value === 'string'
    && /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.(\d{1,3}))?Z$/.exec(value);
  const time = Date.parse(value);
  if (!iso || !Number.isFinite(time)
    || new Date(time).toISOString() !== `${iso[1]}.${(iso[2] ?? '').padEnd(3, '0')}Z`) {
    throw new Error(`${path} must be a valid UTC timestamp such as 2026-12-01T09:00:00Z`);
  }
  return time;
}

function rankItem(item, index, asOf, ids) {
  const path = `items[${index}]`;
  object(item, path);
  const id = nonempty(item.id, `${path}.id`);
  if (ids.has(id)) throw new Error(`Duplicate item id ${JSON.stringify(id)}`);
  ids.add(id);

  const title = nonempty(item.title, `${path}.title`);
  const kind = choice(item.kind, KINDS, `${path}.kind`);
  const stage = choice(item.stage, STAGES, `${path}.stage`);
  const opened = timestamp(item.openedAt, `${path}.openedAt`);
  if (opened > asOf) throw new Error(`${path}.openedAt is after asOf`);

  const customer = item.customer == null ? null : {
    ref: nonempty(object(item.customer, `${path}.customer`).ref, `${path}.customer.ref`),
    demand: choice(item.customer.demand, DEMAND, `${path}.customer.demand`),
  };
  const verification = item.verification == null ? null : {
    ref: nonempty(object(item.verification, `${path}.verification`).ref, `${path}.verification.ref`),
    status: choice(item.verification.status, VERIFICATION, `${path}.verification.status`),
  };
  const verified = verification?.status === 'ready' || verification?.status === 'passed';
  const readiness = (customer ? 2 : 0) + (verified ? 1 : 0);
  return {
    id, title, kind, stage, openedAt: item.openedAt,
    ageDays: (asOf - opened) / DAY_MS,
    readiness,
    readinessLabel: READINESS[readiness],
    demand: customer?.demand ?? 'unclassified',
    customer,
    verification,
  };
}

function comparePriority(a, b) {
  if (a.readiness !== b.readiness) return b.readiness - a.readiness;
  if (a.ageDays !== b.ageDays) return b.ageDays - a.ageDays;
  return a.id < b.id ? -1 : Number(a.id > b.id);
}

function planRelease(target, atConstraint, inbound, readyBacklog) {
  const committed = atConstraint + inbound;
  const freeSlots = Math.max(0, target - committed);
  const candidates = readyBacklog.slice(0, freeSlots);
  return {
    atConstraint, inbound, committed, freeSlots,
    count: candidates.length,
    signal: candidates.length ? `RELEASE ${candidates.length}` : 'HOLD',
    reason: candidates.length ? null : freeSlots ? 'No full-kit backlog' : 'Buffer commitments meet the target',
    candidates,
  };
}

export function estimateLeadTime(wip, rate) {
  return rate > 0 ? wip / rate : null;
}

export function analyze(snapshot, { freezeRatio = DEFAULT_FREEZE_RATIO, bufferSize } = {}) {
  object(snapshot, 'Snapshot');
  const name = nonempty(snapshot.name, 'name');
  const asOf = timestamp(snapshot.asOf, 'asOf');
  if (!Number.isFinite(freezeRatio) || freezeRatio < 0 || freezeRatio > 1) {
    throw new Error('freezeRatio must be between 0 and 1');
  }

  const constraint = object(snapshot.constraint, 'constraint');
  const stage = choice(constraint.stage, ['review', 'validation'], 'constraint.stage');
  const configuredTarget = count(constraint.bufferSize, 'constraint.bufferSize');
  const target = bufferSize === undefined ? configuredTarget : count(bufferSize, 'bufferSize');

  const flow = object(snapshot.flow, 'flow');
  const windowDays = count(flow.windowDays, 'flow.windowDays', 1);
  const constraintCompleted = count(flow.constraintCompleted, 'flow.constraintCompleted');
  const delivered = object(flow.delivered, 'flow.delivered');
  const demand = Object.fromEntries(DEMAND.map(key => [key, count(delivered[key], `flow.delivered.${key}`)]));
  const completed = count(demand.value + demand.failure + demand.unclassified, 'Total deliveries');
  const deliveryRate = completed / windowDays;

  if (!Array.isArray(snapshot.items)) throw new Error('items must be an array');
  const ids = new Set();
  const ranked = snapshot.items.map((item, index) => rankItem(item, index, asOf, ids)).sort(comparePriority);
  const upstreamStages = stage === 'review' ? ['upstream'] : ['upstream', 'review'];
  // Work already in review stays active even when validation is the constraint.
  const upstream = ranked.filter(item => item.stage === 'upstream');
  const alreadyFrozen = ranked.filter(item => item.stage === 'frozen');
  const active = ranked.filter(item => ['upstream', 'review', 'validation'].includes(item.stage));
  const started = active.length + alreadyFrozen.length;
  const freezeTarget = Math.round(started * freezeRatio);
  const remainingFreezeTarget = Math.max(0, freezeTarget - alreadyFrozen.length);
  const freezeCandidates = upstream.slice().reverse().slice(0, remainingFreezeTarget);
  const frozenIds = new Set(freezeCandidates.map(item => item.id));
  const activeQueue = active.filter(item => !frozenIds.has(item.id));
  const afterWip = activeQueue.length;

  const backlog = ranked.filter(item => item.stage === 'backlog');
  const readyBacklog = backlog.filter(item => item.readiness === 3);
  const atConstraint = active.filter(item => item.stage === stage).length;
  const inbound = active.filter(item => upstreamStages.includes(item.stage)).length;

  return {
    name, asOf: snapshot.asOf,
    freeze: {
      ratio: freezeRatio, target: freezeTarget, started,
      unfilled: remainingFreezeTarget - freezeCandidates.length,
      candidates: freezeCandidates, alreadyFrozen,
    },
    activeQueue, backlog,
    constraint: {
      stage, bufferSize: target, completed: constraintCompleted,
      rate: constraintCompleted / windowDays,
      current: planRelease(target, atConstraint, inbound, readyBacklog),
      afterFreeze: planRelease(target, atConstraint, inbound - freezeCandidates.length, readyBacklog),
    },
    flow: {
      windowDays, completed, delivered: demand, rate: deliveryRate,
      currentWip: active.length, projectedWip: afterWip,
      currentLeadDays: estimateLeadTime(active.length, deliveryRate),
      projectedLeadDays: estimateLeadTime(afterWip, deliveryRate),
    },
  };
}
