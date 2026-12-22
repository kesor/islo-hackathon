import test from "node:test";
import assert from "node:assert/strict";
import { loadModules, loadFixture, BOXES_DIR } from "./helpers.mjs";
import fs from "node:fs";
import path from "node:path";

const BA = loadModules(["model", "kinds", "store", "geometry", "routing", "graph", "view", "layout", "render-links", "render-nodes", "actions", "selection", "files", "demo", "export"]);
const raw1 = loadFixture("diagram1.json");

test("nodeHtml keeps the 44 px header gutter; an open doubt shows only at full zoom", () => {
  const node = BA.makeNode({ id: 1, type: "card", header: "E20", text: "A long card text" });
  const size = BA.getSize(node);
  const regular = BA.nodeHtml(node, size, false, { doubt: "Open doubt: is it measurable?" });
  assert.ok(regular.includes("6px 44px 6px 12px"), "header uses BADGE_GUTTER and PAD_X");
  assert.ok(regular.includes("doubt-badge"), "open doubt badge on a regular card");
  const compact = BA.nodeHtml(node, size, true, { doubt: "Open doubt: is it measurable?" });
  assert.equal(compact.includes("doubt-badge"), false, "compact card has no doubt badge");
  assert.equal(compact.includes("?"), false, "compact title gets no glyph");
  assert.ok(compact.includes("E20"), "compact title unchanged");
});

test("link preview path starts on the source edge and ends at the pointer", () => {
  const card = BA.makeNode({ id: 1, type: "card", x: 100, y: 50, width: 200 });
  const size = BA.getSize(card);
  const d = BA.linkPreviewPath(card, size, { x: 400, y: 50 });
  assert.match(d, /^M[\d.-]+,[\d.-]+ L400\.00,50\.00$/);
  const [sx, sy] = d.slice(1).split(" L")[0].split(",").map(Number);
  assert.equal(sy, 50);
  assert.ok(Math.abs(sx - (100 + size.w / 2)) < 0.02, "starts at right edge midpoint");
});

test("import parser handles JSON diagrams and rejects unknown text", () => {
  const parsed = BA.parseImportText(JSON.stringify(raw1));
  assert.equal(parsed.document.nodes.length, 45);
  assert.equal(parsed.view.folded.length, 0);
  assert.match(parsed.message, /Imported 45 cards/);
  assert.throws(() => BA.parseImportText("not a diagram"), /Unrecognized file/);
});

test("yank and paste helpers copy cards and internal links in one undo step", () => {
  const loaded = BA.normalizeSaved(raw1);
  BA.store.loadState(loaded.document, loaded.view);
  const nodes = BA.store.state.nodes.filter(n => ["U1", "U2", "U3"].includes(n.header || n.crtId));
  const group = BA.collectYank(BA.store.state, nodes, nodes[0].id);
  assert.equal(group.cards.length, nodes.length);
  const beforeNodes = BA.store.state.nodes.length;
  const beforeLinks = BA.store.state.links.length;
  const res = BA.pasteGroup(BA.store, group, { above: false, selected: nodes, viewCenter: [0, 0] });
  assert.equal(res.newNodes.length, nodes.length);
  assert.equal(BA.store.state.nodes.length, beforeNodes + nodes.length);
  assert.equal(BA.store.state.links.length, beforeLinks + group.links.length);
  assert.equal(res.newNodes.some(n => nodes.some(o => o.id === n.id)), false, "new ids");
  assert.equal(BA.store.undo(), true);
  assert.equal(BA.store.state.nodes.length, beforeNodes);
  assert.equal(BA.store.state.links.length, beforeLinks);
});

test("dated export helpers call download with filename and contents", () => {
  const loaded = BA.normalizeSaved(raw1);
  BA.store.loadState(loaded.document, loaded.view);
  const calls = [];
  const original = BA.download;
  BA.download = (name, content, type) => calls.push({ name, content, type });
  try {
    const jsonName = BA.exportDiagramFile(BA.store);
    const mdName = BA.exportChangesFile(BA.store);
    assert.match(jsonName, /^diagram-\d{4}-\d{2}-\d{2}\.json$/);
    assert.match(mdName, /^boxes-changes-\d{4}-\d{2}-\d{2}\.md$/);
    assert.equal(JSON.parse(calls[0].content).version, 6);
    assert.equal(calls[1].type, "text/markdown");
  } finally {
    BA.download = original;
  }
});

test("selected compact card keeps its large title above the selection halo", () => {
  const source = fs.readFileSync(path.join(BOXES_DIR, "render-nodes.js"), "utf8");
  const enterBlock = source.slice(source.indexOf("const enter = nodeData.enter()"), source.indexOf("const merged"));
  const haloAt = enterBlock.indexOf('"node-halo card-halo"');
  const bgAt = enterBlock.indexOf('"node-bg card-bg"');
  const foAt = enterBlock.indexOf('"foreignObject"');
  assert.ok(haloAt >= 0 && bgAt >= 0 && foAt >= 0, "node layers append halo, background and content");
  assert.ok(haloAt < bgAt && haloAt < foAt, "halo is painted below the card background and content");
  assert.ok(foAt > bgAt, "content is painted last");

  const node = BA.makeNode({ id: 1, type: "card", header: "U1", text: "Long body" });
  const size = BA.getSize(node);
  const compact = BA.nodeHtml(node, size, true);
  const font = Number(compact.match(/font-size:([\d.]+)px/)[1]);
  assert.ok(font > 13, `compact title font is large, got ${font}`);
  assert.match(compact, />U1</, "compact card renders its title text");
});
