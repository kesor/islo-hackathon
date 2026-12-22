import test from "node:test";
import assert from "node:assert/strict";
import { loadModules, loadFixture } from "./helpers.mjs";

const BA = loadModules(["model", "kinds", "geometry", "graph", "store", "view", "actions", "selection", "files", "demo", "export"]);
const raw2 = loadFixture("diagram2.json");
const doc2 = BA.normalizeState(raw2);

test("inference: crtType, parenthetical, prefix, default", () => {
  assert.equal(BA.inferKind({ type: "card", crtType: "root", header: "C12" }), "root", "crtType wins");
  assert.equal(BA.inferKind({ type: "card", header: "R6 (condition)" }), "condition");
  assert.equal(BA.inferKind({ type: "card", header: "R16 (policy)" }), "root");
  assert.equal(BA.inferKind({ type: "card", header: "C5 (limit)" }), "constraint");
  assert.equal(BA.inferKind({ type: "card", header: "R8 (cause)" }), "root");
  assert.equal(BA.inferKind({ type: "card", header: "U3" }), "ude");
  assert.equal(BA.inferKind({ type: "card", header: "E20" }), "effect");
  assert.equal(BA.inferKind({ type: "card", header: "C28" }), "condition");
  assert.equal(BA.inferKind({ type: "card", header: "R60 (condition)" }), "condition", "parenthetical beats R prefix");
  assert.equal(BA.inferKind({ type: "card", header: "X1" }), "default");
  assert.equal(BA.inferKind({ type: "gate", header: "AND" }), "gate");
  assert.equal(BA.suggestKind("E50"), "effect");
  assert.equal(BA.suggestKind("C12"), "condition");
  assert.equal(BA.suggestKind("E50 (limit)"), "constraint");
});

test("kind style table matches the design values", () => {
  assert.deepEqual(BA.styleForKind("ude"), { fill: "#fef2f2", headerFill: "#dc2626", border: "#f87171" });
  assert.deepEqual(BA.styleForKind("effect"), { fill: "#fffbeb", headerFill: "#d97706", border: "#fbbf24" });
  assert.deepEqual(BA.styleForKind("condition"), { fill: "#f8fafc", headerFill: "#475569", border: "#94a3b8" });
  assert.deepEqual(BA.styleForKind("root"), { fill: "#eff6ff", headerFill: "#2563eb", border: "#60a5fa" });
  assert.deepEqual(BA.styleForKind("constraint"), { fill: "#faf5ff", headerFill: "#7c3aed", border: "#c084fc" });
  assert.equal(BA.styleForKind("gate").fill, "#fef3c7");
  assert.equal(BA.styleForKind("gate").border, "#b45309");
  assert.equal(BA.styleForKind("gate").text, "#78350f");
});

test("gate kind text mapping keeps AND/SUM and defaults unknown to AND", () => {
  assert.equal(BA.gateKindFromText("AND"), "AND");
  assert.equal(BA.gateKindFromText(" sum "), "SUM");
  assert.equal(BA.gateKindFromText("XOR"), null);
  const gates = doc2.nodes.filter(n => n.type === "gate");
  assert.equal(gates.length, 8);
  assert.equal(gates.find(g => g.id === 19).gateKind, "AND");
  assert.equal(gates.find(g => g.id === 25).gateKind, "SUM");
  assert.equal(gates.find(g => g.id === 29).gateKind, "SUM");
});

test("diagram2 loads with stored colours unchanged and kinds inferred", () => {
  const rawById = new Map(raw2.nodes.map(n => [n.id, n]));
  for (const n of doc2.nodes) {
    const raw = rawById.get(n.id);
    assert.equal(n.fill, raw.fill, `${n.header || n.id} fill kept`);
    assert.equal(n.headerFill, raw.headerFill, `${n.header || n.id} headerFill kept`);
    assert.equal(n.border, raw.border || null, `${n.header || n.id} border kept`);
  }
  const counts = {};
  for (const n of doc2.nodes) counts[n.kind] = (counts[n.kind] || 0) + 1;
  assert.deepEqual(counts, { ude: 14, effect: 8, condition: 10, root: 4, constraint: 1, gate: 8 });
  const r16 = doc2.nodes.find(n => n.header === "R16 (policy)");
  assert.equal(r16.kind, "root");
  assert.equal(r16.styleMode, "auto");
  // 13 old red UDEs differ from kind style -> manual; U3 matches -> auto
  assert.equal(doc2.nodes.find(n => n.header === "U1").styleMode, "manual");
  assert.equal(doc2.nodes.find(n => n.header === "U3").styleMode, "auto");
  assert.equal(doc2.nodes.find(n => n.header === "E31").styleMode, "auto");
  assert.equal(doc2.nodes.find(n => n.header === "C1").styleMode, "auto");
  assert.equal(doc2.nodes.find(n => n.header === "C28").styleMode, "manual");
  assert.equal(doc2.nodes.find(n => n.header === "C5 (limit)").styleMode, "manual");
  // gates: 6 amber auto, gray and slate manual
  const manualGates = doc2.nodes.filter(n => n.type === "gate" && n.styleMode === "manual").map(g => g.id).sort((a, b) => a - b);
  assert.deepEqual(manualGates, [19, 25]);
});

