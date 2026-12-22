import test from "node:test";
import assert from "node:assert/strict";
import { loadModules } from "./helpers.mjs";

const BA = loadModules(["gesture"]);
const { createGestureController, DRAG_THRESHOLD } = BA;

function harness({ selection = [], primary = null } = {}) {
  const calls = [];
  const state = { selection: selection.slice(), primary };
  const handlers = {
    getSelection: () => state.selection.slice(),
    getPrimary: () => state.primary,
    onSelectOnly: (id) => { calls.push(["selectOnly", id]); state.selection = [id]; state.primary = id; },
    onNodeSelect: (id) => { calls.push(["select", id]); state.selection = [id]; state.primary = id; },
    onNodeMulti: (id) => { calls.push(["multi", id]); },
    onNodeShiftLink: (from, to) => { calls.push(["link", from, to]); },
    onLinkSelect: (id) => { calls.push(["linkSelect", id]); },
    onBackgroundClick: () => { calls.push(["background"]); },
    onDragStart: (ids, pressedId) => { calls.push(["dragStart", ids.slice(), pressedId]); },
    onDragMove: (dx, dy) => { calls.push(["dragMove", dx, dy]); },
    onDragEnd: (ids, pressedId) => { calls.push(["dragEnd", ids.slice(), pressedId]); },
    onDragCancel: (ids) => { calls.push(["dragCancel", ids.slice()]); }
  };
  const controller = createGestureController({ threshold: DRAG_THRESHOLD, handlers });
  return { controller, calls, state };
}

const node = (id) => ({ type: "node", id });
const link = (id) => ({ type: "link", id });

test("press and release without moving selects the node", () => {
  const { controller, calls } = harness();
  controller.pointerDown(node(1), { x: 10, y: 10 }, {});
  assert.deepEqual(calls, [], "no selection change on press");
  controller.pointerMove({ x: 12, y: 12 });
  controller.pointerUp({ x: 12, y: 12 });
  assert.deepEqual(calls, [["select", 1]]);
});

test("movement under the threshold is a click, at the threshold a drag", () => {
  const { controller, calls } = harness();
  controller.pointerDown(node(1), { x: 0, y: 0 }, {});
  controller.pointerMove({ x: 3, y: 0 });
  assert.equal(controller.getState(), "pressed");
  controller.pointerUp({ x: 3, y: 0 });
  assert.deepEqual(calls, [["select", 1]]);

  calls.length = 0;
  controller.pointerDown(node(1), { x: 0, y: 0 }, {});
  controller.pointerMove({ x: 5, y: 0 });
  assert.equal(controller.getState(), "drag");
  controller.pointerUp({ x: 5, y: 0 });
  const first = calls.shift();
  assert.deepEqual(first, ["dragStart", [1], 1]);
  assert.deepEqual(calls.shift(), ["dragMove", 5, 0]);
  assert.deepEqual(calls.shift(), ["dragEnd", [1], 1]);
  assert.equal(calls.some(c => c[0] === "select"), false, "drag never fires click");
});

test("ctrl and cmd click toggle multi-selection", () => {
  for (const mod of [{ ctrl: true }, { meta: true }]) {
    const { controller, calls } = harness({ selection: [1], primary: 1 });
    controller.pointerDown(node(4), { x: 0, y: 0 }, mod);
    controller.pointerUp({ x: 0, y: 0 });
    assert.deepEqual(calls, [["multi", 4]]);
  }
});

test("shift-click links primary -> clicked for nodes; without primary selects", () => {
  const { controller, calls } = harness({ selection: [1], primary: 1 });
  controller.pointerDown(node(4), { x: 0, y: 0 }, { shift: true });
  controller.pointerUp({ x: 0, y: 0 });
  assert.deepEqual(calls, [["link", 1, 4]]);

  const bare = harness();
  bare.controller.pointerDown(node(4), { x: 0, y: 0 }, { shift: true });
  bare.controller.pointerUp({ x: 0, y: 0 });
  assert.deepEqual(bare.calls, [["select", 4]]);
});

test("shift-click on the primary node selects it instead of linking to itself", () => {
  const { controller, calls } = harness({ selection: [1], primary: 1 });
  controller.pointerDown(node(1), { x: 0, y: 0 }, { shift: true });
  controller.pointerUp({ x: 0, y: 0 });
  assert.deepEqual(calls, [["select", 1]]);
});

test("drag with shift or ctrl never toggles selection or creates a link", () => {
  for (const mod of [{ shift: true }, { ctrl: true }, { meta: true }]) {
    const { controller, calls } = harness({ selection: [1], primary: 1 });
    controller.pointerDown(node(4), { x: 0, y: 0 }, mod);
    controller.pointerMove({ x: 20, y: 0 });
    controller.pointerUp({ x: 20, y: 0 });
    assert.equal(calls.some(c => ["multi", "link", "select"].includes(c[0])), false);
    assert.deepEqual(calls.find(c => c[0] === "dragStart"), ["dragStart", [4], 4]);
    assert.deepEqual(calls[calls.length - 1], ["dragEnd", [4], 4]);
  }
});

