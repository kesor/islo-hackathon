(function (BA) {
/* Selection, movement and clipboard use cases moved out of app.js. */

function createSelectionController({ store, ui, getRenderer, getEditor, getSearch, revealNode, render = () => {} }) {
  /* The one place selection changes: update ui, then the panel and canvas. */
  function setSelection(nodeIds, nodeId = null, linkId = null) {
    ui.nodeIds = new Set(nodeIds);
    ui.nodeId = nodeId;
    ui.linkId = linkId;
    const editor = getEditor();
    if (editor) editor.showPanel(ui);
    render();
  }

  function validateSelection() {
    const valid = new Set(store.state.nodes.map(n => n.id));
    if (ui.nodeIds) {
      for (const id of [...ui.nodeIds]) {
        if (!valid.has(id)) ui.nodeIds.delete(id);
      }
    } else {
      ui.nodeIds = new Set();
    }
    if (ui.nodeId != null && !valid.has(ui.nodeId)) ui.nodeId = null;
    if (ui.nodeId == null && ui.nodeIds.size) ui.nodeId = [...ui.nodeIds][ui.nodeIds.size - 1];
    if (!ui.nodeIds.size) ui.nodeId = null;
    if (ui.linkId != null && !store.getLink(ui.linkId)) ui.linkId = null;
  }

  function selectedNodes() {
    const ids = ui.nodeIds && ui.nodeIds.size ? [...ui.nodeIds] : (ui.nodeId != null ? [ui.nodeId] : []);
    return ids.map(id => store.getNode(id)).filter(Boolean);
  }

  function linkHitTest(sx, sy) {
    const renderer = getRenderer();
    if (!renderer) return null;
    const view = store.getViewModel();
    const t = renderer.getTransform();
    for (let i = store.state.nodes.length - 1; i >= 0; i--) {
      const n = store.state.nodes[i];
      if (!view.visibleNodeIds.has(n.id)) continue;
      if (ui.kindFilter && n.kind !== ui.kindFilter) continue;
      const r = BA.nodeScreenRect(n, BA.getSize(n), t);
      if (sx >= r.left && sx <= r.right && sy >= r.top && sy <= r.bottom) return n.id;
    }
    return null;
  }

  function selectNode(id, { center = false, ensure = false, zoomTo = null } = {}) {
    const node = store.getNode(id);
    if (!node) return;
    if (ui.kindFilter && node.kind !== ui.kindFilter) {
      ui.kindFilter = null;
      const search = getSearch();
      if (search && search.isOpen && search.isOpen()) search.refresh();
    }
    if (store.getViewModel().isHidden(id) && revealNode) revealNode(id);
    setSelection([id], id);
    const renderer = getRenderer();
    const n = store.getNode(id);
    if (renderer && n) {
      if (center) renderer.centerOn(n.x, n.y, 180, zoomTo);
      else if (ensure) renderer.ensureVisible(n);
    }
  }

  function toggleNodeSelection(id) {
    if (!store.getNode(id)) return;
    const ids = new Set(ui.nodeIds);
    if (ids.delete(id)) {
      const primary = ui.nodeId === id ? ([...ids].pop() ?? null) : ui.nodeId;
      setSelection(ids, primary);
    } else {
      setSelection([...ids, id], id);
    }
  }

  function selectAllNodes() {
    const ids = store.state.nodes.map(n => n.id);
    setSelection(ids, ids.length ? ids[ids.length - 1] : null);
  }

  function selectLink(id) {
    if (store.getLink(id)) setSelection([], null, id);
  }

  function clearSelection() {
    setSelection([]);
  }

  function focusSelected() {
    const n = store.getNode(ui.nodeId);
    if (!n) return;
    const renderer = getRenderer();
    if (renderer) renderer.centerOn(n.x, n.y, 220, 0.8);
  }

  /* Cards the user can see: inside the current folds/isolation and kind filter.
     Keyboard movement only lands on these, so hjkl never expands a fold. */
  function shownNodes() {
    const view = store.getViewModel();
    return store.state.nodes.filter(n => view.visibleNodeIds.has(n.id) && (!ui.kindFilter || n.kind === ui.kindFilter));
  }

  function selectNearestToView() {
    const renderer = getRenderer();
    if (!renderer) return;
    const c = renderer.viewCenterWorld();
    let best = null, bestD = Infinity;
    for (const n of shownNodes()) {
      const d = Math.hypot(n.x - c[0], n.y - c[1]);
      if (d < bestD) { bestD = d; best = n; }
    }
    if (best) selectNode(best.id, { ensure: true });
  }

  function nearestInDirection(from, dir) {
    const vec = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir];
    const candidates = shownNodes().filter(n => n.id !== from.id);
    for (const relax of [1.2, 2.5, 8]) {
      let best = null, bestScore = Infinity;
      for (const n of candidates) {
        const dx = n.x - from.x, dy = n.y - from.y;
        const along = dx * vec[0] + dy * vec[1];
        const perp = Math.abs(dx * vec[1] - dy * vec[0]);
        if (along <= 2 || perp > along * relax) continue;
        const score = along + perp * 1.15;
        if (score < bestScore) { bestScore = score; best = n; }
      }
      if (best) return best;
    }
    return null;
  }

  /* hjkl: select the nearest shown card in that direction. With extend
     (Shift+arrows) the card joins the selection and becomes primary. */
  function moveSelection(dir, { extend = false } = {}) {
    const from = ui.nodeId == null ? null : store.getNode(ui.nodeId);
    if (!from) { selectNearestToView(); return; }
    const best = nearestInDirection(from, dir);
    if (!best) return;
    if (!extend) { selectNode(best.id, { ensure: true }); return; }
    setSelection([...ui.nodeIds, best.id], best.id);
    const renderer = getRenderer();
    if (renderer) renderer.ensureVisible(best);
  }

  return {
    validateSelection,
    selectedNodes,
    linkHitTest,
    selectNode,
    toggleNodeSelection,
    selectAllNodes,
    selectLink,
    clearSelection,
    focusSelected,
    selectNearestToView,
    moveSelection
  };
}

function collectYank(state, nodes, primaryId) {
  if (!nodes || !nodes.length) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes) {
    const sz = BA.getSize(n);
    minX = Math.min(minX, n.x - sz.w / 2);
    maxX = Math.max(maxX, n.x + sz.w / 2);
    minY = Math.min(minY, n.y - sz.h / 2);
    maxY = Math.max(maxY, n.y + sz.h / 2);
  }
  const indexById = new Map(nodes.map((n, i) => [n.id, i]));
  const cards = nodes.map(n => ({
    dx: n.x - minX,
    dy: n.y - minY,
    type: n.type,
    text: n.text,
    header: n.header,
    width: n.width == null ? null : n.width,
    fill: n.fill,
    headerFill: n.headerFill,
    border: n.border,
    kind: n.kind,
    kindChoice: n.kindChoice,
    styleMode: n.styleMode,
    gateKind: n.gateKind,
    references: JSON.parse(JSON.stringify(n.references || []))
  }));
  const internalLinks = (state.links || [])
    .filter(l => indexById.has(l.source) && indexById.has(l.target))
    .map(l => ({ from: indexById.get(l.source), to: indexById.get(l.target), color: l.color, claim: l.claim }));
  return {
    cards,
    links: internalLinks,
    w: maxX - minX,
    h: maxY - minY,
    primaryIndex: indexById.has(primaryId) ? indexById.get(primaryId) : 0
  };
}

