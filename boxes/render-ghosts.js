(function (BA) {
/* Ghost layer: pending partner changes drawn as dashed teal outlines, diff
   cards, ghost arrows, badges and partner points. Sits behind real cards and
   never blocks pointer input. Needs D3. */

const { getSize, connectionPoint, splinePath, escapeHtml, nodeLabel, KIND_LABELS } = BA;
const d3 = window.d3;

function pseudoById(descriptors, state) {
  const map = new Map();
  for (const n of state.nodes) map.set(n.id, n);
  for (const d of descriptors) {
    if ((d.kind === "addCard" || d.kind === "addGate") && d.node) map.set(d.node.id, d.node);
    if ((d.kind === "addLink") && d.source) map.set(d.source.id, d.source);
    if ((d.kind === "addLink") && d.target) map.set(d.target.id, d.target);
    if (d.kind === "joinCauses") map.set(d.gate.id, d.gate);
  }
  return map;
}

function pathForGhost(state, byId, source, target, itemId) {
  if (!source || !target) return "";
  const link = { id: itemId, source: source.id, target: target.id };
  const obstacles = [...byId.values()];
  return splinePath(link, source, target, obstacles) || "";
}

function midpointOfPath(path, source, target) {
  if (source && target) return { x: (source.x + target.x) / 2, y: (source.y + target.y) / 2 };
  return { x: 0, y: 0 };
}

function targetPoint(state, target) {
  if (!target) return null;
  if (target.node != null) {
    const n = state.nodes.find(x => x.id === target.node);
    return n ? { x: n.x, y: n.y, node: n } : null;
  }
  if (target.link != null) {
    const l = state.links.find(x => x.id === target.link);
    if (!l) return null;
    const s = state.nodes.find(x => x.id === l.source);
    const t = state.nodes.find(x => x.id === l.target);
    if (!s || !t) return null;
    return { x: (s.x + t.x) / 2, y: (s.y + t.y) / 2, link: l, source: s, target: t };
  }
  return null;
}

function chip(svgGroup, x, y, label, cls, itemId) {
  const g = svgGroup.append("g")
    .attr("class", `ghost-chip ${cls || ""}`)
    .attr("data-item-id", itemId || null)
    .attr("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
  const w = Math.max(28, 10 + 7 * String(label).length);
  g.append("rect")
    .attr("x", -w / 2).attr("y", -11).attr("width", w).attr("height", 22).attr("rx", 6);
  g.append("text")
    .attr("text-anchor", "middle").attr("dominant-baseline", "central")
    .text(label);
  return g;
}

function createGhostLayer({ root }) {
  const group = root.append("g").attr("class", "ghosts");

  function draw({ state, view, ui, compact, descriptors, visibleIds, pointTargets }) {
    const marksOn = ui && ui.partnerMarks !== false;
    const shown = marksOn
      ? (descriptors || []).filter(d => visibleIds ? visibleIds.has(d.itemId) : true)
      : [];
    const focusItemId = ui ? ui.reviewItemId : null;
    const byId = pseudoById(descriptors || [], state);
    const data = shown.filter(d => ["addCard", "addGate", "addLink", "deleteLink", "reverseLink", "editLink", "refChip", "reservationBadge", "answerReservation", "moveNode", "joinCauses"].includes(d.kind));

    const sel = group.selectAll("g.ghost-item").data(data, d => d.itemId);
    sel.exit().remove();
    const enter = sel.enter().append("g").attr("class", "ghost-item");
    const merged = sel.merge(enter);
    merged
      .attr("data-item-id", d => d.itemId)
      .attr("class", d => `ghost-item ghost-${d.kind}${d.stale ? " stale" : ""}${d.focused || d.itemId === focusItemId ? " focused" : ""}`)
      .each(function (d) {
        const g = d3.select(this);
        g.selectAll("*").remove();
        if (d.kind === "addCard") {
          const node = d.node;
          const size = getSize(node);
          g.attr("transform", `translate(${node.x},${node.y})`);
          g.append("foreignObject")
            .attr("x", -size.w / 2).attr("y", -size.h / 2)
            .attr("width", size.w).attr("height", size.h)
            .html(BA.ghostCardHtml(node, size, compact, { stale: d.stale, prefix: d.stale ? "↻ +" : "+" }));
        } else if (d.kind === "addGate") {
          const node = d.node;
          const size = getSize(node);
          g.attr("transform", `translate(${node.x},${node.y})`);
          g.append("circle")
            .attr("r", size.r)
            .attr("class", `ghost-gate-circle${d.stale ? " stale" : ""}`);
          g.append("text")
            .attr("text-anchor", "middle").attr("dominant-baseline", "central")
            .attr("class", "ghost-gate-text")
            .text(`+ ${node.text || "AND"}`);
        } else if (d.kind === "joinCauses") {
          // The causes' arrows would run into the gate and the gate into the card;
          // the real arrows stay drawn until you accept.
          const gate = d.gate;
          g.attr("transform", null);
          const marker = d.stale ? "url(#arrow-ghost-stale)" : "url(#arrow-ghost)";
          for (const [from, to] of d.causes.map(c => [c, gate]).concat([[gate, d.target]])) {
            g.append("path")
              .attr("class", `ghost-link${d.stale ? " stale" : ""}`)
              .attr("d", pathForGhost(state, byId, from, to, `${d.itemId}:${from.id}`))
              .attr("marker-end", marker);
          }
          const cg = g.append("g").attr("transform", `translate(${gate.x},${gate.y})`);
          const size = getSize(gate);
          if (gate.type === "gate") {
            cg.append("circle").attr("r", size.r).attr("class", `ghost-gate-circle${d.stale ? " stale" : ""}`);
            cg.append("text")
              .attr("text-anchor", "middle").attr("dominant-baseline", "central")
              .attr("class", "ghost-gate-text")
              .text(`${d.stale ? "↻ " : ""}+ ${gate.text}`);
          } else {
            cg.append("foreignObject")
              .attr("x", -size.w / 2).attr("y", -size.h / 2).attr("width", size.w).attr("height", size.h)
              .html(BA.ghostCardHtml(gate, size, compact, { stale: d.stale, prefix: d.stale ? "↻ +" : "+" }));
          }
        } else if (d.kind === "addLink") {
          const source = d.source, target = d.target;
          const path = pathForGhost(state, byId, source, target, d.itemId);
          g.attr("transform", null);
          const pathEl = g.append("path")
            .attr("class", `ghost-link${d.stale ? " stale" : ""}`)
            .attr("d", path)
            .attr("marker-end", d.stale ? "url(#arrow-ghost-stale)" : "url(#arrow-ghost)");
          const mid = midpointOfPath(path, source, target);
          if (!compact) {
            if (d.claim && (d.claim.ifText || d.claim.because)) {
              const text = `if ${d.claim.ifText || "…"} then ${d.claim.because || "…"}`;
              g.append("text")
                .attr("class", "ghost-caption")
                .attr("text-anchor", "middle")
                .attr("x", mid.x).attr("y", mid.y + 26)
                .text(text.slice(0, 60));
            }
          }
          pathEl.attr("d", path);
        } else if (d.kind === "deleteLink" || d.kind === "reverseLink" || d.kind === "editLink") {
          const l = d.link;
          const source = byId.get(l.source), target = byId.get(l.target);
          const path = pathForGhost(state, byId, source, target, `real-${l.id}`);
          g.attr("transform", null);
          g.append("path")
            .attr("class", `ghost-link ghost-overlay${d.kind === "deleteLink" ? " delete" : ""}${d.stale ? " stale" : ""}`)
            .attr("d", path);
          const mid = midpointOfPath(path, source, target);
          const glyph = d.kind === "deleteLink" ? "−" : d.kind === "reverseLink" ? "⇄" : "~";
          chip(g, mid.x, mid.y, glyph, d.kind === "deleteLink" ? "delete" : "swap", d.itemId);
          if (d.kind === "editLink" && d.patch && d.patch.claim && !compact) {
            const claim = d.patch.claim;
            g.append("text")
              .attr("class", "ghost-caption")
              .attr("text-anchor", "middle")
              .attr("x", mid.x).attr("y", mid.y + 28)
              .text(`if ${claim.ifText || "…"} then ${claim.because || "…"}`.slice(0, 70));
          }
        } else if (d.kind === "refChip" || d.kind === "reservationBadge" || d.kind === "answerReservation") {
          const pt = targetPoint(state, d.target || (d.reservation && d.reservation.target));
          // At overview zoom a chip is too small to read; the review list still has it.
          if (!pt || compact) return;
          g.attr("transform", `translate(${pt.x},${pt.y})`);
          // Ghosts sit behind real cards, so a card's chips go just outside its edge.
          if (d.kind === "refChip") {
            chip(g, pt.node ? getSize(pt.node).w / 2 - 34 : 0, pt.node ? getSize(pt.node).h / 2 + 13 : -18, "+ source", "ref", d.itemId);
          } else {
            // Above the corner where the card's own ? badge sits.
            const label = d.kind === "answerReservation" ? "✓?" : "+?";
            chip(g, pt.node ? getSize(pt.node).w / 2 - 14 : 0, pt.node ? -getSize(pt.node).h / 2 - 13 : -20, label, "clr-badge", d.itemId);
          }
        } else if (d.kind === "moveNode") {
          const node = d.node;
          const size = getSize(node);
          g.attr("transform", `translate(${d.x},${d.y})`);
          g.append("rect")
            .attr("class", `ghost-outline${d.stale ? " stale" : ""}`)
            .attr("x", -size.w / 2).attr("y", -size.h / 2)
            .attr("width", size.w).attr("height", size.h)
            .attr("rx", 8);
        }
      });

    // Partner point glow, drawn behind real cards in the ghost layer.
    const points = marksOn && Array.isArray(pointTargets) ? pointTargets : [];
    const pointData = points.map((p, i) => ({ ...p, _key: `pt-${i}` }));
    const psel = group.selectAll("g.point-glow-item").data(pointData, d => d._key);
    psel.exit().remove();
    const penter = psel.enter().append("g").attr("class", "point-glow-item");
    const pmerged = psel.merge(penter);
    pmerged.each(function (p) {
      const g = d3.select(this);
      g.selectAll("*").remove();
      g.attr("transform", null);
      if (p.type === "node") {
        const n = state.nodes.find(x => x.id === p.id);
        if (!n) return;
        const size = getSize(n);
        g.attr("transform", `translate(${n.x},${n.y})`);
        g.append("rect")
          .attr("class", "partner-point")
          .attr("x", -size.w / 2 - 7).attr("y", -size.h / 2 - 7)
          .attr("width", size.w + 14).attr("height", size.h + 14)
          .attr("rx", 13);
      } else if (p.type === "link") {
        const l = state.links.find(x => x.id === p.id);
        if (!l) return;
        const s = byId.get(l.source), t = byId.get(l.target);
        const path = pathForGhost(state, byId, s, t, `point-${l.id}`);
        g.append("path")
          .attr("class", "partner-point-link")
          .attr("d", path);
      }
    });
  }

  return { ghostGroup: group, draw };
}

Object.assign(BA, { createGhostLayer });
})(window.BA = window.BA || {});