test("dragging a selected node moves all selected nodes; unselected selects only it", () => {
  const { controller, calls } = harness({ selection: [1, 2], primary: 2 });
  controller.pointerDown(node(1), { x: 0, y: 0 }, {});
  controller.pointerMove({ x: 10, y: 0 });
  controller.pointerMove({ x: 20, y: 5 });
  controller.pointerUp({ x: 20, y: 5 });
  assert.deepEqual(calls.filter(c => c[0] === "dragStart"), [["dragStart", [1, 2], 1]]);
  assert.deepEqual(calls.filter(c => c[0] === "dragMove"), [["dragMove", 10, 0], ["dragMove", 20, 5]]);
  assert.deepEqual(calls.filter(c => c[0] === "dragEnd"), [["dragEnd", [1, 2], 1]]);

  const other = harness({ selection: [1, 2], primary: 2 });
  other.controller.pointerDown(node(4), { x: 0, y: 0 }, {});
  other.controller.pointerMove({ x: 10, y: 0 });
  other.controller.pointerUp({ x: 10, y: 0 });
  assert.deepEqual(other.calls[0], ["selectOnly", 4]);
  assert.deepEqual(other.calls.find(c => c[0] === "dragStart"), ["dragStart", [4], 4]);
});

test("overlay targets are ignored without selecting or dragging", () => {
  const { controller, calls } = harness({ selection: [1], primary: 1 });
  const accepted = controller.pointerDown({ type: "overlay" }, { x: 0, y: 0 }, {});
  assert.equal(accepted, false);
  assert.equal(controller.isTracking(), false);
  controller.pointerMove({ x: 30, y: 0 });
  controller.pointerUp({ x: 30, y: 0 });
  assert.deepEqual(calls, []);
});

test("link clicks: plain selects, ctrl/shift ignored", () => {
  const plain = harness();
  plain.controller.pointerDown(link(7), { x: 0, y: 0 }, {});
  plain.controller.pointerUp({ x: 0, y: 0 });
  assert.deepEqual(plain.calls, [["linkSelect", 7]]);

  for (const mod of [{ ctrl: true }, { shift: true }, { meta: true }]) {
    const h = harness();
    h.controller.pointerDown(link(7), { x: 0, y: 0 }, mod);
    h.controller.pointerUp({ x: 0, y: 0 });
    assert.deepEqual(h.calls, []);
  }
});

test("background clicks clear selection for plain, ctrl and shift", () => {
  for (const mod of [{}, { ctrl: true }, { shift: true }]) {
    const h = harness({ selection: [1], primary: 1 });
    h.controller.pointerDown({ type: "background" }, { x: 0, y: 0 }, mod);
    h.controller.pointerUp({ x: 0, y: 0 });
    assert.deepEqual(h.calls, [["background"]]);
  }
});

test("background drag is not a click", () => {
  const h = harness({ selection: [1], primary: 1 });
  h.controller.pointerDown({ type: "background" }, { x: 0, y: 0 }, {});
  h.controller.pointerMove({ x: 40, y: 0 });
  h.controller.pointerUp({ x: 40, y: 0 });
  assert.deepEqual(h.calls, []);
});

test("Escape cancels a drag and a press without firing click", () => {
  const h = harness({ selection: [1], primary: 1 });
  h.controller.pointerDown(node(1), { x: 0, y: 0 }, {});
  h.controller.pointerMove({ x: 20, y: 0 });
  assert.equal(h.controller.cancel(), true);
  h.controller.pointerUp({ x: 20, y: 0 });
  assert.deepEqual(h.calls.filter(c => c[0] === "dragCancel"), [["dragCancel", [1]]]);
  assert.equal(h.calls.some(c => c[0] === "dragEnd" || c[0] === "select"), false);

  const p = harness();
  p.controller.pointerDown(node(1), { x: 0, y: 0 }, {});
  p.controller.cancel();
  p.controller.pointerUp({ x: 0, y: 0 });
  assert.deepEqual(p.calls, []);
});

test("non-primary mouse buttons never start a gesture", () => {
  const h = harness();
  assert.equal(h.controller.pointerDown({ type: "node", id: 1, button: 2 }, { x: 0, y: 0 }, {}), false);
  assert.equal(h.controller.isTracking(), false);
});

