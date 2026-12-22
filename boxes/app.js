(function (BA) {
const {
  store, emptyView, getSize, el,
  createRenderer, createEditor, createKeyboard, createSearch, createHelp,
  findFreeSpot, pushNeighbors,
  makeNode, makeLink, nodeLabel, createCommands, createActions, canLink,
  createSelectionController, collectYank, pasteGroup, parseImportText,
  exportDiagramFile, exportChangesFile, demoDocument, resetDocument,
  createGestureController, bindCanvasGestures, DRAG_THRESHOLD,
  toolModel, createNodeTools, createLinkGestureBinding,
  CARD_KINDS, KIND_LABELS, KIND_STYLE, arrowNav, iconSvg, escapeHtml
} = BA;
/* Entry point: wires store, renderer, editor, search, keyboard, toolbar. */

const ui = {
  nodeId: null, nodeIds: new Set(), linkId: null, kindFilter: null, hoverNodeId: null,
  partnerMarks: true, reviewItemId: null, ghostVersion: null, thinkingItemIds: new Set(), partnerPoint: []
};
let renderQueued = false;
let renderer;
let editor;
let search;
let help;
let toastTimer = null;
let yankBuffer = null;
let useCases;
let commands;
let pair;
let walk = null;
let walkChip = { rev: -1, text: "" };
let keyHintContext = null;
let lastNudge = { revision: -1, at: 0 };
let nodeTools;
let linkGesture;
let legendOpen = false;
let presenting = false;
let presentTimer = null;
let lastViewSignature = null;
let pendingFileHandler = null;
let openMenuState = null;
let legendItems = null;
let legendHeading = null;
const stripChips = new Map();
let showAllChip = null;

const viewOf = () => (renderer && renderer.getView ? renderer.getView() : null);

const selection = createSelectionController({
  store, ui, getRenderer: () => renderer, getEditor: () => editor,
  getSearch: () => search, revealNode: (id) => useCases.revealNode(id),
  render: () => renderNow()
});
const {
  validateSelection, selectedNodes, selectNode, toggleNodeSelection,
  selectAllNodes, selectLink, clearSelection, focusSelected, moveSelection
} = selection;

function updateStatus() {
  const state = store.state;
  const total = state.nodes.length;
  const touched = state.nodes.filter(n => n.touched).length;
  const questions = (state.reservations || []).filter(r => r.status === "open").length;
  const view = viewOf();
  const hasHidden = !!(view && (view.hiddenNodeIds.size > 0 || view.isolate != null));
  const parts = [];
  if (hasHidden) parts.push(`${view.visibleCount}/${total} visible`);
  parts.push(`${touched}/${total} edited`);
  parts.push(`${state.links.length} links`);
  const statusEl = el("status-text");
  if (statusEl) { statusEl.textContent = parts.join(" · "); statusEl.title = statusEl.textContent; }
  const resChip = el("status-reservations");
  if (resChip) {
    resChip.hidden = questions === 0;
    resChip.innerHTML = `<kbd>F</kbd> ${questions} open reservation${questions === 1 ? "" : "s"}`;
  }
  updateWalkChip();
  el("empty-hint").hidden = total > 0 || (state.proposals || []).some(p => p.items.some(i => i.status === "pending"));
  const warning = el("save-warning");
  if (warning) {
    const saveFailed = !!store.lastSaveError;
    warning.hidden = !saveFailed;
    warning.title = saveFailed
      ? `Could not save to this browser (${store.lastSaveError.name || "storage error"}${store.lastSaveError.message ? `: ${store.lastSaveError.message}` : ""}). Export JSON to keep changes.`
      : "";
  }
  const undoBtn = el("btn-undo");
  const redoBtn = el("btn-redo");
  if (undoBtn) undoBtn.disabled = !store.canUndo();
  if (redoBtn) redoBtn.disabled = !store.canRedo();
}

/* The walk's chip: readings judged out of all of them, counted again only when
   the document changes. */
function updateWalkChip() {
  const chip = el("walk-chip");
  if (!chip) return;
  if (walkChip.rev !== store.revision) {
    const cov = BA.coverage(store.state, BA.walkSteps(store.state, null));
    walkChip = { rev: store.revision, total: cov.total, text: `<kbd>t</kbd> ${cov.read} / ${cov.total} read`, links: cov.links };
    if (ui.coverageOn && !(walk && walk.isOpen())) ui.walkCoverage = cov.links;
  }
  chip.hidden = !walkChip.total;
  chip.innerHTML = walkChip.text;
}

function toggleCoverage() {
  ui.coverageOn = !ui.coverageOn;
  walkChip.rev = -1;
  if (!(walk && walk.isOpen())) ui.walkCoverage = null;
  updateWalkChip();
  toast(ui.coverageOn ? "Coverage: held arrows thick, unread thin, doubted red. :coverage hides it" : "Coverage hidden");
  renderNow();
}

/* The walk's scope: the selected card's branch (or the branch of the card the
   selected arrow points at), else the visible view. */
function walkScope() {
  const link = ui.linkId != null ? store.getLink(ui.linkId) : null;
  let id = ui.nodeId != null ? ui.nodeId : link ? link.target : null;
  for (let hops = 0; id != null && store.getNode(id).type === "gate" && hops < 8; hops++) {
    const out = store.state.links.find(l => l.source === id);
    if (!out) break;
    id = out.target;
  }
  if (id != null) return [...BA.ancestors(store.state, id), id];
  const view = viewOf();
  return view && view.hiddenNodeIds.size ? [...view.visibleNodeIds] : null;
}

/* The partner in the walk: it reads ahead into proposals, and its doubt on a
   reading shows only after your verdict (judge first). */
function walkPartner() {
  const glyph = (n) => "⓪①②③④⑤⑥⑦⑧"[n] || "";
  return {
    readAhead: (steps) => {
      const ids = [...new Set(steps.slice(0, 24).map(s => s.effect))].map(id => BA.nodeLabel(store.getNode(id), id));
      pair.verb("question", `${ids.join(" ")} Read ahead for the reading walk: raise reservations on these readings, shape faults first: a cause that restates its effect (tautology), an arrow that runs backwards (reversal), a card with more than four inputs. The user judges each reading before seeing yours.`);
    },
    doubtFor: (s) => {
      for (const p of store.state.proposals || []) {
        if (p.by !== "partner") continue;
        for (const item of p.items || []) {
          if (item.op !== "addReservation" || item.status !== "pending" || !item.target) continue;
          const same = s.target.link != null ? item.target.link === s.target.link : item.target.node === s.target.node;
          if (same) return { proposalId: p.id, itemId: item.id, text: `${glyph(item.category)} ${item.text} · Enter keeps it as a doubt, j drops it` };
        }
      }
      return null;
    },
    decide: (d, keep) => {
      const res = keep ? BA.applyItem(store, d.proposalId, d.itemId) : BA.rejectItem(store, d.proposalId, d.itemId, "dropped in the walk");
      if (!res.ok) toast(`Partner doubt: ${res.reason || "could not apply"}`);
      renderSoon();
    }
  };
}

function positionViewStrip() {
  const strip = el("view-strip");
  const bar = el("toolbar");
  if (!strip || !bar) return;
  strip.style.top = `${Math.round(bar.getBoundingClientRect().bottom + 6)}px`;
}

function viewAnnouncementText() {
  const view = viewOf();
  const parts = [];
  for (const id of store.view.folded || []) {
    const node = store.getNode(id);
    if (!node) continue;
    const count = view && view.foldCounts.has(id) ? view.foldCounts.get(id) : (view ? view.feedersOf(id).size : 0);
    parts.push(`Folded ${nodeLabel(node)} (+${count})`);
  }
  if (store.view.isolate != null) {
    const node = store.getNode(store.view.isolate);
    if (node) parts.push(`Isolated ${nodeLabel(node)}`);
  }
  if (Array.isArray(store.view.legacyHidden) && store.view.legacyHidden.length) {
    parts.push(`${store.view.legacyHidden.length} cards hidden by an old file`);
  }
  if (ui.kindFilter) parts.push(`Filtered to ${KIND_LABELS[ui.kindFilter] || ui.kindFilter}`);
  const total = store.state.nodes.length;
  const visible = view && Number.isFinite(view.visibleCount) ? view.visibleCount : total;
  if (!parts.length) return `Showing all cards, ${total} of ${total} visible`;
  return `${parts.join(", ")}. ${visible} of ${total} cards visible.`;
}

function announceViewIfChanged() {
  const signature = JSON.stringify({
    folded: store.view.folded || [],
    isolate: store.view.isolate != null ? store.view.isolate : null,
    legacy: store.view.legacyHidden || [],
    kind: ui.kindFilter || null
  });
  if (lastViewSignature === null) { lastViewSignature = signature; return; }
  if (signature === lastViewSignature) return;
  lastViewSignature = signature;
  const live = el("view-announcer");
  if (live) live.textContent = viewAnnouncementText();
}

function setChip(chip, spec) {
  chip._action = spec.click;
  chip.className = "btn " + spec.className;
  chip.title = spec.title;
  chip.textContent = spec.text;
  if (spec.ariaLabel) chip.setAttribute("aria-label", spec.ariaLabel);
  else chip.removeAttribute("aria-label");
}

function makeChip(spec) {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.addEventListener("click", () => { if (chip._action) chip._action(); });
  setChip(chip, spec);
  return chip;
}

function updateViewStrip() {
  const strip = el("view-strip");
  if (!strip) return;
  const view = viewOf();
  const wanted = new Map();
  for (const id of store.view.folded || []) {
    const node = store.getNode(id);
    if (!node) continue;
    const label = nodeLabel(node);
    const count = view.foldCounts.has(id) ? view.foldCounts.get(id) : view.feedersOf(id).size;
    wanted.set(`fold:${id}`, {
      className: "view-chip fold",
      title: `Expand ${label} (${count} hidden)`,
      text: `Folded: ${label} ×`,
      click: () => { useCases.toggleFold(id); refreshView(); }
    });
  }
  if (store.view.isolate != null) {
    const node = store.getNode(store.view.isolate);
    if (node) {
      const label = nodeLabel(node);
      wanted.set(`iso:${store.view.isolate}`, {
        className: "view-chip iso",
        title: `Leave the isolated branch around ${label}`,
        ariaLabel: `Isolated ${label}. Leave isolation`,
        text: `Isolated: ${label} ×`,
        click: () => { useCases.clearIsolation(); refreshView(); }
      });
    }
  }
  if (Array.isArray(store.view.legacyHidden) && store.view.legacyHidden.length) {
    wanted.set("legacy", {
      className: "view-chip fold",
      title: "Hidden by an old file; Show all reveals them",
      text: `Hidden: ${store.view.legacyHidden.length} ×`,
      click: () => { showAll(); }
    });
  }
  if (ui.kindFilter) {
    wanted.set("kind", {
      className: "view-chip fold",
      title: "Clear the kind filter",
      text: `Kind: ${KIND_LABELS[ui.kindFilter] || ui.kindFilter} ×`,
      click: () => setKindFilter(null)
    });
  }
  if (pair) {
    for (const spec of pair.stripChipSpecs()) wanted.set(spec.key, spec);
  }
  for (const [key, chip] of [...stripChips]) {
    if (!wanted.has(key)) { chip.remove(); stripChips.delete(key); }
  }
  if (wanted.size) {
    if (!showAllChip) {
      showAllChip = document.createElement("button");
      showAllChip.type = "button";
      showAllChip.className = "btn show-all";
      showAllChip.textContent = "Show all";
      showAllChip.title = "Expand every folded branch and leave isolation";
      showAllChip.setAttribute("aria-label", "Show all cards, clearing folds and isolation");
      showAllChip.addEventListener("click", () => { showAll(); });
      strip.appendChild(showAllChip);
    }
    showAllChip.hidden = ![...wanted.keys()].some(k => !k.startsWith("partner"));
    for (const [key, spec] of wanted) {
      let chip = stripChips.get(key);
      if (!chip) {
        chip = makeChip(spec);
        stripChips.set(key, chip);
        strip.insertBefore(chip, showAllChip);
      } else setChip(chip, spec);
    }
    strip.classList.add("visible");
    positionViewStrip();
  } else {
    if (showAllChip) showAllChip.hidden = true;
    strip.classList.remove("visible");
  }
  announceViewIfChanged();
}

function updateViewLabels() {
  const view = viewOf();
  const btn = el("btn-fit");
  if (!btn) return;
  const visibleOnly = !!view && (view.folded.size > 0 || view.isolate != null || view.hiddenNodeIds.size > 0);
  btn.title = visibleOnly ? "Fit visible cards in the window (=)" : "Fit all cards in the window (=)";
}

/* Footer: the keys that act on the current selection (see KEY_HINTS). */
function updateKeyHints() {
  const focused = ui.reviewItemId != null ? BA.itemById(store.state, ui.reviewItemId) : null;
  const context = pair && pair.isReviewOpen() ? "reviewList" : focused ? (BA.itemIsStale(store.state, focused.proposal, focused.item) ? "stale" : "suggestion")
    : ui.linkId != null ? "link" : ui.nodeIds.size > 1 ? "multi" : ui.nodeId != null ? "card"
    : store.view.isolate != null ? "isolated" : "none";
  let signature = context;
  if ((context === "suggestion" || context === "stale") && pair) {
    const pos = pair.pendingPosition();
    signature += `|${ui.reviewItemId}|${pos.index}|${pos.total}`;
  }
  if (signature === keyHintContext) return;
  keyHintContext = signature;
  el("key-legend").replaceChildren(...BA.KEY_HINTS[context].map(id => {
    const cmd = commands.byId.get(id);
    const item = document.createElement("span");
    const kbd = document.createElement("kbd");
    kbd.textContent = cmd.kbd;
    let hint = cmd.hint;
    if (context === "reviewList") {
      if (id === "move") kbd.textContent = "j k";
      else if (id === "partnerTalk") hint = "reply";
      else if (id === "find") hint = "filter";
      else if (id === "escape") hint = "close";
    } else if (context === "suggestion" || context === "stale") {
      if (id === "partnerTalk") hint = "reply";
      else if (id === "partnerNext" && pair) {
        const pos = pair.pendingPosition();
        if (pos.total > 1 || pos.index != null) hint = `next ${pos.index || 1}/${pos.total}`;
      } else if (id === "partnerAcceptAll") hint = "all";
    }
    item.append(kbd, ` ${hint}`);
    return item;
  }));
}

function renderNow() {
  if (renderQueued) renderQueued = false;
  if (ui.hoverNodeId != null && !store.getNode(ui.hoverNodeId)) ui.hoverNodeId = null;
  renderer.render(store.state, store.view, ui, store.getViewModel());
  updateStatus();
  updateViewLabels();
  updateViewStrip();
  positionViewStrip();
  if (legendOpen) updateLegend();
  if (nodeTools) nodeTools.update();
  updateKeyHints();
  if (walk) walk.refresh();
  const nothingSelected = ui.nodeId == null && ui.linkId == null && (!ui.nodeIds || ui.nodeIds.size === 0);
  document.documentElement.classList.toggle("no-selection", nothingSelected);
  if (pair) pair.onRender();
}

function renderSoon() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => {
    if (!renderQueued) return;
    renderNow();
  });
}

