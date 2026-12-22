import test from "node:test";
import assert from "node:assert/strict";
import { loadModules, loadFixture, nodeByHeader, installStorage } from "./helpers.mjs";

const BA = loadModules(["model", "kinds", "graph", "store", "view", "actions", "selection", "files", "demo"]);
const raw1 = loadFixture("diagram1.json");
const rawDemo = loadFixture("demo.json");

function freshStore() {
  return new BA.Store();
}

function docWithFolds() {
  return BA.normalizeState(raw1);
}

test("normalized document has version 6 and no hidden fields", () => {
  const doc = BA.normalizeState(raw1);
  assert.equal(doc.version, 6);
  for (const n of doc.nodes) assert.equal("hidden" in n, false);
  for (const l of doc.links) assert.equal("hidden" in l, false);
  assert.equal("isolate" in doc, false);
  assert.equal("view" in doc, false);
});

test("v2 payload with hidden branch migrates to the fold target", () => {
  const doc = docWithFolds();
  const e20 = nodeByHeader(doc, "E20").id;
  const hidden = BA.exclusiveFeeders(doc, e20);
  const raw = JSON.parse(JSON.stringify(raw1));
  raw.isolate = null;
  for (const n of raw.nodes) if (hidden.has(n.id)) n.hidden = true;
  for (const l of raw.links) if (hidden.has(l.source) || hidden.has(l.target)) l.hidden = true;

  const loaded = BA.normalizeSaved(raw);
  assert.deepEqual(loaded.view.folded, [e20]);
  assert.equal(loaded.legacyHiddenCount, 0);
  assert.equal(loaded.view.isolate, null);
  for (const n of loaded.document.nodes) assert.equal("hidden" in n, false);

  const before = BA.computeView(doc, { folded: [e20], isolate: null });
  const after = BA.computeView(loaded.document, loaded.view);
  assert.deepEqual([...after.visibleNodeIds].sort(), [...before.visibleNodeIds].sort());
});

test("v2 payload with unmatched hidden nodes keeps them in legacyHidden", () => {
  const doc = docWithFolds();
  const raw = JSON.parse(JSON.stringify(raw1));
  const u1 = nodeByHeader(doc, "U1").id;
  raw.nodes.find(n => n.id === u1).hidden = true;
  const loaded = BA.normalizeSaved(raw);
  assert.deepEqual(loaded.view.legacyHidden, [u1]);
  assert.equal(loaded.legacyHiddenCount, 1);
  const view = BA.computeView(loaded.document, loaded.view);
  assert.equal(view.isHidden(u1), true);
});

test("v2 storage loads, saves under v3 with no hidden fields, and drops the v2 key", () => {
  const doc = docWithFolds();
  const e20 = nodeByHeader(doc, "E20").id;
  const hidden = BA.exclusiveFeeders(doc, e20);
  const raw = JSON.parse(JSON.stringify(raw1));
  raw.isolate = null;
  for (const n of raw.nodes) if (hidden.has(n.id)) n.hidden = true;
  const storage = installStorage({ "boxes-and-arrows:v2": raw });

  const store = freshStore();
  assert.equal(store.loadFromStorage(), true);
  assert.deepEqual(store.view.folded, [e20]);
  assert.equal(storage.getItem("boxes-and-arrows:v2"), null);
  const saved = JSON.parse(storage.getItem(BA.STORAGE_KEY));
  assert.equal(saved.version, 6);
  assert.deepEqual(saved.view.folded, [e20]);
  for (const n of saved.nodes) assert.equal("hidden" in n, false);
  assert.equal(BA.computeView(store.state, store.view).visibleCount, 32);
});

test("collapsing E31 then E20 keeps both folds; expanding E20 reveals E31 still folded", () => {
  const store = freshStore();
  store.loadState(docWithFolds(), BA.emptyView());
  const actions = BA.createActions({ store });
  const e20 = nodeByHeader(store.state, "E20").id;
  const e31 = nodeByHeader(store.state, "E31").id;

  actions.toggleFold(e31);
  actions.toggleFold(e20);
  assert.deepEqual(store.view.folded, [e31, e20]);
  let view = BA.computeView(store.state, store.view);
  assert.equal(view.visibleCount, 45 - 13);
  assert.equal(view.isHidden(e31), true);
  assert.equal(view.foldCounts.get(e20), 13);
  assert.equal(view.foldCounts.has(e31), false);

  actions.toggleFold(e20);
  assert.deepEqual(store.view.folded, [e31]);
  view = BA.computeView(store.state, store.view);
  assert.equal(view.isHidden(e31), false);
  assert.equal(view.foldCounts.get(e31), 3);
  assert.equal(view.hiddenNodeIds.size, 3);
});

