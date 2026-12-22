import test from "node:test";
import assert from "node:assert/strict";
import { loadModules, loadFixture } from "./helpers.mjs";

const BA = loadModules(["model", "kinds", "geometry", "graph", "store", "view", "layout"]);
const demo = BA.normalizeState(loadFixture("demo.json"));
const diagram1 = BA.normalizeState(loadFixture("diagram1.json"));

function reachable(links, from, to) {
  const out = new Map();
  for (const l of links) {
    if (!out.has(l.source)) out.set(l.source, []);
    out.get(l.source).push(l.target);
  }
  const seen = new Set();
  const stack = [from];
  while (stack.length) {
    const cur = stack.pop();
    if (seen.has(cur)) continue;
    seen.add(cur);
    if (cur === to) return true;
    for (const nx of out.get(cur) || []) stack.push(nx);
  }
  return false;
}

function assertCausesLeft(nodes, links, label) {
  const byId = new Map(nodes.map(n => [n.id, n]));
  for (const l of links) {
    const s = byId.get(l.source);
    const t = byId.get(l.target);
    if (!s || !t || s === t) continue;
    if (reachable(links, l.target, l.source)) continue; // back edge of a cycle
    assert.ok(s.x < t.x, `${label}: ${s.header || s.id} (x=${s.x}) should sit left of ${t.header || t.id} (x=${t.x})`);
  }
}

test("demo layout places causes left of effects", () => {
  const nodes = demo.nodes.map(n => ({ ...n }));
  BA.autoLayout(nodes, demo.links);
  const byId = new Map(nodes.map(n => [n.id, n]));
  // input A and B are causes of the gate; the gate is a cause of the output
  assert.ok(byId.get(1).x < byId.get(3).x);
  assert.ok(byId.get(2).x < byId.get(3).x);
  assert.ok(byId.get(3).x < byId.get(4).x);
  assertCausesLeft(nodes, demo.links, "demo");
});

test("diagram1 layout places every acyclic cause left of its effect", () => {
  const nodes = diagram1.nodes.map(n => ({ ...n }));
  BA.autoLayout(nodes, diagram1.links);
  assertCausesLeft(nodes, diagram1.links, "diagram1");
});

test("layout does not overlap cards and is deterministic", () => {
  const a = diagram1.nodes.map(n => ({ ...n }));
  const b = diagram1.nodes.map(n => ({ ...n }));
  BA.autoLayout(a, diagram1.links);
  BA.autoLayout(b, diagram1.links);
  for (let i = 0; i < a.length; i++) {
    assert.equal(a[i].x, b[i].x);
    assert.equal(a[i].y, b[i].y);
  }
  for (let i = 0; i < a.length; i++) {
    for (let j = i + 1; j < a.length; j++) {
      const si = BA.getSize(a[i]);
      const sj = BA.getSize(a[j]);
      const overlap = BA.rectsOverlap(
        { x: a[i].x, y: a[i].y, w: si.w, h: si.h },
        { x: a[j].x, y: a[j].y, w: sj.w, h: sj.h }
      );
      assert.equal(overlap, false, `cards ${a[i].header || a[i].id} and ${a[j].header || a[j].id} overlap`);
    }
  }
});


test("fitBounds uses only visible cards so a far hidden card does not shrink the zoom", () => {
  const nodes = [
    { id: 1, x: 0, y: 0, type: "card", text: "A", width: 200 },
    { id: 2, x: 300, y: 0, type: "card", text: "B", width: 200 },
    { id: 3, x: 500000, y: 500000, type: "card", text: "Hidden", width: 200 }
  ];
  const doc = { nodes, links: [] };
  const view = BA.computeView(doc, { isolate: 1 });
  // isolate 1 only (single node area) - make a two-node visible branch instead
  const view2 = BA.computeView({ nodes: nodes.slice(0, 2), links: [] }, {});
  const rect = { left: 0, top: 0, right: 1000, bottom: 800, width: 1000, height: 800 };
  const fitVisible = BA.fitBounds(nodes, view2, rect);
  // view2's ids are visible in doc as nodes 1,2; hidden node 3 excluded
  const view3 = BA.computeView(doc, { folded: [], isolate: null });
  const fitAll = BA.fitBounds(nodes, view3, rect);
  assert.ok(fitAll.scale < fitVisible.scale, "including the far card would shrink the scale");
  assert.ok(fitAll.scale < 0.05 + 1e-9);
  const fitTwo = BA.fitBounds(nodes, { visibleNodeIds: new Set([1, 2]) }, rect);
  assert.equal(fitTwo.scale, fitVisible.scale);
  assert.equal(fitTwo.tx, fitVisible.tx);
  assert.equal(fitTwo.ty, fitVisible.ty);
  // visible bounds center maps to the usable canvas center
  const cx = (fitTwo.minX + fitTwo.maxX) / 2;
  const cy = (fitTwo.minY + fitTwo.maxY) / 2;
  assert.ok(Math.abs(cx * fitTwo.scale + fitTwo.tx - rect.width / 2) < 1e-9);
  assert.ok(Math.abs(cy * fitTwo.scale + fitTwo.ty - rect.height / 2) < 1e-9);
  assert.equal(BA.fitBounds([], { visibleNodeIds: new Set() }, rect), null);
});

test("fit keeps a tall diagram clear of the top and bottom bars", () => {
  const nodes = [{ id: 1, x: 0, y: -4000, type: "card", text: "Top" }, { id: 2, x: 0, y: 4000, type: "card", text: "Bottom" }];
  const rect = { left: 0, top: 0, right: 1000, bottom: 800, width: 1000, height: 800 };
  const fit = BA.fitBounds(nodes, null, rect);
  // Bars are 28 px tall and 12 px from the edge.
  assert.ok(fit.minY * fit.scale + fit.ty >= 40);
  assert.ok(fit.maxY * fit.scale + fit.ty <= rect.height - 40);
});

test("fit frames only the isolated branch, centred in the usable area", () => {
  const doc = BA.normalizeState(diagram1);
  const view = BA.computeView(doc, { isolate: 22 });
  const rect = { left: 0, top: 0, right: 1000, bottom: 800, width: 1000, height: 800 };
  const fit = BA.fitBounds(doc.nodes, view, rect);
  const visible = doc.nodes.filter(n => view.visibleNodeIds.has(n.id));
  assert.ok(visible.length < doc.nodes.length);
  assert.equal(fit.minX, Math.min(...visible.map(n => n.x - BA.getSize(n).w / 2)));
  const cx = (fit.minX + fit.maxX) / 2;
  const cy = (fit.minY + fit.maxY) / 2;
  assert.ok(Math.abs(cx * fit.scale + fit.tx - rect.width / 2) < 1e-9);
  assert.ok(Math.abs(cy * fit.scale + fit.ty - rect.height / 2) < 1e-9);
});

test("card text wraps inside the border, so a line that fits only without it gets a second line", () => {
  // In Node, measure() is 7 px per character. Width 164 leaves 164 - 2*12 = 140 px
  // without the 1 px borders, where 20 characters fit, but only 138 px as drawn.
  const size = BA.getSize({ type: "card", width: 164, header: null, text: "abcdefghi abcdefghij" });
  assert.equal(size.h, Math.ceil(2 * BA.LINE_H + 2 * (BA.PAD_Y + BA.BORDER)));
  // An auto-width card is wide enough for its single line plus border and padding.
  const auto = BA.getSize({ type: "card", width: null, header: null, text: "x".repeat(20) });
  assert.equal(auto.w, Math.max(BA.MIN_W, 140 + 2 * (BA.PAD_X + BA.BORDER)));
});