function toast(message, isError = false) {
  const t = el("toast");
  if (!t) return;
  t.textContent = message;
  t.classList.toggle("error", isError);
  t.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("visible"), isError ? 4500 : 2500);
}

function focusCanvas() {
  const active = document.activeElement;
  const canvas = el("canvas");
  if (active && active !== canvas && typeof active.blur === "function") active.blur();
  if (canvas && typeof canvas.focus === "function") {
    try { canvas.focus({ preventScroll: true }); } catch (e) { canvas.focus(); }
  }
}

/* A new link is selected (so r and x act on it) unless the caller keeps the
   card selected to link it again. */
function createLink(sourceId, targetId, { select = true } = {}) {
  if (blockedByPresentation()) return false;
  // Shift-click, drag or the picker onto a card already linked selects that link.
  const existing = store.state.links.find(l => l.source === sourceId && l.target === targetId);
  if (existing) {
    selectLink(existing.id);
    toast(`${nodeLabel(store.getNode(sourceId))} → ${nodeLabel(store.getNode(targetId))} already exists, so it is selected: r reverses, x deletes`);
    return false;
  }
  const res = useCases.createLink(sourceId, targetId);
  if (!res.changed) return false;
  renderer.invalidateRoutes();
  if (select) selectLink(res.link.id);
  else renderNow();
  store.saveSoon();
  return true;
}

