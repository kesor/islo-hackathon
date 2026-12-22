(function (BA) {
/* Node layer: card/gate drawing, compact card HTML, tooltip/aria text and
   drag position updates. Geometry constants come from geometry.js. */

const { getSize, escapeHtml, KIND_LABELS, PAD_X, PAD_Y, HEADER_H, BADGE_GUTTER, BORDER, COMPACT_THRESHOLD } = BA;
const d3 = window.d3;

function nodeAria(d) {
  const kind = KIND_LABELS[d.kind] || d.kind || "Card";
  const title = d.header || (d.type === "gate" ? (d.text || "Gate") : "Card");
  const snippet = (d.text || "").replace(/\s+/g, " ").trim().slice(0, 80);
  const tag = d.predicted ? `${kind}, predicted` : kind;
  return snippet ? `${title} · ${tag} · ${snippet}` : `${title} · ${tag}`;
}

function nodeHtml(d, size, compact, extras = {}) {
  const isGate = d.type === "gate";
  if (isGate) {
    const cls = extras.ghost ? ` class="ghost-gate${extras.stale ? " stale" : ""}"` : "";
    const color = extras.ghost ? "var(--partner)" : "#78350f";
    const prefix = extras.ghost && extras.prefix ? `${escapeHtml(extras.prefix)} ` : "";
    return `<div xmlns="http://www.w3.org/1999/xhtml"${cls} style="width:${size.r * 2}px;height:${size.r * 2}px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;color:${color};text-align:center;line-height:1.1;">${prefix}${escapeHtml(d.text || "AND")}</div>`;
  }
  const fill = d.fill || "#ffffff";
  const border = d.border || d.headerFill || "#d1d5db";
  const ghost = !!extras.ghost;
  const stale = !!extras.stale;
  const deleted = !!extras.deleted;
  const ghostFill = ghost ? `color-mix(in srgb, ${fill} 45%, #ffffff)` : fill;
  const ghostHeaderFill = ghost ? `color-mix(in srgb, ${d.headerFill || "#64748b"} 45%, #ffffff)` : (d.headerFill || "#64748b");
  const ghostBorder = ghost ? (stale ? "var(--text-faint)" : "var(--partner)") : border;
  // Ghost dashes are an inset outline, so the text box keeps the width getSize measured.
  const borderStyle = ghost ? `${BORDER}px solid transparent;outline:2px dashed ${ghostBorder};outline-offset:-2px` : `${BORDER}px solid ${border}`;
  if (compact) {
    let title = d.header || (d.text || "").split("\n")[0].slice(0, 24) || "Card";
    if (extras.prefix) title = `${extras.prefix} ${title}`;
    const fs = Math.max(10, Math.min(64, size.h - 12, (size.w - 12) / Math.max(1, title.length) * 1.45));
    return `<div class="card-surface${ghost ? " ghost-card" : ""}${deleted ? " ghost-delete" : ""}${extras.diff ? " ghost-diff" : ""}" style="width:${size.w}px;height:${size.h}px;background:${ghostFill};border-radius:8px;overflow:hidden;border:${borderStyle};box-sizing:border-box;display:flex;align-items:center;justify-content:center;padding:4px;${deleted ? "opacity:.55;" : ""}"><span style="font-weight:700;font-size:${fs.toFixed(1)}px;line-height:1.05;color:${d.headerFill || "#1f2937"};text-align:center;word-break:break-word;">${escapeHtml(title)}</span></div>`;
  }
  // Every header reserves the same 44 px badge gutter so folding never moves
  // the title's truncation point.
  // A predicted card keeps its kind colours and says so in the header, left of the badge gutter.
  const headerText = d.predicted && !ghost
    ? `<span style="overflow:hidden;text-overflow:ellipsis;min-width:0;">${extras.headerHtml || escapeHtml(d.header || "")}</span><span class="predicted-tag" title="Predicted: expected if the tree holds, not yet seen (! clears it)">predicted</span>`
    : (extras.headerHtml || escapeHtml(d.header || ""));
  const headerPrefix = extras.prefix ? `${escapeHtml(extras.prefix)} ` : "";
  const headerHtml = d.header || extras.headerHtml
    ? `<div class="card-head" style="background:${ghostHeaderFill};color:#fff;padding:6px ${BADGE_GUTTER}px 6px ${PAD_X}px;font-weight:600;font-size:12px;height:${HEADER_H}px;display:flex;align-items:center;border-radius:7px 7px 0 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box;">${headerPrefix}${headerText}</div>`
    : "";
  const empty = !d.text && !extras.bodyHtml;
  const body = extras.bodyHtml || (empty && !d.header && !extras.headerHtml
    ? `<span style="color:#9ca3af;">New card</span>`
    : escapeHtml(d.text || ""));
  // Watch-mode findings read like a spellcheck squiggle under the wording.
  const watch = extras.watchIssues ? ` class="watch-text" title="${escapeHtml(extras.watchIssues.join("; "))}: press q to examine"` : "";
  const bodyHtml = `<div style="padding:${PAD_Y}px ${PAD_X}px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;line-height:1.4;color:#1f2937;"><span${watch}>${body}</span></div>`;
  // An open doubt is the one annotation worth seeing on the card face.
  const badge = extras.doubt
    ? `<div class="doubt-badge" title="${escapeHtml(extras.doubt)}" style="position:absolute;top:6px;right:6px;width:16px;height:16px;border-radius:999px;background:#fde68a;color:#92400e;font-weight:700;font-size:11px;display:flex;align-items:center;justify-content:center;">?</div>`
    : "";
  const deleteMark = deleted
    ? `<div style="position:absolute;left:6px;bottom:6px;font-weight:700;font-size:12px;color:var(--danger-text);">−</div>`
    : "";
  const bg = deleted
    ? `repeating-linear-gradient(45deg, transparent 0 6px, rgba(100,116,139,.22) 6px 8px),${fill}`
    : ghostFill;
  return `<div class="card-surface${ghost ? " ghost-card" : ""}${deleted ? " ghost-delete" : ""}${extras.diff ? " ghost-diff" : ""}" style="position:relative;width:${size.w}px;height:${size.h}px;background:${bg};border-radius:8px;overflow:hidden;border:${borderStyle};box-sizing:border-box;${deleted ? "opacity:.55;" : ""}">${headerHtml}${bodyHtml}${badge}${deleteMark}</div>`;
}

function isNodeSelected(ui, id) {
  if (!ui) return false;
  if (ui.nodeIds && typeof ui.nodeIds.has === "function") return ui.nodeIds.has(id);
  return ui.nodeId === id;
}

function createNodeLayer({ root, handlers = {} }) {
  const nodeGroup = root.append("g").attr("class", "nodes");
  const drawn = new Map(); // id -> size on screen; a proposed edit makes a card taller

  function draw({ state, nodes, ui, compact, focusNodeId, neighbourNodes, linkPreview, ghostEdits }) {
    const nodeData = nodeGroup.selectAll("g.node").data(nodes, d => d.id);
    const enter = nodeData.enter().append("g")
      .attr("class", "node")
      .attr("role", "img")
      .attr("data-node-id", d => d.id);
    enter.append("title");
    enter
      .on("pointerenter", (event, d) => {
        if (handlers.onNodeHover) handlers.onNodeHover(d.id);
      })
      .on("pointerleave", (event, d) => {
        if (handlers.onNodeHover) handlers.onNodeHover(null);
      });

    enter.append("rect").attr("class", "node-halo card-halo");
    enter.append("circle").attr("class", "node-halo gate-halo");
    enter.append("rect").attr("class", "node-bg card-bg");
    enter.append("circle").attr("class", "node-bg gate-bg");
    // Pointer events must pass through to the SVG node for drag and click; CSS cannot recover this on its own.
    enter.append("foreignObject").attr("class", "fo");

    const merged = nodeData.merge(enter);
    merged
      .attr("data-node-id", d => d.id)
      .attr("transform", d => `translate(${d.x},${d.y})`)
      .attr("aria-label", d => nodeAria(d))
      .classed("selected", d => isNodeSelected(ui, d.id))
      .classed("focus", d => d.id === focusNodeId)
      .classed("neighbour", d => neighbourNodes.has(d.id))
      .classed("link-target", d => !!(linkPreview && linkPreview.targetId === d.id && linkPreview.valid))
      .classed("link-invalid", d => !!(linkPreview && linkPreview.targetId === d.id && !linkPreview.valid));
    merged.select("title").text(d => nodeAria(d));

    const openRes = new Map();
    for (const r of state.reservations || []) {
      if (r.target && r.target.node != null && r.status === "open") {
        if (!openRes.has(r.target.node)) openRes.set(r.target.node, r);
      }
    }
    const CLR_LABELS = BA.CLR_LABELS || {};
    drawn.clear();
    merged.each(function (d) {
      const g = d3.select(this);
      let size = getSize(d);
      const isGate = d.type === "gate";
      const selected = isNodeSelected(ui, d.id);
      const ghostEdit = ghostEdits ? ghostEdits.get(d.id) : null;
      const extras = {};
      const res = openRes.get(d.id);
      if (res) extras.doubt = `Open reservation${res.category ? ` (${CLR_LABELS[res.category]})` : ""}: ${res.text}`;
      if (ghostEdit && ghostEdit.kind === "diffCard") {
        extras.diff = true;
        extras.ghost = true;
        const patch = ghostEdit.patch || {};
        if (patch.header != null && patch.header !== (d.header || "")) {
          extras.headerHtml = BA.formatDiffHtml(d.header || "", patch.header, escapeHtml);
        }
        if (patch.text != null && patch.text !== (d.text || "")) {
          extras.bodyHtml = BA.formatDiffHtml(d.text || "", patch.text, escapeHtml);
          // The diff shows old and new words, so the card grows to fit them at its own width.
          const both = BA.diffWords(d.text || "", patch.text).map(t => t.text).join("");
          size = getSize(Object.assign({}, d, { width: size.w, text: both }));
        }
        if (patch.kind && patch.kind !== d.kind) {
          extras.headerHtml = `${escapeHtml(KIND_LABELS[d.kind] || d.kind)} → ${escapeHtml(KIND_LABELS[patch.kind] || patch.kind)}`;
        }
      } else if (ghostEdit && ghostEdit.kind === "deleteCard") {
        extras.deleted = true;
        extras.prefix = "−";
      }
      if (ghostEdit && ghostEdit.stale) {
        extras.stale = true;
        extras.prefix = extras.prefix ? `↻ ${extras.prefix}` : "↻";
      }
      if (ui && ui.watchIssues && ui.watchIssues.has(d.id)) extras.watchIssues = ui.watchIssues.get(d.id);
      const sig = `${d.type}|${d.text}|${d.header || ""}|${d.fill}|${d.headerFill}|${d.border || ""}|${d.styleMode}|${selected}|${compact}|${size.w}x${size.h}|${JSON.stringify(extras)}`;
      drawn.set(d.id, size);
      const fo = g.select("foreignObject");
      fo.attr("x", -size.w / 2).attr("y", -size.h / 2).attr("width", size.w).attr("height", size.h);
      if (this._sig !== sig) {
        this._sig = sig;
        if (isGate) {
          g.select(".card-bg").style("display", "none");
          g.select(".card-halo").style("display", "none");
          const gateStroke = d.styleMode === "auto"
            ? "#b45309"
            : (d.border || d.headerFill || "#b45309");
          g.select(".gate-bg")
            .style("display", null)
            .attr("r", size.r)
            .attr("fill", d.fill || "#fef3c7")
            .attr("stroke", selected ? "#2563eb" : gateStroke)
            .attr("stroke-width", selected ? 2.5 : 1.5);
          g.select(".gate-halo")
            .style("display", selected ? null : "none")
            .attr("r", size.r + 5);
        } else {
          g.select(".gate-bg").style("display", "none");
          g.select(".gate-halo").style("display", "none");
          const ghost = !!(extras.diff || extras.deleted);
          g.select(".card-bg")
            .style("display", null)
            .attr("x", -size.w / 2)
            .attr("y", -size.h / 2)
            .attr("width", size.w)
            .attr("height", size.h)
            .attr("rx", 8)
            .attr("ry", 8)
            .attr("fill", ghost ? "transparent" : (d.fill || "#ffffff"))
            .attr("stroke", ghost ? "var(--partner)" : (selected ? "#2563eb" : (d.border || d.headerFill || "#d1d5db")))
            .attr("stroke-width", ghost ? 2 : (selected ? 2.5 : 1.5))
            .attr("stroke-dasharray", ghost ? "5 4" : null)
            .style("filter", ghost ? "none" : "drop-shadow(0 1px 2px rgba(0,0,0,.08))");
          g.select(".card-halo")
            .style("display", selected ? null : "none")
            .attr("x", -size.w / 2 - 5)
            .attr("y", -size.h / 2 - 5)
            .attr("width", size.w + 10)
            .attr("height", size.h + 10)
            .attr("rx", 12)
            .attr("ry", 12);
        }
        fo.html(nodeHtml(d, size, compact && !isGate, extras));
      }
    });

    nodeData.exit().remove();
  }

  function updatePositions(ids) {
    const idSet = ids instanceof Set ? ids : new Set(ids);
    nodeGroup.selectAll("g.node")
      .filter(d => idSet.has(d.id))
      .attr("transform", d => `translate(${d.x},${d.y})`);
  }

  function raise(id) {
    if (id == null) return;
    nodeGroup.selectAll("g.node").filter(d => d.id === id).raise();
  }

  function setLinkTarget(targetId, valid) {
    nodeGroup.selectAll("g.node")
      .classed("link-target", d => targetId != null && d.id === targetId && valid)
      .classed("link-invalid", d => targetId != null && d.id === targetId && !valid);
  }

  return { nodeGroup, draw, updatePositions, raise, setLinkTarget, drawnSize: (id) => drawn.get(id) };
}

function ghostCardHtml(node, size, compact, opts = {}) {
  return nodeHtml(node, size, compact, {
    ghost: true,
    stale: !!opts.stale,
    prefix: opts.prefix || "+"
  });
}
Object.assign(BA, { COMPACT_THRESHOLD, nodeAria, nodeHtml, ghostCardHtml, createNodeLayer });
})(window.BA = window.BA || {});
