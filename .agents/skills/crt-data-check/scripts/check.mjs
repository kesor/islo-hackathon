// Static checks on the NODES / EDGES / OPEN data in a single-file CRT page.
// Usage: node check.mjs path/to/index.html
import { readFileSync } from 'node:fs';

const html = readFileSync(process.argv[2] ?? 'index.html', 'utf8');
// The arrays are plain object literals, so slicing from "const X =" to the
// closing bracket at the start of a line and evaluating the slice is enough.
const grab = (name, close) => {
  const m = html.match(new RegExp(`const ${name} = ([\\s\\S]*?\\n${close});`));
  if (!m) throw new Error(`${name} not found`);
  return new Function(`return ${m[1]}`)();
};
const NODES = grab('NODES', '\\]');
const EDGES = grab('EDGES', '\\]');
const OPEN = grab('OPEN', '\\}');

const problems = [];
const byId = Object.fromEntries(NODES.map(n => [n.id, { ...n, inc: [], out: [] }]));
const seen = new Set();
for (const e of EDGES) {
  const key = `${e.from}>${e.to}`;
  if (!byId[e.from] || !byId[e.to]) { problems.push(`edge ${key}: unknown node`); continue; }
  if (seen.has(key)) problems.push(`edge ${key}: duplicate`);
  seen.add(key);
  byId[e.from].out.push(e); byId[e.to].inc.push(e);
  for (const f of ['ifText', 'because', 'en', 'ca', 'cl', 'ad', 'su', 'pe', 'rv', 'ta'])
    if (!e[f]) problems.push(`edge ${key}: empty ${f}`);
}
for (const k of Object.keys(OPEN)) if (!seen.has(k)) problems.push(`OPEN ${k}: no such edge`);

const nodes = Object.values(byId);
for (const n of nodes) {
  if (n.inc.length > 1 && !n.join) problems.push(`${n.id}: ${n.inc.length} causes, no join label`);
  if (!n.inc.length && !n.out.length) problems.push(`${n.id}: no links`);
  if (n.type !== 'ude' && !n.out.length) problems.push(`${n.id}: not a UDE and causes nothing`);
  if (!n.falsify) problems.push(`${n.id}: no falsifier`);
}
// Every non-UDE must reach a UDE through forward (non-loop) links.
const reachesUde = id => {
  const stack = [id], vis = new Set();
  while (stack.length) {
    const n = byId[stack.pop()];
    if (vis.has(n.id)) continue; vis.add(n.id);
    if (n.type === 'ude' && n.id !== id) return true;
    n.out.filter(e => !e.loop).forEach(e => stack.push(e.to));
  }
  return false;
};
for (const n of nodes) if (n.type !== 'ude' && !reachesUde(n.id)) problems.push(`${n.id}: reaches no UDE`);

// Forward links must form a DAG. A cycle that is not marked loop:true makes the
// page's ranking recurse forever and the Tree tab goes blank.
{
  const indeg = {}, out = {};
  for (const n of nodes) { indeg[n.id] = 0; out[n.id] = []; }
  for (const e of EDGES) if (!e.loop) { out[e.from].push(e.to); indeg[e.to]++; }
  const q = Object.keys(indeg).filter(id => indeg[id] === 0);
  let seen = 0;
  while (q.length) { const id = q.pop(); seen++; for (const t of out[id]) if (--indeg[t] === 0) q.push(t); }
  if (seen !== nodes.length) {
    const stuck = Object.keys(indeg).filter(id => indeg[id] > 0);
    problems.push(`cycle in forward links: ${stuck.join(', ')}; mark one edge loop:true`);
  }
}

for (const [, id] of html.matchAll(/data-goto=\\?"([A-Z]+\d+)\\?"/g))
  if (!byId[id]) problems.push(`data-goto ${id}: no such node`);

const hint = html.match(/const DOT_HINT = (\{.*\});/);
if (hint) {
  const sig = EDGES.map(e => `${e.from}>${e.to}${e.loop ? '*' : ''}`).join(',');
  if (JSON.parse(hint[1]).sig !== sig) problems.push('DOT_HINT signature stale: re-run tools/dot-layout.py');
}

/* Wording and reservation checks, from clr-audit and entity-formulation. These
   are warnings, not failures: a tree can be sound and still have a thin field,
   and a reviewer reading the list will fix it faster than a red build. */
const warns = [];
const DROP = /(drop|remove|reject|discard|falsif|disappear|no difference|the same|unchanged|equal|absent|not present|falls|reverse|is not what|is elsewhere|holds only|does not hold|the link holds|no longer|secondary quotation)/i;
for (const e of EDGES) {
  const key = `${e.from}>${e.to}`;
  if (!/^If\b/.test(e.ifText || '')) warns.push(`${key}: ifText does not start with "If"`);
  if (/^\s*(reverse: )?none plausible\.?\s*$/i.test(e.rv || '')) warns.push(`${key}: rv is a placeholder, not a reverse test`);
  if (/^\s*(sufficient|necessary|contributing)\.?\s*$/i.test(e.su || '')) warns.push(`${key}: su is one word; say what else must be present`);
  const o = OPEN[key];
  if (o && o.keys && o.keys.length && !(DROP.test(o.me || '')))
    warns.push(`${key}: the settling measurement does not say what would remove the link`);
}
for (const n of nodes) {
  if (/\b(so|because|therefore)\b/i.test(n.text || ''))
    warns.push(`${n.id}: text carries a cause ("so"/"because"); move it to the link`);
}

const udes = nodes.filter(n => n.type === 'ude');
const entries = nodes.filter(n => !n.inc.length);
console.log(`${nodes.length} entities, ${EDGES.length} links (${EDGES.filter(e => e.loop).length} loops), ` +
  `${udes.length} UDEs, ${entries.length} entry points, ${Object.keys(OPEN).length} open reservations`);
console.log(problems.length ? problems.join('\n') : 'no problems');
if (warns.length) console.log(`\n${warns.length} wording warnings (not fatal):\n` + warns.join('\n'));
process.exit(problems.length ? 1 : 0);
