export const tiers = ['low', 'medium', 'high'];
export const rank = tier => tiers.indexOf(tier);
const fail = message => { throw new Error(message); };
export function compilePolicy(policy) {
  if (!policy || typeof policy.version !== 'string' || !policy.version || rank(policy.default_tier) < 0 || !Array.isArray(policy.rules)) fail('Invalid policy: version, default_tier and rules are required');
  const rules = policy.rules.map(rule => {
    if (!rule || typeof rule.glob !== 'string' || !rule.glob || /[\[\]{}\\!?]/.test(rule.glob) || rank(rule.tier) < 0 || typeof rule.reason !== 'string') fail('Invalid policy rule or glob');
    let re = '^';
    for (let i = 0; i < rule.glob.length; i++) {
      const c = rule.glob[i];
      if (c === '*') {
        if (rule.glob[i + 1] === '*') { i++; if (rule.glob[i + 1] === '/') { i++; re += '(?:.*/)?'; } else re += '.*'; }
        else re += '[^/]*';
      } else re += c.replace(/[.+^$()|]/g, '\\$&');
    }
    return { ...rule, regex: new RegExp(re + '$') };
  });
  const escalation = policy.escalate_if ?? {};
  for (const [key, value] of Object.entries(escalation)) if (!['lines_over', 'paths_count_over'].includes(key) || !Number.isInteger(value) || value < 0) fail('Invalid escalation threshold');
  return { ...policy, rules, escalate_if: escalation };
}
export function evaluate(policy, files) {
  if (!Array.isArray(files)) fail('Missing diff for SHA');
  let tier = policy.default_tier;
  const matches = [];
  let lines = 0;
  for (const file of files) {
    if (!file || typeof file.path !== 'string' || !file.path || !Number.isInteger(file.added) || file.added < 0 || !Number.isInteger(file.removed) || file.removed < 0) fail('Invalid numstat diff');
    lines += file.added + file.removed;
    for (const rule of policy.rules) if (rule.regex.test(file.path)) {
      matches.push({ path: file.path, glob: rule.glob, tier: rule.tier, reason: rule.reason });
      if (rank(rule.tier) > rank(tier)) tier = rule.tier;
    }
  }
  const e = policy.escalate_if;
  if ((e.lines_over !== undefined && lines > e.lines_over) || (e.paths_count_over !== undefined && files.length > e.paths_count_over)) {
    tier = tiers[Math.min(rank(tier) + 1, tiers.length - 1)];
    matches.push({ reason: 'Size threshold exceeded; tier raised one level', lines, paths_count: files.length });
  }
  return { tier, paths: files.map(f => f.path).sort(), rules: matches.sort((a,b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) };
}
