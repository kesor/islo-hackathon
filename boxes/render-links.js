(function (BA) {
/* Link layer: link path drawing, route cache, connected-link updates and the
   link-drag preview path. Node target classes live in render-nodes.js. */

const { getSize, splinePath, nodeLabel } = BA;
const d3 = window.d3;

/* The model's default colour, also as the colour input writes it back. */
const isPlain = link => !link.color || /^#5{3}(5{3})?$/.test(link.color);

function endpointSig(node) {
  if (!node) return "?";
  const s = getSize(node);
  return `${node.type}:${node.x.toFixed(1)},${node.y.toFixed(1)},${s.w},${s.h}`;
}

function linkSig(link, byId) {
  const s = byId.get(link.source);
  const t = byId.get(link.target);
  return `${endpointSig(s)}|${endpointSig(t)}`;
}

function previewPathFor(source, size, worldPoint) {
  const hx = source.type === "gate" ? size.r : size.w / 2;
  const hy = source.type === "gate" ? size.r : size.h / 2;
  const dx = worldPoint.x - source.x;
  const dy = worldPoint.y - source.y;
  const tx = Math.abs(dx) > 1e-6 ? hx / Math.abs(dx) : Infinity;
  const ty = Math.abs(dy) > 1e-6 ? hy / Math.abs(dy) : Infinity;
  const t = Math.min(tx, ty, 1);
  const sx = source.x + dx * t;
  const sy = source.y + dy * t;
  return `M${sx.toFixed(2)},${sy.toFixed(2)} L${worldPoint.x.toFixed(2)},${worldPoint.y.toFixed(2)}`;
}

function linkAria(link, stateOrMap) {
  const byId = stateOrMap instanceof Map
    ? stateOrMap
    : new Map((stateOrMap && stateOrMap.nodes ? stateOrMap.nodes : []).map(n => [n.id, n]));
  const source = byId.get(link.source);
  const target = byId.get(link.target);
  return `Link ${nodeLabel(source, link.source)} to ${nodeLabel(target, link.target)}${link.loop ? ", closes a loop" : ""}`;
}

function createLinkLayer({ root }) {
  const linkGroup = root.append("g").attr("class", "links");
  const previewGroup = root.append("g").attr("class", "link-preview-layer");
  const previewPath = previewGroup.append("path")
    .attr("class", "link-preview")
    .attr("marker-end", "url(#arrow-preview)")
    .style("display", "none");
  const routeCache = new Map();

  function pathFor(link, state, obstacles, byId, force = false) {
    const sig = linkSig(link, byId);
    const cached = routeCache.get(link.id);
    if (!force && cached && cached.sig === sig) return cached.path;
    const s = byId.get(link.source);
    const t = byId.get(link.target);
    const path = splinePath(link, s, t, obstacles);
    routeCache.set(link.id, { sig, path });
    return path;
  }

  function invalidateRoutes() {
    routeCache.clear();
  }

  function draw({ state, links, nodes, ui, neighbourLinks }) {
    const byId = new Map(state.nodes.map(n => [n.id, n]));
    const linkData = linkGroup.selectAll("g.link-group").data(links, d => d.id);
    const linkEnter = linkData.enter().append("g").attr("class", "link-group");
    linkEnter.append("title");
    linkEnter.append("path").attr("class", "link-hit");
    linkEnter.append("path").attr("class", "link");
    const linkMerge = linkData.merge(linkEnter);
    linkMerge.attr("data-link-id", d => d.id)
      .attr("role", "img")
      .attr("aria-label", d => linkAria(d, byId))
      .classed("neighbour", d => neighbourLinks.has(d.id));
    linkMerge.select("title").text(d => linkAria(d, byId));
    linkMerge.select(".link")
      .classed("selected", d => d.id === ui.linkId)
      .classed("loop", d => !!d.loop)
      .classed("plain", isPlain)
      .attr("data-cov", d => (ui.walkCoverage && ui.walkCoverage.get(d.id)) || null);
    linkMerge.select(".link-hit")
      .attr("data-link-id", d => d.id)
      .attr("d", d => pathFor(d, state, nodes, byId));
    linkMerge.select(".link")
      .attr("d", d => pathFor(d, state, nodes, byId))
      .attr("stroke", d => d.color || "#555")
      .attr("marker-end", "url(#arrow)");
    linkData.exit().remove();
  }

  function updateConnectedLinks(nodeId, state, view, nodes) {
    const idSet = new Set(nodes.map(n => n.id));
    const shownNodes = state.nodes.filter(n => idSet.has(n.id) && view.visibleNodeIds.has(n.id));
    const byId = new Map(state.nodes.map(n => [n.id, n]));
    for (const l of state.links) {
      if (!view.visibleLinkIds.has(l.id)) continue;
      if (l.source !== nodeId && l.target !== nodeId) continue;
      const path = pathFor(l, state, shownNodes, byId, true);
      linkGroup.selectAll("g.link-group")
        .filter(d => d.id === l.id)
        .selectAll(".link, .link-hit")
        .attr("d", path);
    }
  }

  function showPreview(sourceNode, worldPoint) {
    if (!sourceNode || !worldPoint) { clearPreview(); return; }
    const size = getSize(sourceNode);
    previewPath
      .style("display", null)
      .attr("d", previewPathFor(sourceNode, size, worldPoint));
  }

  function clearPreview() {
    previewPath.style("display", "none").attr("d", null);
  }

  return {
    linkGroup,
    draw,
    pathFor,
    invalidateRoutes,
    updateConnectedLinks,
    showPreview,
    clearPreview,
    getRouteCache: () => routeCache
  };
}

Object.assign(BA, { createLinkLayer, linkPreviewPath: previewPathFor, linkAria });
})(window.BA = window.BA || {});
