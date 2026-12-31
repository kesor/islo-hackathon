import { execFileSync } from 'node:child_process';

const DAY = 86400000;
const dateValue = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d(?:T.*)?$/.test(value) || !Number.isFinite(Date.parse(value))) throw new Error('Invalid commit date');
  return Date.parse(value);
};
const day = value => Math.floor(dateValue(value) / DAY);
const rounded = n => Number(n.toFixed(4));
export function validatePolicy(p) {
  if (!p || typeof p !== 'object' || !['string', 'number'].includes(typeof p.version) || !Array.isArray(p.tiers) || !p.tiers.length || !Number.isInteger(p.escape_window_days) || p.escape_window_days < 0 || !Number.isInteger(p.min_sample_for_verdict) || p.min_sample_for_verdict < 1 || typeof p.escape_ceiling_upper_bound !== 'number' || !(p.escape_ceiling_upper_bound > 0 && p.escape_ceiling_upper_bound < 1)) throw new Error('Invalid policy');
  const ranks = new Set(), names = new Set();
  for (const t of p.tiers) {
    if (!t || typeof t.name !== 'string' || !t.name || !Number.isFinite(t.rank) || !Array.isArray(t.path_globs) || t.path_globs.some(g => typeof g !== 'string' || !g) || ranks.has(t.rank) || names.has(t.name)) throw new Error('Invalid or duplicate tier name/rank');
    ranks.add(t.rank); names.add(t.name);
  }
  if (!names.has(p.fallback_tier)) throw new Error('Missing fallback tier');
  return p;
}
function glob(pattern) {
  let out = '^';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '*') {
      if (pattern[i + 1] === '*') { i++; if (pattern[i + 1] === '/') { i++; out += '(?:.*/)?'; } else out += '.*'; }
      else out += '[^/]*';
    } else if (c === '?') out += '[^/]';
    else out += c.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
  }
  return new RegExp(out + '$');
}
export function wilsonUpper(k, n) {
  if (!n) return null;
  const z = 1.959963984540054, p = k / n, z2 = z * z;
  return (p + z2 / (2 * n) + z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n))) / (1 + z2 / n);
}
export function buildReport(input, policy, bounds = {}) {
  validatePolicy(policy);
  if (!Array.isArray(input)) throw new Error('Commits must be an array');
  const ids = new Set();
  const commits = input.map(c => {
    if (!c || typeof c.sha !== 'string' || !/^[0-9a-f]{4,64}$/i.test(c.sha) || ids.has(c.sha.toLowerCase()) || typeof c.subject !== 'string' || (c.body !== undefined && typeof c.body !== 'string') || !Array.isArray(c.files) || c.files.some(f => typeof f !== 'string')) throw new Error('Invalid or duplicate commit');
    ids.add(c.sha.toLowerCase());
    return { ...c, sha: c.sha.toLowerCase(), time: dateValue(c.date), day: day(c.date) };
  }).sort((a, b) => a.time - b.time || a.sha.localeCompare(b.sha));
  const ordered = [...policy.tiers].sort((a,b) => a.rank - b.rank).map(t => ({...t, patterns:t.path_globs.map(glob)}));
  const tierFor = c => ordered.find(t => t.patterns.some(pattern => c.files.some(file => pattern.test(file))))?.name ?? policy.fallback_tier;
  for (const c of commits) c.tier = tierFor(c);
  const since = bounds.since ?? (commits.length ? new Date(commits[0].time).toISOString().slice(0,10) : null);
  const until = bounds.until ?? (commits.length ? new Date(commits.at(-1).time).toISOString().slice(0,10) : null);
  if ((since === null) !== (until === null) || (since !== null && day(since) > day(until))) throw new Error('Invalid date window');
  const cohort = commits.filter(c => since !== null && c.day >= day(since) && c.day <= day(until));
  const found = new Map();
  for (const event of commits) {
    const ref = /\bthis reverts commit\s+([0-9a-f]{4,64})\b/i.exec(event.body ?? '');
    const isFix = /^(?:fix(?:es|ed)?|hotfix|bugfix)(?:\b|\s*\()/i.test(event.subject.trim());
    if (!ref && !isFix) continue;
    const targets = ref ? cohort.filter(c => c.sha.startsWith(ref[1].toLowerCase())) : cohort.filter(c => c.files.some(f => event.files.includes(f)));
    // Ambiguous abbreviated references cannot establish which commit was reverted.
    if (ref && targets.length !== 1) continue;
    for (const target of targets) {
      const delta = event.day - target.day;
      if (target.sha === event.sha || event.time < target.time || delta < 0 || delta > policy.escape_window_days) continue;
      const record = {reverted_sha_or_fixed_sha: target.sha, tier:target.tier, escape_sha:event.sha, days_after:delta, mechanism:ref ? 'revert' : 'fix_overlap'};
      if (!found.has(target.sha)) found.set(target.sha, record);
    }
  }
  const escapes = [...found.values()].sort((a,b) => a.reverted_sha_or_fixed_sha.localeCompare(b.reverted_sha_or_fixed_sha) || a.escape_sha.localeCompare(b.escape_sha));
  const tiers = ordered.map(t => {
    const items = cohort.filter(c => c.tier === t.name), n = items.length, k = escapes.filter(e => e.tier === t.name).length, upper = wilsonUpper(k,n);
    const verdict = t.name === policy.fallback_tier ? 'GATE_REQUIRED' : n < policy.min_sample_for_verdict ? 'INSUFFICIENT_SAMPLE' : upper <= policy.escape_ceiling_upper_bound ? 'EVIDENCED_SAFE' : 'NOT_YET_EVIDENCED';
    return {name:t.name, merged:n, escapes:k, escape_rate:n ? rounded(k/n) : null, wilson_upper_95:upper === null ? null : rounded(upper), rework_share:n ? rounded(k/n) : null, verdict};
  });
  const low = ordered[0].name;
  const diversion = cohort.filter(c => c.tier === low && Array.isArray(c.review_events) && c.review_events.every(e => e && (e.type === 'bot' || e.is_bot === true))).length;
  return {policy_version:policy.version, window:{since,until,escape_window_days:policy.escape_window_days}, escape_ceiling_upper_bound:policy.escape_ceiling_upper_bound, tiers, escapes, constraint_diversion:{low_tier_merges_without_human_review:diversion}};
}
export function sortedJSON(value) {
  const sort = v => Array.isArray(v) ? v.map(sort) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k,sort(v[k])])) : v;
  return JSON.stringify(sort(value), null, 2) + '\n';
}
export function readGit(repo, since, until, windowDays) {
  const git = (...args) => execFileSync('git', ['-C',repo,...args], {encoding:'utf8', maxBuffer:128*1024*1024});
  let branch;
  try { branch = git('symbolic-ref','--quiet','refs/remotes/origin/HEAD').trim(); } catch { branch = 'HEAD'; }
  const end = new Date((day(until) + windowDays + 1) * DAY).toISOString();
  const start = new Date(day(since) * DAY).toISOString();
  const hashes = git('log',branch,'--first-parent','--since='+start,'--until='+end,'--format=%H').trim().split('\n').filter(Boolean);
  return hashes.map(sha => {
    const [id,date,subject,body] = git('show','-s','--format=%H%x00%cI%x00%s%x00%b',sha).split('\0');
    const files = git('diff-tree','--first-parent','-m','--root','--no-commit-id','--name-only','-r','-z',sha).split('\0').filter(Boolean);
    return {sha:id,date,subject,body:body.trimEnd(),files};
  });
}
