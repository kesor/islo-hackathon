(function (root) {
  'use strict';
  const DAY = 86400000;
  function date(value, label) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/.test(value)) throw new Error(`Invalid ${label}`);
    const t = Date.parse(value);
    if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== value.slice(0, 10)) throw new Error(`Invalid ${label}`);
    return t;
  }
  function calculate(input) {
    if (!input || typeof input !== 'object') throw new Error('Invalid input');
    const { stages, constraint, constraintCapacityPerWeek: capacity, bufferDays, items } = input;
    if (!Array.isArray(stages) || !stages.length || stages.some(x => typeof x !== 'string' || !x) || new Set(stages).size !== stages.length || !stages.includes(constraint)) throw new Error('Invalid constraint or stages');
    if (!Number.isFinite(capacity) || capacity <= 0) throw new Error('Invalid constraintCapacityPerWeek');
    if (!Number.isFinite(bufferDays) || bufferDays < 0) throw new Error('Invalid bufferDays');
    const asOf = date(input.asOf, 'asOf');
    const windowDays = input.windowDays === undefined ? 28 : input.windowDays;
    const staleDays = input.staleDays === undefined ? 5 : input.staleDays;
    if (!Number.isFinite(windowDays) || windowDays <= 0 || !Number.isFinite(staleDays) || staleDays < 0) throw new Error('Invalid windowDays or staleDays');
    const buffer = Math.ceil(capacity / 7 * bufferDays);
    const cap = input.wipCap === undefined ? buffer + capacity : input.wipCap;
    if (!Number.isFinite(cap) || cap < 0 || (input.wipCap !== undefined && !Number.isInteger(cap))) throw new Error('Invalid wipCap');
    if (!Array.isArray(items)) throw new Error('Invalid items');
    const constraintIndex = stages.indexOf(constraint), active = [], skipped = [];
    let delivered = 0, deliveredWithOutcome = 0;
    const ids = new Set();
    for (const item of items) {
      if (!item || typeof item.id !== 'string' || !item.id || ids.has(item.id)) throw new Error('Invalid or duplicate item id');
      ids.add(item.id);
      if (item.deliveredAt != null) {
        const t = date(item.deliveredAt, `deliveredAt for ${item.id}`);
        if (t <= asOf && t > asOf - windowDays * DAY) { delivered++; if (item.outcome) deliveredWithOutcome++; }
        continue;
      }
      const stageIndex = stages.indexOf(item.stage);
      if (stageIndex < 0) { skipped.push({ id: item.id, reason: 'unknown stage' }); continue; }
      const started = date(item.startedAt, `startedAt for ${item.id}`);
      const updated = date(item.updatedAt, `updatedAt for ${item.id}`);
      if (started > asOf || updated > asOf) throw new Error(`Future date for ${item.id}`);
      active.push({ id: item.id, stage: item.stage, outcomeLinked: !!item.outcome, startedAt: item.startedAt, updatedAt: item.updatedAt, stale: asOf - updated >= staleDays * DAY, stageIndex, started });
    }
    active.sort ( (a, b) => b.stageIndex - a.stageIndex || Number(b.outcomeLinked) - Number(a.outcomeLinked) || a.started - b.started || a.id.localeCompare(b.id));
    const upstream = active.filter(x => x.stageIndex < constraintIndex);
    const freezeCount = active.length > cap ? Math.min(upstream.length, Math.ceil(active.length * 0.25)) : 0;
    const freezeIds = upstream.slice(-freezeCount || upstream.length).reverse().map(x => x.id);
    const freezeSet = new Set(freezeIds);
    const linked = active.filter(x => x.outcomeLinked).length;
    const throughputPerWeek = delivered / windowDays * 7;
    return { asOf: input.asOf, constraint, buffer, cap, wip: active.length, queuedBefore: upstream.length, startsAllowed: Math.max(0, Math.floor(Math.min(buffer - upstream.length, cap - active.length))), freezeIds, staleIds: active.filter(x => x.stale).map(x => x.id), outcomeLinkedWip: linked, unlinkedWip: active.length - linked, outcomeLinkedShare: active.length ? linked / active.length : 0, windowDays, delivered, deliveredWithOutcome, throughputPerWeek, outcomeThroughputPerWeek: deliveredWithOutcome / windowDays * 7, leadTimeDays: throughputPerWeek ? active.length / throughputPerWeek * 7 : null, items: active.map(({stageIndex, started, ...x}) => ({...x, freeze: freezeSet.has(x.id)})), skipped };
  }
  const api = { calculate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Pacer = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
