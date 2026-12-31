const norm = s => s.trim().toLowerCase().replace(/\s+/g, ' ');
const fail = field => { throw new Error(field); };
const string = (v, field) => { if (typeof v !== 'string' || !v.trim()) fail(field); };
const date = (v, field) => { string(v, field); if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(v) || !Number.isFinite(Date.parse(v))) fail(field); };
const id = (v, field) => { if (!(typeof v === 'string' && v.trim()) && !(Number.isSafeInteger(v) && v >= 0)) fail(field); };
const enumValue = (v, options, field) => { if (!options.includes(v)) fail(field); };
const claimsIn = body => {
  let active = false; const claims = [];
  for (const line of body.split(/\r?\n/)) {
    if (/^#{1,2}\s/.test(line)) { active = /^##\s+Verification\s*$/i.test(line); continue; }
    if (active) { const m = /^- verify: (.+)$/.exec(line); if (m && norm(m[1])) claims.push(norm(m[1])); }
  }
  return claims;
};
export function analyze(input, asOf) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail('input');
  if (!Array.isArray(input.prs)) fail('prs');
  if (!Array.isArray(input.ci_runs)) fail('ci_runs');
  if (asOf !== undefined) date(asOf, 'as_of');
  const ids = new Set();
  input.prs.forEach((p, i) => {
    const f = `prs[${i}]`; if (!p || typeof p !== 'object' || Array.isArray(p)) fail(f);
    id(p.id, `${f}.id`); if (ids.has(String(p.id))) fail(`${f}.id`); ids.add(String(p.id));
    enumValue(p.state, ['open','merged','closed'], `${f}.state`); string(p.area, `${f}.area`); string(p.head_sha, `${f}.head_sha`);
    if (typeof p.body !== 'string') fail(`${f}.body`); date(p.opened_at, `${f}.opened_at`);
    if (!Array.isArray(p.rounds)) fail(`${f}.rounds`);
    p.rounds.forEach((r,j) => { if (!r || typeof r !== 'object') fail(`${f}.rounds[${j}]`); enumValue(r.decision, ['approved','changes_requested','commented'], `${f}.rounds[${j}].decision`); date(r.at, `${f}.rounds[${j}].at`); });
  });
  let latest = null;
  input.ci_runs.forEach((r,i) => { const f = `ci_runs[${i}]`; if (!r || typeof r !== 'object') fail(f); id(r.pr_id, `${f}.pr_id`); string(r.name, `${f}.name`); string(r.head_sha, `${f}.head_sha`); enumValue(r.conclusion, ['success','failure','cancelled'], `${f}.conclusion`); date(r.completed_at, `${f}.completed_at`); if (latest === null || Date.parse(r.completed_at) > Date.parse(latest) || (Date.parse(r.completed_at) === Date.parse(latest) && r.completed_at < latest)) latest = r.completed_at; });
  const cohorts = {}; const groups = {};
  for (const k of ['no-claims','unwitnessed','witnessed']) groups[k] = [];
  const holds = []; let total = 0, witnessed = 0;
  for (const p of input.prs) {
    const claims = claimsIn(p.body); const missing = [];
    for (const claim of claims) { total++; if (input.ci_runs.some(r => r.pr_id === p.id && r.head_sha === p.head_sha && r.conclusion === 'success' && norm(r.name) === claim)) witnessed++; else missing.push(claim); }
    const status = !claims.length ? 'no-claims' : missing.length ? 'unwitnessed' : 'witnessed'; groups[status].push(p);
    if (p.state === 'open') holds.push({area:p.area, pr_id:p.id, unwitnessed_claims:missing.sort()});
  }
  for (const k of Object.keys(groups)) { const ps = groups[k]; const eligible = ps.filter(p => p.state !== 'open' && p.rounds.length); cohorts[k] = {first_round_yield: eligible.length ? eligible.filter(p => p.rounds[0].decision === 'approved').length / eligible.length : null, mean_rounds: ps.length ? ps.reduce((n,p) => n + p.rounds.length, 0) / ps.length : null, merged: ps.filter(p => p.state === 'merged').length, n: ps.length}; }
  holds.sort((a,b) => typeof a.pr_id === 'number' && typeof b.pr_id === 'number' ? a.pr_id-b.pr_id : String(a.pr_id).localeCompare(String(b.pr_id), 'en'));
  return {as_of:asOf ?? latest, cohorts, holds, totals:{claims:total, prs:input.prs.length, unwitnessed_claim_rate:total ? (total-witnessed)/total : null, witnessed_claims:witnessed}};
}