test("canDrag false blocks node dragging without breaking selection clicks", () => {
  let allowDrag = false;
  const calls = [];
  const controller = BA.createGestureController({
    threshold: 4,
    handlers: {
      canDrag: () => allowDrag,
      onNodeSelect: (id) => calls.push(["select", id]),
      onDragStart: (ids, id) => calls.push(["dragStart", ids, id]),
      onDragMove: (dx, dy) => calls.push(["dragMove", dx, dy]),
      onDragEnd: (ids, id) => calls.push(["dragEnd", ids, id])
    }
  });
  controller.pointerDown(node(3), { x: 0, y: 0 }, {});
  controller.pointerMove({ x: 40, y: 0 });
  controller.pointerUp({ x: 40, y: 0 });
  assert.equal(calls.some(c => c[0] === "dragStart" || c[0] === "dragEnd" || c[0] === "dragMove"), false);
  assert.deepEqual(calls, [["select", 3]]);
  calls.length = 0;
  allowDrag = true;
  controller.pointerDown(node(3), { x: 0, y: 0 }, {});
  controller.pointerMove({ x: 40, y: 0 });
  controller.pointerUp({ x: 40, y: 0 });
  assert.equal(calls.some(c => c[0] === "dragStart"), true);
  assert.equal(calls.some(c => c[0] === "dragEnd"), true);
});

test("link gesture previews, targets, creates on release, and cancels on Escape", () => {
  const calls = [];
  const controller = BA.createGestureController({
    threshold: 4,
    handlers: {
      onLinkPreview: (info) => calls.push(["preview", info.sourceId, info.point.x, info.point.y, info.targetId]),
      onLinkEnd: (info) => calls.push(["end", info.sourceId, info.targetId]),
      onLinkCancel: (info) => calls.push(["cancel", info.sourceId])
    }
  });
  assert.equal(controller.isLinkTracking(), false);
  assert.equal(controller.linkStart(1, { x: 10, y: 10 }), true);
  assert.equal(controller.isLinkTracking(), true);
  assert.equal(controller.pointerDown(node(2), { x: 50, y: 50 }, {}), false, "canvas pointerDown ignored during link drag");
  controller.linkMove({ x: 80, y: 30 }, 2);
  controller.linkMove({ x: 82, y: 32 }, null);
  controller.linkMove({ x: 90, y: 40 }, 1);
  controller.linkUp(1);
  assert.equal(controller.isLinkTracking(), false);
  assert.deepEqual(calls, [
    ["preview", 1, 10, 10, null],
    ["preview", 1, 80, 30, 2],
    ["preview", 1, 82, 32, null],
    ["preview", 1, 90, 40, 1],
    ["end", 1, 1]
  ]);

  calls.length = 0;
  controller.linkStart(3, { x: 0, y: 0 });
  controller.linkMove({ x: 20, y: 5 }, 4);
  assert.equal(controller.cancel(), true);
  assert.equal(controller.isLinkTracking(), false);
  assert.deepEqual(calls, [
    ["preview", 3, 0, 0, null],
    ["preview", 3, 20, 5, 4],
    ["cancel", 3]
  ]);
  assert.equal(controller.linkUp(4), false, "cancelled drag cannot create");

  // releasing on empty canvas ends with no target
  calls.length = 0;
  controller.linkStart(5, { x: 0, y: 0 });
  controller.linkUp(null);
  assert.deepEqual(calls[calls.length - 1], ["end", 5, null]);
});

test("createLinkGestureBinding feeds preview/target hit-tests and cancels on Escape", () => {
  const listeners = new Map();
  const fakeWin = {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatch(type, event) {
      for (const fn of listeners.get(type) || []) fn(event);
    }
  };
  const calls = [];
  const controller = BA.createGestureController({
    threshold: 4,
    handlers: {
      onLinkPreview: (info) => calls.push(["preview", info.sourceId, info.targetId]),
      onLinkEnd: (info) => calls.push(["end", info.sourceId, info.targetId]),
      onLinkCancel: (info) => calls.push(["cancel", info.sourceId])
    }
  });
  const binding = BA.createLinkGestureBinding({
    controller,
    win: fakeWin,
    hitTest: (x, y) => (y === 100 ? 9 : null)
  });
  binding.startFromEvent(3, { clientX: 50, clientY: 50, pointerType: "mouse" });
  assert.equal(binding.isTracking(), true);
  fakeWin.dispatch("pointermove", { clientX: 70, clientY: 100 });
  fakeWin.dispatch("pointerup", { clientX: 70, clientY: 100 });
  assert.deepEqual(calls, [
    ["preview", 3, null],
    ["preview", 3, 9],
    ["end", 3, 9]
  ]);
  calls.length = 0;
  binding.startFromEvent(3, { clientX: 10, clientY: 10, pointerType: "mouse" });
  fakeWin.dispatch("pointermove", { clientX: 20, clientY: 20 });
  const evt = { key: "Escape", preventDefault() { this.prevented = true; }, stopPropagation() {} };
  fakeWin.dispatch("keydown", evt);
  assert.equal(evt.prevented, true);
  assert.equal(binding.isTracking(), false);
  assert.deepEqual(calls[calls.length - 1], ["cancel", 3]);
  fakeWin.dispatch("pointerup", { clientX: 20, clientY: 20 });
  assert.equal(calls[calls.length - 1][0], "cancel", "no end after cancel");
});