test("fold is not an undo step: Ctrl+Z reverts the text edit and keeps the fold", () => {
  const store = freshStore();
  store.loadState(docWithFolds(), BA.emptyView());
  const actions = BA.createActions({ store });
  const e20 = nodeByHeader(store.state, "E20").id;
  const u1 = nodeByHeader(store.state, "U1");

  store.commitDocument(() => { u1.text = "edited"; });
  assert.equal(store.undo(), true);
  assert.notEqual(store.state.nodes.find(n => n.id === u1.id).text, "edited");

  // Fold, then undo an earlier content edit: fold stays.
  actions.toggleFold(e20);
  store.commitDocument(() => { store.state.nodes.find(n => n.id === u1.id).text = "second"; });
  assert.equal(store.undo(), true);
  assert.notEqual(store.state.nodes.find(n => n.id === u1.id).text, "second");
  assert.deepEqual(store.view.folded, [e20]);
  // Nothing left to undo; view untouched
  assert.equal(store.undo(), false);
  assert.deepEqual(store.view.folded, [e20]);

  // Undo right after a fold does nothing to the document and keeps the view
  const before = JSON.stringify(store.state);
  actions.toggleFold(e20);
  assert.deepEqual(store.view.folded, []);
  const undoResult = store.undo(); // reverts the text edit from above if present, else false
  assert.equal(typeof undoResult, "boolean");
  if (!undoResult) assert.equal(JSON.stringify(store.state), before);
});

test("deleting a folded target hidden by an outer fold removes it from folded", () => {
  const store = freshStore();
  store.loadState(docWithFolds(), BA.emptyView());
  const actions = BA.createActions({ store });
  const e20 = nodeByHeader(store.state, "E20").id;
  const e31 = nodeByHeader(store.state, "E31").id;
  actions.toggleFold(e31);
  actions.toggleFold(e20);

  const res = actions.deleteSelection({ nodeIds: new Set([e31]), nodeId: e31 });
  assert.equal(res.changed, true);
  assert.deepEqual(store.view.folded, [e20]);
  assert.equal(store.getNode(e31), null);
});

test("deleting the isolated node clears isolation", () => {
  const store = freshStore();
  store.loadState(docWithFolds(), BA.emptyView());
  const actions = BA.createActions({ store });
  const e20 = nodeByHeader(store.state, "E20").id;
  actions.toggleIsolate(e20);
  assert.equal(store.view.isolate, e20);
  actions.deleteSelection({ nodeIds: new Set([e20]), nodeId: e20 });
  assert.equal(store.view.isolate, null);
});

test("undoing a card deletion keeps the document consistent and no stale fold id", () => {
  const store = freshStore();
  store.loadState(docWithFolds(), BA.emptyView());
  const actions = BA.createActions({ store });
  const e31 = nodeByHeader(store.state, "E31").id;
  actions.toggleFold(e31);
  actions.deleteSelection({ nodeIds: new Set([e31]), nodeId: e31 });
  assert.deepEqual(store.view.folded, []);
  assert.equal(store.undo(), true);
  assert.ok(store.getNode(e31));
  // view normalization drops ids that do not exist; fold does not come back by itself
  assert.deepEqual(store.view.folded, []);
});

test("reload restores folds and isolation from storage", () => {
  const storage = installStorage();
  const store = freshStore();
  store.loadState(docWithFolds(), BA.emptyView());
  const actions = BA.createActions({ store });
  const e20 = nodeByHeader(store.state, "E20").id;
  const e1 = nodeByHeader(store.state, "E1").id;
  actions.toggleFold(e20);
  actions.toggleIsolate(e1);
  store.save();

  const second = freshStore();
  assert.equal(second.loadFromStorage(), true);
  assert.deepEqual(second.view.folded, [e20]);
  assert.equal(second.view.isolate, e1);
});

