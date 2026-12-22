import test from "node:test";
import assert from "node:assert/strict";
import { loadModules, loadFixture } from "./helpers.mjs";

const BA = loadModules(["model", "kinds", "geometry", "graph", "store", "view", "actions", "selection", "files", "demo", "export"]);
const raw1 = loadFixture("diagram1.json");
const raw2 = loadFixture("diagram2.json");

test("export JSON carries schema 3, view, kinds, styleMode, gateKind and round-trips", () => {
  const loaded = BA.normalizeSaved(raw1);
  const store = new BA.Store();
  store.loadState(loaded.document, loaded.view);
  const actions = BA.createActions({ store });
  const e20 = store.state.nodes.find(n => n.header === "E20" || n.crtId === "E20");
  const u1 = store.state.nodes.find(n => n.header === "U1" || n.crtId === "U1");
  const gate = store.state.nodes.find(n => n.type === "gate");
  assert.ok(e20 && u1 && gate);
  store.setView({ folded: [e20.id], isolate: null }, { save: false });
  actions.setKind([u1.id], "constraint");
  store.commitDocument(() => {
    const n = store.getNode(u1.id);
    n.styleMode = "manual";
    n.fill = "#123456";
    n.headerFill = "#654321";
    n.border = "#abcdef";
    n.x += 17;
    const g = store.getNode(gate.id);
    g.gateKind = "SUM";
    g.text = "SUM";
    g.styleMode = "auto";
  }, { save: false });

  const exported = store.serialize();
  assert.equal(exported.version, 6);
  assert.deepEqual(exported.view, { folded: [e20.id], isolate: null, legacyHidden: [] });
  const eu = exported.nodes.find(n => n.id === u1.id);
  assert.equal(eu.kind, "constraint");
  assert.equal(eu.kindChoice, "constraint");
  assert.equal(eu.styleMode, "manual");
  assert.equal(eu.fill, "#123456");
  const eg = exported.nodes.find(n => n.id === gate.id);
  assert.equal(eg.gateKind, "SUM");
  assert.equal(eg.styleMode, "auto");

  const reimported = BA.normalizeSaved(JSON.parse(JSON.stringify(exported)));
  const clean = new BA.Store();
  clean.loadState(reimported.document, reimported.view);
  assert.deepEqual(clean.view, { folded: [e20.id], isolate: null, legacyHidden: [] });
  const cu = clean.getNode(u1.id);
  assert.equal(cu.kind, "constraint");
  assert.equal(cu.kindChoice, "constraint");
  assert.equal(cu.styleMode, "manual");
  assert.equal(cu.fill, "#123456");
  assert.equal(cu.headerFill, "#654321");
  assert.equal(cu.border, "#abcdef");
  assert.equal(cu.x, store.getNode(u1.id).x);
  const cg = clean.getNode(gate.id);
  assert.equal(cg.gateKind, "SUM");
  assert.equal(cg.text, "SUM");
  const view = BA.computeView(clean.state, clean.view);
  const originalView = BA.computeView(store.state, store.view);
  assert.equal(view.visibleCount, originalView.visibleCount);
  assert.equal(view.visibleCount, 32, "folded E20 hides 13 of 45 cards");
});

test("export round-trips isolation and legacy migration keeps v2 files readable", () => {
  const loaded = BA.normalizeSaved(raw1);
  const store = new BA.Store();
  store.loadState(loaded.document, loaded.view);
  const e20 = store.state.nodes.find(n => n.header === "E20" || n.crtId === "E20");
  store.setView({ folded: [], isolate: e20.id }, { save: false });
  const exported = store.serialize();
  const reimported = BA.normalizeSaved(JSON.parse(JSON.stringify(exported)));
  assert.equal(reimported.view.isolate, e20.id);
  assert.equal(BA.computeView(reimported.document, reimported.view).visibleCount,
    BA.computeView(store.state, store.view).visibleCount);

  // diagram2 is a v2-shaped payload without view (hidden flags absent)
  const v2 = BA.normalizeSaved(raw2);
  assert.equal(v2.migrated, true);
  assert.equal(v2.document.version, 6);
  assert.equal(v2.document.nodes.length, 45);
  assert.equal(v2.document.links.length, 35);
  assert.deepEqual(v2.view, { folded: [], isolate: null, legacyHidden: [] });
  assert.equal(BA.computeView(v2.document, v2.view).visibleCount, 45);
});