/* Commands that act on the selection say what blocks them and the keys that
   get past it, instead of doing nothing. */
function withCard(verb, fn, { one = false } = {}) {
  return (...args) => {
    if (ui.nodeId == null) toast(`${verb} needs a selected card: press hjkl or / to pick one`);
    else if (one && ui.nodeIds.size > 1) toast(`${verb} works on one card: press Esc, then hjkl to pick one`);
    else return fn(...args);
  };
}

/* Where a card or gate made from the keyboard goes: the free spot nearest the
   middle of the canvas, so it never lands on top of another card. */
function freeSpotAtCenter(type) {
  const [x, y] = renderer.viewCenterWorld();
  return findFreeSpot(store.state.nodes, getSize(makeNode({ type, text: type === "gate" ? "AND" : "" })), x, y);
}

function addNewLinked(kind) {
  if (blockedByPresentation()) return;
  const state = store.state;
  if (ui.nodeId == null) {
    const spot = freeSpotAtCenter("card");
    addNodeAt(spot.x, spot.y, "card", "");
    return;
  }
  const source = store.getNode(ui.nodeId);
  if (!source) return;
  const sourceSize = getSize(source);
  let avgDx = 0, count = 0;
  const relevant = kind === "out"
    ? state.links.filter(l => l.source === source.id)
    : state.links.filter(l => l.target === source.id);
  for (const l of relevant) {
    const other = store.getNode(kind === "out" ? l.target : l.source);
    if (other) { avgDx += other.x - source.x; count++; }
  }
  const fallback = kind === "out" ? 1 : -1;
  const sign = count ? (avgDx >= 0 ? 1 : -1) : fallback;
  const provisional = { type: "card", text: "", header: null };
  const newSize = getSize(provisional);
  const desiredX = source.x + sign * (sourceSize.w / 2 + newSize.w / 2 + 70);
  const spot = findFreeSpot(state.nodes, newSize, desiredX, source.y);
  const node = store.commitDocument(state => {
    const node = makeNode({ id: state.nextNodeId++, x: spot.x, y: spot.y });
    state.nodes.push(node);
    state.links.push(makeLink({
      id: state.nextLinkId++,
      source: kind === "out" ? source.id : node.id,
      target: kind === "out" ? node.id : source.id
    }));
    return node;
  });
  ui.nodeId = node.id; ui.nodeIds = new Set([node.id]); ui.linkId = null;
  renderer.invalidateRoutes();
  renderNow();
  editor.showPanel(ui);
  renderer.ensureVisible(node);
  editor.focusText();
}

function yankSelected() {
  const nodes = selectedNodes();
  yankBuffer = collectYank(store.state, nodes, ui.nodeId);
  toast(nodes.length > 1 ? `Yanked ${nodes.length} cards` : `Yanked ${nodeLabel(nodes[0], nodes[0].id)}`);
}

function pasteYanked(above = false) {
  if (blockedByPresentation()) return;
  if (!yankBuffer) { toast("Nothing to paste yet: press y on a card first"); return; }
  const c = renderer.viewCenterWorld();
  const res = pasteGroup(store, yankBuffer, { above, selected: selectedNodes(), viewCenter: c });
  const newNodes = res.newNodes;
  const newIds = newNodes.map(n => n.id);
  ui.nodeIds = new Set(newIds);
  ui.nodeId = newNodes[res.primaryIndex] ? newNodes[res.primaryIndex].id : newIds[newIds.length - 1];
  ui.linkId = null;
  renderer.invalidateRoutes();
  renderNow();
  editor.showPanel(ui);
  const focusNode = store.getNode(ui.nodeId);
  if (focusNode) renderer.ensureVisible(focusNode);
  toast(newNodes.length > 1
    ? `Pasted ${newNodes.length} cards ${above ? "above" : "below"}`
    : (above ? "Pasted above" : "Pasted below"));
}

function addNodeAt(x, y, type, text) {
  if (blockedByPresentation()) return;
  const node = store.commitDocument(state => {
    const node = makeNode({
      id: state.nextNodeId++, type, x, y,
      text: text || (type === "gate" ? "AND" : ""),
      fill: type === "gate" ? "#fef3c7" : "#ffffff"
    });
    state.nodes.push(node);
    return node;
  });
  ui.nodeId = node.id; ui.nodeIds = new Set([node.id]); ui.linkId = null;
  renderer.invalidateRoutes();
  renderNow();
  editor.showPanel(ui);
  if (type === "card") editor.focusText();
}

