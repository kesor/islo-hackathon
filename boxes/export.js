(function (BA) {
/* Export the working state and a human-readable changes report.
   Does not modify index.html. */

function download(filename, content, type = "application/json") {
  const blob = new Blob([content], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function dateStamp(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function exportFilenames(date = new Date()) {
  const stamp = dateStamp(date);
  return {
    json: `diagram-${stamp}.json`,
    changes: `boxes-changes-${stamp}.md`
  };
}

function nodeLabel(node, id) {
  return BA.nodeLabel(node, id);
}

function linkKeyOf(link, byId) {
  const s = byId.get(link.source);
  const t = byId.get(link.target);
  return `${nodeLabel(s, link.source)} → ${nodeLabel(t, link.target)}`;
}

function origKindOf(n) {
  if (n.origStyle && n.origStyle.kind) return n.origStyle.kind;
  const orig = BA.nodeOriginal(n);
  if (orig && orig.kind) return orig.kind;
  return BA.inferKind({
    type: n.type === "gate" ? "gate" : "card",
    source: n.source,
    header: orig ? orig.header : (n.header || (n.source && n.source.id))
  });
}

function styleDiffers(n) {
  const o = n.origStyle;
  if (!o) return false;
  return (n.fill || null) !== (o.fill || null) ||
    (n.headerFill || null) !== (o.headerFill || null) ||
    (n.border || null) !== (o.border || null) ||
    n.styleMode !== o.styleMode;
}

const proposalOf = (obj, state) => (state.proposals || []).find(p => p.id === obj.acceptedFrom) || null;

/* A card accepted from a CRT import is the CRT's own card, not an edit. */
function acceptedFromPartner(obj, state) {
  const proposal = obj.acceptedFrom ? proposalOf(obj, state) : null;
  return !!obj.acceptedFrom && !(proposal && proposal.by === "import");
}

function attributionOf(obj, kind, state) {
  if (obj && obj.acceptedFrom) {
    const proposal = proposalOf(obj, state);
    const who = proposal && proposal.by === "import" ? "imported from the CRT" : "proposed by partner";
    return obj.proposedEdited
      ? `${who} (${obj.acceptedFrom}), edited before accepting`
      : `${who} (${obj.acceptedFrom}), accepted`;
  }
  return kind === "edit" ? "edited by you" : "added by you";
}

function reservationLines(state, target) {
  const list = (state.reservations || []).filter(r => r.target &&
    ((target.node != null && r.target.node === target.node) ||
     (target.link != null && r.target.link === target.link)));
  return list.map(r => {
    const glyph = BA.CLR_GLYPHS && BA.CLR_GLYPHS[r.category] ? BA.CLR_GLYPHS[r.category] : "◇";
    const label = BA.CLR_LABELS && BA.CLR_LABELS[r.category] ? BA.CLR_LABELS[r.category] : "Reservation";
    const status = r.status !== "open" ? ` [${r.status}${r.answer ? `: ${r.answer}` : ""}]` : "";
    const settle = r.settle ? ` (settle: ${r.settle})` : "";
    return `${glyph} ${label}: ${r.text}${settle}${status} — ${r.by === "partner" ? "partner" : "you"}`;
  });
}

function referenceLines(refs) {
  return (refs || []).map(r => {
    const head = [r.source, r.locator].filter(Boolean).join(", ") || "reference";
    const url = r.url ? ` <${r.url}>` : "";
    const grade = [r.grade, r.verified ? "verified" : "unverified"].filter(Boolean).join(", ");
    return `${head}${url}: "${r.quote}"${grade ? ` (${grade})` : ""}`;
  });
}

function threadLines(state, target) {
  const thread = (state.threads || []).find(t => t.anchor &&
    ((target.node != null && t.anchor.node === target.node) ||
     (target.link != null && t.anchor.link === target.link)));
  if (!thread) return [];
  return thread.messages.map(m => `${m.by === "partner" ? "Partner" : "You"}: ${m.text}`);
}

function buildChangesReport(state, viewState = null) {
  const byId = new Map(state.nodes.map(n => [n.id, n]));
  const edited = [];
  const fresh = [];
  for (const n of state.nodes) {
    if (n.source) {
      const orig = BA.nodeOriginal(n);
      const origText = orig ? orig.text : "";
      const origHeader = orig ? orig.header : (n.source.id || "");
      const changed = n.text !== origText || (n.header || "") !== (origHeader || "") ||
        n.kind !== origKindOf(n) || styleDiffers(n) || acceptedFromPartner(n, state) || !!n.proposedEdited;
      if (changed) edited.push(n);
    } else {
      fresh.push(n);
    }
  }
  const addedLinks = state.links.filter(l => !l.crtKey);
  const openReservations = (state.reservations || []).filter(r => r.status === "open");
  const lines = [];
  lines.push("# Boxes and arrows — changes");
  lines.push("");
  lines.push(`- Cards: ${state.nodes.length} (${edited.length} edited, ${fresh.length} new, ${state.deleted.nodes.length} deleted)`);
  lines.push(`- Links: ${state.links.length} (${addedLinks.length} added, ${state.deleted.links.length} removed)`);
  lines.push(`- Open reservations: ${openReservations.length}`);
  if (viewState && typeof BA.computeView === "function") {
    const view = BA.computeView(state, viewState);
    if (view.visibleCount < view.totalNodes) {
      lines.push(`- Visible: ${view.visibleCount}/${view.totalNodes} (view only)`);
    }
  }
  lines.push("");

  if (edited.length) {
    lines.push("## Edited cards");
    lines.push("");
    for (const n of edited) {
      const orig = BA.nodeOriginal(n);
      const title = n.header || (n.source && n.source.id) || `#${n.id}`;
      const renamed = orig && n.header !== orig.header ? ` (was ${orig.header})` : "";
      const sourceId = n.source && n.source.id ? n.source.id : null;
      lines.push(`### ${title}${renamed}${sourceId ? ` [${sourceId}]` : ""}`);
      lines.push("");
      lines.push(`Attribution: ${attributionOf(n, "edit", state)}`);
      if (orig && n.text !== orig.text) {
        lines.push("");
        lines.push("Original:");
        lines.push("");
        lines.push(orig.text || "(empty)");
      } else if (orig) {
        lines.push("");
        lines.push("Text (unchanged): " + (n.text || "(empty)"));
      } else {
        lines.push("");
        lines.push(n.text || "(empty)");
      }
      if (!orig || n.text !== orig.text) {
        lines.push("");
        lines.push("New:");
        lines.push("");
        lines.push(n.text || "(empty)");
      }
      const wasKind = origKindOf(n);
      if (n.kind !== wasKind) {
        lines.push("");
        lines.push(`Kind: ${n.kind} (was ${wasKind})`);
      }
      if (styleDiffers(n)) {
        lines.push("");
        lines.push(`Style: ${n.styleMode} colours (fill ${n.fill || "none"}, header ${n.headerFill || "none"}, border ${n.border || "none"})`);
      }
      const res = reservationLines(state, { node: n.id });
      if (res.length) {
        lines.push("");
        lines.push("Reservations:");
        for (const r of res) lines.push(`- ${r}`);
      }
      const refs = referenceLines(n.references);
      if (refs.length) {
        lines.push("");
        lines.push("Evidence:");
        for (const r of refs) lines.push(`- ${r}`);
      }
      if (n.falseIf) {
        lines.push("");
        lines.push(`False if: ${n.falseIf}`);
      }
      const thread = threadLines(state, { node: n.id });
      if (thread.length) {
        lines.push("");
        lines.push("Thread:");
        for (const m of thread) lines.push(`- ${m}`);
      }
      lines.push("");
    }
  }

  if (fresh.length) {
    lines.push("## New cards");
    lines.push("");
    for (const n of fresh) {
      const title = n.header ? `${n.header}: ` : "";
      lines.push(`- ${title}${n.text || "(empty)"}`);
      lines.push(`  - Attribution: ${attributionOf(n, "add", state)}`);
      lines.push(`  - Kind: ${n.kind}${n.styleMode === "manual" ? " (manual colours)" : " (auto colour)"}`);
      const res = reservationLines(state, { node: n.id });
      for (const r of res) lines.push(`  - Reservation: ${r}`);
      const refs = referenceLines(n.references);
      for (const r of refs) lines.push(`  - Evidence: ${r}`);
      if (n.falseIf) lines.push(`  - False if: ${n.falseIf}`);
      const thread = threadLines(state, { node: n.id });
      for (const m of thread) lines.push(`  - Message: ${m}`);
    }
    lines.push("");
  }

  if (state.deleted.nodes.length) {
    lines.push("## Deleted cards");
    lines.push("");
    for (const d of state.deleted.nodes) {
      lines.push(`- ${d.sourceId || d.crtId || d.header || d.id}: ${d.header && d.header !== (d.sourceId || d.crtId) ? d.header + " — " : ""}${d.text || "(empty)"}`);
    }
    lines.push("");
  }

  if (addedLinks.length) {
    lines.push("## Added links");
    lines.push("");
    for (const l of addedLinks) {
      const attribution = attributionOf(l, "add", state);
      const claim = l.claim && (l.claim.ifText || l.claim.because)
        ? ` — if ${l.claim.ifText || "?"} then ${l.claim.because || "?"}`
        : "";
      lines.push(`- ${linkKeyOf(l, byId)}${claim} · ${attribution}`);
    }
    lines.push("");
  }

  if (state.deleted.links.length) {
    lines.push("## Removed links");
    lines.push("");
    for (const l of state.deleted.links) {
      lines.push(`- ${l.crtKey || (l.fromLabel && l.toLabel ? `${l.fromLabel} → ${l.toLabel}` : "link")}`);
    }
    lines.push("");
  }

  // The walk's verdicts: readings by state, then each doubt with its question.
  if (typeof BA.walkSteps === "function") {
    const steps = BA.walkSteps(state, null);
    const cov = BA.coverage(state, steps);
    const failed = steps.filter(s => BA.stepState(state, s).status === "failed");
    if (cov.read || cov.counts.stale) {
      lines.push("## Review");
      lines.push("");
      lines.push(`- Readings: ${cov.total} (${cov.counts.held} held, ${cov.counts.failed} doubted, ${cov.counts.stale} changed since judged, ${cov.counts.written} written answers to confirm, ${cov.counts.unread} unread)`);
      for (const s of failed) {
        const check = state.checks.find(k => k.result === "fails" && s.tests.includes(k.test) &&
          (s.target.link != null ? k.target.link === s.target.link : k.target.node === s.target.node));
        lines.push(`- **${nodeLabel(byId.get(s.effect), s.effect)}** ${BA.question(state, s, check.test)} No: ${check.answer} (${check.by})`);
      }
      lines.push("");
    }
  }

  if (openReservations.length) {
    lines.push("## Open reservations");
    lines.push("");
    for (const r of openReservations) {
      const label = r.target && r.target.node != null
        ? nodeLabel(byId.get(r.target.node), r.target.node)
        : (r.target && r.target.link != null ? `link ${r.target.link}` : "?");
      const glyph = BA.CLR_GLYPHS && BA.CLR_GLYPHS[r.category] ? BA.CLR_GLYPHS[r.category] : "◇";
      const cat = BA.CLR_LABELS && BA.CLR_LABELS[r.category] ? BA.CLR_LABELS[r.category] : "Reservation";
      lines.push(`- **${label}** ${glyph} ${cat}: ${r.text}${r.settle ? ` — settle: ${r.settle}` : ""} (${r.by === "partner" ? "partner" : "you"})`);
    }
    lines.push("");
  }

  return lines.join("\n");
}
Object.assign(BA, { download, buildChangesReport, dateStamp, exportFilenames });
})(window.BA = window.BA || {});
