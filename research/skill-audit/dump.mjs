// Export the tree data from index.html to JSON so audits work on data, not on the 700 KB page.
// Usage: node research/skill-audit/dump.mjs > /tmp/crt-dump.json
import fs from 'fs';
const s = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const grab = (name, open, close) => {
  const i = s.indexOf('const ' + name + ' =');
  const start = s.indexOf(open, i);
  let d = 0, j = start;
  for (; j < s.length; j++) { if (s[j] === open) d++; else if (s[j] === close && --d === 0) break; }
  return eval('(' + s.slice(start, j + 1) + ')');
};
const out = {
  NODES: grab('NODES', '[', ']'), EDGES: grab('EDGES', '[', ']'), OPEN: grab('OPEN', '{', '}'),
  NODE_LEVEL: grab('NODE_LEVEL', '{', '}'), MATURITY: grab('MATURITY', '[', ']'),
  CLOUD: grab('CLOUD', '{', '}'), EVIDENCE: grab('EVIDENCE', '[', ']'), CLR: grab('CLR', '[', ']'),
};
console.log(JSON.stringify(out, null, 1));