function refreshView() {
  ui.hoverNodeId = null;
  renderer.invalidateRoutes();
  renderNow();
}

function toggleCollapse(nodeId) {
  if (useCases.toggleFold(nodeId).changed) { refreshView(); if (editor) editor.showPanel(ui); }
}
function toggleIsolate(nodeId) {
  if (useCases.toggleIsolate(nodeId).changed) { refreshView(); if (editor) editor.showPanel(ui); }
}
function showAll() {
  let changed = useCases.showAll().changed;
  if (ui.kindFilter) {
    ui.kindFilter = null; changed = true;
    if (search && search.isOpen && search.isOpen()) search.refresh();
  }
  if (changed) refreshView();
}
function setKindFilter(kind) {
  ui.kindFilter = kind || null;
  if (search && search.isOpen && search.isOpen()) search.refresh();
  renderNow();
}

function positionLegend() {
  const legend = el("legend");
  const btn = el("btn-legend");
  if (!legend || !btn || legend.hidden) return;
  const btnRect = btn.getBoundingClientRect();
  const rect = legend.getBoundingClientRect();
  let left = btnRect.left;
  const maxLeft = BA.viewport.usableRect.right - rect.width - 8;
  if (left > maxLeft) left = Math.max(8, maxLeft);
  legend.style.left = `${Math.round(left)}px`;
  const below = btnRect.bottom + 6;
  const top = below + rect.height > window.innerHeight - 8
    ? Math.max(8, btnRect.top - rect.height - 6)
    : below;
  legend.style.top = `${Math.round(top)}px`;
}

function buildLegend() {
  const legend = el("legend");
  if (!legend) return;
  legend.innerHTML = "";
  legendHeading = document.createElement("h4");
  legend.appendChild(legendHeading);
  legendItems = [];
  for (const kind of [...CARD_KINDS, "gate"]) {
    const style = KIND_STYLE[kind] || KIND_STYLE.default;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn legend-item";
    btn.title = `Filter canvas and Find to ${KIND_LABELS[kind] || kind}`;
    const sw = document.createElement("span");
    sw.className = "legend-swatch";
    sw.style.background = style.fill;
    sw.style.borderColor = style.border;
    const hdr = document.createElement("span");
    hdr.className = "hdr";
    hdr.style.background = style.headerFill;
    sw.appendChild(hdr);
    btn.appendChild(sw);
    const label = document.createElement("span");
    label.textContent = KIND_LABELS[kind] || kind;
    btn.appendChild(label);
    const count = document.createElement("span");
    count.className = "legend-count";
    btn.appendChild(count);
    btn.addEventListener("click", () => { setKindFilter(ui.kindFilter === kind ? null : kind); });
    legend.appendChild(btn);
    legendItems.push({ kind, btn, count });
  }
}

function updateLegend() {
  const legend = el("legend");
  if (!legend || !legendOpen) return;
  if (!legendItems) buildLegend();
  const counts = new Map();
  for (const n of store.state.nodes) counts.set(n.kind, (counts.get(n.kind) || 0) + 1);
  if (legendHeading) legendHeading.textContent = `Kinds (${store.state.nodes.length} cards)`;
  for (const item of legendItems) {
    item.count.textContent = String(counts.get(item.kind) || 0);
    const active = ui.kindFilter === item.kind;
    item.btn.classList.toggle("active", active);
    item.btn.setAttribute("aria-pressed", active ? "true" : "false");
  }
  positionLegend();
}

function closeLegend() {
  legendOpen = false;
  const legend = el("legend");
  if (legend) legend.hidden = true;
  legendItems = null;
  legendHeading = null;
}
function toggleLegend() {
  const legend = el("legend");
  if (!legend) return;
  legendOpen = !legendOpen;
  legend.hidden = !legendOpen;
  if (!legendOpen) { legendItems = null; legendHeading = null; return; }
  buildLegend();
  updateLegend();
  const active = legendItems.find(item => item.kind === ui.kindFilter) || legendItems[0];
  active.btn.focus();
}

function deleteSelected() {
  if (blockedByPresentation()) return;
  const res = useCases.deleteSelection(ui);
  if (!res.changed) return;
  ui.nodeId = null; ui.nodeIds = new Set(); ui.linkId = null;
  editor.showPanel(ui);
  refreshView();
}

function historyStep(action) {
  if (!action()) return;
  validateSelection();
  editor.showPanel(ui);
  renderer.invalidateRoutes();
  renderNow();
  // The review list shows decisions; an undone accept or reject must show there too.
  if (pair) pair.refreshAll();
}
function undo() { if (blockedByPresentation()) return; historyStep(() => store.undo()); }

/* Q and E: add a reservation or a piece of evidence to the one selected card or
   link, then type into it in the panel. */
function addItemToSelection(kind) {
  if (blockedByPresentation()) return;
  const single = ui.nodeId != null && (!ui.nodeIds || ui.nodeIds.size <= 1);
  const target = ui.linkId != null ? { link: ui.linkId } : single ? { node: ui.nodeId } : null;
  if (!target) {
    toast(`${kind === "reservation" ? "Q" : "E"} needs one selected card or link: press hjkl to pick one`);
    return;
  }
  const item = kind === "reservation" ? useCases.addReservation(target, {}) : useCases.addReference(target, {});
  if (!item) return;
  afterItemEdit(true);
  editor.focusItem(kind, item.id, { kind, target, revision: store.revision });
}

function afterItemEdit(removed) {
  renderSoon();
  updateStatus();
  if (removed) editor.redrawLists(); else editor.showPanel(ui, { keepLists: true });
}
function redo() { if (blockedByPresentation()) return; historyStep(() => store.redo()); }

async function importFile(file) {
  if (blockedByPresentation()) return;
  if (!file) return;
  let text;
  try { text = await file.text(); }
  catch (err) { throw new Error(`${file.name}: ${err && err.message ? err.message : "could not read file"}`); }
  let parsed;
  try { parsed = parseImportText(text); }
  catch (err) { throw new Error(`${file.name}: ${err && err.message ? err.message : "invalid file"}`); }
  if (parsed.legacyHiddenCount) {
    console.warn(`boxes: kept ${parsed.legacyHiddenCount} legacy hidden node(s) that do not match a fold target`);
  }
  ui.nodeId = null; ui.nodeIds = new Set(); ui.linkId = null;
  store.replaceDocument(parsed.document, parsed.view, { save: false });
  editor.showPanel(ui);
  refreshView();
  store.save();
  setTimeout(() => renderer.fitView(), 30);
  toast(parsed.message);
}

/* Pick a card to link with the single selected card. dir "out": selected → picked,
   "in": picked → selected. Picking a card that is already linked selects that
   link, which is how the keyboard reaches a link (then r reverses, x deletes). */
