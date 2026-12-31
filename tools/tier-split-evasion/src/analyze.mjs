import { createHash } from 'node:crypto';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const fail = message => { throw new Error(message); };
function glob(pattern) {
  let result = '^';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '*') {
      if (pattern[i + 1] === '*') { result += '.*'; i++; }
      else result += '[^/]*';
    } else if (c === '?') result += '[^/]';
    else result += c.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
  }
  return new RegExp(result + '$');
}
export function analyze(changeBytes, policyBytes, windowDays = 7) {
  let changes, policy;
  try { changes = JSON.parse(changeBytes); policy = JSON.parse(policyBytes); } catch { fail('Invalid JSON'); }
  if (!policy || typeof policy !== 'object' || !Number.isSafeInteger(policy.standard_lines) || policy.standard_lines <= 0 || !Array.isArray(policy.high_paths) || policy.high_paths.some(x => typeof x !== 'string' || !x)) fail('Invalid policy: expected positive standard_lines and high_paths array');
  if (!Number.isFinite(windowDays) || windowDays <= 0) fail('Invalid window-days');
  if (!Array.isArray(changes)) fail('Changes must be an array');
  const ids = new Set();
  const matchers = policy.high_paths.map(glob);
  const rows = changes.map(c => {
    if (!c || typeof c !== 'object' || typeof c.id !== 'string' || !c.id || ids.has(c.id) || typeof c.merged_at !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(c.merged_at) || !Number.isFinite(Date.parse(c.merged_at)) || !['auto','human'].includes(c.gate) || !Array.isArray(c.files) || !c.files.length) fail('Invalid change record');
    ids.add(c.id);
    let lines = 0; const paths = new Set();
    for (const f of c.files) {
      if (!f || typeof f.path !== 'string' || !f.path || !Number.isSafeInteger(f.added) || f.added < 0 || !Number.isSafeInteger(f.deleted) || f.deleted < 0) fail('Invalid file record');
      lines += f.added + f.deleted; paths.add(f.path);
      if (!Number.isSafeInteger(lines)) fail('Line count exceeds safe integer range');
    }
    return {id:c.id, time:Date.parse(c.merged_at), gate:c.gate, paths, lines, tier:[...paths].some(p => matchers.some(m => m.test(p))) ? 'high' : lines >= policy.standard_lines ? 'standard' : 'low'};
  }).sort((a,b) => a.time - b.time || a.id.localeCompare(b.id, 'en'));
  const parent = rows.map((_,i) => i), edges = [];
  const root = i => { while (parent[i] !== i) i = parent[i]; return i; };
  for (let i=0;i<rows.length;i++) for (let j=i+1;j<rows.length;j++) {
    if (rows[j].time - rows[i].time > windowDays * 86400000) break;
    const shared = [...rows[i].paths].filter(p => rows[j].paths.has(p)).sort();
    if (shared.length) { parent[root(j)] = root(i); edges.push({i,j,shared}); }
  }
  const groups = new Map();
  rows.forEach((row,i) => { const r=root(i); if (!groups.has(r)) groups.set(r,[]); groups.get(r).push(i); });
  const rank = {low:0, standard:1, high:2};
  const clusters = [...groups.values()].filter(g => g.length > 1).map(g => {
    const members = g.map(i => rows[i]); const indices = new Set(g);
    const aggregate_lines = members.reduce((n,r) => n+r.lines,0);
    const aggregate_tier = members.some(r => r.tier === 'high') ? 'high' : aggregate_lines >= policy.standard_lines ? 'standard' : 'low';
    const suspect = members.every(r => r.gate === 'auto' && rank[aggregate_tier] > rank[r.tier]);
    return {member_ids:members.map(r => r.id), shared_paths:[...new Set(edges.filter(e => indices.has(e.i) && indices.has(e.j)).flatMap(e => e.shared))].sort(), member_tiers:members.map(r => r.tier), member_lines:members.map(r => r.lines), aggregate_tier, aggregate_lines, gates:members.map(r => r.gate), verdict:suspect ? 'EVASION_SUSPECT' : 'NO_SUSPECT'};
  });
  const total_lines = rows.reduce((n,r) => n+r.lines,0);
  if (!Number.isSafeInteger(total_lines)) fail('Total line count exceeds safe integer range');
  const evaded_lines = clusters.filter(c => c.verdict === 'EVASION_SUSPECT').reduce((n,c) => n+c.aggregate_lines,0);
  return {input_sha256:sha(changeBytes), policy_sha256:sha(policyBytes), window_days:windowDays, standard_lines:policy.standard_lines, total_lines, evaded_lines, evaded_lines_share:total_lines ? evaded_lines/total_lines : 0, clusters};
}
