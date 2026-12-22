(function (BA) {
/* D3 canvas setup and render orchestration: zoom/pan, fit/center, drag
   transforms and wiring between the link layer (render-links.js) and node
   layer (render-nodes.js). */

const { viewport, computeView, createLinkLayer, createNodeLayer, COMPACT_THRESHOLD, isOverlayTarget, el } = BA;
const d3 = window.d3;

function createRenderer(handlers) {
  const svgEl = el("canvas");
  const svg = d3.select(svgEl);

  const defs = svg.append("defs");
  defs.append("marker")
    .attr("id", "arrow")
    .attr("viewBox", "0 -5 10 10")
    .attr("refX", 9)
    .attr("refY", 0)
    .attr("markerWidth", 6)
    .attr("markerHeight", 6)
    .attr("orient", "auto")
    .append("path")
    .attr("d", "M0,-5 L10,0 L0,5")
    .attr("fill", "#555");

  defs.append("marker")
    .attr("id", "arrow-preview")
    .attr("viewBox", "0 -5 10 10")
    .attr("refX", 9)
    .attr("refY", 0)
    .attr("markerWidth", 6)
    .attr("markerHeight", 6)
    .attr("orient", "auto")
    .append("path")
    .attr("d", "M0,-5 L10,0 L0,5")
    .attr("fill", "#2563eb");

  defs.append("marker")
    .attr("id", "arrow-ghost")
    .attr("viewBox", "0 -5 10 10")
    .attr("refX", 9)
    .attr("refY", 0)
    .attr("markerWidth", 6)
    .attr("markerHeight", 6)
    .attr("orient", "auto")
    .append("path")
    .attr("d", "M0,-5 L10,0 L0,5")
    .attr("fill", "var(--partner)");

  defs.append("marker")
    .attr("id", "arrow-ghost-stale")
    .attr("viewBox", "0 -5 10 10")
    .attr("refX", 9)
    .attr("refY", 0)
    .attr("markerWidth", 6)
    .attr("markerHeight", 6)
    .attr("orient", "auto")
    .append("path")
    .attr("d", "M0,-5 L10,0 L0,5")
    .attr("fill", "var(--text-faint)");

  const root = svg.append("g").attr("class", "root");
  const linkLayer = createLinkLayer({ root });
  const ghostLayer = BA.createGhostLayer ? BA.createGhostLayer({ root }) : null;
  const nodeLayer = createNodeLayer({ root, handlers });

  let currentScale = 1;
  let lastState = null;
  let lastNodeById = new Map();
  let lastUi = null;
  let lastView = null;
  let lastViewState = null;
  let dragNodes = null;
  let linkPreview = null; // { sourceId, worldPoint, targetId, valid }

  const zoom = d3.zoom()
    .scaleExtent([0.05, 4])
    // Wheel/pinch/browser zoom stays; background drag pans; presses on nodes,
    // links and overlay controls never start a pan.
    .filter((event) => {
      if (event.type === "wheel") return true;
      if (event.type === "dblclick") return false;
      const t = event.target;
      if (isOverlayTarget(t)) return false;
      if (t && t.closest && t.closest(".node, .link-group")) return false;
      return event.button == null || event.button === 0;
    })
    .on("zoom", (event) => {
      root.attr("transform", event.transform);
      const next = event.transform.k;
      const crossed = (currentScale < COMPACT_THRESHOLD) !== (next < COMPACT_THRESHOLD);
      currentScale = next;
      if (crossed && lastState) render(lastState, lastViewState, lastUi);
      if (handlers.onZoom) handlers.onZoom(event.transform);
    });
  svg.call(zoom).on("dblclick.zoom", null);

  function prefersReducedMotion() {
    try {
      return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      return false;
    }
  }

  function applyZoom(next, duration) {
    if (prefersReducedMotion() || !(duration > 0)) {
      svg.interrupt();
      svg.call(zoom.transform, next);
      return;
    }
    svg.transition().duration(duration).call(zoom.transform, next);
  }

  function invalidateRoutes() {
    linkLayer.invalidateRoutes();
  }

  function render(state, viewState, ui, providedView = null) {
    lastState = state;
    lastNodeById = new Map(state.nodes.map(n => [n.id, n]));
    lastViewState = viewState;
    lastUi = ui;
    const compact = currentScale < COMPACT_THRESHOLD;

    const view = providedView || computeView(state, viewState);
    lastView = view;
    const kindFilter = ui && ui.kindFilter ? ui.kindFilter : null;
    const shownNodes = state.nodes.filter(n => view.visibleNodeIds.has(n.id) && (!kindFilter || n.kind === kindFilter));
    const shownIds = new Set(shownNodes.map(n => n.id));
    const shownLinks = state.links.filter(l => view.visibleLinkIds.has(l.id) && shownIds.has(l.source) && shownIds.has(l.target));

    // Reading emphasis: a selected link emphasises its endpoints; otherwise
    // hover previews a node, falling back to selection when the pointer leaves.
    let neighbourNodes = new Set();
    let neighbourLinks = new Set();
    let focusNodeId = null;
    if (ui.linkId != null) {
      const chosen = shownLinks.find(l => l.id === ui.linkId);
      if (chosen) {
        neighbourNodes = new Set([chosen.source, chosen.target]);
        neighbourLinks = new Set([chosen.id]);
      }
    } else {
      const candidate = ui.hoverNodeId != null ? ui.hoverNodeId : ui.nodeId;
      if (candidate != null && shownIds.has(candidate)) {
        focusNodeId = candidate;
        neighbourNodes = view.neighbourIds(candidate);
        neighbourLinks = view.neighbourLinkIds(candidate);
      }
    }

    linkLayer.draw({ state, links: shownLinks, nodes: shownNodes, ui, neighbourLinks });
    let ghostEdits = null;
    if (ghostLayer && BA.ghostDescriptors) {
      const descriptors = BA.ghostDescriptors(state, view, ui);
      const vis = BA.ghostVisibility ? BA.ghostVisibility(state, view, ui) : { visible: [] };
      const visibleIds = new Set((vis.visible || []).map(e => e.item.id));
      const marksOn = !ui || ui.partnerMarks !== false;
      ghostEdits = new Map();
      if (marksOn) {
        for (const d of descriptors) {
          if (!visibleIds.has(d.itemId)) continue;
          if ((d.kind === "diffCard" || d.kind === "deleteCard") && d.node) ghostEdits.set(d.node.id, d);
        }
      }
      ghostLayer.draw({
        state, view, ui, compact, descriptors, visibleIds,
        pointTargets: ui && Array.isArray(ui.partnerPoint) ? ui.partnerPoint : []
      });
    }
    nodeLayer.draw({ state, nodes: shownNodes, ui, compact, focusNodeId, neighbourNodes, linkPreview, ghostEdits });
  }

  /* Called by the gesture controller on the first drag move, once per gesture. */
  function beginDrag(ids, pressedId) {
    const idSet = new Set(ids);
    dragNodes = lastState ? lastState.nodes.filter(n => idSet.has(n.id)) : [];
    for (const n of dragNodes) { n._sx = n.x; n._sy = n.y; }
    if (pressedId != null) nodeLayer.raise(pressedId);
  }

  function dragMove(dxScreen, dyScreen) {
    if (!dragNodes || !dragNodes.length) return;
    const dx = dxScreen / currentScale;
    const dy = dyScreen / currentScale;
    const idSet = new Set();
    for (const n of dragNodes) {
      n.x = n._sx + dx;
      n.y = n._sy + dy;
      idSet.add(n.id);
    }
    nodeLayer.updatePositions(idSet);
    for (const n of dragNodes) updateConnectedLinks(n.id);
  }

  function updateConnectedLinks(nodeId) {
    if (!lastState || !lastView) return;
    linkLayer.updateConnectedLinks(nodeId, lastState, lastView, lastState.nodes);
  }

  function endDrag() {
    if (!dragNodes) return;
    const idSet = new Set(dragNodes.map(n => n.id));
    for (const n of dragNodes) {
      delete n._sx;
      delete n._sy;
    }
    dragNodes = null;
    nodeLayer.updatePositions(idSet);
    for (const id of idSet) updateConnectedLinks(id);
  }

  function cancelDrag() {
    if (!dragNodes) return;
    const ids = dragNodes.map(n => n.id);
    const idSet = new Set(ids);
    for (const n of dragNodes) {
      if (n._sx != null) n.x = n._sx;
      if (n._sy != null) n.y = n._sy;
      delete n._sx;
      delete n._sy;
    }
    endDrag();
    for (const id of ids) updateConnectedLinks(id);
  }

  function fitView() {
    if (!lastState || !lastState.nodes.length) return;
    const view = lastView || computeView(lastState, lastViewState);
    const fit = BA.fitBounds(lastState.nodes, view, viewport.usableRect);
    if (!fit) return;
    applyZoom(d3.zoomIdentity.translate(fit.tx, fit.ty).scale(fit.scale), 350);
  }

  function zoomBy(factor) {
    const t = d3.zoomTransform(svgEl);
    const current = t.k || 1;
    const k = Math.max(0.05, Math.min(4, current * factor));
    const vc = viewport.virtualCenter;
    const cx = vc.x;
    const cy = vc.y;
    const wx = (cx - t.x) / current;
    const wy = (cy - t.y) / current;
    const next = d3.zoomIdentity.translate(cx - wx * k, cy - wy * k).scale(k);
    applyZoom(next, 180);
  }

  function ensureVisible(node) {
    if (!node) return;
    const t = d3.zoomTransform(svgEl);
    const sx = node.x * t.k + t.x;
    const sy = node.y * t.k + t.y;
    const rect = viewport.usableRect;
    const vc = viewport.virtualCenter;
    const left = 90, right = Math.max(left + 100, rect.right - 30);
    const top = 90, bottom = rect.bottom - 80;
    if (sx >= left && sx <= right && sy >= top && sy <= bottom) return;
    const k = t.k || 1;
    const nx = sx < left ? left : (sx > right ? right : sx);
    const ny = sy < top ? top : (sy > bottom ? bottom : sy);
    const targetX = vc.x + (nx - sx);
    const targetY = vc.y + (ny - sy);
    const next = d3.zoomIdentity.translate(targetX - node.x * k, targetY - node.y * k).scale(k);
    applyZoom(next, 220);
  }

  function centerOn(x, y, duration = 220, targetScale = null) {
    const t = d3.zoomTransform(svgEl);
    const vc = viewport.virtualCenter;
    const cx = vc.x;
    const cy = vc.y;
    const k = targetScale || t.k;
    const next = d3.zoomIdentity.translate(cx - x * k, cy - y * k).scale(k);
    applyZoom(next, duration);
  }

  function showLinkPreview(sourceId, worldPoint, targetId = null, valid = true) {
    const source = lastNodeById.get(sourceId) || null;
    if (!source || !worldPoint) { clearLinkPreview(); return; }
    linkPreview = { sourceId, worldPoint: { x: worldPoint.x, y: worldPoint.y }, targetId, valid };
    linkLayer.showPreview(source, worldPoint);
    nodeLayer.setLinkTarget(targetId, valid);
  }

  function clearLinkPreview() {
    linkPreview = null;
    linkLayer.clearPreview();
    nodeLayer.setLinkTarget(null, true);
  }

  function screenToWorld(sx, sy) {
    const t = d3.zoomTransform(svgEl);
    return t.invert([sx, sy]);
  }

  function viewCenterWorld() {
    const vc = viewport.virtualCenter;
    return screenToWorld(vc.x, vc.y);
  }

  function getTransform() {
    return d3.zoomTransform(svgEl);
  }

  function setTransform(next) {
    if (!next) return;
    const k = Number.isFinite(next.k) ? next.k : 1;
    const t = d3.zoomIdentity.translate(Number.isFinite(next.x) ? next.x : 0, Number.isFinite(next.y) ? next.y : 0).scale(k);
    svg.interrupt();
    svg.call(zoom.transform, t);
  }

  svg.on("dblclick", function (event) {
    if (event.target !== svgEl) return;
    const [sx, sy] = d3.pointer(event, svgEl);
    const [x, y] = screenToWorld(sx, sy);
    handlers.onBackgroundDblClick(x, y, event.shiftKey);
  });

  return {
    render,
    beginDrag,
    dragMove,
    endDrag,
    cancelDrag,
    invalidateRoutes,
    fitView,
    zoomBy,
    ensureVisible,
    centerOn,
    screenToWorld,
    viewCenterWorld,
    getTransform,
    drawnSize: nodeLayer.drawnSize,
    setTransform,
    showLinkPreview,
    clearLinkPreview,
    getView: () => lastView,
    getScale: () => currentScale
  };
}
Object.assign(BA, { createRenderer });
})(window.BA = window.BA || {});