test("changes report lists normalised styles and stays deterministic", () => {
  const loaded = BA.normalizeSaved(raw2);
  const store = new BA.Store();
  store.loadState(loaded.document, loaded.view);
  const actions = BA.createActions({ store });
  const u1 = store.state.nodes.find(n => n.header === "U1" || n.crtId === "U1");
  const u3 = store.state.nodes.find(n => n.header === "U3" || n.crtId === "U3");
  assert.equal(store.getNode(u1.id).styleMode, "manual");
  assert.equal(store.getNode(u3.id).styleMode, "auto");
  actions.normalizeColorsByKind([u1.id, u3.id]);
  const report = BA.buildChangesReport(store.state, store.view);
  assert.equal(report, BA.buildChangesReport(store.state, store.view), "deterministic");
  assert.match(report, /## Edited cards/);
  assert.match(report, /Style: auto colours/);
  assert.ok(report.includes("Cards: 45"), "counts at top");
  assert.ok(!/Visible:/.test(report), "no view note when no branch is hidden");
});

test("changes report notes visible count as view-only and ignores view in content sections", () => {
  const doc = BA.normalizeState({
    nodes: [
      { id: 1, type: "card", x: 0, y: 0, text: "cause", header: "C1", crtId: "C1", orig: { text: "cause", header: "C1" } },
      { id: 2, type: "card", x: 200, y: 0, text: "effect", header: "E1", crtId: "E1", orig: { text: "effect", header: "E1" } }
    ],
    links: [{ id: 1, source: 1, target: 2 }]
  });
  const plain = BA.buildChangesReport(doc, { folded: [], isolate: null });
  const folded = BA.buildChangesReport(doc, { folded: [2], isolate: null });
  assert.match(folded, /- Visible: 1\/2 \(view only\)/);
  assert.ok(!/Visible:/.test(plain));
  assert.equal(folded.replace("- Visible: 1/2 (view only)\n", ""), plain,
    "view only adds the visible note, not content changes");
  assert.equal(/fold|isolat|hidden/i.test(folded), false, "no hidden/folded wording");
  // content unchanged: no edited/deleted sections from folding
  assert.equal(/## Edited cards|## Deleted cards|## Removed links/.test(folded), false);
});

test("export filenames carry local date", () => {
  const date = new Date(2026, 2, 9, 15, 4, 5);
  assert.equal(BA.dateStamp(date), "2026-03-09");
  assert.deepEqual(BA.exportFilenames(date), {
    json: "diagram-2026-03-09.json",
    changes: "boxes-changes-2026-03-09.md"
  });
});

test("import replacement undo restores document and view together", () => {
  const store = new BA.Store();
  const a = BA.normalizeSaved(raw1);
  const b = BA.normalizeSaved(raw2);
  store.loadState(a.document, { folded: [], isolate: 22 });
  const beforeDoc = JSON.stringify(store.snapshotDocument());
  const beforeView = JSON.stringify(store.view);
  store.replaceDocument(b.document, { folded: [42], isolate: null }, { save: false });
  assert.equal(store.state.nodes.length, 45);
  assert.deepEqual(store.view, { folded: [42], isolate: null, legacyHidden: [] });
  assert.equal(store.undo(), true);
  assert.equal(JSON.stringify(store.snapshotDocument()), beforeDoc);
  assert.deepEqual(store.view, JSON.parse(beforeView));
  assert.equal(store.redo(), true);
  assert.deepEqual(store.view, { folded: [42], isolate: null, legacyHidden: [] });
});
