import test from "node:test";
import assert from "node:assert/strict";
import { loadModules } from "./helpers.mjs";

const BA = loadModules(["geometry", "node-tools"]);

const usable = { left: 0, top: 0, right: 900, bottom: 700, width: 900, height: 700 };
const rect = (left, top, right, bottom) => ({ left, top, right, bottom, width: right - left, height: bottom - top });

test("node screen rect scales with the zoom transform for cards and gates", () => {
  const card = BA.nodeScreenRect({ x: 100, y: 50, type: "card" }, { w: 200, h: 80 }, { k: 0.5, x: 20, y: 10 });
  // cx = 70, cy = 35, w = 100, h = 40
  assert.deepEqual([card.left, card.top, card.right, card.bottom], [20, 15, 120, 55]);
  const gate = BA.nodeScreenRect({ x: 100, y: 50, type: "gate" }, { r: 30 }, { k: 2, x: -10, y: -20 });
  // cx = 190, cy = 80, r = 60
  assert.deepEqual([gate.left, gate.top, gate.right, gate.bottom], [130, 20, 250, 140]);
});

test("toolbar sits below the node left-aligned with its left edge", () => {
  const nodeRect = rect(100, 100, 300, 200);
  const pos = BA.toolbarLayout(nodeRect, 2, usable);
  assert.equal(pos.left, 100);
  assert.equal(pos.top, 200 + BA.NODE_TOOL_GAP);
  assert.equal(pos.height, 32);
  assert.equal(pos.width, 2 * BA.NODE_TOOL_SLOT_W + BA.NODE_TOOL_GAP);
  assert.equal(pos.placement, "below");
});

test("toolbar clamps left when near the right edge of the usable canvas", () => {
  const nodeRect = rect(850, 100, 950, 200);
  const pos = BA.toolbarLayout(nodeRect, 2, usable);
  assert.ok(pos.left + pos.width <= usable.right - 8 + 1e-9);
  assert.ok(pos.left >= usable.left + 8);
});

test("toolbar switches above the node near the bottom edge", () => {
  const nodeRect = rect(100, 620, 300, 700);
  const pos = BA.toolbarLayout(nodeRect, 2, usable);
  assert.equal(pos.placement, "above");
  assert.equal(pos.top, 620 - BA.NODE_TOOL_GAP - pos.height);
  assert.ok(pos.top >= 8);
  // A tall card near the top: the tools stay below the top toolbar band.
  const tall = BA.toolbarLayout(rect(100, 30, 300, 690), 2, usable);
  assert.ok(tall.top >= 52, `tools clear the top toolbar: ${tall.top}`);
});

test("toolbar stays inside the usable canvas for a tiny canvas", () => {
  const tiny = { left: 0, top: 0, right: 200, bottom: 120, width: 200, height: 120 };
  const pos = BA.toolbarLayout(rect(10, 80, 180, 110), 2, tiny);
  assert.ok(pos.left >= 8);
  assert.ok(pos.top >= 8);
  assert.ok(pos.left + pos.width <= tiny.right);
});

test("hover union covers node, gap and toolbar, and nothing outside the corridor", () => {
  const nodeRect = rect(100, 100, 300, 200);
  const toolPos = BA.toolbarLayout(nodeRect, 2, usable);
  const toolRect = rect(toolPos.left, toolPos.top, toolPos.left + toolPos.width, toolPos.top + toolPos.height);
  assert.equal(BA.inHoverUnion(150, 150, nodeRect, toolRect), true, "inside node");
  assert.equal(BA.inHoverUnion(120, 206, nodeRect, toolRect), true, "in the gap between node and toolbar");
  assert.equal(BA.inHoverUnion(110, 215, nodeRect, toolRect), true, "inside toolbar");
  assert.equal(BA.inHoverUnion(450, 206, nodeRect, toolRect), false, "right of toolbar in the gap row");
  assert.equal(BA.inHoverUnion(150, 260, nodeRect, toolRect), false, "below toolbar");
  assert.equal(BA.inHoverUnion(60, 206, nodeRect, toolRect), false, "left of node and toolbar");
});

test("hover union also works when the toolbar is placed above the node", () => {
  const nodeRect = rect(100, 620, 300, 700);
  const toolPos = BA.toolbarLayout(nodeRect, 2, usable);
  const toolRect = rect(toolPos.left, toolPos.top, toolPos.left + toolPos.width, toolPos.top + toolPos.height);
  const gapY = (toolRect.bottom + nodeRect.top) / 2;
  assert.equal(BA.inHoverUnion(120, gapY, nodeRect, toolRect), true);
  assert.equal(BA.inHoverUnion(120, toolRect.top - 20, nodeRect, toolRect), false);
});

test("badge sits in the header gutter for regular cards and inside the corner otherwise", () => {
  const nodeRect = rect(100, 100, 300, 200);
  const regular = BA.badgeLayout(nodeRect, { hasHeader: true, compact: false, k: 1 });
  assert.equal(regular.width, BA.FOLD_BADGE_SIZE);
  assert.ok(regular.left >= nodeRect.left && regular.left + regular.width <= nodeRect.right);
  assert.ok(regular.top >= nodeRect.top && regular.top + regular.height <= nodeRect.top + 28, "inside the header row");
  // second slot of the 44 px gutter: right edge at most 24 px from the card's right edge
  assert.ok(nodeRect.right - (regular.left + regular.width) <= 24);
  assert.ok(nodeRect.right - (regular.left + regular.width) >= 4);

  const compact = BA.badgeLayout(nodeRect, { hasHeader: true, compact: true, k: 0.3 });
  assert.ok(compact.left + compact.width <= nodeRect.right);
  assert.ok(compact.top >= nodeRect.top);
  assert.equal(compact.width, 20, "badge stays readable at low zoom");

  const gate = BA.badgeLayout(rect(200, 200, 260, 260), { hasHeader: false, compact: false, k: 1 });
  assert.ok(gate.left + gate.width <= 260 + 1e-9);
  assert.ok(gate.top >= 200 - 1e-9);
});

test("toolbar moves off a card directly below the hovered card", () => {
  const nodeRect = rect(100, 100, 300, 200);
  const belowCard = rect(100, 220, 300, 280);
  const pos = BA.toolbarLayout(nodeRect, 2, usable, { otherRects: [belowCard] });
  const toolRect = rect(pos.left, pos.top, pos.left + pos.width, pos.top + pos.height);
  const intersects = toolRect.left < belowCard.right && toolRect.right > belowCard.left &&
    toolRect.top < belowCard.bottom && toolRect.bottom > belowCard.top;
  assert.equal(intersects, false, "toolbar does not cover the card below");
  assert.ok(pos.placement === "above" || pos.top >= belowCard.bottom, "moved above or below the obstacle");
});

test("toolbar goes beside a small gate when cards sit both above and below it", () => {
  const gate = rect(300, 300, 318, 318);
  const cardAbove = rect(260, 220, 330, 280);
  const cardBelow = rect(260, 340, 330, 400);
  const pos = BA.toolbarLayout(gate, 3, usable, { otherRects: [cardAbove, cardBelow] });
  assert.equal(pos.placement, "right");
  assert.ok(pos.left >= gate.right, "starts right of the gate");
  assert.ok(pos.left + pos.width <= usable.right);
  assert.ok(BA.inHoverUnion(gate.right + 3, 309, gate, rect(pos.left, pos.top, pos.left + pos.width, pos.top + pos.height)),
    "the gap between gate and tools keeps the tools open");
});
