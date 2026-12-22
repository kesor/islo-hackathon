import test from "node:test";
import assert from "node:assert/strict";
import { loadModules, loadFixture, nodeByHeader } from "./helpers.mjs";

const BA = loadModules(["model", "kinds", "graph", "store", "view"]);
const doc = BA.normalizeState(loadFixture("diagram1.json"));
const e20 = nodeByHeader(doc, "E20").id;
const e31 = nodeByHeader(doc, "E31").id;

test("folding E20 shows 13 on its badge and hides 13 nodes", () => {
  const view = BA.computeView(doc, { folded: [e20], isolate: null });
  assert.equal(view.visibleCount, 45 - 13);
  assert.equal(view.foldCounts.get(e20), 13);
  assert.equal(view.visibleNodeIds.has(e20), true);
});

test("folding E31 shows 3 on its badge", () => {
  const view = BA.computeView(doc, { folded: [e31], isolate: null });
  assert.equal(view.foldCounts.get(e31), 3);
  assert.equal(view.hiddenNodeIds.size, 3);
});

test("E31 then E20 folded: only E20 is visible and its count is 13", () => {
  const view = BA.computeView(doc, { folded: [e31, e20], isolate: null });
  assert.equal(view.foldCounts.get(e20), 13);
  assert.equal(view.foldCounts.has(e31), false, "hidden inner target shows no badge");
  assert.equal(view.isHidden(e31), true);
  assert.equal(view.hiddenNodeIds.size, 13);
});

test("expanding E20 reveals E31 still folded with its own count 3", () => {
  const view = BA.computeView(doc, { folded: [e31], isolate: null });
  assert.equal(view.isHidden(e31), false);
  assert.equal(view.foldCounts.get(e31), 3);
  assert.equal(view.hiddenNodeIds.size, 3);
});

test("isolation hides outside the branch area and excludes hidden nodes from badge counts", () => {
  // A -> G <- B, G -> T ; isolate A hides B, fold T counts only A
  const cyc = BA.normalizeState({
    nodes: [
      { id: 1, type: "card", header: "A" },
      { id: 2, type: "card", header: "B" },
      { id: 3, type: "gate", text: "AND" },
      { id: 4, type: "card", header: "T" }
    ],
    links: [
      { id: 1, source: 1, target: 3 },
      { id: 2, source: 2, target: 3 },
      { id: 3, source: 3, target: 4 }
    ]
  });
  const view = BA.computeView(cyc, { folded: [4], isolate: 1 });
  // feeders of T are A, B and gate G; B is hidden by isolation, A and G count
  assert.equal(view.foldCounts.get(4), 2, "B is hidden by isolation and does not count");
  assert.equal(view.isHidden(1), false, "isolation target stays visible");
  assert.equal(view.isHidden(2), true);

  // Isolating E20 while E20 is folded keeps E20 visible and counts 13
  const iso = BA.computeView(doc, { folded: [e20], isolate: e20 });
  assert.equal(iso.isHidden(e20), false);
  assert.equal(iso.foldCounts.get(e20), 13);
});

test("fold plus isolation keeps only the isolated area outside the fold set", () => {
  const e1 = nodeByHeader(doc, "E1").id;
  const view = BA.computeView(doc, { folded: [e20], isolate: e1 });
  assert.equal(view.isHidden(e20), false, "E20 is a cause of E1 and stays visible");
  assert.equal(view.isHidden(e1), false);
  assert.equal(view.hiddenByFold.size, 13);
  assert.equal(view.visibleCount, view.isolateArea.size - 13);
  // Every visible node is inside E1's branch area
  for (const id of view.visibleNodeIds) {
    assert.equal(view.isolateArea.has(id), true);
  }
});

test("neighbour queries only see visible links", () => {
  const view = BA.computeView(doc, { folded: [e20], isolate: null });
  const gate46 = doc.nodes.find(n => n.id === 46);
  assert.ok(gate46);
  const neighbours = view.neighbourIds(e20);
  assert.deepEqual([...neighbours], [25], "only the visible effect gate 25 is a neighbour");
});

test("tool model drives fold, isolate and link controls", () => {
  const view = BA.computeView(doc, { folded: [e20], isolate: null });
  const folded = BA.toolModel(doc.nodes.find(n => n.id === e20), doc, view).tools;
  assert.deepEqual(folded.map(t => t.action), ["fold", "isolate", "link"]);
  assert.equal(folded[0].active, true);
  assert.equal(folded[0].count, 13);
  assert.match(folded[0].label, /Expand branch \(13 cards\)/);
  assert.equal(folded[1].active, false);

  const plain = BA.toolModel(doc.nodes.find(n => n.header === "U1"), doc, view).tools;
  assert.equal(plain[0].disabled, true);
  assert.match(plain[0].title, /no upstream cards lead only here.*Shift\+C isolates/i);
});

test("neighbour highlight covers visible direct causes and effects for selection and link focus", () => {
  const view = BA.computeView(doc, { folded: [], isolate: null });
  const e20Links = [...view.neighbourLinkIds(e20)].sort((a, b) => a - b);
  const e20Nodes = [...view.neighbourIds(e20)].sort((a, b) => a - b);
  assert.deepEqual(e20Links, [14, 52], "links between E20 and gate 25 / gate 46");
  assert.deepEqual(e20Nodes, [25, 46]);
  const unrelated = doc.links.find(l => l.source !== e20 && l.target !== e20);
  assert.equal(view.neighbourLinkIds(e20).has(unrelated.id), false);
  assert.equal(view.visibleLinkIds.has(unrelated.id), true, "unrelated links stay visible");

  // fold hides gate 46; hidden neighbours are neither nodes nor links in the highlight
  const folded = BA.computeView(doc, { folded: [e20], isolate: null });
  for (const id of folded.neighbourIds(e20)) {
    assert.equal(folded.visibleNodeIds.has(id), true);
    assert.equal(id, 25);
  }
  for (const id of folded.neighbourLinkIds(e20)) {
    assert.equal(folded.visibleLinkIds.has(id), true);
  }
  assert.equal(folded.neighbourLinkIds(e20).has(52), false);

  // isolation keeps only neighbours inside the isolated branch
  const isolated = BA.computeView(doc, { folded: [], isolate: e20 });
  for (const id of isolated.neighbourIds(e20)) assert.equal(isolated.visibleNodeIds.has(id), true);
  for (const id of isolated.neighbourLinkIds(e20)) assert.equal(isolated.visibleLinkIds.has(id), true);
  for (const id of isolated.neighbourLinkIds(e20)) {
    const l = doc.links.find(x => x.id === id);
    assert.ok(l.source === e20 || l.target === e20);
  }
});
