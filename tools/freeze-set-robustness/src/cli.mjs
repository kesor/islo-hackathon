import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const help = `Freeze Set Robustness\n\nnode tools/freeze-set-robustness/cli.mjs --wip FILE --merged FILE --now ISO [--fraction 0.25] [--perturbations 500] [--seed 7] [--weights FILE] [--format json|text|html] [--out FILE]\nnode tools/freeze-set-robustness/cli.mjs --demo [--json]\n`;
const round = n => Math.round(n * 10000) / 10000;
const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const fail = message => { throw new Error(message); };
const date = (x, field) => { if (typeof x !== 'string' || !/^\d{4}-\d\d-\d\dT/.test(x) || !Number.isFinite(Date.parse(x))) fail(`invalid ${field}`); return Date.parse(x); };
function rejectPeople(x) {
  if (!x || typeof x !== 'object') return;
  for (const [k,v] of Object.entries(x)) {
    if (/^(author|assignee|owner|user)(?:$|_)/i.test(k)) fail(`prohibited field: ${k}`);
    rejectPeople(v);
  }
}
function validateRows(rows, kind, now) {
  if (!Array.isArray(rows)) fail(`${kind} must be an array`);
  const ids = new Set();
  for (const x of rows) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) fail(`invalid ${kind} row`);
    rejectPeople(x);
    if (typeof x.id !== 'string' || !x.id.trim() || ids.has(x.id)) fail(`invalid or duplicate ${kind} id`);
    ids.add(x.id);
    if (!Array.isArray(x.customer_links) || x.customer_links.some(v => typeof v !== 'string' || !v.trim())) fail(`invalid customer_links for ${x.id}`);
    if (!Number.isFinite(x.lines_changed) || x.lines_changed < 0) fail(`invalid lines_changed for ${x.id}`);
    if (kind === 'wip') {
      if (!['pr','branch'].includes(x.kind) || typeof x.kit_complete !== 'boolean' || typeof x.area !== 'string' || !Number.isFinite(x.review_wait_hours) || x.review_wait_hours < 0) fail(`invalid wip row ${x.id}`);
      const opened = date(x.opened_at, 'opened_at'), activity = date(x.last_activity_at, 'last_activity_at');
      if (opened > activity || activity > now) fail(`invalid wip timestamps for ${x.id}`);
    } else {
      if (date(x.merged_at, 'merged_at') > now || typeof x.tier !== 'string') fail(`invalid merged row ${x.id}`);
    }
  }
}
export function analyze(wip, merged, options) {
  const now = date(options.now, 'now');
  validateRows(wip, 'wip', now); validateRows(merged, 'merged', now);
  if (!wip.length) { const e = new Error('empty WIP'); e.exitCode = 3; throw e; }
  const { fraction, perturbations, seed } = options;
  if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) fail('fraction must be between 0 and 1');
  if (!Number.isSafeInteger(perturbations) || perturbations < 1 || perturbations > 100000) fail('invalid perturbations');
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 4294967295) fail('invalid seed');
  const weights = { age: 1, inactivity: 1, size: 1, wait: 1, incomplete: 1, ...options.weights };
  if (Object.keys(weights).some(k => !['age','inactivity','size','wait','incomplete'].includes(k)) || Object.values(weights).some(v => !Number.isFinite(v) || v < 0)) fail('invalid weights');
  const items = [...wip].sort((a,b) => cmp(a.id,b.id)).map(x => ({ id:x.id, kind:x.kind, area:x.area, customer_linked:x.customer_links.length > 0, protected:x.customer_links.length > 0 && x.kit_complete, kit_complete:x.kit_complete, lines_changed:x.lines_changed, review_wait_hours:x.review_wait_hours, features:{ age:(now-Date.parse(x.opened_at))/86400000, inactivity:(now-Date.parse(x.last_activity_at))/86400000, size:x.lines_changed, wait:x.review_wait_hours, incomplete:x.kit_complete ? 0 : 1 } }));
  const keys = Object.keys(weights);
  const maxima = Object.fromEntries(keys.map(k => [k, Math.max(1, ...items.map(x => x.features[k]))]));
  // Larger signals indicate stronger candidates for freezing; perturb each weight independently ±25%.
  const score = (x, ws) => keys.reduce((s,k) => s + ws[k] * x.features[k] / maxima[k], 0);
  for (const x of items) { x.score = round(score(x, weights)); x.rank_counts = Array(items.length).fill(0); }
  let state = seed >>> 0;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  for (let i = 0; i < perturbations; i++) {
    const ws = Object.fromEntries(keys.map(k => [k, weights[k] * (0.75 + 0.5 * random())]));
    const ranked = [...items].sort((a,b) => Number(a.protected)-Number(b.protected) || score(b,ws)-score(a,ws) || cmp(a.id,b.id));
    ranked.forEach((x, rank) => x.rank_counts[rank]++);
  }
  const eligible = items.filter(x => !x.protected).length;
  const freeze_count = Math.min(eligible, Math.round(items.length * fraction));
  for (const x of items) { x.freeze_rate = x.protected ? 0 : round(x.rank_counts.slice(0,freeze_count).reduce((a,b) => a+b,0)/perturbations); delete x.features; }
  const order = (a,b) => b.freeze_rate-a.freeze_rate || cmp(a.id,b.id);
  const stable_core = items.filter(x => x.freeze_rate >= 0.9).sort(order);
  const noise_band = items.filter(x => x.freeze_rate > 0.1 && x.freeze_rate < 0.9).sort(order);
  const keep_set = items.filter(x => x.freeze_rate <= 0.1).sort(order);
  const noise_band_share = freeze_count ? round(noise_band.reduce((s,x) => s+x.rank_counts.slice(0,freeze_count).reduce((a,b)=>a+b,0)/perturbations,0)/freeze_count) : 0;
  const earliest = merged.length ? Math.min(...merged.map(x => Date.parse(x.merged_at))) : now;
  const window_weeks = merged.length ? Math.max(1, (now-earliest)/604800000) : 0;
  const pace_per_week = window_weeks ? round(merged.length/window_weeks) : 0;
  const customer_linked_share_before = merged.length ? round(merged.filter(x => x.customer_links.length).length/merged.length) : null;
  const kept = items.filter(x => x.freeze_rate < 0.9);
  const batch_spiral_candidates = items.filter(x => x.lines_changed >= 240 && x.review_wait_hours >= 24).map(x => x.id).sort(cmp);
  return { schema_version:1, now:options.now, fraction, freeze_count, eligible_count:eligible, stable_core, noise_band, keep_set, noise_band_share, pace_per_week, window_weeks:round(window_weeks), rope_buffer_weeks:1, rope_ceiling:Math.ceil(pace_per_week), customer_linked_share_before, customer_linked_share_after:null, projected_customer_linked_share_kept:kept.length ? round(kept.filter(x=>x.customer_linked).length/kept.length) : null, batch_spiral_candidates, seed, perturbations, weights, items };
}
export function main(args = process.argv.slice(2)) {
  try {
    const o = {fraction:0.25, perturbations:500, seed:7, format:'json'};
    for (let i=0; i<args.length; i++) {
      const a=args[i];
      if (a==='--help') { process.stdout.write(help); return 0; }
      if (a==='--demo') { o.demo=true; continue; }
      if (a==='--json') { o.format='json'; continue; }
      if (!['--wip','--merged','--now','--fraction','--perturbations','--seed','--weights','--format','--out'].includes(a) || i+1>=args.length || args[i+1].startsWith('--')) fail(`invalid argument: ${a}`);
      const key=a.slice(2); const value=args[++i]; o[key]=['fraction','perturbations','seed'].includes(key) ? Number(value) : value;
    }
    if (o.demo) { o.wip ??= resolve(root,'fixtures/wip-small.json'); o.merged ??= resolve(root,'fixtures/merged-window.json'); o.now ??= '2026-12-31T00:00:00Z'; }
    if (!o.wip || !o.merged || !o.now) fail('--wip, --merged and --now are required');
    if (!['json','text','html'].includes(o.format)) fail('invalid format');
    const read = path => JSON.parse(readFileSync(path,'utf8'));
    if (o.weights) { o.weights=read(o.weights); if (!o.weights || typeof o.weights !== 'object' || Array.isArray(o.weights)) fail('invalid weights'); rejectPeople(o.weights); }
    const result=analyze(read(o.wip),read(o.merged),o);
    const json=JSON.stringify(result,null,2);
    const output=o.format==='json' ? json+'\n' : o.format==='text' ? `Freeze ${result.freeze_count}; stable ${result.stable_core.map(x=>x.id).join(', ') || 'none'}; noise ${result.noise_band_share}; pace ${result.pace_per_week}/week; rope ceiling ${result.rope_ceiling}\n` : `<!doctype html><meta charset="utf-8"><title>Freeze set report</title><pre>${json.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}</pre>\n`;
    if (o.out) writeFileSync(o.out,output); else process.stdout.write(output);
    return 0;
  } catch(e) { process.stderr.write(`${e.message}\n`); return e.exitCode || 2; }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode=main();
