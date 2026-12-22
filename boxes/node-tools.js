(function (BA) {
/* Screen-space HTML overlay for node hover controls. Buttons stay 32 px tall
   at every zoom, are real <button> elements with aria-label/title, clamp
   inside the usable canvas, and switch above the node near the bottom edge.
   Placement helpers are pure so Node tests can check them. */

const SLOT_H = 32;
const SLOT_W = 28;
const GAP = 6;
const GLYPH = 16;
const MARGIN = 8;
const HIDE_DELAY_MS = 140;
const BADGE_SIZE = 20;
const TOOLBAR_BAND = 52;  // the top toolbar and status island

function nodeScreenRect(node, size, transform) {
  const k = transform.k || 1;
  const tx = transform.x || 0;
  const ty = transform.y || 0;
  const cx = node.x * k + tx;
  const cy = node.y * k + ty;
  if (node.type === "gate") {
    const r = size.r * k;
    return { left: cx - r, top: cy - r, right: cx + r, bottom: cy + r, width: r * 2, height: r * 2 };
  }
  const w = size.w * k;
  const h = size.h * k;
  return { left: cx - w / 2, top: cy - h / 2, right: cx + w / 2, bottom: cy + h / 2, width: w, height: h };
}

function rectsIntersect(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function toolbarLayout(nodeRect, count, usableRect, opts = {}) {
  const slotH = opts.slotH || SLOT_H;
  const slotW = opts.slotW || SLOT_W;
  const gap = opts.gap == null ? GAP : opts.gap;
  const margin = opts.margin == null ? MARGIN : opts.margin;
  const width = count * slotW + Math.max(0, count - 1) * gap;
  const height = slotH;
  let left = nodeRect.left;
  if (left + width > usableRect.right - margin) left = usableRect.right - margin - width;
  if (left < usableRect.left + margin) left = usableRect.left + margin;
  // Never under the top toolbar band, like the ghost card.
  const minTop = Math.max(usableRect.top + margin, TOOLBAR_BAND);
  let top = nodeRect.bottom + gap;
  let placement = "below";
  if (top + height > usableRect.bottom - margin) {
    top = nodeRect.top - gap - height;
    placement = "above";
    if (top < minTop) top = minTop;
  }
  const pos = { left, top, width, height, placement };
  const others = (opts.otherRects || []).filter(Boolean);
  if (!others.length) return pos;
  const asRect = (p) => ({ left: p.left, top: p.top, right: p.left + width, bottom: p.top + height });
  const hits = (p) => { const r = asRect(p); return others.some(o => rectsIntersect(r, o)); };
  if (!hits(pos)) return pos;
  let aboveTop = nodeRect.top - gap - height;
  if (aboveTop < minTop) aboveTop = minTop;
  const above = { left, top: aboveTop, width, height, placement: "above" };
  if (!hits(above)) return above;
  // Small gates between cards: beside the node, vertically centred, before
  // the tools drift away from it.
  const right = { left: nodeRect.right + gap, top: (nodeRect.top + nodeRect.bottom - height) / 2, width, height, placement: "right" };
  if (right.left + width <= usableRect.right - margin && !hits(right)) return right;
  const belowTop = nodeRect.bottom + gap;
  let candidateTop = belowTop;
  for (const o of others) {
    if (!rectsIntersect(asRect({ left, top: candidateTop }), o)) continue;
    if (o.bottom + gap + height <= usableRect.bottom - margin) candidateTop = Math.max(candidateTop, o.bottom + gap);
  }
  const below = { left, top: candidateTop, width, height, placement: "below" };
  if (!hits(below)) return below;
  return above;
}

/* Screen-space fold badge: second slot of the header gutter for regular
   header cards, floating inside the top-right corner for compact cards,
   cards without a header and gates. Never changes node geometry. */
function badgeLayout(nodeRect, { hasHeader = false, compact = false, k = 1 } = {}) {
  const size = BADGE_SIZE;
  let left, top;
  if (hasHeader && !compact) {
    const cx = nodeRect.right - 34 * k;
    const cy = nodeRect.top + 14 * k;
    left = Math.min(cx - size / 2, nodeRect.right - size - 4);
    left = Math.max(left, nodeRect.left + 4);
    top = Math.max(nodeRect.top + 2, cy - size / 2);
  } else {
    left = Math.max(nodeRect.left + 2, nodeRect.right - size - 4);
    top = nodeRect.top + 4;
  }
  return { left, top, width: size, height: size };
}

function pointInRect(px, py, r, pad = 0) {
  return px >= r.left - pad && px <= r.right + pad && py >= r.top - pad && py <= r.bottom + pad;
}

/* True while the pointer is over the node, over the toolbar, or in the gap
   between them (same horizontal span, between the facing edges). */
function inHoverUnion(px, py, nodeRect, toolRect, pad = 4) {
  if (pointInRect(px, py, nodeRect, pad) || pointInRect(px, py, toolRect, pad)) return true;
  const left = Math.min(nodeRect.left, toolRect.left);
  const right = Math.max(nodeRect.right, toolRect.right);
  const below = toolRect.top >= nodeRect.top;
  const yTop = below ? nodeRect.bottom : toolRect.bottom;
  const yBottom = below ? toolRect.top : nodeRect.top;
  return px >= left - pad && px <= right + pad && py >= yTop - pad && py <= yBottom + pad;
}

function createNodeTools({
  overlay,
  getNode,
  getSize,
  getView,
  getToolModel,
  getTransform,
  getSelection,
  isNodeShown,
  getPartnerFolds = () => new Set(),
  onAction,
  onLinkStart,
  viewport = BA.viewport,
  doc = globalThis.document,
  win = globalThis.window
}) {
  let currentId = null;
  let hideTimer = null;
  let layout = null;      // { nodeRect, toolRect }
  let sig = "";
  let lastPointer = null;
  const badges = new Map(); // node id -> button

  const bar = doc.createElement("div");
  bar.className = "node-tools-overlay";
  bar.hidden = true;
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", "Card actions");
  bar.addEventListener("pointerdown", (event) => event.stopPropagation());
  bar.addEventListener("pointerup", (event) => event.stopPropagation());
  bar.addEventListener("click", (event) => event.stopPropagation());
  bar.addEventListener("focusout", () => scheduleSync());
  overlay.appendChild(bar);

  // Zoomed out, cards show their id only; the hovered card's text shows above it.
  const peek = doc.createElement("div");
  peek.className = "card-peek";
  peek.hidden = true;
  overlay.appendChild(peek);

  function clearHideTimer() {
    clearTimeout(hideTimer);
    hideTimer = null;
  }

  /* Leaving a card or its tools keeps them up for HIDE_DELAY_MS, so the
     pointer can cross the gap between them. */
  function scheduleSync() {
    if (hideTimer) return;
    hideTimer = setTimeout(() => { hideTimer = null; sync(); }, HIDE_DELAY_MS);
  }

  function selectionPrimary() {
    const ui = getSelection ? getSelection() : null;
    return ui ? ui.nodeId : null;
  }

  function nodeVisible(id) {
    const view = getView ? getView() : null;
    if (!view || !view.visibleNodeIds.has(id)) return false;
    if (isNodeShown && !isNodeShown(id)) return false;
    return true;
  }

  function hide() {
    currentId = null;
    sig = "";
    layout = null;
    bar.hidden = true;
    bar.removeAttribute("data-node-id");
    peek.hidden = true;
  }

  function showPeek(id, node, nodeRect, toolRect, k) {
    if (k >= BA.COMPACT_THRESHOLD || node.type === "gate" || !node.text || id === selectionPrimary()) { peek.hidden = true; return; }
    peek.textContent = node.text;
    peek.hidden = false;
    const rect = viewport.usableRect;
    const w = peek.offsetWidth, h = peek.offsetHeight;
    // Above the card, away from the tools; below the tools when the top is too close.
    const below = toolRect.top >= nodeRect.top;
    let top = below ? nodeRect.top - h - 6 : nodeRect.bottom + 6;
    if (top < rect.top + 52) top = toolRect.bottom + 6;
    peek.style.left = `${Math.round(Math.max(rect.left + 8, Math.min(nodeRect.left, rect.right - w - 8)))}px`;
    peek.style.top = `${Math.round(top)}px`;
  }

  function inLayoutHover(p, l) {
    return !!(p && l) && inHoverUnion(p.x, p.y, l.nodeRect, l.toolRect);
  }

  function buildContent(id, model) {
    const nextSig = JSON.stringify({
      id,
      tools: model.tools.map(t => [t.action, t.glyphHtml, t.label, t.title, t.active, t.disabled])
    });
    if (nextSig === sig) return;
    sig = nextSig;
    const hadFocus = bar.contains(doc.activeElement);
    const focusedAction = hadFocus && doc.activeElement ? doc.activeElement.getAttribute("data-tool-action") : null;
    bar.innerHTML = "";
    bar.setAttribute("data-node-id", id);
    bar.setAttribute("aria-label", `Actions for ${BA.nodeLabel(getNode(id))}`);
    for (const tool of model.tools) {
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "btn overlay-tool" + (tool.active ? " active" : "");
      btn.setAttribute("data-tool-action", tool.action);
      btn.setAttribute("data-node-id", String(id));
      btn.setAttribute("aria-label", tool.label);
      btn.setAttribute("aria-pressed", tool.active ? "true" : "false");
      btn.title = tool.title;
      if (tool.disabled) btn.disabled = true;
      btn.innerHTML = tool.glyphHtml;
      // The link tool is also a drag source: dragging it onto a card links;
      // a plain click falls through to onAction and opens the card picker.
      if (tool.action === "link") {
        btn.addEventListener("pointerdown", (event) => {
          if (event.button !== 0 || !onLinkStart) return;
          event.preventDefault();
          onLinkStart(id, event);
        });
      }
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        if (tool.disabled) return;
        onAction(tool.action, id);
      });
      bar.appendChild(btn);
    }
    if (focusedAction) {
      const again = bar.querySelector(`[data-tool-action="${focusedAction}"]`);
      if (again && !again.disabled) again.focus();
    }
  }

  function renderBar(id) {
    if (id == null || !getNode(id) || !nodeVisible(id)) { hide(); return; }
    const node = getNode(id);
    const size = getSize(node);
    const transform = getTransform();
    const nodeRect = nodeScreenRect(node, size, transform);
    const rect = viewport.usableRect;
    // A card behind the panel or panned off screen shows no tools: clamped
    // into view they would float next to nothing.
    if (!rectsIntersect(nodeRect, rect)) { hide(); return; }
    const model = getToolModel(node);
    const count = model.tools.length;
    const otherRects = shownRects().filter(([nid]) => nid !== id).map(([, r]) => r);
    const pos = toolbarLayout(nodeRect, count, rect, { otherRects });
    const toolRect = { left: pos.left, top: pos.top, right: pos.left + pos.width, bottom: pos.top + pos.height, width: pos.width, height: pos.height };
    buildContent(id, model);
    currentId = id;
    layout = { nodeRect, toolRect };
    bar.hidden = false;
    bar.style.left = `${Math.round(pos.left)}px`;
    bar.style.top = `${Math.round(pos.top)}px`;
    showPeek(id, node, nodeRect, toolRect, transform.k);
  }

  /* [id, screen rect] for every card the user can see (folds, isolation and
     the kind filter applied). */
  function shownRects() {
    const view = getView ? getView() : null;
    if (!view) return [];
    const transform = getTransform();
    return [...view.visibleNodeIds]
      .filter(nodeVisible)
      .map(id => { const n = getNode(id); return [id, nodeScreenRect(n, getSize(n), transform)]; });
  }

  function nodeAt(p) {
    if (!p) return null;
    const hit = shownRects().find(([, r]) => pointInRect(p.x, p.y, r, 2));
    return hit ? hit[0] : null;
  }

  /* Which card shows its tools: the one whose tools the pointer is on, else the
     card under the pointer, else the one whose tools hold keyboard focus (a
     clicked tool keeps focus), else the primary selection. */
  function wantedId() {
    if (currentId != null && layout && lastPointer && inLayoutHover(lastPointer, layout)) return currentId;
    const hovered = nodeAt(lastPointer);
    if (hovered != null) return hovered;
    if (currentId != null && bar.contains(doc.activeElement)) return currentId;
    const primary = selectionPrimary();
    return primary != null && nodeVisible(primary) ? primary : null;
  }

  function sync() {
    const id = wantedId();
    if (id == null) hide();
    else renderBar(id);
  }

  function onPointerMove(event) {
    // While a button is held (dragging a card, a link or the canvas) the
    // tools stay with their card instead of jumping onto the drop target.
    if (event.buttons) return;
    lastPointer = { x: event.clientX, y: event.clientY };
    const id = wantedId();
    if (id === currentId) { clearHideTimer(); return; }
    if (id != null && id === nodeAt(lastPointer)) { clearHideTimer(); renderBar(id); return; }
    scheduleSync();
  }

  /* After pan, zoom, render or a selection change. During the hide delay the
     current tools keep following their card. */
  function update() {
    updateBadges();
    if (hideTimer && currentId != null && getNode(currentId) && nodeVisible(currentId)) renderBar(currentId);
    else sync();
  }

  function updateBadges() {
    const view = getView ? getView() : null;
    const transform = getTransform();
    const compact = (transform.k || 1) < 0.55;
    const wanted = new Set();
    const partnerFolds = view ? getPartnerFolds() : null;
    if (view) {
      for (const [id, count] of view.foldCounts) {
        if (!count || !getNode(id)) continue;
        if (isNodeShown && !isNodeShown(id)) continue;
        wanted.add(id);
        let btn = badges.get(id);
        if (!btn) {
          btn = doc.createElement("button");
          btn.type = "button";
          btn.className = "btn fold-badge";
          btn.addEventListener("pointerdown", (event) => event.stopPropagation());
          btn.addEventListener("click", (event) => {
            event.stopPropagation();
            onAction("badge-expand", id);
          });
          badges.set(id, btn);
          overlay.appendChild(btn);
        }
        const node = getNode(id);
        const label = BA.nodeLabel(node);
        const partner = partnerFolds.has(id);
        const words = `${count} hidden card${count === 1 ? "" : "s"} folded under ${label}${partner ? ", with partner items waiting inside" : ""}. Click to expand.`;
        btn.textContent = String(count);
        btn.classList.toggle("has-partner", partner);
        btn.setAttribute("aria-label", words);
        btn.title = words;
        btn.setAttribute("data-fold-target", String(id));
        const size = getSize(node);
        const nodeRect = nodeScreenRect(node, size, transform);
        const pos = badgeLayout(nodeRect, { hasHeader: !!node.header, compact, k: transform.k || 1 });
        btn.style.left = `${Math.round(pos.left)}px`;
        btn.style.top = `${Math.round(pos.top)}px`;
      }
    }
    for (const [id, btn] of [...badges]) {
      if (!wanted.has(id)) {
        btn.remove();
        badges.delete(id);
      }
    }
  }

  win.addEventListener("pointermove", onPointerMove, true);
  win.addEventListener("blur", () => { lastPointer = null; scheduleSync(); });

  return { update };
}

Object.assign(BA, {
  NODE_TOOL_SLOT_H: SLOT_H,
  NODE_TOOL_SLOT_W: SLOT_W,
  NODE_TOOL_GAP: GAP,
  NODE_TOOL_GLYPH: GLYPH,
  FOLD_BADGE_SIZE: BADGE_SIZE,
  nodeScreenRect,
  toolbarLayout,
  badgeLayout,
  inHoverUnion,
  createNodeTools
});
})(window.BA = window.BA || {});
