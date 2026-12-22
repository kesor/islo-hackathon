import test from "node:test";
import assert from "node:assert/strict";
import { loadModules, loadFixture } from "./helpers.mjs";

const BA = loadModules(["model", "kinds", "geometry", "layout", "graph", "store", "view", "actions", "selection", "files", "demo", "export"]);
const raw2 = loadFixture("diagram2.json");

function fresh() {
  BA.store.loadState(BA.normalizeState(raw2), BA.emptyView());
  const actions = BA.createActions({ store: BA.store });
  return { store: BA.store, actions };
}

function nodeByHeader(header) {
  const n = BA.store.state.nodes.find(n => n.header === header || n.crtId === header);
  if (!n) throw new Error(`missing ${header}`);
  return n;
}

test("multi-select delete removes four cards and their links in one undo step", () => {
  const { store, actions } = fresh();
  const ids = ["U1", "U2", "U3", "E1"].map(h => nodeByHeader(h).id);
  const idSet = new Set(ids);
  const incident = store.state.links.filter(l => idSet.has(l.source) || idSet.has(l.target));
  const beforeNodes = store.state.nodes.length;
  const beforeLinks = store.state.links.length;
  const res = actions.deleteSelection({ nodeIds: idSet });
  assert.equal(res.deletedNodes, 4);
  assert.equal(store.state.nodes.length, beforeNodes - 4);
  assert.equal(store.state.links.length, beforeLinks - incident.length);
  assert.ok(store.state.links.every(l => !idSet.has(l.source) && !idSet.has(l.target)));
  assert.equal(store.undo(), true);
  assert.equal(store.state.nodes.length, beforeNodes);
  assert.equal(store.state.links.length, beforeLinks);
  for (const id of ids) assert.ok(store.getNode(id), "card restored");
});

test("normalize colours over mixed auto and manual cards restores each in one undo", () => {
  const { store, actions } = fresh();
  const ids = [nodeByHeader("U1").id, nodeByHeader("U3").id, 19, 25];
  const before = ids.map(id => {
    const n = store.getNode(id);
    return { id, kind: n.kind, fill: n.fill, headerFill: n.headerFill, border: n.border, styleMode: n.styleMode };
  });
  assert.ok(before.some(b => b.styleMode === "auto"));
  assert.ok(before.some(b => b.styleMode === "manual"));
  const res = actions.normalizeColorsByKind(ids);
  assert.equal(res.changed, true);
  assert.equal(res.count, 4);
  for (const id of ids) {
    const n = store.getNode(id);
    const style = BA.KIND_STYLE[n.kind];
    assert.equal(n.styleMode, "auto");
    assert.equal(n.fill, style.fill);
    assert.equal(n.headerFill, style.headerFill);
    if (n.type !== "gate") assert.equal(n.border, style.border);
  }
  assert.equal(store.undo(), true);
  for (const b of before) {
    const n = store.getNode(b.id);
    assert.equal(n.fill, b.fill);
    assert.equal(n.headerFill, b.headerFill);
    assert.equal(n.border, b.border);
    assert.equal(n.styleMode, b.styleMode);
    assert.equal(n.kind, b.kind);
  }
});

test("batch set kind and batch collapse each apply in one undo step", () => {
  const { store, actions } = fresh();
  const u1 = nodeByHeader("U1");
  const e1 = nodeByHeader("E1");
  const ids = [u1.id, e1.id, 19];
  const before = ids.map(id => {
    const n = store.getNode(id);
    return { id, kind: n.kind, kindChoice: n.kindChoice, fill: n.fill, styleMode: n.styleMode };
  });
  const res = actions.setKind(ids, "constraint");
  assert.equal(res.changed, true);
  assert.equal(res.count, 2, "gate keeps its gate kind");
  assert.equal(store.getNode(u1.id).kind, "constraint");
  assert.equal(store.getNode(e1.id).kind, "constraint");
  assert.equal(store.getNode(19).kind, "gate");
  assert.equal(store.undo(), true);
  for (const b of before) {
    const n = store.getNode(b.id);
    assert.equal(n.kind, b.kind);
    assert.equal(n.kindChoice, b.kindChoice);
    assert.equal(n.fill, b.fill);
    assert.equal(n.styleMode, b.styleMode);
  }

  // batch fold: choose two foldable targets
  const e20 = nodeByHeader("E20");
  const e31 = nodeByHeader("E31");
  const folded = actions.foldNodes([e20.id, e31.id, u1.id]);
  assert.equal(folded.changed, true);
  assert.equal(folded.count, 2);
  assert.deepEqual([...BA.computeView(store.state, store.view).folded].sort(), [e20.id, e31.id].sort());

  // deleting a folded target cleans the fold state with the shared cleanup
  actions.deleteNodes([e20.id]);
  assert.equal(BA.computeView(store.state, store.view).folded.has(e20.id), false);
  assert.equal(BA.computeView(store.state, store.view).folded.has(e31.id), true);
  assert.equal(store.undo(), true);
  assert.equal(store.getNode(e20.id).header, "E20");
  // fold state is outside document undo; e20 stays unfolded until folded again
  assert.equal(BA.computeView(store.state, store.view).folded.has(e20.id), false);
});