function pasteGroup(store, group, { above = false, selected = [], viewCenter = [0, 0] } = {}) {
  const state = store.state;
  const gap = 34;
  let targetLeft, targetTop;
  if (selected.length) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const n of selected) {
      const sz = BA.getSize(n);
      minX = Math.min(minX, n.x - sz.w / 2);
      maxX = Math.max(maxX, n.x + sz.w / 2);
      minY = Math.min(minY, n.y - sz.h / 2);
      maxY = Math.max(maxY, n.y + sz.h / 2);
    }
    targetLeft = (minX + maxX) / 2 - group.w / 2;
    targetTop = above ? minY - gap - group.h : maxY + gap;
  } else {
    targetLeft = viewCenter[0] - group.w / 2;
    targetTop = viewCenter[1] - group.h / 2;
  }
  const collides = (cx, cy) => {
    const box = { x: cx, y: cy, w: group.w, h: group.h };
    for (const n of state.nodes) {
      const sz = BA.getSize(n);
      if (BA.rectsOverlap(box, { x: n.x, y: n.y, w: sz.w, h: sz.h }, 20)) return true;
    }
    return false;
  };
  let cx = targetLeft + group.w / 2;
  let cy = targetTop + group.h / 2;
  const stepY = group.h + gap;
  for (let i = 0; i < 30 && collides(cx, cy); i++) {
    cy += (above ? -1 : 1) * stepY;
  }
  const newNodes = store.commitDocument(state => {
    const idMap = new Map();
    const created = group.cards.map((c, i) => {
      const id = state.nextNodeId++;
      idMap.set(i, id);
      return BA.makeNode({
        id,
        type: c.type,
        x: cx - group.w / 2 + c.dx,
        y: cy - group.h / 2 + c.dy,
        text: c.text,
        header: c.header,
        width: c.width == null ? null : c.width,
        fill: c.fill,
        headerFill: c.headerFill,
        border: c.border,
        kind: c.kind,
        kindChoice: c.kindChoice,
        styleMode: c.styleMode,
        gateKind: c.gateKind,
        references: JSON.parse(JSON.stringify(c.references || []))
      });
    });
    state.nodes.push(...created);
    for (const l of group.links) {
      state.links.push(BA.makeLink({
        id: state.nextLinkId++,
        source: idMap.get(l.from),
        target: idMap.get(l.to),
        color: l.color || "#555",
        claim: l.claim || null
      }));
    }
    return created;
  });
  return { newNodes, primaryIndex: group.primaryIndex };
}

Object.assign(BA, { createSelectionController, collectYank, pasteGroup });
})(window.BA = window.BA || {});
