/* Shared, dependency-free analysis engine. */
(function (root) {
'use strict';
const defaults = {
  'lint-config': ['(^|/)(\\.eslintrc(?:\\..*)?|eslint\\.config\\.[^/]+|\\.pylintrc|\\.flake8|\\.rubocop\\.yml)$'],
  'type-config': ['(^|/)(tsconfig[^/]*\\.json|mypy\\.ini|pyrightconfig\\.json)$'],
  'test-config': ['(^|/)(jest\\.config[^/]*|vitest\\.config[^/]*|pytest\\.ini|\\.coveragerc)$'],
  'ci-workflow': ['(^|/)(\\.github/workflows/|\\.gitlab-ci\\.yml$|Jenkinsfile$)'],
  'test-or-snapshot': ['(^|/)(__tests__|tests?|__snapshots__)/', '(\\.test\\.|\\.spec\\.|\\.snap$)', '(^|/)test_[^/]+\\.py$'],
  'allowlist-or-baseline': ['(allowlist|whitelist|baseline)']
};
const suppressions = ['eslint-disable', '@ts-ignore', '@ts-expect-error', 'noqa', 'type: ignore', 'nolint', 'pylint: disable', '.skip(', 'xfail', '@Disabled'];
function fail(field) { throw new Error('Invalid input: ' + field); }
function str(v, field) { if (typeof v !== 'string' || !v.trim()) fail(field); }
function date(v, field) { str(v, field); if (!Number.isFinite(Date.parse(v))) fail(field); }
function array(v, field) { if (!Array.isArray(v)) fail(field); }
function rulesCompile(rules) {
 if (rules === undefined) rules = defaults;
 if (!rules || typeof rules !== 'object' || Array.isArray(rules)) fail('rules');
 return Object.keys(rules).sort().map(k => { array(rules[k], 'rules.'+k); return [k, rules[k].map(p => { str(p, 'rules.'+k); try { return new RegExp(p, 'i'); } catch { fail('rules.'+k); } })]; });
}
function analyze(input, opts = {}) {
 const changes = Array.isArray(input) ? input : input && input.changes;
 array(changes, 'changes');
 const followups = opts.followups !== undefined ? opts.followups : (!Array.isArray(input) ? input.followups : undefined);
 const days = opts.windowDays === undefined ? 14 : opts.windowDays;
 if (!Number.isFinite(days) || days <= 0) fail('window_days');
 const rules = rulesCompile(opts.rules);
 if (followups !== undefined) { array(followups, 'followups'); followups.forEach((f,i) => { if (!f || typeof f !== 'object') fail('followups['+i+']'); if (!['fix','revert','hotfix'].includes(f.kind)) fail('followups.kind'); if (f.id == null) fail('followups.id'); if (f.refers_to_change_id == null) fail('followups.refers_to_change_id'); date(f.merged_at,'followups.merged_at'); }); }
 const ids = new Set();
 const rows = changes.map((c,i) => {
  if (!c || typeof c !== 'object') fail('changes['+i+']');
  if ((typeof c.id !== 'string' && typeof c.id !== 'number') || String(c.id)==='') fail('id');
  if (ids.has(String(c.id))) fail('id duplicate'); ids.add(String(c.id));
  date(c.merged_at, 'merged_at'); str(c.base_sha,'base_sha'); str(c.head_sha,'head_sha'); str(c.release_tag,'release_tag'); array(c.labels,'labels'); array(c.files,'files');
  for (const key of ['checks_before','checks_after']) { array(c[key],key); c[key].forEach(x => { if (!x || typeof x !== 'object') fail(key); str(x.name,key+'.name'); str(x.conclusion,key+'.conclusion'); }); }
  const hits = new Set(), sh = [], files = [];
  c.files.forEach(f => { if (!f || typeof f !== 'object') fail('files'); str(f.path,'files.path'); if (!Number.isFinite(f.additions) || f.additions < 0) fail('files.additions'); if (!Number.isFinite(f.deletions) || f.deletions < 0) fail('files.deletions'); if (typeof f.patch_excerpt !== 'string') fail('files.patch_excerpt');
   let matched = false; rules.forEach(([k,rr]) => { if (rr.some(r => r.test(f.path))) { hits.add(k); matched = true; } });
   f.patch_excerpt.split(/\r?\n/).filter(line => line.startsWith('+') && !line.startsWith('+++')).forEach(line => suppressions.forEach(s => { if (line.toLowerCase().includes(s.toLowerCase())) { sh.push({path:f.path, pattern:s, line:line.slice(1)}); matched = true; } }));
   if (matched) files.push(f.path);
  });
  const red = new Set(['failure','failed','error','timed_out','cancelled','action_required']); const green = new Set(['success','passed','pass']);
  const matchedChecks = c.checks_before.filter(b => red.has(b.conclusion.toLowerCase()) && c.checks_after.some(a => a.name === b.name && green.has(a.conclusion.toLowerCase()))).map(x=>x.name).sort();
  const fix = matchedChecks.length > 0; const rescued = fix && (hits.size > 0 || sh.length > 0);
  const follow = !fix || followups === undefined ? 'unknown' : followups.some(f => String(f.refers_to_change_id) === String(c.id) && Date.parse(f.merged_at) >= Date.parse(c.merged_at) && Date.parse(f.merged_at) <= Date.parse(c.merged_at) + days*86400000);
  return {id:c.id, release_tag:c.release_tag, classification:fix ? (rescued ? 'gate-rescued' : 'clean') : 'not-fix', gate_categories_hit:[...hits].sort(), suppression_hits:sh.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))), follow_up_within_window:follow, matched_checks:matchedChecks, matched_files:files.sort(), merged_at:c.merged_at};
 }).sort((a,b) => String(a.id).localeCompare(String(b.id), 'en', {numeric:true}));
 const fixes = rows.filter(x=>x.classification!=='not-fix'), clean = fixes.filter(x=>x.classification==='clean'), rescued = fixes.filter(x=>x.classification==='gate-rescued');
 const rate = arr => !arr.length || arr.some(x=>x.follow_up_within_window==='unknown') ? null : arr.filter(x=>x.follow_up_within_window===true).length/arr.length;
 const categories = {}; rescued.forEach(x => { const cats = [...x.gate_categories_hit]; if (x.suppression_hits.length) cats.push('inline-suppression'); cats.forEach(k => categories[k]=(categories[k]||0)+1); });
 const rescues_by_category = Object.fromEntries(Object.entries(categories).sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0])));
 const releases = [...new Set(fixes.map(x=>x.release_tag))].sort().map(tag=>{ const all=fixes.filter(x=>x.release_tag===tag), r=all.filter(x=>x.classification==='gate-rescued'); return {release_tag:tag, fix_throughput:all.length, clean_fixes:all.length-r.length, gate_rescues:r.length, gate_rescued_share:r.length/all.length, follow_up_rate_rescued:rate(r)}; });
 return {summary:{fix_changes:fixes.length, clean_fixes:clean.length, gate_rescues:rescued.length, rescue_share:fixes.length ? rescued.length/fixes.length : null, rescues_by_category, suppressions_added:fixes.reduce((n,x)=>n+x.suppression_hits.length,0), follow_up_rate_clean:rate(clean), follow_up_rate_rescued:rate(rescued), escape_unknown_count:fixes.filter(x=>x.follow_up_within_window==='unknown').length}, changes:rows, releases};
}
root.CheckEditWitness = {analyze, defaults};
})(typeof globalThis !== 'undefined' ? globalThis : this);
