(function (BA) {
/* Graph queries for folds and isolation. Pure, no DOM.
   One adjacency build per caller: every query takes an optional `adj`. */

function buildAdjacency(doc) {
  const out = new Map();
  const inc = new Map();
  for (const n of doc.nodes) {
    out.set(n.id, new Set());
    inc.set(n.id, new Set());
  }
  for (const l of doc.links) {
    if (!out.has(l.source) || !out.has(l.target)) continue;
    out.get(l.source).add(l.target);
    inc.get(l.target).add(l.source);
  }
  return { out, inc, nodeIds: new Set(doc.nodes.map(n => n.id)) };
}

function closure(start, nextMap, skipStart) {
  const seen = new Set();
  const stack = [start];
  while (stack.length) {
    const id = stack.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    for (const nx of nextMap.get(id) || []) {
      if (!seen.has(nx)) stack.push(nx);
    }
  }
  if (skipStart) seen.delete(start);
  return seen;
}

function ancestors(doc, id, adj = buildAdjacency(doc)) {
  return closure(id, adj.inc, true);
}

/* Nodes upstream of `target` whose every path leads to `target`.
   Traversal stops at the target so its own effects do not count against the
   branch. Linear per target: mark ancestors with an edge outside the allowed
   set, then propagate that leak backwards over incoming edges without crossing T. */
function exclusiveFeeders(doc, target, adj = buildAdjacency(doc)) {
  const anc = ancestors(doc, target, adj);
  const allowed = new Set(anc);
  allowed.add(target);
  const bad = new Set();
  const stack = [];
  for (const n of anc) {
    for (const nx of adj.out.get(n) || []) {
      if (!allowed.has(nx)) { bad.add(n); stack.push(n); break; }
    }
  }
  while (stack.length) {
    const id = stack.pop();
    for (const prev of adj.inc.get(id) || []) {
      if (prev === target || !anc.has(prev) || bad.has(prev)) continue;
      bad.add(prev);
      stack.push(prev);
    }
  }
  const hide = new Set();
  for (const n of anc) if (!bad.has(n)) hide.add(n);
  return hide;
}

/* The branch around a node: everything that leads to it and everything it
   leads to, plus the node itself. */
function branchArea(doc, id, adj = buildAdjacency(doc)) {
  const area = closure(id, adj.inc, false);
  for (const d of closure(id, adj.out, false)) area.add(d);
  return area;
}

/* A reader judges at most this many inputs into one card or gate at once; past it,
   a card's causes should be grouped into intermediate effects. */
const MAX_INPUTS = 4;

function overloadedNodes(state) {
  const inputs = new Map();
  for (const l of state.links) inputs.set(l.target, (inputs.get(l.target) || 0) + 1);
  return state.nodes.filter(n => (inputs.get(n.id) || 0) > MAX_INPUTS)
    .map(n => ({ node: n, inputs: inputs.get(n.id) }))
    .sort((a, b) => b.inputs - a.inputs);
}

Object.assign(BA, {
  MAX_INPUTS, overloadedNodes,
  buildAdjacency,
  ancestors,
  exclusiveFeeders,
  branchArea
});
})(window.BA = window.BA || {});