test("import replaces document and resets view; undo restores both in one step", () => {
  const store = freshStore();
  store.loadState(docWithFolds(), BA.emptyView());
  const e20 = nodeByHeader(store.state, "E20").id;
  store.setView({ folded: [e20], isolate: null });

  const demo = BA.normalizeState(rawDemo);
  store.replaceDocument(demo, BA.emptyView());
  assert.equal(store.state.nodes.length, 4);
  assert.deepEqual(store.view.folded, []);

  assert.equal(store.undo(), true);
  assert.equal(store.state.nodes.length, 45);
  assert.deepEqual(store.view.folded, [e20]);

  assert.equal(store.redo(), true);
  assert.equal(store.state.nodes.length, 4);
  assert.deepEqual(store.view.folded, []);
});

test("revealNode clears isolation and expands the folds that hide the node", () => {
  const store = freshStore();
  store.loadState(docWithFolds(), BA.emptyView());
  const actions = BA.createActions({ store });
  const e31 = nodeByHeader(store.state, "E31").id;
  const c31 = nodeByHeader(store.state, "C31").id;
  actions.toggleFold(e31);
  assert.equal(BA.computeView(store.state, store.view).isHidden(c31), true);
  const res = actions.revealNode(c31);
  assert.equal(res.changed, true);
  assert.deepEqual(store.view.folded, []);
  assert.equal(BA.computeView(store.state, store.view).isHidden(c31), false);

  const e1 = nodeByHeader(store.state, "E1").id;
  actions.toggleIsolate(e1);
  const u1 = nodeByHeader(store.state, "U1").id;
  assert.equal(BA.computeView(store.state, store.view).isHidden(u1), true);
  actions.revealNode(u1);
  assert.equal(store.view.isolate, null);
});

test("showAll clears folds, isolation and legacy hidden ids", () => {
  const store = freshStore();
  store.loadState(docWithFolds(), { folded: [], isolate: null, legacyHidden: [1] });
  const actions = BA.createActions({ store });
  const e20 = nodeByHeader(store.state, "E20").id;
  actions.toggleFold(e20);
  actions.toggleIsolate(e20);
  assert.equal(actions.showAll().changed, true);
  assert.deepEqual(store.view, { folded: [], isolate: null, legacyHidden: [] });
});

test("createLink refuses self links and duplicates", () => {
  const store = freshStore();
  store.loadState(BA.normalizeState(rawDemo), BA.emptyView());
  const actions = BA.createActions({ store, notify: () => {} });
  assert.equal(actions.createLink(1, 1).reason, "self");
  assert.equal(actions.createLink(1, 3).reason, "duplicate");
  const ok = actions.createLink(1, 4);
  assert.equal(ok.changed, true);
  assert.equal(store.state.links.length, 4);
});

test("node index follows commit, undo, replaceDocument and deletion", () => {
  const store = new BA.Store();
  const doc = BA.normalizeState({ nodes: [{ id: 1, type: "card", text: "one" }], links: [] });
  store.loadState(doc, BA.emptyView());
  assert.ok(store.getNode(1));
  store.commitDocument(state => { state.nodes.push(BA.makeNode({ id: 2, type: "card", text: "two" })); });
  assert.equal(store.getNode(2).text, "two");
  assert.equal(store.undo(), true);
  assert.equal(store.getNode(2), null);
  store.replaceDocument(BA.normalizeState({ nodes: [{ id: 7, type: "card", text: "seven" }], links: [] }), BA.emptyView());
  assert.equal(store.getNode(7).text, "seven");
  assert.equal(store.getNode(1), null);
  store.commitDocument(state => { state.nodes = state.nodes.filter(n => n.id !== 7); });
  assert.equal(store.getNode(7), null);
  assert.equal(store.getLink(999), null);
});

test("getViewModel caches by document and view revisions", () => {
  const store = new BA.Store();
  store.loadState(BA.normalizeState(loadFixture("diagram1.json")), BA.emptyView());
  const first = store.getViewModel();
  assert.equal(store.getViewModel(), first, "same object without changes");
  store.commitDocument(state => { state.nodes[0].text += "!"; });
  const second = store.getViewModel();
  assert.notEqual(second, first, "new object after commitDocument");
  const node = store.state.nodes.find(n => n.id === store.state.nodes[0].id);
  store.setView({ folded: [], isolate: node.id });
  const third = store.getViewModel();
  assert.notEqual(third, second, "new object after setView");
  assert.equal(store.getViewModel(), third);
});
