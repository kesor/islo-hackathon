/* Shared ranking logic; also embedded in index.html for offline use. */
(function (root) {
  'use strict';
  function rank(input, freezeShare = 0.25) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Input must be an object');
    if (typeof freezeShare !== 'number' || !Number.isFinite(freezeShare)) throw new TypeError('freezeShare must be a finite number');
    if (freezeShare < 0 || freezeShare > 1) throw new RangeError('freezeShare must be between 0 and 1');
    const number = (n, name) => {
      if (typeof n !== 'number' || !Number.isFinite(n)) throw new TypeError(name + ' must be a finite number');
      if (n < 0) throw new RangeError(name + ' must be non-negative');
      return n;
    };
    const date = (value, name) => {
      if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(Date.parse(value)).toISOString().slice(0, 10) !== value.slice(0, 10)) throw new TypeError(name + ' must be an ISO date or UTC timestamp');
      return Date.parse(value);
    };
    const asOf = date(input.as_of, 'as_of');
    const median = number(input.median_review_minutes_per_round, 'median_review_minutes_per_round');
    if (median === 0) throw new RangeError('median_review_minutes_per_round must be positive');
    if (!Array.isArray(input.streams)) throw new TypeError('streams must be an array');
    const ids = new Set();
    const rows = input.streams.map((s) => {
      if (!s || typeof s !== 'object' || Array.isArray(s)) throw new TypeError('stream must be an object');
      if (typeof s.id !== 'string' || !s.id.trim()) throw new TypeError('stream id must be a non-empty string');
      if (ids.has(s.id)) throw new RangeError('duplicate stream id: ' + s.id);
      ids.add(s.id);
      if (s.state !== 'open' && s.state !== 'landed') throw new TypeError('state must be open or landed');
      const created = date(s.created_at, 'created_at');
      if (created > asOf) throw new RangeError('created_at cannot be after as_of');
      const sunk = number(s.sunk_review_minutes, 'sunk_review_minutes');
      const rounds = number(s.remaining_rounds, 'remaining_rounds');
      const remaining = rounds * median;
      if (!Number.isFinite(remaining) || !Number.isFinite(sunk + remaining)) throw new RangeError('review minutes exceed supported range');
      return {id: s.id, state: s.state, created_at: s.created_at, sunk_review_minutes: sunk, remaining_review_minutes: remaining, completion: sunk === 0 ? 0 : sunk / (sunk + remaining), _created: created};
    }).filter(s => s.state === 'open');
    rows.sort((a, b) => a.completion - b.completion || b._created - a._created || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const freeze_count = Math.floor(rows.length * freezeShare);
    const streams = rows.map(({state, _created, ...s}, i) => ({...s, frozen: i < freeze_count}));
    const stranded_review_minutes = streams.slice(0, freeze_count).reduce((sum, s) => sum + s.sunk_review_minutes, 0);
    if (!Number.isFinite(stranded_review_minutes)) throw new RangeError('stranded minutes exceed supported range');
    return {as_of: input.as_of, median_review_minutes_per_round: median, freeze_share: freezeShare, open_count: streams.length, freeze_count, stranded_review_minutes, streams};
  }
  root.rankReviewStreams = rank;
})(typeof globalThis !== 'undefined' ? globalThis : this);
