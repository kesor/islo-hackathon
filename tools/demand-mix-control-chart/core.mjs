export function isoWeek(date) {
  const d = new Date(date);
  if (!Number.isFinite(d.getTime())) throw new Error('Invalid commit date');
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  return d.toISOString().slice(0, 10);
}
export function validDate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s || '') && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
}
export function classify(commit) {
  const subject = String(commit.subject || ''), body = String(commit.body || '');
  const failure = /^\s*(?:revert\b|fix(?:\([^\n)]*\))?!?:)/i.test(subject) || /\bThis reverts commit\b/i.test(body);
  const outcomeLinked = /(?:^|\n)Customer-Outcome:\s*\S[^\n]*/i.test(body);
  return { demand: failure ? 'failure' : 'value', outcomeLinked };
}
function limit(p, n) { const sigma = 3 * Math.sqrt(p * (1 - p) / n); return { lcl: Math.max(0, p - sigma), ucl: Math.min(1, p + sigma) }; }
function signals(weeks, p) {
  let run = 0, side = 0, prev = null;
  return weeks.map(w => {
    const bounds = limit(p, w.total), current = Math.sign(w.share - p);
    const adjacent = prev && Date.parse(w.week) - Date.parse(prev) === 7 * 86400000;
    run = current && current === side && adjacent ? run + 1 : (current ? 1 : 0);
    side = current; prev = w.week;
    return { ...w, ...bounds, outOfLimit: w.share < bounds.lcl || w.share > bounds.ucl, runSignal: run >= 8 };
  });
}
export function analyze(history, change) {
  if (!validDate(change)) throw new Error('A valid --change YYYY-MM-DD is required');
  if (!Array.isArray(history)) throw new Error('History must be a JSON array');
  const map = new Map(); let value = 0, unlinked = 0;
  for (const c of history) {
    if (!c || typeof c !== 'object' || typeof c.date !== 'string' || !Number.isFinite(Date.parse(c.date)) || typeof c.subject !== 'string' || (c.body != null && typeof c.body !== 'string')) throw new Error('Invalid history record');
    const week = isoWeek(c.date), cls = classify(c), w = map.get(week) || { week, total: 0, failure: 0 };
    w.total++; if (cls.demand === 'failure') w.failure++; else { value++; if (!cls.outcomeLinked) unlinked++; }
    map.set(week, w);
  }
  const changeWeek = isoWeek(change), partial = change !== changeWeek;
  const weeks = [...map.values()].sort((a,b) => a.week.localeCompare(b.week)).map(w => ({...w, share: w.failure / w.total, period: w.week < changeWeek ? 'baseline' : (w.week === changeWeek && partial ? 'transition' : 'post')}));
  const baseline = weeks.filter(w => w.period === 'baseline');
  const n = baseline.reduce((a,w) => a+w.total,0), failures = baseline.reduce((a,w) => a+w.failure,0), p = n ? failures/n : null;
  const decorated = p === null ? weeks.map(w => ({...w, lcl:null, ucl:null, outOfLimit:false, runSignal:false})) : [...signals(baseline,p), ...weeks.filter(w => w.period === 'transition').map(w => ({...w, ...limit(p,w.total), outOfLimit:false, runSignal:false})), ...signals(weeks.filter(w => w.period === 'post'),p)];
  const b = decorated.filter(w => w.period === 'baseline'), post = decorated.filter(w => w.period === 'post');
  let verdict, reasons;
  if (baseline.length < 8) { verdict = 'insufficient_baseline'; reasons = ['At least eight populated baseline weeks are required.']; }
  else if (p === 0 || p === 1 || b.some(w => w.outOfLimit || w.runSignal)) { verdict = 'baseline_unstable'; reasons = ['Baseline has a degenerate share or a control-chart signal.']; }
  else if (post.length < 8) { verdict = 'too_early'; reasons = ['At least eight populated post-change weeks are required.']; }
  else if (post.some(w => w.outOfLimit || w.runSignal)) { verdict = 'shift_detected'; reasons = ['Post-change points exceed frozen limits or form an eight-week run.']; }
  else { verdict = 'no_detectable_shift'; reasons = ['No post-change control-chart signal detected.']; }
  return { verdict, reasons, change, changeWeek, baseline: { weeks:baseline.length, total:n, failure:failures, share:p }, postWeeks:post.length, value: { total:value, unlinked, unlinkedShare:value ? unlinked/value : null }, weeks:decorated };
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct = n => n == null ? 'n/a' : (n*100).toFixed(1)+'%';
export function renderReport(result) {
  const ws = result.weeks, width=900, height=350, left=55, right=25, top=25, bottom=55;
  const start = ws.length ? Math.min(Date.parse(ws[0].week),Date.parse(result.changeWeek)) : Date.parse(result.changeWeek), end = ws.length ? Math.max(Date.parse(ws[ws.length-1].week),Date.parse(result.changeWeek)) : start;
  const x = w => left + (Date.parse(w)-start)/Math.max(604800000,end-start)*(width-left-right), y = p => top+(1-p)*(height-top-bottom);
  const path = (key) => ws.filter(w => w[key] != null).map((w,i) => `${i?'L':'M'}${x(w.week).toFixed(1)},${y(w[key]).toFixed(1)}`).join(' ');
  const points=ws.map(w=>`<circle cx="${x(w.week)}" cy="${y(w.share)}" r="4" fill="${w.outOfLimit?'#c62828':'#1565a0'}"><title>${esc(w.week)}: ${pct(w.share)} failure (${w.failure}/${w.total})</title></circle>`).join('');
  return `<h1>Demand Mix Control Chart</h1><p><strong>Verdict: ${esc(result.verdict)}</strong> — ${esc(result.reasons.join(' '))}</p><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Weekly failure demand share with frozen control limits"><line x1="${left}" x2="${left}" y1="${top}" y2="${height-bottom}" stroke="#333"/><text x="5" y="${top+5}">100%</text><text x="20" y="${height-bottom}">0%</text><path d="${path('ucl')}" fill="none" stroke="#a44" stroke-dasharray="6 4"/><path d="${path('lcl')}" fill="none" stroke="#a44" stroke-dasharray="6 4"/><path d="${path('share')}" fill="none" stroke="#1565a0" stroke-width="2"/><line x1="${x(result.changeWeek)}" x2="${x(result.changeWeek)}" y1="${top}" y2="${height-bottom}" stroke="#555" stroke-dasharray="3 3"/><text x="${x(result.changeWeek)}" y="${height-25}" text-anchor="middle">Change ${esc(result.change)}</text>${points}</svg><p>Dashed red: UCL/LCL; red points: outside limits. Hover points for weekly counts.</p><footer>Baseline failure share: ${pct(result.baseline.share)}. Unlinked value share: ${pct(result.value.unlinkedShare)} (${result.value.unlinked}/${result.value.total}).</footer>`;
}
export function reportHtml(result) { return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Demand Mix Control Chart</title><style>body{font:16px system-ui;max-width:960px;margin:2rem auto;padding:0 1rem}svg{width:100%}footer{margin-top:2rem}</style><body>${renderReport(result)}</body></html>`; }
