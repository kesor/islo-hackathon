import { createHash } from 'node:crypto';
const tiers = ['low', 'standard', 'high'];
const fail = (file, line, msg) => { throw new Error(`${file}:${line}: ${msg}`); };
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
export function globMatch(glob, path) {
  let re = '^';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') { if (glob[i + 1] === '*') { i++; if (glob[i + 1] === '/') { i++; re += '(?:.*/)?'; } else re += '.*'; } else re += '[^/]*'; }
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
  }
  return new RegExp(re + '$').test(path);
}
export function parsePolicy(text, file) {
  let p; try { p = JSON.parse(text); } catch (e) { fail(file, 1, `invalid JSON: ${e.message}`); }
  if (!object(p)) fail(file, 1, 'policy must be an object');
  if (!tiers.includes(p.default_tier)) fail(file, 1, 'missing or unknown default_tier');
  if (!Array.isArray(p.rules)) fail(file, 1, 'rules must be an array');
  for (const r of p.rules) if (!object(r) || typeof r.glob !== 'string' || !r.glob || !tiers.includes(r.tier)) fail(file, 1, 'rule needs glob and known tier');
  if (!Array.isArray(p.policy_path_globs) || p.policy_path_globs.some(g => typeof g !== 'string' || !g)) fail(file, 1, 'policy_path_globs must be an array of globs');
  if (!object(p.low_tier_requires) || Object.entries(p.low_tier_requires).some(([k,v]) => !k || !Number.isSafeInteger(v) || v < 0)) fail(file, 1, 'low_tier_requires must map group labels to nonnegative counts');
  return p;
}
export function parseChanges(text, file) {
  const changes = [], ids = new Set();
  for (const [i, line] of text.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    let c; try { c = JSON.parse(line); } catch (e) { fail(file, i + 1, `invalid JSON: ${e.message}`); }
    const bad = msg => fail(file, i + 1, msg);
    if (!object(c) || !['string','number'].includes(typeof c.id) || String(c.id).length === 0) bad('missing id');
    if (ids.has(String(c.id))) bad('duplicate id'); ids.add(String(c.id));
    if (typeof c.merged_at !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(c.merged_at) || !Number.isFinite(Date.parse(c.merged_at))) bad('invalid merged_at');
    if (!Array.isArray(c.files) || !c.files.length || c.files.some(f => !object(f) || typeof f.path !== 'string' || !f.path || !Number.isSafeInteger(f.added) || f.added < 0 || !Number.isSafeInteger(f.deleted) || f.deleted < 0)) bad('invalid files');
    if (!Array.isArray(c.linked_issue_ids) || c.linked_issue_ids.some(x => !['string','number'].includes(typeof x))) bad('invalid linked_issue_ids');
    if (!['value-demand','failure-demand'].includes(c.demand_kind)) bad('invalid demand_kind');
    if (!object(c.approval_groups) || Object.entries(c.approval_groups).some(([k,v]) => !k || !Number.isSafeInteger(v) || v < 0)) bad('invalid approval_groups');
    if (typeof c.policy_file_touched !== 'boolean') bad('invalid policy_file_touched');
    changes.push(c);
  }
  return changes;
}
const fileTier = (p, path) => p.rules.find(r => globMatch(r.glob, path))?.tier ?? p.default_tier;
function classify(p, c) {
  let n = Math.max(...c.files.map(f => tiers.indexOf(fileTier(p, f.path))));
  if (n === 0 && Object.entries(p.low_tier_requires).some(([g,v]) => (Object.hasOwn(c.approval_groups,g) ? c.approval_groups[g] : 0) < v)) n = 1;
  return tiers[n];
}
const matrix = () => Object.fromEntries(tiers.map(a => [a, Object.fromEntries(tiers.map(b => [b, 0]))]));
export function replay(changes, oldPolicy, newPolicy, inputs, since, until) {
  const selected = changes.filter(c => (!since || Date.parse(c.merged_at) >= Date.parse(since)) && (!until || Date.parse(c.merged_at) <= Date.parse(until))).sort ( (a,b) => Date.parse(a.merged_at)-Date.parse(b.merged_at) || (String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0));
  const transitions = matrix(), demand = {'value-demand': matrix(), 'failure-demand': matrix()};
  const lines = {old: Object.fromEntries(tiers.map(t => [t,0])), new: Object.fromEntries(tiers.map(t => [t,0]))};
  const rows = selected.map(c => {
    const old_tier = classify(oldPolicy,c), new_tier = classify(newPolicy,c), changed_lines = c.files.reduce((s,f) => s + f.added + f.deleted,0);
    transitions[old_tier][new_tier]++; demand[c.demand_kind][old_tier][new_tier]++; lines.old[old_tier] += changed_lines; lines.new[new_tier] += changed_lines;
    const policy_change = c.policy_file_touched || c.files.some(f => [...oldPolicy.policy_path_globs, ...newPolicy.policy_path_globs].some(g => globMatch(g,f.path)));
    const self_downgrade = policy_change && tiers.indexOf(new_tier) < tiers.indexOf(old_tier);
    const auth_downgrade = c.files.some(f => /(^|\/)(auth|authentication|authorization)(\/|\.|$)/i.test(f.path) && tiers.indexOf(fileTier(newPolicy,f.path)) < tiers.indexOf(fileTier(oldPolicy,f.path)));
    return {id:c.id, merged_at:c.merged_at, demand_kind:c.demand_kind, old_tier, new_tier, changed_lines, policy_change, self_downgrade, auth_downgrade};
  });
  const self = rows.filter(r => r.self_downgrade).map(r => r.id), auth = rows.filter(r => r.auth_downgrade).map(r => r.id);
  return {version:1, input_sha256:Object.fromEntries(Object.entries(inputs).map(([k,v]) => [k,createHash('sha256').update(v).digest('hex')])), period:{since:since || null,until:until || null}, replayed_changes:rows.length, transitions, demand_transitions:demand, changed_lines_by_tier:lines, human_review_lines:{old:lines.old.standard+lines.old.high,new:lines.new.standard+lines.new.high}, verdict:{self_downgrade:self.length>0, self_downgrade_ids:self, policy_changes_evaluated:rows.filter(r=>r.policy_change).length, auth_downgrade:auth.length>0, auth_downgrade_ids:auth}, changes:rows};
}
