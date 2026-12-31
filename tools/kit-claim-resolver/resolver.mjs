export const GRAMMAR_VERSION = '1.0';
const types = ['ADDS_TESTS', 'CLOSES', 'VERIFIED_ON', 'FILE_REF', 'COUNT_CLAIM'];
const patterns = [
  ['ADDS_TESTS', /\badds? tests?\b/gi],
  ['CLOSES', /\bcloses\s+#(\d+)\b/gi],
  ['VERIFIED_ON', /\bverified on\s+([a-f0-9]{7,40})\b/gi],
  ['FILE_REF', /\bfile:\s*`([^`\n]+)`/gi],
  ['COUNT_CLAIM', /\b(\d+)\s+tests?\s+passed\b/gi],
];
const labelNames = labels => (labels || []).map(x => typeof x === 'string' ? x : x?.name).filter(Boolean);
const isTestFile = path => /(^|\/)(__tests__|tests?)(\/|\.)|(?:^|[./_-])(test|spec)\.[^/]+$/i.test(path);
const pathOf = f => typeof f === 'string' ? f : f?.filename ?? f?.path;

export function resolvePackets(packets, tracker = [], options = {}) {
  if (!Array.isArray(packets) || !Array.isArray(tracker)) throw new Error('packets and tracker must be JSON arrays');
  if (options.windowDays !== undefined && (!Number.isFinite(options.windowDays) || options.windowDays <= 0)) throw new Error('window-days must be positive');
  if (options.ceiling !== undefined && (!Number.isFinite(options.ceiling) || options.ceiling < 0 || options.ceiling > 1)) throw new Error('ceiling must be between 0 and 1');
  const seen = new Set();
  for (const p of packets) {
    if (!p || !['string','number'].includes(typeof p.id) || String(p.id).length === 0 || seen.has(String(p.id)) || typeof p.opened_at !== 'string' || !Number.isFinite(Date.parse(p.opened_at)) || typeof p.body !== 'string' || typeof p.title !== 'string' || typeof p.head_sha !== 'string' || !Array.isArray(p.changed_files) || !Array.isArray(p.ci_runs)) throw new Error('each packet needs a unique id, valid opened_at, title, body, head_sha, changed_files and ci_runs');
    seen.add(String(p.id));
  }
  for (const issue of tracker) if (!issue || !Number.isInteger(issue.number) || typeof issue.state !== 'string' || !Array.isArray(issue.labels)) throw new Error('invalid tracker issue');
  const issues = new Map(tracker.map(i => [i.number, i]));
  const latest = packets.length ? Math.max(...packets.map(p => Date.parse(p.opened_at))) : null;
  const cutoff = latest !== null && options.windowDays !== undefined ? latest - options.windowDays * 86400000 : null;
  const selected = packets.filter(p => cutoff === null || Date.parse(p.opened_at) >= cutoff).sort((a,b) => String(a.id).localeCompare(String(b.id), 'en', {numeric:true}));
  const classes = Object.fromEntries(types.map(t => [t, {checked:0,resolved:0,dangling:0}]));
  const causes = new Map();
  const prs = selected.map(p => {
    const files = p.changed_files.map(pathOf).filter(x => typeof x === 'string');
    const claims = [];
    let customerLinked = false;
    for (const [type, regex] of patterns) {
      regex.lastIndex = 0;
      for (const match of `${p.title}\n${p.body}`.matchAll(regex)) {
        let cause = null;
        if (type === 'ADDS_TESTS' && !files.some(isTestFile)) cause = 'no changed test file';
        if (type === 'CLOSES') {
          const issue = issues.get(Number(match[1]));
          if (!issue) cause = 'tracker issue missing';
          else if (issue.state.toLowerCase() !== 'open') cause = 'tracker issue not open';
          else if (labelNames(issue.labels).some(l => /^(customer|customer-request)$/i.test(l))) customerLinked = true;
        }
        if (type === 'VERIFIED_ON' && !p.head_sha.toLowerCase().startsWith(match[1].toLowerCase())) cause = 'verified SHA differs from head';
        if (type === 'FILE_REF' && !files.includes(match[1])) cause = 'referenced file not in diff';
        if (type === 'COUNT_CLAIM') {
          const counts = p.ci_runs.flatMap(run => Array.isArray(run.tests) ? run.tests : [run.tests]).filter(Boolean).map(t => typeof t === 'number' ? t : t.passed).filter(Number.isFinite);
          if (!counts.includes(Number(match[1]))) cause = counts.length ? 'test count mismatch' : 'test count unavailable';
        }
        const status = cause ? 'dangling' : 'resolved';
        classes[type].checked++; classes[type][status]++;
        if (cause) { const c = causes.get(cause) || {cause,count:0,example_pr_ids:[]}; c.count++; if (!c.example_pr_ids.includes(p.id) && c.example_pr_ids.length < 3) c.example_pr_ids.push(p.id); causes.set(cause,c); }
        claims.push({type, assertion:match[0], status, cause});
      }
    }
    return {id:p.id, claims_checked:claims.length, dangling:claims.filter(c => c.status === 'dangling').length, round0_clean:claims.length ? claims.every(c => c.status === 'resolved') : null, customer_linked:customerLinked, claims};
  });
  const checked = prs.filter(p => p.claims_checked), customer = checked.filter(p => p.customer_linked);
  const totalClaims = prs.reduce((n,p) => n+p.claims_checked,0), dangling = prs.reduce((n,p) => n+p.dangling,0);
  const rate = rows => rows.length ? rows.filter(p => p.round0_clean).length / rows.length : null;
  return {grammar_version:GRAMMAR_VERSION, window:{days:options.windowDays ?? null, latest_opened_at:latest === null ? null : new Date(latest).toISOString(), cutoff:cutoff === null ? null : new Date(cutoff).toISOString(), prs:prs.length}, round0_kit_yield:rate(checked), customer_linked_yield:rate(customer), dangling_claim_fraction:totalClaims ? dangling/totalClaims : null, dangling_claim_percent:totalClaims ? 100*dangling/totalClaims : null, ceiling:options.ceiling ?? null, ceiling_breached:options.ceiling !== undefined && rate(checked) !== null && rate(checked) < options.ceiling, per_class:classes, dangling_by_cause:[...causes.values()].sort((a,b) => b.count-a.count || a.cause.localeCompare(b.cause)), trust_flags:{unverifiable_prs:prs.length-checked.length, no_checkable_claims:!totalClaims, tracker_supplied:options.trackerSupplied ?? false, window_anchored_to_latest_opened_at:true}, prs};
}
