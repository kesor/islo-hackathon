export const CLASSES = ['aligned', 'under-declared', 'over-declared', 'mismatched', 'no-intent'];
const rate = (n, d) => d ? Math.round(n / d * 1000) / 1000 : null;
const matches = (pattern, file) => pattern.endsWith('/') ? file.startsWith(pattern) : file === pattern;
const pathsValid = paths => Array.isArray(paths) && paths.every(p => typeof p === 'string' && p.length > 0);

export function analyze(input) {
  const prs = Array.isArray(input) ? input : input && input.prs;
  if (!Array.isArray(prs)) throw new Error('Input must be an array of PRs or an object with a prs array');
  const items = prs.map((pr, index) => {
    if (!pr || typeof pr !== 'object' || Array.isArray(pr) ||
        !((typeof pr.id === 'string' && pr.id.length > 0) || (typeof pr.id === 'number' && Number.isFinite(pr.id))) ||
        !pathsValid(pr.files) || !Number.isSafeInteger(pr.change_requests) || pr.change_requests < 0 ||
        (pr.intent != null && (typeof pr.intent !== 'object' || Array.isArray(pr.intent) || !pathsValid(pr.intent.paths)))) {
      throw new Error(`Invalid PR at index ${index}: expected id, files, intent.paths or null, and nonnegative integer change_requests`);
    }
    const paths = pr.intent == null ? [] : pr.intent.paths;
    const uncovered = pr.files.filter(file => !paths.some(path => matches(path, file)));
    const unused = paths.filter(path => !pr.files.some(file => matches(path, file)));
    const classification = !paths.length ? 'no-intent' : uncovered.length && unused.length ? 'mismatched' : uncovered.length ? 'under-declared' : unused.length ? 'over-declared' : 'aligned';
    const reasons = [];
    if (!paths.length) reasons.push('No declared intent paths');
    if (uncovered.length) reasons.push(`Uncovered files: ${uncovered.join(', ')}`);
    if (unused.length) reasons.push(`Declared paths without matching files: ${unused.join(', ')}`);
    if (!reasons.length) reasons.push('All files and declared paths match');
    return { id: pr.id, classification, verdict: classification === 'aligned' ? 'released' : 'held-back', reasons, change_requests: pr.change_requests };
  });
  const released = items.filter(p => p.verdict === 'released');
  const held = items.filter(p => p.verdict === 'held-back');
  const yieldOf = rows => rate(rows.filter(p => p.change_requests === 0).length, rows.length);
  const rounds = rows => rows.reduce((n, p) => n + p.change_requests, 0);
  return {
    total: items.length,
    baseline_yield: yieldOf(items), released_yield: yieldOf(released), held_back_yield: yieldOf(held),
    released_count: released.length, held_back_count: held.length,
    held_back_rounds: rounds(held), total_rounds: rounds(items),
    classes: CLASSES.map(name => {
      const group = items.filter(p => p.classification === name);
      return { classification: name, count: group.length, bounce_rate: rate(group.filter(p => p.change_requests > 0).length, group.length) };
    }),
    prs: items
  };
}

export const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const displayRate = value => value === null ? '—' : `${(value * 100).toFixed(1)}%`;
export function reportBody(data) {
  const e = escapeHtml;
  return `<h1>Intent–diff gap</h1><p>Historical review yield and a simulated pre-review gate.</p><div class="tiles"><div><strong>${displayRate(data.baseline_yield)}</strong><span>Baseline yield · ${data.total} PRs</span></div><div><strong>${displayRate(data.released_yield)}</strong><span>Released yield · ${data.released_count} PRs</span></div><div><strong>${displayRate(data.held_back_yield)}</strong><span>Held-back yield · ${data.held_back_count} PRs</span></div><div><strong>${data.held_back_rounds} / ${data.total_rounds}</strong><span>Historical rounds on held-back PRs</span></div></div><p class="note">Yield is the share with zero change requests. Held-back rounds are historical requests associated with these PRs, not measured savings or a causal forecast.</p><h2>Classes</h2><div class="scroll"><table><thead><tr><th>Class</th><th>PRs</th><th>Bounce rate</th></tr></thead><tbody>${data.classes.map(c => `<tr><td>${e(c.classification)}</td><td>${c.count}</td><td>${displayRate(c.bounce_rate)}</td></tr>`).join('')}</tbody></table></div><h2>Pull requests</h2><div class="scroll"><table><thead><tr><th>ID</th><th>Class</th><th>Gate</th><th>Reasons</th></tr></thead><tbody>${data.prs.map(p => `<tr><td>${e(p.id)}</td><td>${e(p.classification)}</td><td>${e(p.verdict)}</td><td>${p.reasons.map(e).join('<br>')}</td></tr>`).join('')}</tbody></table></div>`;
}
export const css = `:root{font:16px system-ui,sans-serif;color:#14283a;background:#f2f6f7}body{max-width:1100px;margin:0 auto;padding:2rem}h1{font-size:2rem;margin-bottom:.2rem}h2{margin-top:2rem}.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:1rem;margin:1.5rem 0}.tiles div{background:white;padding:1.2rem;border-radius:8px;border:1px solid #d4e0e3}.tiles strong,.tiles span{display:block}.tiles strong{font-size:1.8rem;color:#087466}.tiles span,.note{color:#48606a;font-size:.9rem}.scroll{overflow-x:auto}table{width:100%;border-collapse:collapse;background:white}th,td{text-align:left;padding:.75rem;border-bottom:1px solid #d4e0e3;vertical-align:top}th{background:#e1eeec}button,input{font:inherit;margin:.4rem .5rem .4rem 0}button{background:#087466;color:white;border:0;border-radius:4px;padding:.65rem 1rem;cursor:pointer}label{font-weight:600}.error{color:#aa2525;white-space:pre-wrap}`;
export function renderHtml(data) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Intent–diff gap report</title><style>${css}</style></head><body>${reportBody(data)}</body></html>`;
}
