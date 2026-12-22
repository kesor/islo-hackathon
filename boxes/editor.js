(function (BA) {
const { store, escapeHtml, getSize, pushNeighbors, nodeLabel, nodeOriginal, resolveKind, applyKindStyle,
  colorsMatchKind, GATE_KINDS, CLR_LABELS, CLR_GLYPHS, el } = BA;
/* Right-hand inspector. One panel mode at a time, no modal graph modes. */
const NODE_FIELD_IDS = ["field-header", "field-width", "field-kind-row", "field-text",
  "field-palette", "field-header-fill"];
function refBlock(label, value) {
  const text = Array.isArray(value) ? value.join(", ") : String(value);
  if (!text.trim()) return "";
  return `<div class="ref-field"><div class="ref-label">${escapeHtml(label)}</div><div class="ref-value">${escapeHtml(text)}</div></div>`; }
function renderReference(container, parts) {
  const html = parts.filter(Boolean).join("");
  container.innerHTML = html; show(container, !!html); return !!html; }
function show(target, on) { if (target) target.style.display = on ? "" : "none"; }
function on(target, type, fn, capture) { if (target) target.addEventListener(type, fn, capture); }
function currentNode(ctx) { const ui = ctx.state.ui;
  return ui == null || ui.nodeId == null ? null : store.getNode(ui.nodeId); }
function currentLink(ctx) { const ui = ctx.state.ui;
  return ui == null || ui.linkId == null ? null : store.getLink(ui.linkId); }
function changed(ctx) { ctx.opts.requestRender(); if (ctx.opts.onChanged) ctx.opts.onChanged(); }
/* A panel action mirrors its card tool: same label, state and reason. */
function syncAction(btn, label, tool) {
  btn.querySelector(".btn-label").textContent = label;
  btn.disabled = !!tool.disabled;
  btn.classList.toggle("active", !!tool.active);
  btn.setAttribute("aria-pressed", tool.active ? "true" : "false");
  btn.title = tool.title;
}
function syncPanelActions(ctx, n) {
  const tools = BA.toolModel(n, store.state, store.getViewModel()).tools;
  const fold = tools.find(t => t.action === "fold");
  const iso = tools.find(t => t.action === "isolate");
  if (fold) syncAction(ctx.els.fold, `${fold.active ? "Expand" : "Fold"} branch${fold.count ? ` (${fold.count})` : ""}`, fold);
  if (iso) syncAction(ctx.els.isolate, iso.active ? "Leave isolated branch" : "Isolate branch", iso);
}
function updateHeaderDup(ctx, n) {
  const dup = ctx.els.headerDup;
  if (!n || n.type === "gate") { dup.hidden = true; return; }
  const raw = (n.header || "").trim().toLowerCase();
  const others = raw ? store.state.nodes.filter(o => o.id !== n.id && (o.header || "").trim().toLowerCase() === raw) : [];
  if (!others.length) { dup.hidden = true; dup.innerHTML = ""; return; }
  dup.hidden = false;
  dup.innerHTML = `Header ${escapeHtml(n.header)} is also used by: ` +
    others.map(o => `<button type="button" class="goto-dup" data-id="${o.id}">Go to ${escapeHtml(nodeLabel(o))}</button>`).join(" ");
  dup.querySelectorAll(".goto-dup").forEach(btn => on(btn, "click", () => {
    if (ctx.opts.onGotoNode) ctx.opts.onGotoNode(Number(btn.dataset.id));
  }));
}
function showPanelMode(ctx, mode) {
  const e = ctx.els;
  e.panel.classList.toggle("visible", mode !== "none");
  show(e.nodeProps, mode === "node" || mode === "gate");
  show(e.linkProps, mode === "link");
  show(e.multiProps, mode === "multi");
  show(e.nodeActions, mode === "node" || mode === "gate");
  show(e.linkActions, mode === "link");
  show(e.multiActions, mode === "multi");
  if (mode !== "node" && mode !== "gate") return;
  const gate = mode === "gate";
  for (const id of NODE_FIELD_IDS) show(el(id), !gate);
  show(el("field-gate-kind"), gate);
}
/* Reservations and evidence are edited in place: each field commits on change
   (one undo step), and the trash button deletes the item. */
const STATUS_LABELS = { open: "Open", answered: "Answered", dropped: "Dropped" };
function options(map, selected) {
  return Object.entries(map).map(([value, label]) =>
    `<option value="${value}"${String(selected) === value ? " selected" : ""}>${escapeHtml(label)}</option>`).join("");
}
function input(field, value, placeholder, label) {
  return `<input type="text" data-field="${field}" value="${escapeHtml(value || "")}" placeholder="${escapeHtml(placeholder)}" aria-label="${escapeHtml(label)}">`;
}
function deleteButton(label) {
  return `<button type="button" class="btn btn-secondary btn-icon item-delete" data-delete aria-label="${label}" title="${label}">${(BA.iconSvg && BA.iconSvg("Trash2")) || "×"}</button>`;
}
function reservationParts(target, state) {
  const list = (state.reservations || []).filter(r => r.target &&
    ((target.node != null && r.target.node === target.node) ||
     (target.link != null && r.target.link === target.link)));
  return list.map(r => `<div class="ref-field reservation item-edit${r.status !== "open" ? " closed" : ""}" data-res="${escapeHtml(r.id)}">
      <div class="item-row">
        <select data-field="category" aria-label="Kind of doubt">${options(CLR_LABELS, r.category)}</select>
        <select data-field="status" aria-label="Status">${options(STATUS_LABELS, r.status)}</select>
        ${deleteButton("Delete reservation")}
      </div>
      <textarea class="short" data-field="text" placeholder="What do you doubt?" aria-label="Doubt">${escapeHtml(r.text || "")}</textarea>
      ${input("settle", r.settle, "What would settle it", "Settled by")}
      ${input("answer", r.answer, "Answer, once settled", "Answer")}
      ${r.by === "partner" ? `<div class="item-by">Raised by the partner</div>` : ""}
    </div>`);
}
/* Checks are read-only here: the CRT's written answers and the verdicts you
   gave, newest last. */
const CHECK_RESULT_LABELS = { written: "written", holds: "holds", fails: "fails" };
function checkLabel(test) {
  if (test === "nec") return "Necessity";
  if (test === "gap") return "Gap";
  return CLR_LABELS[test] || "Check";
}
function checkParts(target, state) {
  return (state.checks || []).filter(c => c.target.link === target.link && c.target.node === target.node)
    .map(c => `<div class="ref-field check">
      <div class="ref-label">${escapeHtml(checkLabel(c.test))} · ${CHECK_RESULT_LABELS[c.result]}</div>
      <div class="ref-value">${escapeHtml(c.answer || "(no answer written)")}</div>
    </div>`);
}
function referenceParts(refs) {
  return (refs || []).map(r => `<div class="ref-field reference item-edit" data-ref="${escapeHtml(r.id)}">
      <div class="item-row">
        ${input("source", r.source, "Source", "Source")}
        ${deleteButton("Delete evidence")}
      </div>
      <textarea class="short" data-field="quote" placeholder="Exact quote, or what the source shows" aria-label="Quote">${escapeHtml(r.quote || "")}</textarea>
      <div class="item-row">
        ${input("locator", r.locator, "Page, line or time", "Locator")}
        ${input("url", r.url, "Link", "Link")}
      </div>
      <div class="item-row">
        ${input("grade", r.grade, "Grade", "Grade")}
        <label class="item-check"><input type="checkbox" data-field="verified"${r.verified ? " checked" : ""}> Quote verified</label>
      </div>
      ${r.by === "partner" ? `<div class="item-by">Found by the partner</div>` : ""}
    </div>`);
}
/* Rewrite a list unless the caret is in it: the fields already show what was typed. */
/* "keep" is an edit made inside the list: its fields already show it, and the change
   event fires on blur, after focus has moved to the next field of the same list. */
function setList(container, html, force) {
  if (force === "keep" || (!force && container.contains(document.activeElement))) return;
  container.innerHTML = html;
}
function threadParts(anchor, state) {
  const thread = (state.threads || []).find(t => t.anchor &&
    ((anchor.node != null && t.anchor.node === anchor.node) ||
     (anchor.link != null && t.anchor.link === anchor.link)));
  if (!thread || !thread.messages.length) return [];
  return thread.messages.map(m => `<div class="ref-field thread-message">
    <div class="ref-label">${m.by === "partner" ? "Partner" : "You"}</div>
    <div class="ref-value">${escapeHtml(m.text || "")}</div>
  </div>`);
}
function nodeRefParts(n) {
  const parts = [];
  const orig = nodeOriginal(n);
  if (orig && (orig.text !== n.text || orig.header !== n.header)) {
    const head = orig.header && orig.header !== n.header ? ` (${escapeHtml(orig.header)})` : "";
    parts.push(`<div class="ref-field"><div class="ref-label">Original text${head}</div><div class="ref-value ref-orig">${escapeHtml(orig.text || "(empty)")}</div></div>`);
  }
  return parts;
}
function renderNodePanel(ctx, n) {
  const e = ctx.els;
  const isGate = n.type === "gate";
  showPanelMode(ctx, isGate ? "gate" : "node");
  e.title.textContent = isGate ? "Gate" : (n.predicted ? "Card · predicted" : "Card");
  e.predicted.hidden = isGate;
  e.predicted.querySelector(".btn-label").textContent = n.predicted ? "Mark observed" : "Mark predicted";
  syncPanelActions(ctx, n);
  e.propHeader.value = n.header || ""; e.propWidth.value = n.width != null ? String(n.width) : "";
  e.propText.value = n.text || "";
  e.propGateKind.value = GATE_KINDS.includes(n.gateKind) ? n.gateKind : "AND";
  ctx.state.color.sync(n); ctx.state.kind.sync(n);
  const orig = nodeOriginal(n);
  const canReset = !isGate && !!(orig && (n.text !== orig.text ||
    (n.header || "") !== (orig.header || "")));
  e.resetBtn.hidden = !canReset;
  const reservations = store.state.reservations.filter(r => r.target && r.target.node === n.id);
  // Sections with nothing in them stay hidden; Q, Space and f add to them.
  if (e.nodeReservations) {
    const open = reservations.filter(r => r.status === "open").length;
    e.nodeReservations.hidden = !reservations.length;
    e.nodeReservationsState.textContent = open ? ` · ${open} open` : "";
    setList(e.nodeReservationsBody, reservationParts({ node: n.id }, store.state).join(""), ctx.state.forceLists);
  }
  if (e.nodeThread) {
    const parts = threadParts({ node: n.id }, store.state);
    e.nodeThread.hidden = !parts.length;
    e.nodeThreadState.textContent = parts.length ? ` · ${parts.length}` : "";
    e.nodeThreadBody.innerHTML = parts.join("");
  }
  if (e.nodeRef) {
    const falseIf = n.falseIf ? [`<div class="ref-field"><div class="ref-label">False if</div><div class="ref-value">${escapeHtml(n.falseIf)}</div></div>`] : [];
    const refParts = referenceParts(n.references).concat(falseIf, nodeRefParts(n));
    e.nodeRefState.textContent = "";
    setList(e.nodeRefBody, refParts.join(""), ctx.state.forceLists);
    show(e.nodeRef, refParts.length > 0 || canReset);
  }
  updateHeaderDup(ctx, n); return true;
}
function renderLinkPanel(ctx, l) {
  const e = ctx.els;
  showPanelMode(ctx, "link");
  const s = store.getNode(l.source), t = store.getNode(l.target);
  e.title.textContent = `Link ${s ? nodeLabel(s) : "?"} → ${t ? nodeLabel(t) : "?"}${l.loop ? " · loop" : ""}`;
  e.loop.querySelector(".btn-label").textContent = l.loop ? "Unmark loop" : "Closes a loop";
  ctx.state.color.setLink(l);
  if (e.propLinkIf) e.propLinkIf.value = l.claim ? (l.claim.ifText || "") : "";
  if (e.propLinkBecause) e.propLinkBecause.value = l.claim ? (l.claim.because || "") : "";
  // The claim's fields read by position: an input of an AND says why it is
  // needed, of a SUM what it adds; a gate's arrow says what all of them give.
  const into = t && t.type === "gate" ? t.gateKind : null;
  const from = s && s.type === "gate" ? s.gateKind : null;
  const first = into === "AND" ? "Needed because …" : into === "SUM" ? "Adds to it because …"
    : from === "AND" ? "If all of these …" : from === "SUM" ? "If these add up …" : from === "OR" ? "If any one of these …" : "If …";
  e.propLinkIf.labels[0].textContent = first;
  el("field-link-because").hidden = (into === "AND" || into === "SUM") && !e.propLinkBecause.value;
  const checks = checkParts({ link: l.id }, store.state);
  e.linkChecks.hidden = !checks.length;
  e.linkChecksState.textContent = checks.length ? ` · ${checks.length}` : "";
  e.linkChecksBody.innerHTML = checks.join("");
  const reservations = store.state.reservations.filter(r => r.target && r.target.link === l.id);
  if (e.linkReservations) {
    const open = reservations.filter(r => r.status === "open").length;
    e.linkReservations.hidden = !reservations.length;
    e.linkReservationsState.textContent = open ? ` · ${open} open` : "";
    setList(e.linkReservationsBody, reservationParts({ link: l.id }, store.state).join(""), ctx.state.forceLists);
  }
  const refParts = referenceParts(l.references);
  if (e.linkRef) {
    e.linkRef.hidden = !refParts.length;
    e.linkRefState.textContent = "";
    setList(e.linkRefBody, refParts.join(""), ctx.state.forceLists);
  }
  return true;
}
function renderMultiPanel(ctx, ids) {
  const e = ctx.els;
  const count = ids.length;
  e.title.textContent = `${count} cards selected`;
  showPanelMode(ctx, "multi");
  const view = store.getViewModel();
  const foldable = ids.filter(id => view.feedersOf(id).size > 0).length;
  syncAction(e.multiFold, `Fold branches${foldable ? ` (${foldable})` : ""}`, {
    disabled: !foldable,
    title: foldable ? `Fold the branches that only lead to ${foldable} selected card${foldable === 1 ? "" : "s"}` : BA.NOTHING_TO_FOLD_MULTI
  });
  const nodes = ids.map(id => store.getNode(id)).filter(Boolean);
  const needsNormalize = nodes.some(n => !colorsMatchKind(n));
  e.multiNormalize.disabled = !needsNormalize;
  e.multiNormalize.title = needsNormalize ? "" : "Every selected card already uses its kind colours";
  e.multiKind.value = ""; return true;
}
function syncPanel(ctx, ui) {
  const key = `${ui.nodeId}|${ui.linkId}|${ui.nodeIds ? [...ui.nodeIds].join(",") : ""}`;
  const selectionChanged = key !== ctx.state.lastSelectionKey;
  ctx.state.lastSelectionKey = key;
  const active = document.activeElement;
  if (selectionChanged && active && active.closest && active.closest("#panel")) active.blur();
  ctx.state.ui = ui;
  ctx.state.fields.resetSession();
  if (selectionChanged) {
    ctx.els.customColours.open = false;
    ctx.els.nodeRef.open = false;
    if (ctx.els.nodeReservations) ctx.els.nodeReservations.open = false;
    if (ctx.els.nodeThread) ctx.els.nodeThread.open = false;
    if (ctx.els.linkReservations) ctx.els.linkReservations.open = false;
    ctx.els.linkChecks.open = false;
    if (ctx.els.panelActions) ctx.els.panelActions.open = false;
  }
  const selectedCount = ui.nodeIds && typeof ui.nodeIds.size === "number"
    ? ui.nodeIds.size : (ui.nodeId != null ? 1 : 0);
  if (selectedCount > 1) return renderMultiPanel(ctx, [...ui.nodeIds]);
  if (ui.nodeId != null) {
    const n = store.getNode(ui.nodeId);
    if (!n) { showPanelMode(ctx, "none"); return; }
    renderNodePanel(ctx, n); return;
  }
  if (ui.linkId != null) {
    const l = store.getLink(ui.linkId);
    if (!l) { showPanelMode(ctx, "none"); return; }
    renderLinkPanel(ctx, l); return;
  }
  showPanelMode(ctx, "none");
}
/* Field edits and deletes inside the reservation and evidence lists. */
function bindItemLists(ctx) {
  const e = ctx.els, o = ctx.opts;
  const target = () => ctx.state.ui.linkId != null ? { link: ctx.state.ui.linkId } : { node: ctx.state.ui.nodeId };
  const valueOf = (field) => field.type === "checkbox" ? field.checked : field.value;
  for (const body of [e.nodeReservationsBody, e.linkReservationsBody, e.nodeRefBody, e.linkRefBody]) {
    on(body, "change", (event) => {
      const field = event.target.closest("[data-field]");
      const item = field && field.closest("[data-res], [data-ref]");
      if (!item) return;
      const patch = { [field.dataset.field]: valueOf(field) };
      if (item.dataset.res) o.onEditReservation(item.dataset.res, patch);
      else o.onEditReference(target(), item.dataset.ref, patch);
    });
    on(body, "click", (event) => {
      const button = event.target.closest("[data-delete]");
      const item = button && button.closest("[data-res], [data-ref]");
      if (!item) return;
      const details = body.closest("details");
      button.blur();
      if (item.dataset.res) o.onDeleteReservation(item.dataset.res);
      else o.onDeleteReference(target(), item.dataset.ref);
      if (!details.hidden && details.offsetParent) details.querySelector("summary").focus();
      else o.focusCanvas();
    });
    // Leaving a just-added item with nothing typed takes it back out.
    on(body, "focusout", (event) => {
      const fresh = ctx.state.fresh;
      const item = event.target.closest("[data-res], [data-ref]");
      if (!fresh || !item || (item.dataset.res || item.dataset.ref) !== fresh.id) return;
      if (event.relatedTarget && item.contains(event.relatedTarget)) return;
      ctx.state.fresh = null;
      const typed = [...item.querySelectorAll("input[type=text], textarea")].some(f => f.value.trim());
      if (!typed) o.onDiscardItem(fresh);
    });
  }
}
/* Open the list an item is in and put the caret in its first field. */
function focusItem(ctx, kind, id, fresh) {
  ctx.state.forceLists = true;
  syncPanel(ctx, ctx.state.ui);
  ctx.state.forceLists = false;
  const item = ctx.els.panel.querySelector(kind === "reservation" ? `[data-res="${id}"]` : `[data-ref="${id}"]`);
  if (!item) return false;
  item.closest("details").open = true;
  ctx.state.fresh = fresh ? Object.assign({ id }, fresh) : null;
  const field = item.querySelector(kind === "reservation" ? "[data-field=text]" : "[data-field=source]");
  field.focus();
  item.scrollIntoView({ block: "nearest" });
  return true;
}
function bindEvents(ctx) {
  const e = ctx.els, o = ctx.opts;
  bindItemLists(ctx);
  for (const btn of e.panel.querySelectorAll("[data-add]")) {
    on(btn, "click", () => { e.panelActions.open = false; o.onAddItem(btn.dataset.add); });
  }
  on(e.propGateKind, "change", () => {
    const n = currentNode(ctx);
    if (!n || n.type !== "gate") return;
    store.commitDocument(() => {
      n.gateKind = GATE_KINDS.includes(e.propGateKind.value) ? e.propGateKind.value : "AND";
      n.text = n.gateKind; n.kind = "gate";
      if (n.styleMode === "auto") applyKindStyle(n, "gate");
      store.markTouched(n);
    });
    ctx.state.kind.sync(n); changed(ctx);
  });
  for (const [input, field] of [[e.propText, "text"], [e.propHeader, "header"]]) {
    on(input, "blur", () => {
      const n = currentNode(ctx);
      if (n && o.onFieldLeave) o.onFieldLeave(n, field);
    });
  }
  on(e.fold, "click", () => { const n = currentNode(ctx); if (n && o.onFoldSelected) o.onFoldSelected(n.id); });
  on(e.isolate, "click", () => { const n = currentNode(ctx); if (n && o.onIsolateSelected) o.onIsolateSelected(n.id); });
  on(e.panelDelete, "click", () => { if (o.onDeleteSelected) o.onDeleteSelected(); });
  on(e.linkDelete, "click", () => { if (currentLink(ctx) && o.onDeleteSelected) o.onDeleteSelected(); });
  on(e.loop, "click", () => { e.panelActions.open = false; o.onToggleLoop(); });
  on(e.predicted, "click", () => { e.panelActions.open = false; o.onTogglePredicted(); });
  on(e.reverseLink, "click", () => { const l = currentLink(ctx); if (l && o.onReverseLink) o.onReverseLink(l.id); });
  const multiIds = () => { const ids = ctx.state.ui && ctx.state.ui.nodeIds; return ids && ids.size >= 2 ? [...ids] : null; };
  on(e.multiKind, "change", () => {
    const ids = multiIds(); if (!ids || e.multiKind.value === "") return;
    if (o.onSetKind) o.onSetKind(ids, e.multiKind.value === "auto" ? null : e.multiKind.value);
    e.multiKind.value = "";
  });
  on(e.multiNormalize, "click", () => { const ids = multiIds(); if (ids && o.onNormalizeColors) o.onNormalizeColors(ids); });
  on(e.multiFold, "click", () => { const ids = multiIds(); if (ids && o.onCollapseSelected) o.onCollapseSelected(ids); });
  on(e.multiDelete, "click", () => { if (o.onDeleteSelected) o.onDeleteSelected(); });
  on(e.resetBtn, "click", () => {
    const n = currentNode(ctx);
    const orig = n ? nodeOriginal(n) : null;
    if (!n || !orig) return;
    store.commitDocument(() => {
      const before = getSize(n);
      n.text = orig.text; n.header = orig.header; n.touched = false;
      n.kind = resolveKind(n);
      if (n.styleMode === "auto") applyKindStyle(n, n.kind);
      const after = getSize(n);
      if (before.w !== after.w || before.h !== after.h) pushNeighbors(store.state.nodes, n);
    });
    syncPanel(ctx, ctx.state.ui); changed(ctx);
  });
  let claimSessionPushed = false;
  const resetClaimSession = () => { claimSessionPushed = false; };
  const updateClaim = (field) => {
    const l = currentLink(ctx);
    if (!l) return;
    const undo = !claimSessionPushed;
    claimSessionPushed = true;
    const value = field === "ifText" ? e.propLinkIf.value : e.propLinkBecause.value;
    store.commitDocument(() => {
      const link = store.getLink(l.id);
      if (!link) return;
      link.claim = {
        ifText: field === "ifText" ? value : (link.claim ? link.claim.ifText || "" : ""),
        because: field === "because" ? value : (link.claim ? link.claim.because || "" : "")
      };
    }, { undo });
    changed(ctx);
  };
  for (const [field, input] of [["ifText", e.propLinkIf], ["because", e.propLinkBecause]]) {
    if (!input) continue;
    on(input, "focus", resetClaimSession);
    on(input, "input", () => updateClaim(field));
  }
  /* Esc steps out one level: an open Actions menu closes back to its button,
     any other control in the panel hands the keys back to the canvas. */
  BA.arrowNav(e.panelActions);
  on(window, "keydown", (event) => {
    const t = event.target;
    if (event.key !== "Escape" || !t.closest || !t.closest("#panel")) return;
    event.stopPropagation();
    if (e.panelActions.open && e.panelActions.contains(t)) {
      e.panelActions.open = false; e.panelActions.querySelector("summary").focus(); return;
    }
    t.blur(); o.focusCanvas();
  }, true);
}
/* Put the caret in a field of the single selected card: its text (Enter), its
   header (Tab) or the text again (Shift+Tab). A gate has one field, its kind. */
function focusField(ctx, field) {
  const n = currentNode(ctx);
  const ui = ctx.state.ui;
  if (!n || (ui.nodeIds && ui.nodeIds.size > 1)) return false;
  ctx.els.panel.classList.add("visible");
  if (n.type === "gate") { ctx.els.propGateKind.focus(); return true; }
  field.focus();
  const len = field.value.length;
  field.setSelectionRange(len, len);
  field.scrollTop = field.scrollHeight;
  return true;
}
function createEditor(opts) {
  const e = { panel: el("panel"), nodeProps: el("node-props"), linkProps: el("link-props"), multiProps: el("multi-props"),
    title: el("panel-title"), propHeader: el("prop-header"), propText: el("prop-text"), propWidth: el("prop-width"),
    propGateKind: el("prop-gate-kind"),
    nodeRef: el("node-ref"), nodeRefBody: el("node-ref-body"), nodeRefState: el("node-ref-state"),
    nodeReservations: el("node-reservations"), nodeReservationsBody: el("node-reservations-body"),
    nodeReservationsState: el("node-reservations-state"),
    nodeThread: el("node-thread"), nodeThreadBody: el("node-thread-body"), nodeThreadState: el("node-thread-state"),
    linkRef: el("link-ref"), linkRefBody: el("link-ref-body"), linkRefState: el("link-ref-state"),
    linkChecks: el("link-checks"), linkChecksBody: el("link-checks-body"), linkChecksState: el("link-checks-state"),
    linkReservations: el("link-reservations"), linkReservationsBody: el("link-reservations-body"),
    linkReservationsState: el("link-reservations-state"),
    propLinkIf: el("prop-link-if"), propLinkBecause: el("prop-link-because"),
    resetBtn: el("btn-reset-original"), headerDup: el("header-dup"), fold: el("btn-panel-fold"),
    isolate: el("btn-panel-isolate"), panelDelete: el("btn-panel-delete"),
    multiKind: el("multi-kind"), multiNormalize: el("btn-multi-normalize"), multiFold: el("btn-multi-fold"),
    multiDelete: el("btn-multi-delete"), linkDelete: el("btn-link-delete"),
    reverseLink: el("btn-reverse-link"), loop: el("btn-link-loop"), predicted: el("btn-panel-predicted"), customColours: el("custom-colours"),
    panelActions: el("panel-actions"), nodeActions: el("node-actions"),
    multiActions: el("multi-actions"), linkActions: el("link-actions") };
  const ctx = { opts, els: e, state: { ui: null, lastSelectionKey: null, kind: null, color: null, fields: null } };
  e.multiKind.innerHTML = BA.kindOptionsHtml(BA.CARD_KINDS, { allLabel: "Choose kind…", autoLabel: "Auto (inferred from header)" });
  const getNode = () => currentNode(ctx);
  const notify = () => changed(ctx);
  ctx.state.kind = BA.createKindControls({ store, getNode, onChanged: notify,
    onChange: () => { if (ctx.state.color) ctx.state.color.sync(); } });
  ctx.state.fields = BA.createFieldEditor({ store, getNode, onChanged: notify });
  ctx.state.color = BA.createColorControls({
    store, getNode, updateNode: ctx.state.fields.updateSelectedNode,
    consumeUndo: ctx.state.fields.consumeUndo, onChanged: notify,
    onChange: () => ctx.state.kind.sync(), onResync: () => syncPanel(ctx, ctx.state.ui)
  });
  ctx.state.fields.setAfter(() => { ctx.state.kind.sync(); ctx.state.color.sync(); });
  bindEvents(ctx);
  return {
    showPanel: (ui, { keepLists = false } = {}) => {
      ctx.state.forceLists = keepLists ? "keep" : false;
      syncPanel(ctx, ui);
      ctx.state.forceLists = false;
    },
    focusText: () => focusField(ctx, e.propText),
    focusItem: (kind, id, fresh) => focusItem(ctx, kind, id, fresh),
    redrawLists: () => { ctx.state.forceLists = true; syncPanel(ctx, ctx.state.ui); ctx.state.forceLists = false; },
    focusInitialField: (fromEnd) => focusField(ctx, fromEnd ? e.propText : e.propHeader)
  };
}
Object.assign(BA, { createEditor });
})(window.BA = window.BA || {});