function pickLink(dir, sourceId = ui.nodeId) {
  if (blockedByPresentation()) return;
  const node = store.getNode(sourceId);
  const ends = (otherId) => (dir === "out" ? [node.id, otherId] : [otherId, node.id]);
  const linked = new Set(store.state.links
    .filter(l => (dir === "out" ? l.source : l.target) === node.id)
    .map(l => (dir === "out" ? l.target : l.source)));
  search.pickCard({
    prompt: dir === "out" ? `Link ${nodeLabel(node)} →` : `Link into ${nodeLabel(node)} from`,
    placeholder: "card id or text…",
    exclude: node.id,
    mark: (n) => (linked.has(n.id) ? "linked" : null),
    onChoose: (otherId) => {
      focusCanvas();
      const [source, target] = ends(otherId);
      const name = `${nodeLabel(store.getNode(source))} → ${nodeLabel(store.getNode(target))}`;
      if (createLink(source, target, { select: false })) {
        toast(`Linked ${name}; press ${dir === "out" ? "a" : "Shift+A"} to link another`);
      }
    }
  });
}

function toggleLoop() {
  if (blockedByPresentation()) return;
  if (ui.linkId == null) { toast("L marks a selected link as the one closing its loop: press a on a card and pick a card it links to"); return; }
  const res = useCases.toggleLoop(ui.linkId);
  if (!res.changed) return;
  afterFlagEdit();
  const l = store.getLink(ui.linkId);
  const name = `${nodeLabel(store.getNode(l.source))} → ${nodeLabel(store.getNode(l.target))}`;
  toast(res.value ? `${name} closes its loop: drawn dashed and read last` : `${name} is an ordinary cause again`);
}

function togglePredicted() {
  if (blockedByPresentation()) return;
  const node = store.getNode(ui.nodeId);
  if (node && node.type === "gate") { toast("A gate cannot be predicted: select the card it feeds"); return; }
  const res = useCases.togglePredicted(ui.nodeId);
  if (!res.changed) return;
  afterFlagEdit();
  toast(res.value ? `${nodeLabel(node)} is predicted: expected, not yet seen` : `${nodeLabel(node)} is observed`);
}

function afterFlagEdit() {
  renderNow();
  editor.showPanel(ui);
  updateStatus();
}

function reverseLink(id) {
  if (blockedByPresentation()) return;
  if (id == null) { toast("Reverse needs a selected link: press a on a card and pick one it already links to"); return; }
  if (!useCases.reverseLink(id).changed) return;
  renderer.invalidateRoutes();
  renderNow();
  editor.showPanel(ui);
  store.saveSoon();
}

/* Alt+hjkl moves the selected cards. A nudge less than NUDGE_IDLE_MS after the
   previous one, with no other edit in between, joins its undo step, so holding
   the key does not flood the history. */
const NUDGE_STEP = 20;
const NUDGE_IDLE_MS = 800;
function nudgeSelected(dir) {
  if (blockedByPresentation()) return;
  const nodes = selectedNodes();
  const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir];
  const now = Date.now();
  const sameBurst = store.revision === lastNudge.revision && now - lastNudge.at < NUDGE_IDLE_MS;
  store.commitDocument(() => {
    for (const n of nodes) { n.x += dx * NUDGE_STEP; n.y += dy * NUDGE_STEP; }
  }, { undo: !sameBurst });
  lastNudge = { revision: store.revision, at: now };
  refreshView();
  renderer.ensureVisible(store.getNode(ui.nodeId));
}

/* Reveal a card hidden by folds or isolation, select it and center it. */
function jumpTo(id) {
  useCases.revealNode(id);
  const scale = renderer.getScale();
  selectNode(id, { center: true, zoomTo: scale < 0.5 ? 0.65 : null });
  focusCanvas();
}

function editSelected() {
  if (blockedByPresentation()) return;
  editor.focusText();
}

function blockedByPresentation() {
  if (!presenting) return false;
  toast("Presenting: press v or Esc to edit again");
  return true;
}

function schedulePresentIdle() {
  clearTimeout(presentTimer);
  if (!presenting) return;
  document.body.classList.remove("present-idle");
  const hint = el("present-hint");
  if (hint) hint.hidden = false;
  presentTimer = setTimeout(() => {
    if (!presenting) return;
    document.body.classList.add("present-idle");
    if (hint) hint.hidden = true;
  }, 2000);
}
function enterPresentation() {
  if (presenting) return;
  presenting = true;
  closeLegend();
  document.body.classList.add("presenting");
  focusCanvas();
  schedulePresentIdle();
  renderNow();
}
function leavePresentation() {
  if (!presenting) return;
  presenting = false;
  clearTimeout(presentTimer);
  presentTimer = null;
  document.body.classList.remove("presenting", "present-idle");
  const hint = el("present-hint");
  if (hint) hint.hidden = true;
  editor.showPanel(ui);
  focusCanvas();
  renderNow();
}
function togglePresentation() { if (presenting) leavePresentation(); else enterPresentation(); }

function handleEscape() {
  if (walk && walk.isOpen()) { walk.close(); return; }
  if (pair && pair.handleEscape()) return;
  if (presenting) { leavePresentation(); return; }
  focusCanvas();
  if (legendOpen) { closeLegend(); return; }
  if (store.view.isolate != null) {
    if (useCases.clearIsolation().changed) refreshView();
    return;
  }
  if (ui.nodeId != null || ui.linkId != null) clearSelection();
}

function resetToDemo() {
  if (!confirm("Reset to the demo diagram? Current cards, links, folds and isolation will be cleared. Undo restores them.")) return;
  ui.nodeId = null; ui.nodeIds = new Set(); ui.linkId = null;
  resetDocument(store);
  editor.showPanel(ui);
  renderer.invalidateRoutes();
  renderNow();
  store.save();
  setTimeout(() => renderer.fitView(), 30);
}

const THEME_KEY = "boxes-and-arrows:theme";
let themeDark = false;

function applyTheme(dark) {
  themeDark = !!dark;
  document.documentElement.classList.toggle("dark", themeDark);
  const btn = el("btn-theme");
  if (btn) {
    btn.innerHTML = iconSvg(themeDark ? "Sun" : "Moon");
    btn.setAttribute("aria-pressed", themeDark ? "true" : "false");
  }
}
function toggleTheme() {
  const next = !themeDark;
  applyTheme(next);
  try { localStorage.setItem(THEME_KEY, next ? "dark" : "light"); } catch (e) { /* ignore */ }
}
function initTheme() {
  let dark = false;
  try { dark = localStorage.getItem(THEME_KEY) === "dark"; } catch (e) { /* ignore */ }
  applyTheme(dark);
}

function closeToolbarMenu(returnFocus) {
  if (!openMenuState) return;
  const { button, menu } = openMenuState;
  menu.hidden = true;
  button.setAttribute("aria-expanded", "false");
  openMenuState = null;
  if (returnFocus) button.focus();
}
function openToolbarMenu(button, menu, focusFirst) {
  if (openMenuState) closeToolbarMenu(false);
  menu.hidden = false;
  button.setAttribute("aria-expanded", "true");
  const r = button.getBoundingClientRect();
  const width = menu.offsetWidth || 210;
  let left = r.left;
  if (left + width > window.innerWidth - 8) left = window.innerWidth - width - 8;
  menu.style.left = `${Math.max(8, Math.round(left))}px`;
  menu.style.top = `${Math.round(r.bottom + 6)}px`;
  openMenuState = { button, menu };
  if (focusFirst) {
    const first = menu.querySelector("button");
    if (first) first.focus();
  }
}