test("reverse link swaps direction, keeps colour/ref/open, records old CRT key and reports", () => {
  const { store, actions } = fresh();
  const link = store.state.links.find(l => l.source !== l.target);
  store.commitDocument(() => { link.crtKey = "U1>E1"; });
  const id = link.id;
  const origSource = link.source;
  const origTarget = link.target;
  const origKey = link.crtKey;
  store.commitDocument(() => {
    link.color = "#123456";
    link.ref = { because: "because test" };
    link.open = { keys: ["weak point"], me: "owner" };
  });
  const res = actions.reverseLink(id);
  assert.equal(res.changed, true);
  const rev = store.getLink(id);
  assert.equal(rev.source, origTarget);
  assert.equal(rev.target, origSource);
  assert.equal(rev.color, "#123456");
  assert.deepEqual(rev.ref, { because: "because test" });
  assert.deepEqual(rev.open, { keys: ["weak point"], me: "owner" });
  assert.equal(rev.crtKey, null);
  assert.ok(store.state.deleted.links.some(d => d.crtKey === origKey));

  const report = BA.buildChangesReport(store.state);
  const byId = new Map(store.state.nodes.map(n => [n.id, n]));
  const from = BA.nodeLabel(byId.get(origTarget));
  const to = BA.nodeLabel(byId.get(origSource));
  assert.match(report, /## Added links/);
  assert.ok(report.includes(`${from} → ${to}`), "reversed link reported as added");
  assert.match(report, /## Removed links/);
  assert.ok(report.includes(origKey), "old CRT link reported as removed");

  assert.equal(store.undo(), true);
  const restored = store.getLink(id);
  assert.equal(restored.source, origSource);
  assert.equal(restored.target, origTarget);
  assert.equal(restored.crtKey, origKey);
  assert.equal(store.state.deleted.links.some(d => d.crtKey === origKey), false);

  // reversing into an existing direction is refused
  actions.createLink(origTarget, origSource);
  const refused = actions.reverseLink(id);
  assert.equal(refused.changed, false);
  assert.equal(refused.reason, "duplicate");
});

test("link delete from the panel path records the deleted CRT key and undoes", () => {
  const { store, actions } = fresh();
  const link = store.state.links[0];
  store.commitDocument(() => { link.crtKey = "U2>E2"; });
  const key = link.crtKey;
  const res = actions.deleteSelection({ nodeIds: new Set(), linkId: link.id });
  assert.equal(res.changed, true);
  assert.equal(store.getLink(link.id), null);
  assert.ok(store.state.deleted.links.some(d => d.crtKey === key));
  assert.equal(store.undo(), true);
  assert.ok(store.getLink(link.id));
  assert.equal(store.state.deleted.links.some(d => d.crtKey === key), false);
});

test("normalizeColorsByKind on already-normalised nodes leaves undo unchanged", () => {
  const store = new BA.Store();
  store.loadState(BA.normalizeState(raw2), BA.emptyView());
  const actions = BA.createActions({ store });
  const ids = store.state.nodes.map(n => n.id);
  const first = actions.normalizeColorsByKind(ids);
  assert.equal(first.changed, true);
  const undoBefore = store.canUndo();
  const docBefore = JSON.stringify(store.snapshotDocument());
  const res = actions.normalizeColorsByKind(ids);
  assert.deepEqual(res, { changed: false, count: 0 });
  assert.equal(store.canUndo(), undoBefore);
  assert.equal(JSON.stringify(store.snapshotDocument()), docBefore);
  assert.equal(store.undo(), true);
  assert.equal(store.canUndo(), false);
});

test("hjkl skips cards hidden by a fold instead of expanding it; Shift extends", () => {
  // A ── B(hidden, only feeds T) ──── C, T folded below. Right from A must land on C.
  const doc = BA.normalizeState({
    nodes: [
      { id: 1, x: 0, y: 0, text: "A" }, { id: 2, x: 150, y: 0, text: "B" },
      { id: 3, x: 400, y: 0, text: "C" }, { id: 4, x: 150, y: 300, text: "T" }
    ],
    links: [{ id: 1, source: 2, target: 4 }]
  });
  BA.store.loadState(doc, { folded: [4], isolate: null });
  const actions = BA.createActions({ store: BA.store });
  const ui = { nodeId: 1, nodeIds: new Set([1]), linkId: null, kindFilter: null };
  const sel = BA.createSelectionController({
    store: BA.store, ui, getRenderer: () => null, getEditor: () => null, getSearch: () => null,
    revealNode: (id) => actions.revealNode(id)
  });
  assert.ok(BA.store.getViewModel().isHidden(2), "fixture hides B under the fold");
  sel.moveSelection("right");
  assert.equal(ui.nodeId, 3);
  assert.deepEqual(BA.store.view.folded, [4], "fold stays");
  sel.moveSelection("left", { extend: true });
  assert.deepEqual([...ui.nodeIds].sort(), [1, 3]);
  assert.equal(ui.nodeId, 1);
});

test("the user adds, answers and deletes reservations and evidence, one undo step each", () => {
  const { store, actions } = fresh();
  const card = nodeByHeader("E30");
  const link = store.state.links[0];
  const r = actions.addReservation({ link: link.id }, { category: 3, text: "Does it cause it?" });
  assert.equal(store.state.reservations.filter(x => x.status === "open").length, 1);
  actions.updateReservation(r.id, { status: "answered", answer: "Yes, PR data shows it", category: 99 });
  const saved = store.state.reservations.find(x => x.id === r.id);
  assert.deepEqual([saved.status, saved.answer, saved.category], ["answered", "Yes, PR data shows it", 8]);
  actions.updateReservation(r.id, { status: "maybe" });
  assert.equal(store.state.reservations.find(x => x.id === r.id).status, "answered", "unknown status is ignored");
  store.undo(); store.undo();
  assert.equal(store.state.reservations.find(x => x.id === r.id).status, "open", "undo reopens it");
  actions.deleteReservation(r.id);
  assert.equal(store.state.reservations.length, 0);

  const before = card.references.length;
  const ref = actions.addReference({ node: card.id }, { source: "Faros 2025" });
  actions.updateReference({ node: card.id }, ref.id, { quote: "most developers use only autocomplete", verified: true });
  const kept = nodeByHeader("E30").references.find(x => x.id === ref.id);
  assert.deepEqual([kept.source, kept.quote, kept.verified, kept.by], ["Faros 2025", "most developers use only autocomplete", true, "you"]);
  assert.equal(nodeByHeader("E30").touched, true, "adding evidence counts as editing the card");
  actions.deleteReference({ node: card.id }, ref.id);
  assert.equal(nodeByHeader("E30").references.length, before);
  store.undo();
  assert.ok(nodeByHeader("E30").references.some(x => x.id === ref.id), "undo brings the evidence back");
});

test("L and ! flag a loop link and a predicted card, survive a save, and each undo in one step", () => {
  const { store, actions } = fresh();
  const link = store.state.links[0];
  const card = nodeByHeader("E1");
  const gate = store.state.nodes.find(n => n.type === "gate");
  assert.deepEqual(actions.toggleLoop(link.id), { changed: true, value: true });
  assert.deepEqual(actions.togglePredicted(card.id), { changed: true, value: true });
  if (gate) assert.equal(actions.togglePredicted(gate.id).changed, false, "a gate is never predicted");
  const saved = BA.normalizeState(store.snapshotDocument());
  assert.equal(saved.links.find(l => l.id === link.id).loop, true);
  assert.equal(saved.nodes.find(n => n.id === card.id).predicted, true);
  assert.equal(store.undo(), true);
  assert.equal(store.getNode(card.id).predicted, false);
  assert.equal(store.getLink(link.id).loop, true);
  assert.equal(store.undo(), true);
  assert.equal(store.getLink(link.id).loop, false);
});

test("import repairs a hand-edited file and says what it changed", () => {
  const file = JSON.stringify({ nodes: [
    { id: "1", text: "A", x: 0, y: 0 }, { id: 2, text: "B", x: 300, y: 0 }, { id: 2, text: "C", x: 600, y: 0 }, null
  ], links: [
    { id: 1, source: "1", target: 2 }, { id: 2, source: 2, target: 2 }, { id: 3, source: 1, target: 99 }
  ] });
  const out = BA.parseImportText(file);
  assert.deepEqual(out.document.nodes.map(n => n.id), [1, 2, 3]);
  assert.deepEqual(out.document.links.map(l => [l.source, l.target]), [[1, 2]]);
  assert.ok(out.document.nextNodeId > 3);
  assert.match(out.message, /1 link to missing cards/);
  assert.match(out.message, /1 link from a card to itself/);
  assert.match(out.message, /1 repeated card id/);
  assert.throws(() => BA.parseImportText("{ nodes: [] }"), /not valid JSON.*Export JSON/);
});

test("import places a file whose cards have no positions", () => {
  const out = BA.parseImportText(JSON.stringify({ nodes: [{ id: 1, text: "A" }, { id: 2, text: "B" }], links: [{ id: 1, source: 1, target: 2 }] }));
  const [a, b] = out.document.nodes;
  assert.ok(a.x < b.x, "the cause sits left of its effect");
  assert.match(out.message, /placed the cards/);
});
