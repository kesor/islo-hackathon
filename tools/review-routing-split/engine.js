/* Pure aggregate calculations, shared by Node and the standalone page. */
(function (root) {
  'use strict';
  const H = 3600000;
  function date(value, name, optional = false) {
    if (optional && (value === null || value === undefined)) return null;
    if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value) || !Number.isFinite(Date.parse(value))) throw Error('Invalid ' + name);
    return Date.parse(value);
  }
  function percentile(a, p) { if (!a.length) return null; const b = [...a].sort((x,y)=>x-y); return b[Math.ceil(p*b.length)-1]; }
  function analyze(input, options = {}) {
    const sla = options.slaHours ?? 4, min = options.minN ?? 20, cut = options.sizeCut ?? 50;
    if (!(Number.isFinite(sla) && sla > 0 && Number.isInteger(min) && min > 0 && Number.isFinite(cut) && cut >= 0)) throw Error('Invalid options');
    function checkIdentifiers(value) {
      if (!value || typeof value !== 'object') return;
      for (const [key, item] of Object.entries(value)) {
        if (/^(id|actor|actor_ref|reviewer_ref|login|author|reviewer)$/i.test(key) && item != null && (typeof item !== 'string' || !/^[a-f0-9]{64}$/.test(item))) throw Error('Identifier leak: identifiers must be SHA-256 digests or omitted');
        checkIdentifiers(item);
      }
    }
    checkIdentifiers(input);
    const records = Array.isArray(input) ? input : input && input.records;
    if (!Array.isArray(records)) throw Error('Expected an array or an object with records');
    const explicitSnapshot = options.snapshot ?? (!Array.isArray(input) ? input.snapshot : undefined);
    const snapshot = explicitSnapshot == null ? null : date(explicitSnapshot, 'snapshot');
    const cells = {};
    for (const size of ['small','large']) for (const mode of ['single','pool','none']) cells[size + ':' + mode] = {size,mode,n:0,censored_count:0,t1:[],t2:[],lower:[],merged:0};
    let earliest = Infinity, latest = -Infinity;
    for (const pr of records) {
      if (!pr || typeof pr !== 'object' || !Number.isFinite(pr.size_lines) || pr.size_lines < 0 || !Array.isArray(pr.requested_events) || !Array.isArray(pr.touch_events)) throw Error('Invalid PR record');
      // Identifiers may only be opaque SHA-256 digests; no names or raw IDs enter the report.
      if (pr.id != null && (typeof pr.id !== 'string' || !/^[a-f0-9]{64}$/.test(pr.id))) throw Error('Identifier leak: id must be a SHA-256 digest or omitted');
      const created = date(pr.created_at,'created_at'), merged = date(pr.merged_at,'merged_at',true), approved = date(pr.approved_at,'approved_at',true);
      const requests = pr.requested_events.map(e => {
        if (!e || !['single','pool'].includes(e.mode)) throw Error('Invalid request mode');
        return {time: date(e.at,'request time'), mode:e.mode};
      }).sort((a,b)=>a.time-b.time);
      const start = requests.length ? requests[0].time : created;
      if (start < created || (merged != null && merged < created) || (approved != null && approved < start)) throw Error('Invalid event order');
      const simultaneous = requests.filter(e=>e.time===start);
      const mode = !requests.length ? 'none' : simultaneous.some(e=>e.mode==='pool') || simultaneous.length > 1 ? 'pool' : 'single';
      const touches = pr.touch_events.map(e => {
        if (!e || !['human','bot'].includes(e.kind) || typeof e.is_author !== 'boolean') throw Error('Invalid touch classification');
        return {time:date(e.at,'touch time'),kind:e.kind,self:e.is_author};
      }).filter(e=>e.time>=start && e.kind==='human' && !e.self).sort((a,b)=>a.time-b.time);
      const end = snapshot ?? merged;
      if (snapshot != null && (created > snapshot || requests.some(e=>e.time>snapshot) || touches.some(e=>e.time>snapshot) || (merged != null && merged>snapshot) || (approved != null && approved>snapshot))) throw Error('Event after snapshot');
      const cell = cells[(pr.size_lines <= cut ? 'small' : 'large') + ':' + mode]; cell.n++;
      if (touches.length) { const first = touches[0].time; cell.t1.push((first-start)/H); if (approved != null && approved >= first) cell.t2.push((approved-first)/H); }
      else { if (end == null || end < start) throw Error('Untouched PR requires a snapshot or merge time'); cell.censored_count++; cell.lower.push((end-start)/H); }
      if (merged != null) { cell.merged++; latest=Math.max(latest,merged); }
      earliest=Math.min(earliest,created);
    }
    const end = snapshot ?? latest;
    const weeks = records.length && Number.isFinite(end) ? Math.max(1, (end-earliest)/(7*24*H)) : null;
    const strata = Object.values(cells).map(c=>({size:c.size,mode:c.mode,n:c.n,observed_n:c.t1.length,censored_count:c.censored_count,t1_median_hours:percentile(c.t1,.5),t1_p90_hours:percentile(c.t1,.9),t2_median_hours:percentile(c.t2,.5),t1_lower_bound_median_hours:percentile(c.lower,.5),merged_count:c.merged,merged_per_week:weeks ? c.merged/weeks : null}));
    // Compare single and pool in each populated size; absent comparison cells are insufficient.
    const sizes = ['small','large'].filter(s=>strata.some(c=>c.size===s && c.n));
    const sufficient = sizes.length>0 && sizes.every(s=>['single','pool'].every(m=>{const c=strata.find(x=>x.size===s&&x.mode===m); return c.n>=min && c.observed_n>=min;})) && strata.filter(c=>c.n>0).every(c=>c.n>=min);
    const concentrated = sufficient && sizes.some(s=>{const a=strata.find(c=>c.size===s&&c.mode==='single'), b=strata.find(c=>c.size===s&&c.mode==='pool'); return a.t1_p90_hours>sla && a.t1_p90_hours>=2*b.t1_p90_hours && a.t1_p90_hours>b.t1_p90_hours;});
    return {version:1, verdict:!sufficient?'INSUFFICIENT_SAMPLE':concentrated?'ROUTING_CONCENTRATED':'NO_ROUTING_SIGNAL', rule:'Within a populated size band, single and pool each need min-n observed first touches; concentrated means single T1 p90 exceeds the SLA and is at least twice pool p90. Every populated stratum needs min-n records.', recommendation:concentrated?'Move single routes to a pool or add pool fallback when T1 exceeds the SLA.':'Compare queue capacity and routing after collecting sufficient observations.', parameters:{sla_hours:sla,min_n:min,size_cut:cut,snapshot:explicitSnapshot ?? null}, censored_count:strata.reduce((a,c)=>a+c.censored_count,0), observation_weeks:weeks, strata};
  }
  root.RoutingSplit = {analyze,percentile};
})(typeof globalThis !== 'undefined' ? globalThis : this);
