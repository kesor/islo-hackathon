(function (BA) {
/* One pointer state machine for the canvas: idle -> pressed -> drag -> released.
   Selection changes on release (click), never on press; a move past the drag
   threshold starts one drag gesture and suppresses click/link semantics.
   The controller is pure and tested under Node; bindCanvasGestures feeds it
   real pointer events. Overlay tool buttons own their own clicks. */

const DRAG_THRESHOLD = 4; // screen pixels

function createGestureController({ threshold = DRAG_THRESHOLD, handlers = {} } = {}) {
  const h = handlers;
  let state = "idle"; // idle | pressed | drag
  let press = null;   // { target, point, mods }
  let drag = null;    // { kind, ids, pressedId }
  let link = null;    // { sourceId, point, targetId } link drag/preview

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function pointerDown(target, point, mods = {}) {
    if (state !== "idle" || link) return false;
    if (!target || !target.type || target.type === "overlay") return false;
    if (target.button != null && target.button !== 0) return false;
    state = "pressed";
    press = {
      target,
      point: { x: point.x, y: point.y },
      mods: { shift: !!mods.shift, ctrl: !!mods.ctrl, meta: !!mods.meta }
    };
    return true;
  }

  function pointerMove(point) {
    if (state === "idle" || !press) return false;
    if (state === "pressed") {
      if (distance(point, press.point) <= threshold) return false;
      if (press.target.type === "node") {
        if (press.blocked) return false;
        if (h.canDrag && !h.canDrag(press.target.id)) {
          press.blocked = true;
          return false;
        }
        const id = press.target.id;
        const selected = h.getSelection ? h.getSelection() : [];
        const ids = selected.includes(id) ? selected.slice() : [id];
        if (!selected.includes(id) && h.onSelectOnly) h.onSelectOnly(id);
        state = "drag";
        drag = { kind: "node", ids, pressedId: id };
        if (h.onDragStart) h.onDragStart(ids, id);
        if (h.onDragMove) h.onDragMove(point.x - press.point.x, point.y - press.point.y);
        return true;
      }
      // Background drag pans through d3.zoom; link drag is ignored for now.
      state = "drag";
      drag = { kind: press.target.type, ids: [], pressedId: press.target.id };
      return true;
    }
    if (state === "drag" && drag && drag.kind === "node") {
      if (h.onDragMove) h.onDragMove(point.x - press.point.x, point.y - press.point.y);
      return true;
    }
    return false;
  }

  function pointerUp(point) {
    if (state === "idle" || !press) return false;
    const was = state;
    const p = press;
    const d = drag;
    state = "idle";
    press = null;
    drag = null;
    if (was === "drag") {
      if (d && d.kind === "node" && h.onDragEnd) h.onDragEnd(d.ids, d.pressedId);
      return true;
    }
    // Released below the threshold: click semantics.
    const mods = p.mods;
    const multi = mods.ctrl || mods.meta;
    if (p.target.type === "node") {
      const id = p.target.id;
      const primary = h.getPrimary ? h.getPrimary() : null;
      if (mods.shift && primary != null && primary !== id) {
        if (h.onNodeShiftLink) h.onNodeShiftLink(primary, id);
      } else if (multi) {
        if (h.onNodeMulti) h.onNodeMulti(id);
      } else if (h.onNodeSelect) {
        h.onNodeSelect(id);
      }
      return true;
    }
    if (p.target.type === "link") {
      if (!multi && !mods.shift && h.onLinkSelect) h.onLinkSelect(p.target.id);
      return true;
    }
    if (p.target.type === "background") {
      if (h.onBackgroundClick) h.onBackgroundClick();
      return true;
    }
    return false;
  }

  function cancel() {
    let changed = false;
    if (state !== "idle") {
      const was = state;
      const d = drag;
      state = "idle";
      press = null;
      drag = null;
      if (was === "drag" && d && d.kind === "node" && h.onDragCancel) h.onDragCancel(d.ids);
      changed = true;
    }
    if (link) { linkCancel(); changed = true; }
    return changed;
  }

  function emitLinkPreview() {
    if (link && h.onLinkPreview) {
      h.onLinkPreview({ sourceId: link.sourceId, point: link.point, targetId: link.targetId });
    }
  }

  function linkStart(sourceId, point) {
    if (state !== "idle" || link) return false;
    link = { sourceId, point: { x: point.x, y: point.y }, targetId: null };
    emitLinkPreview();
    return true;
  }

  function linkMove(point, targetId = null) {
    if (!link) return false;
    link.point = { x: point.x, y: point.y };
    link.targetId = targetId == null ? null : targetId;
    emitLinkPreview();
    return true;
  }

  function linkUp(targetId = null) {
    if (!link) return false;
    const l = link;
    link = null;
    if (h.onLinkEnd) h.onLinkEnd({ sourceId: l.sourceId, targetId: targetId == null ? null : targetId });
    return true;
  }

  function linkCancel() {
    if (!link) return false;
    const l = link;
    link = null;
    if (h.onLinkCancel) h.onLinkCancel({ sourceId: l.sourceId });
    return true;
  }

  return {
    pointerDown,
    pointerMove,
    pointerUp,
    cancel,
    linkStart,
    linkMove,
    linkUp,
    linkCancel,
    isTracking: () => state !== "idle",
    isLinkTracking: () => !!link,
    getState: () => state,
    getLink: () => (link ? { ...link, point: { ...link.point } } : null)
  };
}

const LONG_PRESS_MS = 450;

/* Bind pointer streams for starting and following a link drag. The card
   tools' link button calls startFromEvent on pointerdown;
   window move/up events update the preview and release the link. */
function createLinkGestureBinding({ controller, hitTest, win = globalThis.window }) {
  let pending = null;
  let timer = null;

  function clearPending() {
    if (timer) { clearTimeout(timer); timer = null; }
    pending = null;
  }

  function startFromEvent(sourceId, event) {
    if (sourceId == null) return;
    if (controller.isLinkTracking() || controller.isTracking()) return;
    const point = { x: event.clientX, y: event.clientY };
    if (event.pointerType === "touch") {
      clearPending();
      pending = { sourceId, x: point.x, y: point.y, started: false };
      timer = setTimeout(() => {
        timer = null;
        if (!pending) return;
        pending.started = true;
        controller.linkStart(pending.sourceId, { x: pending.x, y: pending.y });
      }, LONG_PRESS_MS);
      return;
    }
    controller.linkStart(sourceId, point);
  }

  win.addEventListener("pointermove", (event) => {
    if (pending && !pending.started) {
      if (Math.hypot(event.clientX - pending.x, event.clientY - pending.y) > 8) clearPending();
      return;
    }
    if (!controller.isLinkTracking()) return;
    const targetId = hitTest ? hitTest(event.clientX, event.clientY) : null;
    controller.linkMove({ x: event.clientX, y: event.clientY }, targetId);
  });

  function finish(event, cancelled) {
    if (pending && !pending.started) { clearPending(); return; }
    if (pending && pending.started) pending = null;
    if (!controller.isLinkTracking()) return;
    if (cancelled) { controller.linkCancel(); return; }
    const targetId = hitTest ? hitTest(event.clientX, event.clientY) : null;
    controller.linkUp(targetId);
  }
  // Capture phase: a control under the pointer (card tools, view strip) stops
  // pointerup from bubbling, and a drag that never hears it never ends.
  win.addEventListener("pointerup", (event) => finish(event, false), true);
  win.addEventListener("pointercancel", (event) => finish(event, true), true);
  win.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (pending) {
      clearPending();
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (controller.isLinkTracking()) {
      event.preventDefault();
      event.stopPropagation();
      controller.linkCancel();
    }
  }, true);

  return {
    startFromEvent,
    cancel: () => { clearPending(); if (controller.isLinkTracking()) controller.linkCancel(); },
    isTracking: () => controller.isLinkTracking() || !!pending
  };
}

const OVERLAY_SELECTOR = ".overlay-tool, .node-tools-overlay, .fold-badge, #view-strip, .toolbar, .toolbar-menu, #panel, #find, #help, #toast, #save-warning";

function isOverlayTarget(target) {
  return !!(target && target.closest && target.closest(OVERLAY_SELECTOR));
}

function targetInfo(event) {
  const t = event.target;
  if (isOverlayTarget(t)) return { type: "overlay" };
  const nodeEl = t && t.closest ? t.closest("[data-node-id]") : null;
  if (nodeEl) return { type: "node", id: Number(nodeEl.getAttribute("data-node-id")) };
  const linkEl = t && t.closest ? t.closest("[data-link-id]") : null;
  if (linkEl) return { type: "link", id: Number(linkEl.getAttribute("data-link-id")) };
  return { type: "background" };
}

function bindCanvasGestures({ svgEl, controller }) {
  let capturePointerId = null;

  svgEl.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const info = targetInfo(event);
    const accepted = controller.pointerDown(
      info,
      { x: event.clientX, y: event.clientY },
      { shift: event.shiftKey, ctrl: event.ctrlKey, meta: event.metaKey }
    );
    if (accepted && (info.type === "node" || info.type === "link")) {
      // Keep the browser from starting text selection or a native drag.
      event.preventDefault();
      capturePointerId = event.pointerId;
      try { svgEl.setPointerCapture(event.pointerId); } catch (e) { /* ignore */ }
    }
  });

  svgEl.addEventListener("pointermove", (event) => {
    if (!controller.isTracking()) return;
    controller.pointerMove({ x: event.clientX, y: event.clientY });
  });

  function finish(event, cancelled) {
    if (!controller.isTracking()) return;
    try {
      if (cancelled) controller.cancel();
      else controller.pointerUp({ x: event.clientX, y: event.clientY });
    } finally {
      if (capturePointerId != null) {
        try { svgEl.releasePointerCapture(capturePointerId); } catch (e) { /* ignore */ }
        capturePointerId = null;
      }
    }
  }
  window.addEventListener("pointerup", (event) => finish(event, false), true);
  window.addEventListener("pointercancel", (event) => finish(event, true), true);

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && controller.isTracking()) {
      event.preventDefault();
      event.stopPropagation();
      controller.cancel();
    }
  }, true);
}

Object.assign(BA, { DRAG_THRESHOLD, LONG_PRESS_MS, createGestureController, createLinkGestureBinding, bindCanvasGestures, isOverlayTarget });
})(window.BA = window.BA || {});
