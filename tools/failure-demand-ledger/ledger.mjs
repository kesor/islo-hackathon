// Pure analysis: callers provide file existence, so the same code works in Node and browsers.
export function analyze(history, options = {}) {
  if (!history || !Array.isArray(history.items)) throw new Error('history.items must be an array');
  if (history.version !== 'failure-demand-ledger/1') throw new Error('unsupported history version');
  const declarations = history.causes || {};
  const known = new Set(history.known_files || []);
  const exists = options.fileExists || (path => known.has(path));
  const ids = new Set(history.items.map(item => item.id));
  const warnings = [];
  const counts = new Map();
  let total = 0, failures = 0, landings = 0, value = 0, untraced = 0, fixes = 0;
  for (const item of history.items) {
    if (!Array.isArray(item.starts)) throw new Error(`item ${item.id}: starts must be an array`);
    const fix = Boolean(item.fix_of);
    if (fix && !ids.has(item.fix_of)) warnings.push(`Item ${item.id}: unknown fix target ${item.fix_of}`);
    let landed = false;
    for (const start of item.starts) {
      total++;
      if (!['landed', 'failed'].includes(start.verdict)) warnings.push(`Item ${item.id}: unknown verdict ${String(start.verdict)}`);
      if (start.verdict === 'landed') landed = true;
      // Unknown verdicts are not presumed to have failed; fixes are failure demand regardless.
      if (fix || start.verdict === 'failed') {
        failures++;
        const cause = start.cause || 'unspecified';
        counts.set(cause, (counts.get(cause) || 0) + 1);
      }
    }
    if (landed) {
      landings++;
      if (fix) fixes++;
      else if (item.customer_outcome_id) value++;
      else untraced++;
    }
  }
  const causes = [...counts].map(([cause, failure_starts]) => {
    const declaration = Object.hasOwn(declarations, cause) ? declarations[cause] : undefined;
    let status;
    if (declaration === undefined) { status = 'undeclared'; warnings.push(`Undeclared cause: ${cause}`); }
    else if (!declaration?.check) status = 'uncodified';
    else status = exists(declaration.check) ? 'codified' : 'check-missing';
    return { cause, failure_starts, share: failures ? round(failure_starts / failures) : null, status, check: declaration?.check || null };
  }).sort((a, b) => b.failure_starts - a.failure_starts || (a.cause < b.cause ? -1 : a.cause > b.cause ? 1 : 0));
  const codified = causes.filter(c => c.status === 'codified').reduce((sum, c) => sum + c.failure_starts, 0);
  return {
    summary: { items: history.items.length, total_starts: total, landings, starts_per_landing: landings ? round(total / landings) : null, failure_starts: failures, failure_share: total ? round(failures / total) : null, value_landings: value, untraced_landings: untraced, post_merge_fixes: fixes, codified_failure_share: failures ? round(codified / failures) : null },
    causes, next_target: causes.find(c => c.status !== 'codified')?.cause || null, warnings
  };
}
function round(n) { return Math.round(n * 1000) / 1000; }