function makeToolbarMenu(container, buttonId, face, menuId, items) {
  const button = document.createElement("button");
  button.id = buttonId;
  button.type = "button";
  button.className = "btn";
  button.innerHTML = buttonHtml(face);
  button.setAttribute("aria-haspopup", "menu");
  button.setAttribute("aria-expanded", "false");
  container.appendChild(button);
  const menu = document.createElement("div");
  menu.id = menuId;
  menu.className = "toolbar-menu";
  menu.setAttribute("role", "menu");
  menu.hidden = true;
  for (const cmd of items) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "btn btn-menu-item";
    item.setAttribute("role", "menuitem");
    item.appendChild(document.createTextNode(cmd.label));
    if (cmd.kbd) {
      const kbd = document.createElement("kbd");
      kbd.textContent = cmd.kbd;
      item.appendChild(kbd);
    }
    item.addEventListener("click", () => {
      closeToolbarMenu(false);
      cmd.run();
    });
    menu.appendChild(item);
  }
  document.body.appendChild(menu);
  arrowNav(menu);
  button.addEventListener("click", (event) => {
    if (openMenuState && openMenuState.button === button) closeToolbarMenu(false);
    else openToolbarMenu(button, menu, event.detail === 0);
  });
}

/* Toolbar button content: icon, label, key. Icon-only buttons (zoom, theme)
   carry the label as aria-label and the key in the title. */
function buttonHtml({ icon, label, kbd, iconOnly }) {
  return (icon ? iconSvg(icon) : "") + (iconOnly ? "" :
    `<span class="btn-label">${escapeHtml(label)}</span>${kbd ? `<kbd>${escapeHtml(kbd)}</kbd>` : ""}`);
}

function addToolbarButton(container, cmd) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = cmd.buttonId || `btn-${cmd.id}`;
  btn.title = cmd.title || cmd.label;
  btn.className = cmd.iconOnly ? "btn btn-icon" : "btn";
  btn.innerHTML = buttonHtml(cmd);
  btn.setAttribute("aria-label", cmd.label);
  btn.addEventListener("click", () => cmd.run());
  container.appendChild(btn);
  return btn;
}

function bindToolbar(commands) {
  const editBar = el("toolbar");
  const metaBar = el("meta-toolbar");
  const viewBar = el("view-toolbar");
  if (!editBar || !metaBar || !viewBar) return;
  editBar.innerHTML = "";
  metaBar.innerHTML = "";
  viewBar.innerHTML = "";

  const footerHelp = el("btn-help");
  const helpCmd = commands.byId.get("help");
  if (footerHelp && helpCmd) {
    footerHelp.title = helpCmd.title || "Show all keybindings";
    footerHelp.addEventListener("click", () => helpCmd.run());
  }

  makeToolbarMenu(editBar, "btn-new", { icon: "Plus", label: "New" }, "new-menu",
    commands.list.filter(c => c.group === "new"));
  for (const id of ["find", "undo", "redo"]) {
    const cmd = commands.byId.get(id);
    if (cmd) addToolbarButton(editBar, cmd);
  }

  makeToolbarMenu(metaBar, "btn-file", { icon: "FolderOpen", label: "File" }, "file-menu",
    commands.list.filter(c => c.group === "file"));
  const themeCmd = commands.byId.get("theme");
  if (themeCmd) addToolbarButton(metaBar, themeCmd);

  for (const id of ["legend", "focus", "fit", "zoomOut", "zoomIn"]) {
    const cmd = commands.byId.get(id);
    if (cmd) addToolbarButton(viewBar, cmd);
  }
  // The footer shares the bottom edge with the view toolbar; it ends where the toolbar starts.
  new ResizeObserver(() => document.documentElement.style
    .setProperty("--view-bar-w", `${viewBar.offsetWidth}px`)).observe(viewBar);
  const statusBar = el("status-bar");
  new ResizeObserver(() => document.documentElement.style
    .setProperty("--status-w", `${statusBar.offsetWidth}px`)).observe(statusBar);
  el("status-reservations").addEventListener("click", () => search.openReservations());

  document.addEventListener("click", (event) => {
    if (!openMenuState) return;
    if (openMenuState.menu.contains(event.target) || openMenuState.button.contains(event.target)) return;
    closeToolbarMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && openMenuState) {
      event.preventDefault();
      event.stopPropagation();
      closeToolbarMenu(true);
    }
  }, true);
}

function openFilePicker(onFile) {
  pendingFileHandler = onFile || null;
  const input = el("file-import");
  if (input) input.click();
}

function wireDropAndImport() {
  const fileInput = el("file-import");
  if (fileInput) {
    fileInput.addEventListener("change", async (event) => {
      const file = event.target.files[0];
      event.target.value = "";
      if (!file) { pendingFileHandler = null; return; }
      const handler = pendingFileHandler;
      pendingFileHandler = null;
      try { if (handler) await handler(file); else await importFile(file); }
      catch (err) { toast(err.message || "Import failed", true); }
    });
  }
  const dropOverlay = el("drop-overlay");
  let dragDepth = 0;
  function showDropOverlay(on) {
    if (!dropOverlay) return;
    dropOverlay.classList.toggle("visible", !!on);
    dropOverlay.setAttribute("aria-hidden", on ? "false" : "true");
  }
  window.addEventListener("dragenter", (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes("Files")) return;
    e.preventDefault(); dragDepth++; showDropOverlay(true);
  });
  window.addEventListener("dragover", (e) => { e.preventDefault(); });
  window.addEventListener("dragleave", () => {
    if (dragDepth > 0) dragDepth--;
    if (dragDepth === 0) showDropOverlay(false);
  });
  window.addEventListener("drop", async (e) => {
    e.preventDefault(); dragDepth = 0; showDropOverlay(false);
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file) return;
    try { await importFile(file); }
    catch (err) { toast(err.message || "Import failed", true); }
  });
}

function createLinkPreviewHandlers() {
  return {
    onLinkPreview: ({ sourceId, point, targetId }) => {
      const valid = targetId == null ? true : canLink(store.state, sourceId, targetId).ok;
      const w = renderer.screenToWorld(point.x, point.y);
      renderer.showLinkPreview(sourceId, { x: w[0], y: w[1] }, targetId, valid);
    },
    onLinkEnd: ({ sourceId, targetId }) => {
      renderer.clearLinkPreview();
      if (targetId != null) createLink(sourceId, targetId);
    },
    onLinkCancel: () => { renderer.clearLinkPreview(); }
  };
}

