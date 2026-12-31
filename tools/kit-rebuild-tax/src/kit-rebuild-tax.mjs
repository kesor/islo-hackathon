import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const types = new Set(['opened', 'review_requested', 'body_edited', 'comment', 'approved', 'merged']);
const hash = value => createHash('sha256').update(String(value)).digest('hex');
const pct = (n, d) => d ? Math.round(n / d * 1000) / 10 : null;
const kit = body => ['intent', 'blast radius', 'verification'].every(h => new RegExp(`^#{1,6}[ \\t]*${h}[ \\t]*\\r?\\n(?![ \\t]*#)[ \\t]*\\S`, 'im').test(body || ''));

// Identity is discarded as soon as input is decoded; reports never contain identities or PR ids.
export function parseEvents(text) {
  return text.split(/\r?\n/).filter(x => x.trim()).map((line, i) => {
    let e; try { e = JSON.parse(line); } catch { throw Error(`Invalid JSON at line ${i + 1}`); }
    if (!e || typeof e !== 'object' || Array.isArray(e) || !types.has(e.type) || !['string', 'number'].includes(typeof e.pr) || !String(e.pr) || typeof e.queue !== 'string' || !e.queue || typeof e.timestamp !== 'string' || !Number.isFinite(Date.parse(e.timestamp))) throw Error(`Invalid event at line ${i + 1}`);
    for (const key of ['author', 'reviewer']) if (e[key] != null) e[key] = hash(e[key]);
    if (e.minutes != null && (typeof e.minutes !== 'number' || !Number.isFinite(e.minutes) || e.minutes < 0)) throw Error(`Invalid minutes at line ${i + 1}`);
    if (e.body != null && typeof e.body !== 'string') throw Error(`Invalid body at line ${i + 1}`);
    if (e.paths != null && (!Array.isArray(e.paths) || e.paths.some(p => typeof p !== 'string'))) throw Error(`Invalid paths at line ${i + 1}`);
    return { ...e, _order: i, _time: Date.parse(e.timestamp) };
  });
}
function globRegex(glob) {
  let pattern = '^';
  for (let i = 0; i < glob.length; i++) {
    if (glob[i] === '*') { if (glob[i + 1] === '*') { pattern += '.*'; i++; } else pattern += '[^/]*'; }
    else if (glob[i] === '?') pattern += '[^/]';
    else pattern += glob[i].replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
  }
  return new RegExp(pattern + '$');
}
// A pull request's first review request freezes its kit. Only events up to its first approval count.
export function analyze(events, { blast = {}, windowDays = null } = {}) {
  if (!blast || typeof blast !== 'object' || Array.isArray(blast) || Object.values(blast).some(v => typeof v !== 'string')) throw Error('Blast map must map globs to tier strings');
  const patterns = Object.entries(blast).map(([g, tier]) => [globRegex(g), tier]);
  if (windowDays !== null && (!Number.isInteger(windowDays) || windowDays <= 0)) throw Error('window-days must be a positive integer');
  const groups = new Map();
  for (const e of events) { const key = `${e.queue}\0${e.pr}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(e); }
  const latest = events.length ? Math.max(...events.map(e => e._time)) : 0;
  const prs = [];
  for (const list of groups.values()) {
    list.sort((a, b) => a._time - b._time || a._order - b._order);
    const open = list.find(e => e.type === 'opened');
    const requestIndex = list.findIndex(e => e.type === 'review_requested');
    if (!open || requestIndex < 0) continue;
    const request = list[requestIndex];
    if (windowDays && request._time < latest - windowDays * 86400000) continue;
    const before = list.slice(0, requestIndex + 1);
    const body = [...before].reverse().find(e => e.type === 'body_edited' || e.type === 'opened')?.body || '';
    const rest = list.slice(requestIndex + 1);
    const approvalIndex = rest.findIndex(e => e.type === 'approved');
    const reviewed = approvalIndex < 0 ? rest : rest.slice(0, approvalIndex + 1);
    const comments = reviewed.filter(e => e.type === 'comment' && (!e.author || !open.author || e.author !== open.author));
    const seeks = comments.filter(e => typeof e.context_seek === 'string' && e.context_seek.trim());
    const reasons = {}; for (const e of seeks) { const raw = e.context_seek.trim().toLowerCase(); const reason = ['intent', 'blast radius', 'verification'].includes(raw) ? raw : 'other'; reasons[reason] = (reasons[reason] || 0) + 1; }
    const paths = open.paths || [];
    const tiers = [...new Set(patterns.filter(([r]) => paths.some(p => r.test(p))).map(([, t]) => t))].sort();
    prs.push({ queue: request.queue, kit_at_request: kit(body), approved: approvalIndex >= 0, round_one: approvalIndex >= 0 && !comments.some(e => e.change_requested === true), rebuild_minutes: seeks.reduce((n, e) => n + (e.minutes || 0), 0), review_minutes: comments.reduce((n, e) => n + (e.minutes || 0), 0), reasons, tiers, merged_customer_linked: list.some(e => e.type === 'merged') && !!open.customer_link });
  }
  function aggregate(items) {
    const approved = items.filter(p => p.approved), kitted = approved.filter(p => p.kit_at_request), unkitted = approved.filter(p => !p.kit_at_request);
    const ky = pct(kitted.filter(p => p.round_one).length, kitted.length), uy = pct(unkitted.filter(p => p.round_one).length, unkitted.length);
    const reasons = {}, tiers = {}; for (const p of items) { for (const [k, v] of Object.entries(p.reasons)) reasons[k] = (reasons[k] || 0) + v; for (const t of p.tiers) tiers[t] = (tiers[t] || 0) + 1; }
    const rebuild = items.reduce((n,p) => n+p.rebuild_minutes,0), review = items.reduce((n,p) => n+p.review_minutes,0);
    return { prs: items.length, approved: approved.length, round_one_yield: pct(approved.filter(p => p.round_one).length, approved.length), rebuild_tax: { minutes: rebuild, review_minutes: review, percent: pct(rebuild, review) }, kit_coverage: pct(items.filter(p => p.kit_at_request).length, items.length), kitted: { approved: kitted.length, round_one_yield: ky }, unkitted: { approved: unkitted.length, round_one_yield: uy }, yield_gap: kitted.length >= 15 && unkitted.length >= 15 ? Math.round((ky - uy) * 10) / 10 : null, context_seek_reasons: Object.fromEntries(Object.entries(reasons).sort()), blast_tiers: Object.fromEntries(Object.entries(tiers).sort()), merged_customer_linked: items.filter(p => p.merged_customer_linked).length, verdict: items.length < 15 ? 'insufficient-sample' : 'measured' };
  }
  const queues = {}; for (const q of [...new Set(prs.map(p => p.queue))].sort()) queues[q] = aggregate(prs.filter(p => p.queue === q));
  const overall = aggregate(prs);
  return { overall, queues, verdict: overall.verdict === 'insufficient-sample' || Object.values(queues).some(q => q.verdict === 'insufficient-sample') ? 'insufficient-sample' : 'measured' };
}
export function main(args = process.argv.slice(2)) {
  try {
    if (args.includes('--help')) { console.log('Usage: node cli.mjs --demo | --events FILE [--blast FILE] [--window-days N] [--json]'); return 0; }
    let eventsFile, blastFile, windowDays = null, json = false, demo = false;
    for (let i = 0; i < args.length; i++) {
      const a = args[i]; if (a === '--json') json = true; else if (a === '--demo') demo = true; else if (['--events','--blast','--window-days'].includes(a)) { if (!args[i+1] || args[i+1].startsWith('--')) throw Error(`Missing value for ${a}`); const v = args[++i]; if (a === '--events') eventsFile = v; else if (a === '--blast') blastFile = v; else windowDays = Number(v); } else throw Error(`Unknown option: ${a}`);
    }
    if (demo && eventsFile) throw Error('Choose --demo or --events');
    if (demo) eventsFile = fileURLToPath(new URL('../fixtures/events.jsonl', import.meta.url));
    if (!eventsFile) throw Error('Specify --events or --demo');
    const report = analyze(parseEvents(readFileSync(eventsFile, 'utf8')), { blast: blastFile ? JSON.parse(readFileSync(blastFile, 'utf8')) : {}, windowDays });
    if (json) console.log(JSON.stringify(report, null, 2));
    else { console.log('Queue\tPRs\tRound-one yield\tRebuild tax\tKit coverage\tYield gap\tVerdict'); for (const [q, r] of Object.entries(report.queues)) console.log(`${q}\t${r.prs}\t${r.round_one_yield ?? 'n/a'}%\t${r.rebuild_tax.percent ?? 'n/a'}%\t${r.kit_coverage ?? 'n/a'}%\t${r.yield_gap ?? 'n/a'}\t${r.verdict}`); console.log(`Overall verdict: ${report.verdict}`); }
    return report.verdict === 'insufficient-sample' ? 2 : 0;
  } catch (e) { console.error(`Error: ${e.message}`); return 1; }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main();
