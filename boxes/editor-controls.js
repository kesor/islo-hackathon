(function (BA) {
/* Small panel control factories: kind selector/swatches, colour controls and
   field editing with one focus-session undo rule. */

const { getSize, pushNeighbors, resolveKind, applyKindStyle, colorsMatchKind,
  KIND_LABELS, KIND_STYLE, CARD_KINDS, el, kindOptionsHtml } = BA;

const PALETTE = [
  { name: "Red",     header: "#dc2626", fill: "#fef2f2", border: "#f87171" },
  { name: "Orange",  header: "#ea580c", fill: "#fff7ed", border: "#fb923c" },
  { name: "Amber",   header: "#d97706", fill: "#fffbeb", border: "#fbbf24" },
  { name: "Yellow",  header: "#ca8a04", fill: "#fefce8", border: "#facc15" },
  { name: "Lime",    header: "#65a30d", fill: "#f7fee7", border: "#a3e635" },
  { name: "Green",   header: "#16a34a", fill: "#f0fdf4", border: "#4ade80" },
  { name: "Emerald", header: "#059669", fill: "#ecfdf5", border: "#34d399" },
  { name: "Teal",    header: "#0d9488", fill: "#f0fdfa", border: "#2dd4bf" },
  { name: "Cyan",    header: "#0891b2", fill: "#ecfeff", border: "#22d3ee" },
  { name: "Sky",     header: "#0284c7", fill: "#f0f9ff", border: "#38bdf8" },
  { name: "Blue",    header: "#2563eb", fill: "#eff6ff", border: "#60a5fa" },
  { name: "Indigo",  header: "#4f46e5", fill: "#eef2ff", border: "#818cf8" },
  { name: "Violet",  header: "#7c3aed", fill: "#f5f3ff", border: "#a78bfa" },
  { name: "Purple",  header: "#9333ea", fill: "#faf5ff", border: "#c084fc" },
  { name: "Fuchsia", header: "#c026d3", fill: "#fdf4ff", border: "#e879f9" },
  { name: "Pink",    header: "#db2777", fill: "#fdf2f8", border: "#f472b6" },
  { name: "Rose",    header: "#e11d48", fill: "#fff1f2", border: "#fb7185" },
  { name: "Slate",   header: "#475569", fill: "#f8fafc", border: "#94a3b8" },
  { name: "Gray",    header: "#4b5563", fill: "#f9fafb", border: "#9ca3af" },
  { name: "Zinc",    header: "#52525b", fill: "#fafafa", border: "#a1a1aa" }
];

/* A swatch is a small card picture: body colour, border and header strip.
   It is a real button, so Tab reaches the row and Enter or Space picks. */
function makeSwatch(className, title, { fill, border, header }, onClick) {
  const sw = document.createElement("button");
  sw.type = "button";
  sw.className = className;
  sw.title = title;
  sw.setAttribute("aria-label", title);
  sw.style.background = fill;
  sw.style.borderColor = border;
  sw.innerHTML = `<span class="hdr" style="background:${header}"></span>`;
  sw.addEventListener("click", onClick);
  return sw;
}

/* One tab stop per swatch row: the active swatch (or the first) takes Tab,
   arrows and h/l or j/k move inside the row. */
function syncSwatchRow(row, isActive) {
  const swatches = [...row.children];
  let stop = null;
  for (const sw of swatches) {
    const active = isActive(sw);
    sw.classList.toggle("active", active);
    sw.setAttribute("aria-pressed", active ? "true" : "false");
    if (active && !stop) stop = sw;
  }
  swatches.forEach(sw => { sw.tabIndex = sw === (stop || swatches[0]) ? 0 : -1; });
}

function createKindControls({ store: st, getNode, onChanged = () => {}, onChange = () => {} }) {
  const propKind = el("prop-kind");
  const kindSwatches = el("kind-swatches");
  propKind.innerHTML = kindOptionsHtml(CARD_KINDS, { allLabel: "Auto" });
  const autoOption = propKind.options[0];
  function setKind(choice, { kindColours = false } = {}) {
    const n = getNode();
    if (!n || n.type === "gate") return;
    st.commitDocument(() => {
      n.kindChoice = choice;
      n.kind = resolveKind(n);
      if (kindColours) n.styleMode = "auto";
      if (n.styleMode === "auto") applyKindStyle(n, n.kind);
      st.markTouched(n);
    });
    sync(n); onChange(); onChanged();
  }
  for (const kind of CARD_KINDS) {
    const style = KIND_STYLE[kind];
    kindSwatches.appendChild(makeSwatch("kind-swatch", `${KIND_LABELS[kind]}, with its colours`,
      { fill: style.fill, border: style.border, header: style.headerFill },
      () => setKind(kind, { kindColours: true })));
    kindSwatches.lastChild.dataset.kind = kind;
  }
  BA.arrowNav(kindSwatches);
  propKind.addEventListener("change", () => setKind(propKind.value || null));
  function sync(n = getNode()) {
    if (!n || n.type === "gate") return;
    propKind.value = n.kindChoice || "";
    autoOption.textContent = `Auto: ${KIND_LABELS[BA.inferKind(n)]}`;
    syncSwatchRow(kindSwatches, sw => n.kind === sw.dataset.kind);
    for (const sw of kindSwatches.children) sw.classList.toggle("auto", sw.classList.contains("active") && n.styleMode === "auto");
  }
  return { sync };
}

function buildPalette(getNode, updateNode, onPicked) {
  const paletteEl = el("palette");
  paletteEl.innerHTML = "";
  for (const p of PALETTE) {
    paletteEl.appendChild(makeSwatch("swatch", p.name, p, () => {
      const n = getNode();
      if (!n) return;
      updateNode(node => {
        node.fill = p.fill;
        node.headerFill = p.header;
        node.border = p.border;
        node.styleMode = "manual";
      });
      onPicked(n);
    }));
  }
  BA.arrowNav(paletteEl);
  return paletteEl;
}

function createColorControls({ store: st, getNode, updateNode, consumeUndo,
  onChanged = () => {}, onChange = () => {}, onResync = () => {} }) {
  const propFill = el("prop-fill");
  const propHeaderFill = el("prop-header-fill");
  const propLinkColor = el("prop-link-color");
  const useKindBtn = el("btn-use-kind-color");
  const customState = el("custom-colours-state");
  const paletteUpdate = (mutator) => updateNode(mutator, { undo: true });
  const paletteEl = buildPalette(getNode, paletteUpdate, () => {
    sync(getNode());
    onChange();
    onChanged();
  });
  function sync(n = getNode()) {
    if (!n) return;
    const isGate = n.type === "gate";
    if (document.activeElement !== propFill) propFill.value = n.fill || (isGate ? "#fef3c7" : "#ffffff");
    if (document.activeElement !== propHeaderFill) propHeaderFill.value = n.headerFill || "#64748b";
    syncSwatchRow(paletteEl, sw => {
      const p = PALETTE.find(x => x.name === sw.title);
      return p.fill === n.fill && p.header === n.headerFill;
    });
    showCustom(!colorsMatchKind(n));
  }
  /* "Custom colours · in use" tells the user why the card is off its kind
     colour while the section is closed; "Use kind colour" undoes it. */
  function showCustom(on) {
    const n = getNode();
    customState.textContent = on ? " · in use" : "";
    useKindBtn.hidden = !on || !n || n.type === "gate";
  }
  propFill.addEventListener("input", () => {
    updateNode(n => { n.fill = propFill.value; n.styleMode = "manual"; });
    showCustom(true);
    onChange();
  });
  propHeaderFill.addEventListener("input", () => {
    updateNode(n => { n.headerFill = propHeaderFill.value; n.styleMode = "manual"; });
    showCustom(true);
    onChange();
  });
  useKindBtn.addEventListener("click", () => {
    const n = getNode();
    if (!n) return;
    st.commitDocument(() => {
      n.kind = resolveKind(n);
      n.styleMode = "auto";
      applyKindStyle(n, n.kind);
      st.markTouched(n);
    });
    onResync();
    onChanged();
  });
  propLinkColor.addEventListener("input", () => {
    const l = BA.store.getLink(parseInt(propLinkColor.dataset.linkId || "-1", 10));
    if (!l) return;
    st.commitDocument(() => { l.color = propLinkColor.value; }, { undo: consumeUndo() });
    onChanged();
  });
  return { sync, setLink(l) { propLinkColor.dataset.linkId = l ? String(l.id) : ""; if (l) propLinkColor.value = l.color || "#555555"; } };
}

function createFieldEditor({ store: st, getNode, onChanged }) {
  let sessionPushed = false;
  function beginSession() { sessionPushed = false; }
  function consumeUndo() {
    const undo = !sessionPushed;
    sessionPushed = true;
    return undo;
  }
  const fields = [
    { el: el("prop-header"), field: "header", resize: true, after: true },
    { el: el("prop-text"), field: "text", resize: true },
    { el: el("prop-width"), field: "width", resize: true }
  ];
  let afterField = () => {};
  function setAfter(fn) { afterField = fn; }
  function commitValue(field, value, n) {
    if (field === "header") { n.header = value || null; n.kind = resolveKind(n); if (n.styleMode === "auto") applyKindStyle(n, n.kind); }
    else if (field === "text") n.text = value;
    else if (field === "width") { if (value === "") n.width = null; else { const v = Number(value); n.width = Number.isFinite(v) && v > 0 ? v : null; } }
    else n[field] = value;
  }
  function updateSelectedNode(mutator, { markTouched = true, checkResize = false, undo = undefined } = {}) {
    const n = getNode();
    if (!n) return;
    const shouldUndo = undo === undefined ? consumeUndo() : undo;
    st.commitDocument(() => {
      const before = checkResize ? getSize(n) : null;
      mutator(n);
      if (checkResize) {
        const after = getSize(n);
        if (before.w !== after.w || before.h !== after.h) pushNeighbors(st.state.nodes, n);
      }
      if (markTouched) st.markTouched(n);
    }, { undo: shouldUndo });
    onChanged();
  }
  for (const spec of fields) {
    spec.el.addEventListener("focus", beginSession);
    spec.el.addEventListener("input", () => {
      updateSelectedNode(n => commitValue(spec.field, spec.el.value, n), { checkResize: !!spec.resize });
      if (spec.after) afterField();
    });
  }
  // Arrow keys in an empty (auto) width step from the card's drawn width, not from
  // the field's minimum of 80.
  el("prop-width").addEventListener("keydown", (event) => {
    const n = getNode();
    if ((event.key === "ArrowUp" || event.key === "ArrowDown") && n && event.target.value === "") event.target.value = String(Math.round(getSize(n).w / 10) * 10);
  });
  el("prop-fill").addEventListener("focus", beginSession);
  el("prop-header-fill").addEventListener("focus", beginSession);
  el("prop-link-color").addEventListener("focus", beginSession);
  return { updateSelectedNode, consumeUndo, setAfter, resetSession: beginSession };
}

Object.assign(BA, { createKindControls, createColorControls, createFieldEditor });
})(window.BA = window.BA || {});