function createEditorHandlers() {
  return {
    requestRender: renderSoon,
    onChanged: updateStatus,
    focusCanvas,
    onGotoNode: (id) => { selectNode(id, { ensure: true }); focusCanvas(); },
    onSetKind: (ids, choice) => {
      const res = useCases.setKind(ids, choice);
      if (!res.changed) return;
      editor.showPanel(ui);
      refreshView();
      store.saveSoon();
      toast(`Set kind on ${res.count} card${res.count === 1 ? "" : "s"}`);
    },
    onNormalizeColors: (ids) => {
      const res = useCases.normalizeColorsByKind(ids);
      if (!res.changed) return;
      editor.showPanel(ui);
      refreshView();
      store.saveSoon();
      toast(`Kind colours on ${res.count} card${res.count === 1 ? "" : "s"}`);
    },
    onCollapseSelected: (ids) => {
      if (useCases.foldNodes(ids).changed) { refreshView(); editor.showPanel(ui); }
    },
    onDeleteSelected: () => deleteSelected(),
    onAddItem: (kind) => addItemToSelection(kind),
    onEditReservation: (id, patch) => { useCases.updateReservation(id, patch); afterItemEdit(); },
    onDeleteReservation: (id) => { useCases.deleteReservation(id); afterItemEdit(true); toast("Deleted the reservation · u to undo"); },
    onEditReference: (target, refId, patch) => { useCases.updateReference(target, refId, patch); afterItemEdit(); },
    onDeleteReference: (target, refId) => { useCases.deleteReference(target, refId); afterItemEdit(true); toast("Deleted the evidence · u to undo"); },
    // Nothing typed into a new item: take back the add, or delete it if other edits followed.
    onDiscardItem: (fresh) => {
      if (store.revision === fresh.revision) store.undo();
      else if (fresh.kind === "reservation") useCases.deleteReservation(fresh.id);
      else useCases.deleteReference(fresh.target, fresh.id);
      afterItemEdit(true);
    },
    onFoldSelected: (id) => toggleCollapse(id),
    onIsolateSelected: (id) => toggleIsolate(id),
    onReverseLink: reverseLink,
    onToggleLoop: toggleLoop,
    onTogglePredicted: togglePredicted,
    onFieldLeave: (node, field) => { if (pair) pair.onFieldLeave(node, field); }
  };
}

function createSearchOptions() {
  return {
    getState: () => store.state,
    getView: viewOf,
    getKindFilter: () => ui.kindFilter,
    getCommands: () => commands.list,
    onPick: jumpTo,
    onClose: () => focusCanvas()
  };
}

function setupCanvasTools() {
  renderer = createRenderer({
    onBackgroundDblClick: (x, y, shiftKey) => {
      if (blockedByPresentation()) return;
      addNodeAt(x, y, shiftKey ? "gate" : "card", shiftKey ? "AND" : "");
    },
    onNodeHover: (id) => {
      if (ui.hoverNodeId === id) return;
      ui.hoverNodeId = id;
      renderSoon();
    },
    onZoom: () => { if (nodeTools) nodeTools.update(); if (pair) pair.onRender(); },
    onPositionsChanged: () => { if (nodeTools) nodeTools.update(); }
  });
  nodeTools = createNodeTools({
    overlay: el("node-tools-layer"),
    getNode: (id) => store.getNode(id),
    getSize: (node) => renderer.drawnSize(node.id) || getSize(node),
    getView: viewOf,
    getToolModel: (node) => toolModel(node, store.state, viewOf() || store.getViewModel()),
    getTransform: () => renderer.getTransform(),
    getSelection: () => ui,
    isNodeShown: (id) => {
      if (!ui.kindFilter) return true;
      const n = store.getNode(id);
      return !!n && n.kind === ui.kindFilter;
    },
    // A fold that hides pending partner items gets a teal dot on its badge.
    getPartnerFolds: () => ui.partnerMarks === false || ui.walking ? new Set() : BA.ghostVisibility(store.state, store.getViewModel(), ui).hiddenFoldTargets,
    onAction: (action, id) => {
      if (action === "fold" || action === "badge-expand") toggleCollapse(id);
      else if (action === "isolate") toggleIsolate(id);
      else if (action === "link") pickLink("out", id);
    },
    onLinkStart: (id, event) => {
      if (blockedByPresentation()) return;
      if (linkGesture) linkGesture.startFromEvent(id, event);
    }
  });
  const linkPreview = createLinkPreviewHandlers();
  const controller = createGestureController({
    threshold: DRAG_THRESHOLD,
    handlers: Object.assign({
      canDrag: () => !blockedByPresentation(),
      getSelection: () => [...ui.nodeIds],
      getPrimary: () => ui.nodeId,
      onSelectOnly: (id) => selectNode(id),
      onNodeSelect: (id) => selectNode(id),
      onNodeMulti: (id) => toggleNodeSelection(id),
      onNodeShiftLink: (primaryId, id) => createLink(primaryId, id),
      onLinkSelect: (id) => selectLink(id),
      onBackgroundClick: () => {
        if (ui.nodeId != null || ui.linkId != null || ui.nodeIds.size) clearSelection();
      },
      onDragStart: (ids, pressedId) => { store.beforeChange(); renderer.beginDrag(ids, pressedId); },
      onDragMove: (dx, dy) => renderer.dragMove(dx, dy),
      onDragEnd: (ids, pressedId) => {
        renderer.endDrag();
        const node = store.getNode(pressedId);
        if (node) pushNeighbors(store.state.nodes, node);
        refreshView();
        store.saveSoon();
      },
      onDragCancel: () => { renderer.cancelDrag(); store.undo(); refreshView(); }
    }, linkPreview)
  });
  bindCanvasGestures({ svgEl: el("canvas"), controller });
  linkGesture = createLinkGestureBinding({ controller, hitTest: selection.linkHitTest });
}

function jumpToLink(id) {
  const l = store.getLink(id);
  if (!l) return;
  selectLink(id);
  useCases.revealNode(l.source);
  useCases.revealNode(l.target);
  const s = store.getNode(l.source), t = store.getNode(l.target);
  if (s && t) renderer.centerOn((s.x + t.x) / 2, (s.y + t.y) / 2, 220);
  refreshView();
  focusCanvas();
}

function restoreSelectionSnapshot(sel) {
  if (!sel) return;
  if (sel.linkId != null) { selectLink(sel.linkId); return; }
  const ids = Array.isArray(sel.nodeIds) ? sel.nodeIds.filter(id => store.getNode(id)) : [];
  if (ids.length > 1) {
    ui.nodeIds = new Set(ids);
    ui.nodeId = sel.nodeId != null && ids.includes(sel.nodeId) ? sel.nodeId : ids[0];
    ui.linkId = null;
    renderNow();
    editor.showPanel(ui);
    return;
  }
  if (sel.nodeId != null && store.getNode(sel.nodeId)) {
    selectNode(sel.nodeId, { ensure: true });
    return;
  }
  clearSelection();
}

