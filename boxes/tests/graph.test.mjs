import test from "node:test";
import assert from "node:assert/strict";
import { loadModules, loadFixture, nodeByHeader } from "./helpers.mjs";

const BA = loadModules(["model", "kinds", "graph", "store"]);
const doc = BA.normalizeState(loadFixture("diagram1.json"));
const demo = BA.normalizeState(loadFixture("demo.json"));

/* Apply the BEHAVIOUR.md §4.1 fold rule using the pure exclusiveFeeders function.
   This encodes the rule so a change that stops traversal at direct
   predecessors or treats hidden bits as fold ownership fails here. */
function hiddenByFolds(document, foldedIds) {
  const hidden = new Set();
  for (const id of foldedIds) {
    for (const f of BA.exclusiveFeeders(document, id)) hidden.add(f);
  }
  return hidden;
}

test("exclusive feeders of E20 are its 13 upstream nodes and gates", () => {
  const e20 = nodeByHeader(doc, "E20");
  const feeders = BA.exclusiveFeeders(doc, e20.id);
  assert.equal(feeders.size, 13);
  assert.equal(BA.ancestors(doc, e20.id).size, 13);
  // target itself stays visible
  assert.equal(feeders.has(e20.id), false);
});

test("E20 has outgoing links and they do not stop its fold", () => {
  const e20 = nodeByHeader(doc, "E20");
  const outgoing = doc.links.filter(l => l.source === e20.id);
  assert.ok(outgoing.length > 0, "fixture must keep E20 outgoing edges");
  const feeders = BA.exclusiveFeeders(doc, e20.id);
  const targetOfOutgoing = outgoing.map(l => l.target);
  for (const id of targetOfOutgoing) {
    assert.equal(feeders.has(id), false, "effects of E20 must not hide with E20's branch");
  }
});

test("E31 fold hides gate 44, C31 and E30 only", () => {
  const e31 = nodeByHeader(doc, "E31");
  const c31 = nodeByHeader(doc, "C31");
  const e30 = nodeByHeader(doc, "E30");
  const gate44 = doc.nodes.find(n => n.id === 44);
  assert.equal(gate44 && gate44.type, "gate");
  const feeders = BA.exclusiveFeeders(doc, e31.id);
  assert.deepEqual([...feeders].sort((a, b) => a - b), [c31.id, e30.id, gate44.id].sort((a, b) => a - b));
});

test("exclusive feeders follow all upstream paths, not only direct predecessors", () => {
  const e20 = nodeByHeader(doc, "E20");
  const direct = new Set(doc.links.filter(l => l.target === e20.id).map(l => l.source));
  assert.equal(BA.exclusiveFeeders(doc, e20.id).size, 13);
  assert.ok(direct.size < 13, "a direct-predecessor-only rule would undercount");
});

test("nested fold: E31 folded, then E20 folded, hides E31 inside E20's 13", () => {
  const e20 = nodeByHeader(doc, "E20");
  const e31 = nodeByHeader(doc, "E31");
  const folded = new Set([e31.id, e20.id]);
  const hidden = hiddenByFolds(doc, folded);
  assert.equal(hidden.size, 13);
  assert.equal(hidden.has(e31.id), true);
  // expanding only E20 leaves E31's own fold rule active
  folded.delete(e20.id);
  const after = hiddenByFolds(doc, folded);
  assert.equal(after.has(e31.id), false, "E31 is visible again");
  assert.deepEqual([...after].sort((a, b) => a - b), [...BA.exclusiveFeeders(doc, e31.id)].sort((a, b) => a - b));
});

test("E20 count does not shrink when inner fold E31 is already folded", () => {
  const e20 = nodeByHeader(doc, "E20");
  const e31 = nodeByHeader(doc, "E31");
  const alone = hiddenByFolds(doc, [e20.id]).size;
  const nested = hiddenByFolds(doc, [e31.id, e20.id]).size;
  assert.equal(alone, 13);
  assert.equal(nested, 13);
});

test("cycle upstream of a target does not hide the target's effects forever", () => {
  // synthetic cycle A -> B -> A, B -> T
  const cyc = BA.normalizeState({
    nodes: [
      { id: 1, type: "card", header: "A" },
      { id: 2, type: "card", header: "B" },
      { id: 3, type: "card", header: "T" },
      { id: 4, type: "card", header: "E" }
    ],
    links: [
      { id: 1, source: 1, target: 2 },
      { id: 2, source: 2, target: 1 },
      { id: 3, source: 2, target: 3 },
      { id: 4, source: 3, target: 4 }
    ]
  });
  const feeders = BA.exclusiveFeeders(cyc, 3);
  assert.deepEqual([...feeders].sort(), [1, 2]);
});

test("demo graph: folding the gate hides both inputs, output stays", () => {
  const gate = demo.nodes.find(n => n.type === "gate");
  const feeders = BA.exclusiveFeeders(demo, gate.id);
  assert.deepEqual([...feeders].sort(), [1, 2]);
});