test("normalize colours by kind changes every card to its kind style in one undo step", () => {
  const store = new BA.Store();
  store.loadState(BA.normalizeState(raw2), BA.emptyView());
  const actions = BA.createActions({ store });
  const before = store.state.nodes.map(n => ({ id: n.id, fill: n.fill, headerFill: n.headerFill, border: n.border, styleMode: n.styleMode }));
  const res = actions.normalizeColorsByKind(store.state.nodes.map(n => n.id));
  assert.equal(res.changed, true);
  for (const n of store.state.nodes) {
    assert.equal(BA.colorsMatchKind(n), true, `${n.header || n.id} matches its kind style`);
    assert.equal(n.styleMode, "auto");
  }
  assert.equal(store.undo(), true);
  const after = new Map(store.state.nodes.map(n => [n.id, n]));
  for (const b of before) {
    const n = after.get(b.id);
    assert.equal(n.fill, b.fill);
    assert.equal(n.headerFill, b.headerFill);
    assert.equal(n.border, b.border);
    assert.equal(n.styleMode, b.styleMode);
  }
});

test("export JSON round-trips kind, styleMode and colours", () => {
  const store = new BA.Store();
  store.loadState(BA.normalizeState(loadFixture("diagram1.json")), BA.emptyView());
  const u1 = store.state.nodes.find(n => n.header === "U1");
  store.commitDocument(() => {
    u1.kindChoice = "constraint";
    u1.kind = "constraint";
    u1.styleMode = "auto";
    BA.applyKindStyle(u1, "constraint");
  });
  const exported = store.serialize();
  assert.equal(exported.version, 6);
  const reloaded = BA.normalizeSaved(JSON.parse(JSON.stringify(exported)));
  const u1b = reloaded.document.nodes.find(n => n.header === "U1");
  assert.equal(u1b.kind, "constraint");
  assert.equal(u1b.kindChoice, "constraint");
  assert.equal(u1b.styleMode, "auto");
  assert.equal(u1b.fill, BA.styleForKind("constraint").fill);
  const gate = reloaded.document.nodes.find(n => n.type === "gate");
  assert.ok(["AND", "SUM", "OR"].includes(gate.gateKind));
});

test("changes report lists kind and colour edits and ignores untouched manual colours", () => {
  const store = new BA.Store();
  store.loadState(BA.normalizeState(raw2), BA.emptyView());
  const clean = BA.buildChangesReport(store.state);
  assert.equal(/(^|\n)Kind: /.test(clean), false, "untouched kinds are not reported as edits");
  assert.equal(/(^|\n)Style: /.test(clean), false, "manual colours of the loaded file are not reported as edits");

  const actions = BA.createActions({ store });
  const r6 = store.state.nodes.find(n => n.header === "R6 (condition)");
  store.commitDocument(() => {
    r6.kindChoice = "root";
    r6.kind = BA.resolveKind(r6);
    BA.applyKindStyle(r6, r6.kind);
  });
  let report = BA.buildChangesReport(store.state);
  assert.match(report, /Kind: root \(was condition\)/);

  actions.normalizeColorsByKind(store.state.nodes.map(n => n.id));
  report = BA.buildChangesReport(store.state);
  assert.match(report, /Style: auto colours/);
  assert.equal(report, BA.buildChangesReport(store.state), "report is deterministic");
});

test("gate kinds migrate from text, keep unknown text, and export gateKind", () => {
  const doc = BA.normalizeState({
    nodes: [
      { id: 1, type: "gate", text: "AND" },
      { id: 2, type: "gate", text: "SUM", fill: "#f8fafc", border: "#94a3b8" },
      { id: 3, type: "gate", text: "XOR" },
      { id: 4, type: "gate", text: "", gateKind: "OR" }
    ],
    links: []
  });
  const byId = new Map(doc.nodes.map(n => [n.id, n]));
  assert.equal(byId.get(1).gateKind, "AND");
  assert.equal(byId.get(2).gateKind, "SUM");
  assert.equal(byId.get(2).text, "SUM");
  assert.equal(byId.get(3).gateKind, "AND");
  assert.equal(byId.get(3).text, "XOR", "unknown text stays exactly as displayed");
  assert.equal(byId.get(4).gateKind, "OR");
  assert.equal(byId.get(4).text, "OR", "empty text follows gateKind");
  assert.equal(byId.get(1).kind, "gate");
  // AND/SUM gates without custom colours are automatic amber
  assert.equal(byId.get(1).styleMode, "auto");
  assert.equal(byId.get(2).styleMode, "manual");
});

test("gate colours stay on load and normalize to one amber style in a batch", () => {
  const store = new BA.Store();
  store.loadState(BA.normalizeState(raw2), BA.emptyView());
  const actions = BA.createActions({ store });
  const gate19 = store.getNode(19);
  const gate25 = store.getNode(25);
  assert.equal(gate19.fill, "#f0f0f0");
  assert.equal(gate25.fill, "#f8fafc");
  assert.equal(gate19.styleMode, "manual");
  assert.equal(gate25.styleMode, "manual");

  actions.normalizeColorsByKind([19, 25]);
  assert.equal(gate19.fill, "#fef3c7");
  assert.equal(gate19.border, "#b45309");
  assert.equal(gate19.styleMode, "auto");
  assert.equal(gate25.fill, "#fef3c7");
  assert.equal(gate25.styleMode, "auto");
  // one undo restores both
  assert.equal(store.undo(), true);
  assert.equal(store.getNode(19).fill, "#f0f0f0");
  assert.equal(store.getNode(25).fill, "#f8fafc");

  const exported = store.serialize();
  const gate = exported.nodes.find(n => n.id === 25);
  assert.equal(gate.gateKind, "SUM");
});
