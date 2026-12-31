/* Shared, dependency-free analysis; also embedded in the offline UI. */
(function (root) {
  'use strict';
  const DAY = 86400000;
  const median = values => { if (!values.length) return null; const a = [...values].sort((a,b) => a-b), m = Math.floor(a.length/2); return a.length % 2 ? a[m] : (a[m-1]+a[m])/2; };
  const bucket = (t, size) => size === 7 ? Math.floor((t + 3*DAY)/(7*DAY))*7*DAY - 3*DAY : Math.floor(t/DAY)*DAY;
  function analyze(input, options = {}) {
    if (!Array.isArray(input)) throw new Error('Input must be a JSON array of PR events');
    const size = options.window === 'days' ? 1 : 7;
    const threshold = options.threshold ?? 2;
    if (!Number.isFinite(threshold) || threshold <= 0) throw new Error('Wave threshold must be a positive number');
    const customer = new RegExp(options.customerPattern ?? '\\b(customer|feature|feat)\\b', 'i');
    const failure = new RegExp(options.failurePattern ?? '\\b(fix|revert|hotfix|rework)\\b', 'i');
    const errors = [], events = [], seen = new Set();
    input.forEach((e, i) => {
      const validDate = x => typeof x === 'string' && /^\d{4}-\d\d-\d\dT/.test(x) && Number.isFinite(Date.parse(x));
      if (!e || typeof e !== 'object' || Array.isArray(e) || !['string','number'].includes(typeof e.id) || String(e.id).length === 0 || typeof e.branch !== 'string' || typeof e.title !== 'string' || !validDate(e.opened_at) || !validDate(e.ready_at) || !validDate(e.merged_at) || Date.parse(e.opened_at) > Date.parse(e.ready_at) || Date.parse(e.ready_at) > Date.parse(e.merged_at) || !Number.isSafeInteger(e.lines_changed) || e.lines_changed < 0 || typeof e.author_hash !== 'string') { errors.push(i); return; }
      const key = JSON.stringify([e.id,e.author_hash]);
      if (!seen.has(key)) { seen.add(key); events.push(e); }
    });
    if (errors.length) throw new Error('Invalid event rows (zero-based): ' + errors.join(', '));
    if (!events.length) return {windows:[], dispersion:null, wave_line_share:null, customer_share_wave:null, customer_share_smooth:null, verdict:'insufficient-data', rope_ceiling:null, degraded_inputs:!!options.degraded};
    const start = Math.min(...events.map(e => bucket(Date.parse(e.ready_at), size)));
    const end = Math.max(...events.map(e => bucket(Date.parse(e.merged_at), size)));
    const count = Math.round((end-start)/(size*DAY))+1;
    if (count > 10000) throw new Error('Input spans too many windows');
    const windows = Array.from({length:count}, (_, i) => ({start:new Date(start+i*size*DAY).toISOString(), arrivals:0, merged_lines:0, wave:false, customer_lines:0, failure_lines:0}));
    for (const e of events) {
      const arrival = (bucket(Date.parse(e.ready_at),size)-start)/(size*DAY), merge = (bucket(Date.parse(e.merged_at),size)-start)/(size*DAY);
      windows[arrival].arrivals++;
      const w = windows[merge]; w.merged_lines += e.lines_changed;
      const label = e.title + ' ' + e.branch;
      if (customer.test(label)) w.customer_lines += e.lines_changed;
      if (failure.test(label)) w.failure_lines += e.lines_changed;
    }
    const arrivals = windows.map(w => w.arrivals), mean = arrivals.reduce((a,b)=>a+b,0)/count;
    const dispersion = mean ? arrivals.reduce((a,b)=>a+(b-mean)**2,0)/count/mean : null;
    const sorted = [...arrivals].sort((a,b)=>a-b), p90 = sorted[Math.ceil(count*0.9)-1], middle = median(arrivals);
    if (count >= 4 && events.length >= 4) windows.forEach((w,i) => {
      const baseline = median(windows.slice(Math.max(0,i-4),i).map(x=>x.merged_lines));
      const arrivalWave = w.arrivals >= p90 && w.arrivals > middle;
      const lineWave = baseline !== null && baseline > 0 && w.merged_lines > baseline * threshold;
      w.wave = arrivalWave || lineWave;
    });
    const sum = (ws,k) => ws.reduce((a,w)=>a+w[k],0), wave = windows.filter(w=>w.wave), smooth = windows.filter(w=>!w.wave), total = sum(windows,'merged_lines'), waveLines = sum(wave,'merged_lines'), smoothLines = sum(smooth,'merged_lines');
    let verdict = count < 4 || events.length < 4 ? 'insufficient-data' : !wave.length ? 'smooth' : sum(wave,'failure_lines') > waveLines/2 ? 'rework-wave' : 'wave';
    const rope = verdict === 'wave' && smooth.length ? Math.round(median(smooth.map(w=>w.arrivals))) : null;
    return {windows, dispersion, wave_line_share:total ? waveLines/total : null, customer_share_wave:waveLines ? sum(wave,'customer_lines')/waveLines : null, customer_share_smooth:smoothLines ? sum(smooth,'customer_lines')/smoothLines : null, verdict, rope_ceiling:rope, degraded_inputs:!!options.degraded};
  }
  root.MergeWavePacer = {analyze};
  if (typeof module !== 'undefined') module.exports = root.MergeWavePacer;
})(typeof globalThis !== 'undefined' ? globalThis : this);
