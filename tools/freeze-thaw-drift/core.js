(function (root) {
  'use strict';
  const people = new Set(['author', 'assignee', 'owner', 'reviewer', 'user', 'login']);
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const number = value => typeof value === 'number' && Number.isFinite(value);
  const date = value => typeof value === 'string' && /^\d{4}-\d\d-\d\d(?:T.*)?$/.test(value) && Number.isFinite(Date.parse(value));
  const count = value => Number.isSafeInteger(value) && value >= 0;
  function evaluate(snapshot) {
    const errors = [];
    function checkPeople(value, path) {
      if (Array.isArray(value)) return value.forEach((v, i) => checkPeople(v, `${path}[${i}]`));
      if (!object(value)) return;
      for (const [key, v] of Object.entries(value)) {
        if (people.has(key.toLowerCase())) errors.push(`${path}.${key}: person fields are not allowed`);
        if (key !== 'main_churn_lines') checkPeople(v, `${path}.${key}`);
      }
    }
    checkPeople(snapshot, 'snapshot');
    if (!object(snapshot)) return { ok: false, errors: ['snapshot must be an object'] };
    if (!date(snapshot.as_of)) errors.push('as_of must be a date or timestamp');
    const fraction = snapshot.freeze_fraction === undefined ? 0.25 : snapshot.freeze_fraction;
    const ceiling = snapshot.thaw_ceiling_lines === undefined ? 240 : snapshot.thaw_ceiling_lines;
    if (!number(fraction) || fraction < 0 || fraction > 1) errors.push('freeze_fraction must be between 0 and 1');
    if (!count(ceiling)) errors.push('thaw_ceiling_lines must be a nonnegative integer');
    if (!Array.isArray(snapshot.items)) errors.push('items must be an array');
    const ids = new Set();
    if (Array.isArray(snapshot.items)) snapshot.items.forEach((item, i) => {
      const p = `items[${i}]`;
      if (!object(item)) { errors.push(`${p} must be an object`); return; }
      if (typeof item.id !== 'string' || !item.id.trim()) errors.push(`${p}.id must be a nonempty string`);
      else if (ids.has(item.id)) errors.push(`${p}.id must be unique`); else ids.add(item.id);
      if (item.customer_link !== null && (typeof item.customer_link !== 'string' || !item.customer_link.trim())) errors.push(`${p}.customer_link must be null or a nonempty string`);
      if (!date(item.started_at)) errors.push(`${p}.started_at must be a date or timestamp`);
      if (!number(item.progress) || item.progress < 0 || item.progress > 1) errors.push(`${p}.progress must be between 0 and 1`);
      if (!count(item.lines_changed)) errors.push(`${p}.lines_changed must be a nonnegative integer`);
      if (!Array.isArray(item.files) || item.files.some(f => typeof f !== 'string' || !f) || new Set(item.files).size !== item.files.length) errors.push(`${p}.files must be an array of unique nonempty paths`);
      if (!object(item.main_churn_lines) || Object.entries(item.main_churn_lines).some(([k, v]) => !k || !count(v))) errors.push(`${p}.main_churn_lines must map paths to nonnegative integers`);
      if (Array.isArray(item.files) && object(item.main_churn_lines) && count(item.lines_changed)) {
        let total = item.lines_changed;
        for (const f of new Set(item.files)) if (Object.hasOwn(item.main_churn_lines, f) && count(item.main_churn_lines[f])) total += item.main_churn_lines[f];
        if (!Number.isSafeInteger(total)) errors.push(`${p} thaw batch exceeds the safe integer range`);
      }
    });
    if (errors.length) return { ok: false, errors };
    const ordered = [...snapshot.items].sort((a, b) => Number(a.customer_link !== null) - Number(b.customer_link !== null) || a.progress - b.progress || Date.parse(b.started_at) - Date.parse(a.started_at) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const target = Math.ceil(fraction * ordered.length);
    const freeze = ordered.slice(0, target).map(item => {
      const conflict_files = item.files.filter(f => Object.hasOwn(item.main_churn_lines, f) && item.main_churn_lines[f] > 0).sort();
      const thaw_batch_lines = item.lines_changed + conflict_files.reduce((sum, f) => sum + item.main_churn_lines[f], 0);
      return { id: item.id, frozen: true, reason: item.customer_link === null ? 'unlinked' : 'linked; lower progress first', thaw_batch_lines, conflict_files, action: thaw_batch_lines > ceiling ? 'rebase-and-split-before-freeze' : conflict_files.length ? 'rebase-before-freeze' : 'freeze-ready' };
    });
    const total = freeze.reduce((sum, item) => sum + item.thaw_batch_lines, 0);
    if (!Number.isSafeInteger(total)) return { ok: false, errors: ['frozen thaw batch total exceeds the safe integer range'] };
    return { ok: true, as_of: snapshot.as_of, open_items: ordered.length, freeze_target: target, thaw_ceiling_lines: ceiling, frozen_thaw_batch_lines: total, freeze_spiral_risk_count: freeze.filter(item => item.thaw_batch_lines > ceiling).length, freeze_set: freeze, keep_set_ids: ordered.slice(target).map(item => item.id) };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { evaluate };
  else root.FreezeThawDrift = { evaluate };
})(globalThis);