function createCommandActions() {
  const editAction = withCard("Edit", editSelected, { one: true });
  const linkAction = withCard("Link", (dir) => pickLink(dir), { one: true });
  return {
    find: () => search.open(),
    findReservations: () => search.openReservations(),
    palette: () => search.openCommands(),
    searchNext: (step) => {
      const id = search.nextMatch(step, ui.nodeId);
      if (id == null) toast("Nothing to repeat: press / to find first");
      else jumpTo(id);
    },
    link: (dir) => {
      if (ui.reviewItemId != null && dir === "in") { pair.acceptProposalFocused(); return; }
      linkAction(dir);
    },
    reverse: () => {
      if (ui.reviewItemId != null) { pair.rebaseFocused(); return; }
      reverseLink(ui.linkId);
    },
    nudge: withCard("Nudge", nudgeSelected),
    extend: (dir) => moveSelection(dir, { extend: true }),
    help: () => help.toggle(),
    edit: (mode) => {
      if (ui.reviewItemId != null) {
        if (mode === "enter") pair.acceptFocused();
        else pair.editFocused();
        return;
      }
      editAction(mode);
    },
    newOut: () => {
      if (ui.reviewItemId != null) { pair.jumpFocused(); return; }
      addNewLinked("out");
    },
    newIn: () => addNewLinked("in"),
    yank: withCard("Yank", yankSelected),
    toggleLoop,
    togglePredicted: withCard("Predicted", togglePredicted, { one: true }),
    paste: (above) => pasteYanked(above),
    addGate: () => {
      const spot = freeSpotAtCenter("gate");
      addNodeAt(spot.x, spot.y, "gate", "AND");
    },
    focus: (...args) => {
      const pt = ui.reviewItemId != null ? pair.focusedPoint() : null;
      if (pt) renderer.centerOn(pt.x, pt.y, 220, 0.8);
      else withCard("Focus", focusSelected)(...args);
    },
    fit: () => renderer.fitView(),
    zoom: (factor) => renderer.zoomBy(factor),
    undo, redo,
    importFile: () => openFilePicker(),
    exportJson: () => { const name = exportDiagramFile(store); toast(`Exported ${name}`); },
    exportChanges: () => { const name = exportChangesFile(store); toast(`Exported ${name}`); },
    toggleTheme,
    reset: resetToDemo,
    move: (dir) => moveSelection(dir),
    selectAll: selectAllNodes,
    escape: handleEscape,
    present: togglePresentation,
    showAll,
    legend: toggleLegend,
    foldSelected: withCard("Fold", () => toggleCollapse(ui.nodeId)),
    isolateSelected: withCard("Isolate", () => toggleIsolate(ui.nodeId)),
    tab: (fromEnd) => {
      if (ui.reviewItemId != null) { pair.flipRevision(); return true; }
      const active = document.activeElement;
      if (active && active !== document.body && active !== el("canvas")) return false;
      return editor.focusInitialField(fromEnd);
    },
    delete: () => {
      if (ui.reviewItemId != null) { pair.rejectFocused(); return; }
      deleteSelected();
    },
    partnerTalk: () => { if (ui.reviewItemId != null) pair.replyFocused(); else pair.startTalk(); },
    partnerTranscript: () => pair.toggleTranscript(),
    partnerNext: (step) => pair.nextPending(step || 1),
    partnerReview: () => pair.openReview(),
    partnerVerb: (name, arg) => pair.verb(name, arg),
    addReservation: () => addItemToSelection("reservation"),
    addEvidence: () => addItemToSelection("evidence"),
    partnerMarks: () => pair.toggleMarks(),
    partnerJump: () => pair.jumpPartner(),
    partnerStop: () => pair.stopRun(),
    partnerSetup: () => pair.openSetup(),
    partnerRemember: (text) => (text ? pair.remember(text) : pair.startTalk(null, { mode: "remember" })),
    partnerLevel: (level) => pair.setInitiative(level),
    partnerAccept: () => pair.acceptFocused(),
    partnerReject: () => pair.rejectFocused(),
    partnerEditItem: () => pair.editFocused(),
    partnerAcceptAll: () => pair.acceptProposalFocused(),
    partnerRejectAll: () => pair.rejectProposalFocused(),
    partnerRebase: () => pair.rebaseFocused(),
    partnerVersions: () => pair.flipRevision(),
    partnerJumpItem: () => pair.jumpFocused(),
    walk: (arg) => { if (walk.atEnd() && !arg) walk.again(); else if (walk.isOpen() && !arg) walk.close(); else walk.start(arg); },
    walkKey: (id, arg) => walk.run(id, arg),
    coverage: toggleCoverage,
    voice: (arg) => walk.voice(arg)
  };
}

function bindGlobalEvents() {
  window.addEventListener("resize", () => {
    positionViewStrip();
    if (legendOpen) positionLegend();
  });
  window.addEventListener("pointermove", () => { if (presenting) schedulePresentIdle(); }, { passive: true });
  window.addEventListener("keydown", () => { if (presenting) schedulePresentIdle(); }, true);
  document.addEventListener("mousedown", (event) => {
    if (!legendOpen) return;
    if (event.target.closest && (event.target.closest("#legend") || event.target.closest("#btn-legend"))) return;
    closeLegend();
  });
  document.addEventListener("click", (event) => {
    const btn = event.target.closest && event.target.closest("button");
    if (btn && (btn.closest("#panel") || btn.closest(".toolbar"))) setTimeout(() => btn.blur(), 0);
  });
}

function boot() {
  store.onSave = () => { updateStatus(); };
  useCases = createActions({ store, notify: toast });
  setupCanvasTools();
  editor = createEditor(createEditorHandlers());
  search = createSearch(createSearchOptions());
  commands = createCommands(createCommandActions());
  help = createHelp({ commands, onClose: () => focusCanvas() });
  createKeyboard({
    commands,
    isBlocked: () => help.isOpen(),
    onCloseOverlay: () => {
      if (help.isOpen()) help.close();
      focusCanvas();
    },
    onEscape: handleEscape
  });
  bindToolbar(commands);
  arrowNav(el("legend"));
  initTheme();
  bindGlobalEvents();
  wireDropAndImport();
  if (!store.loadFromStorage()) store.loadState(demoDocument(), emptyView());
  pair = BA.createPairController({
    store, ui, notify: toast, requestRender: renderSoon, focusCanvas,
    getRenderer: () => renderer, getEditor: () => editor, getCommands: () => commands,
    revealNode: (id) => useCases.revealNode(id),
    jumpToNode: jumpTo, jumpToLink,
    restoreSelection: restoreSelectionSnapshot
  });
  walk = BA.createWalk({
    store, ui, notify: toast, requestRender: renderSoon,
    // A reading about one arrow selects that arrow, so x and r act on it.
    show: (id, linkId) => { selectNode(id, { center: true }); if (linkId != null) selectLink(linkId); editor.showPanel(ui); renderSoon(); },
    getScope: walkScope, getCommands: () => commands, partner: walkPartner(),
    isBlocked: () => help.isOpen() || (pair && pair.isReviewOpen()),
    isPresenting: () => presenting,
    // The reading sat centred above the box; it stays centred once the box is gone.
    onClose: (reservedBottom) => {
      walkChip.rev = -1;
      const [x, y] = renderer.screenToWorld(BA.viewport.virtualCenter.x, reservedBottom / 2);
      renderer.centerOn(x, y);
      focusCanvas();
    }
  });
  el("walk-chip").addEventListener("click", () => walk.start());
  editor.showPanel(ui);
  renderNow();
  setTimeout(() => renderer.fitView(), 50);
}

boot();
})(window.BA = window.BA || {});
