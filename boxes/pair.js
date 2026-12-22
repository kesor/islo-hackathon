(function (BA) {
/* Pair composition: wires proposal rules, the partner agent and the partner
   views into the controller app.js uses. */

const {
  nodeLabel, findNode, itemById, staleReason, itemIsStale,
  pendingItems, pendingCount, orderedPendingItems, ghostAnchorPoint, nodeTargetId,
  applyItem, acceptAllProposal, rejectItem, rejectAllProposal,
  withdrawProposal, reviseProposal, reconcileStale, itemOpLabel, itemSummary, resolveTarget, targetLabel,
  createPartnerAgent, createPartnerViews
} = BA;

function createPairController(opts) {
  const { store, ui, notify = () => {}, requestRender = () => {}, focusCanvas = () => {},
    getRenderer = () => null, getEditor = () => null, getCommands = () => null,
    revealNode = () => {}, jumpToNode = () => {}, jumpToLink = () => {}, getSelection = () => ui } = opts;

  const el = (id) => document.getElementById(id);
  let views = null;
  let reviewCounts = { accepted: 0, rejected: 0 };

  function nodeById(id) { return store.getNode(id); }
  function linkById(id) { return store.getLink(id); }
  function labelOfNode(id) { const n = nodeById(id); return n ? nodeLabel(n) : `#${id}`; }
  function linkLabel(l) {
    if (!l) return "link";
    const s = nodeById(l.source), t = nodeById(l.target);
    return `${nodeLabel(s, l.source)}→${nodeLabel(t, l.target)}`;
  }
  function findItem(itemId) { return itemById(store.state, itemId); }
  function currentPending() { return pendingItems(store.state); }

  function selectionPoint() {
    if (ui.linkId != null) {
      const l = linkById(ui.linkId);
      if (l) {
        const s = nodeById(l.source), t = nodeById(l.target);
        if (s && t) return { x: (s.x + t.x) / 2, y: (s.y + t.y) / 2 };
      }
    }
    if (ui.nodeId != null) {
      const n = nodeById(ui.nodeId);
      if (n) return { x: n.x, y: n.y };
    }
    const r = getRenderer();
    if (r && r.viewCenterWorld) {
      const c = r.viewCenterWorld();
      if (c) return { x: c[0], y: c[1] };
    }
    return { x: 0, y: 0 };
  }

  function selectedNodeIds() {
    if (ui.nodeIds && ui.nodeIds.size) return [...ui.nodeIds];
    return ui.nodeId != null ? [ui.nodeId] : [];
  }

  function anchorFromSelection() {
    if (ui.reviewItemId) {
      const found = findItem(ui.reviewItemId);
      if (found) {
        const spec = found.item.node || {};
        const label = found.item.op === "addNode"
          ? (spec.header || spec.text || "new card")
          : found.item.op === "addLink"
            ? `${found.item.source}→${found.item.target}`
            : targetLabel(store.state, found.item.target || (found.item.node != null ? { node: found.item.node } : null));
        return { kind: "item", itemId: found.item.id, proposalId: found.proposal.id, label };
      }
    }
    if (ui.linkId != null) {
      const l = linkById(ui.linkId);
      return { kind: "link", linkId: ui.linkId, label: linkLabel(l) };
    }
    const ids = selectedNodeIds();
    if (ids.length > 1) return { kind: "multi", nodeIds: ids, label: `${ids.length} cards` };
    if (ids.length === 1) return { kind: "node", nodeId: ids[0], label: labelOfNode(ids[0]) };
    return { kind: "view", label: "view" };
  }

  function anchorChipText(anchor) {
    if (!anchor) return "@view";
    if (anchor.kind === "tree") return "@tree";
    if (anchor.kind === "view") return "@view";
    if (anchor.kind === "node") return `@${anchor.label || labelOfNode(anchor.nodeId)}`;
    if (anchor.kind === "link") return `@${anchor.label || "link"}`;
    if (anchor.kind === "multi") return `@${anchor.nodeIds ? anchor.nodeIds.length : ""} cards`.replace("@ cards", "@0 cards");
    if (anchor.kind === "item") return `@${anchor.label || anchor.itemId} ghost`;
    return "@view";
  }

  function threadAnchorOf(anchor) {
    if (!anchor) return null;
    if (anchor.kind === "node") return { node: anchor.nodeId };
    if (anchor.kind === "link") return { link: anchor.linkId };
    if (anchor.kind === "item" || anchor.kind === "proposal") return { proposal: anchor.proposalId };
    return null;
  }

  function describeAnchor(anchor) {
    if (!anchor) return "the visible tree";
    if (anchor.kind === "node") {
      const n = nodeById(anchor.nodeId);
      return n ? `card ${nodeLabel(n)} (id ${n.id})` : `card #${anchor.nodeId}`;
    }
    if (anchor.kind === "link") {
      const l = linkById(anchor.linkId);
      return l ? `link ${linkLabel(l)} (link id ${l.id})` : `link ${anchor.linkId}`;
    }
    if (anchor.kind === "multi") {
      return `cards ${(anchor.nodeIds || []).map(labelOfNode).join(", ")} (ids ${(anchor.nodeIds || []).join(", ")})`;
    }
    if (anchor.kind === "item") {
      const found = findItem(anchor.itemId);
      if (found) return `pending item ${found.item.id} in proposal ${found.proposal.id}: ${itemOpLabel(found.item)} ${itemSummary(store.state, found.proposal, found.item)}`;
      return `pending item ${anchor.itemId}`;
    }
    if (anchor.kind === "tree") return "the whole tree";
    return "the visible tree";
  }

  function addThreadMessage(anchor, by, text, mentions) {
    const tAnchor = anchor;
    store.commitDocument(state => {
      let th = (state.threads || []).find(t =>
        JSON.stringify(t.anchor || null) === JSON.stringify(tAnchor || null));
      if (!th) {
        th = BA.makeThread({ id: `t${state.nextThreadId++}`, anchor: tAnchor, messages: [] });
        state.threads.push(th);
      }
      th.messages.push({
        by: by === "partner" ? "partner" : "you",
        text,
        mentions: Array.isArray(mentions) ? mentions : [],
        at: Date.now()
      });
    }, { undo: false, save: true });
    if (views) {
      if (views.isTranscriptOpen()) views.renderTranscript();
      if (tAnchor && (tAnchor.node != null || tAnchor.link != null) && !(agent && agent.state().running)) {
        const ed = getEditor();
        if (ed) ed.showPanel(ui);
      }
    }
  }

  function refreshPanels() {
    const ed = getEditor();
    if (ed) ed.showPanel(ui);
  }

  function refreshAll() { if (views) views.refreshAll(); }
  function refreshStatus() { if (views) views.refreshStatus(); }
  function reconcile() {
    const changed = reconcileStale(store);
    if (changed && views && views.isReviewOpen()) views.renderReview();
  }

  let agent = createPartnerAgent({
    store, ui, notify, requestRender,
    setStatus: (patch) => { if (views) views.setStatus(patch); },
    refreshStatus,
    refreshPanels,
    setPoint: (targets, text) => { if (views) views.pointAt(targets, text); },
    partnerToast: (text, mentions) => { if (views) views.partnerToast(text, mentions); },
    addThreadMessage, threadAnchorOf,
    anchorFromSelection, describeAnchor, labelOfNode
  });

  /* ---- review loop ---- */

  function focusItem(itemId, { reveal = true } = {}) {
    reconcile();
    if (itemId == null) {
      ui.reviewItemId = null;
      refreshAll();
      return;
    }
    const found = findItem(itemId);
    if (!found) { ui.reviewItemId = null; refreshAll(); return; }
    ui.reviewItemId = itemId;
    ui.ghostVersion = null;
    if (reveal) {
      const pt = ghostAnchorPoint(store.state, found.proposal, found.item);
      // Every real card the item touches, so a ghost arrow into a fold is seen.
      const it = found.item;
      const link = typeof it.link === "number" ? store.getLink(it.link) : null;
      const ends = [nodeTargetId(it), it.source, it.target, link && link.source, link && link.target];
      for (const id of ends) if (typeof id === "number" && store.getNode(id) && store.getViewModel().isHidden(id)) revealNode(id);
      if (pt) {
        const r = getRenderer();
        const hasGhostCard = found.item.op === "addNode" ||
          (found.item.op === "addLink" && (typeof found.item.source === "string" || typeof found.item.target === "string"));
        if (r && hasGhostCard && r.centerOn) {
          r.centerOn(pt.x, pt.y, 220);
        } else if (r && r.ensureVisible) {
          r.ensureVisible({ x: pt.x, y: pt.y });
        }
      }
    }
    refreshAll();
  }

  function pendingOrder() {
    return orderedPendingItems(store.state, selectionPoint());
  }

  function nextPending(dir = 1) {
    reconcile();
    const list = pendingOrder();
    if (!list.length) {
      ui.reviewItemId = null;
      refreshAll();
      notify("No pending partner items: press Space to ask the partner");
      return null;
    }
    const at = list.findIndex(e => e.item.id === ui.reviewItemId);
    let next;
    if (at < 0) next = dir > 0 ? 0 : list.length - 1;
    else next = (at + dir + list.length) % list.length;
    focusItem(list[next].item.id);
    return list[next].item.id;
  }

  function afterDecision(result, accepted) {
    if (!result || !result.ok) return false;
    if (accepted) reviewCounts.accepted += (result.items ? result.items.length : 1);
    else reviewCounts.rejected += (result.items ? result.items.length : 1);
    refreshAll();
    const remaining = pendingCount(store.state);
    if (remaining === 0 && ui.reviewItemId) {
      ui.reviewItemId = null;
      const msg = `Review done · ${reviewCounts.accepted} accepted, ${reviewCounts.rejected} rejected`;
      notify(msg);
      if (views && views.isReviewOpen()) views.renderReview();
    } else if (ui.reviewItemId) {
      const list = pendingOrder();
      const at = list.findIndex(e => e.item.id === ui.reviewItemId);
      const next = list.length ? list[(at >= 0 ? at : 0) % list.length] : null;
      const current = findItem(ui.reviewItemId);
      if (next && (!current || current.item.status !== "pending")) focusItem(next.item.id);
    }
    return true;
  }

  function recordDecisionMessage(proposalId, text) {
    if (!proposalId) return;
    addThreadMessage({ proposal: proposalId }, "you", text, []);
  }

  function acceptFocused(itemId = ui.reviewItemId, { edits = [] } = {}) {
    if (!itemId) { notify("No partner item focused: press ] to focus one"); return false; }
    const found = findItem(itemId);
    if (!found) { notify("That partner item is gone"); ui.reviewItemId = null; refreshAll(); return false; }
    if (itemIsStale(store.state, found.proposal, found.item)) {
      const reason = found.item.status === "pending" ? staleReason(store.state, found.proposal, found.item) : (found.item.decisionReason || "changed");
      notify(`Stale: ${reason || "changed since"} · r rebase · x reject`);
      return false;
    }
    if (ui.ghostVersion && ui.ghostVersion.itemId === itemId) {
      notify("This is an older version: Tab until the newest shows, then Enter accepts it, or Space asks the partner to go back to this one");
      return false;
    }
    const res = applyItem(store, found.proposal.id, itemId, { edits });
    if (!res.ok) { notify(`Cannot accept: ${res.reason || "blocked"}${found.item.status !== "pending" ? " · u undoes it, ] goes to the next pending item" : ""}`); return false; }
    const names = res.items.map(it => it.op === "addNode" && it.node ? (it.node.header || "new card") : (it.op === "addLink" ? "link" : null)).filter(Boolean);
    const summary = res.items.length > 1
      ? `Accepted ${res.items.length} items${names.length ? ` (${names.join(", ")})` : ""}`
      : "";
    agent.queueFeedback(summary || `You accepted item ${itemId}.`);
    recordDecisionMessage(found.proposal.id, `Accepted ${itemId}${summary ? ` — ${summary}` : ""}`);
    if (summary) notify(summary);
    afterDecision(res, true);
    return true;
  }

  function rejectFocused(itemId = ui.reviewItemId, reason = "") {
    if (!itemId) { notify("No partner item focused: press ] to focus one"); return false; }
    const found = findItem(itemId);
    if (!found) { notify("That partner item is gone"); ui.reviewItemId = null; refreshAll(); return false; }
    const res = rejectItem(store, found.proposal.id, itemId, reason);
    if (!res.ok) { notify(`Cannot reject: ${res.reason || "blocked"}${found.item.status !== "pending" ? " · u undoes it, ] goes to the next pending item" : ""}`); return false; }
    const count = res.items.length;
    agent.queueFeedback(`You rejected item ${itemId}${reason ? `: ${reason}` : ""}.`);
    recordDecisionMessage(found.proposal.id, `Rejected ${itemId}${reason ? ` — ${reason}` : ""}`);
    notify(`Rejected${count > 1 ? ` ${count} items` : ""} · u to undo`);
    // Move focus to the next pending item instead of acting on a rejected one.
    ui.reviewItemId = null;
    afterDecision(res, false);
    if (pendingCount(store.state) > 0) nextPending(1);
    return true;
  }

  function acceptProposalFocused() {
    const itemId = ui.reviewItemId;
    if (!itemId) { notify("No partner item focused: press ] to focus one"); return false; }
    const found = findItem(itemId);
    if (!found) return false;
    const res = acceptAllProposal(store, found.proposal.id);
    if (!res.ok) { notify(`Cannot accept proposal: ${res.reason || "blocked"}`); return false; }
    agent.queueFeedback(`You accepted the whole proposal ${found.proposal.id}.`);
    recordDecisionMessage(found.proposal.id, `Accepted the whole proposal (${res.items.length} items)`);
    notify(`Accepted ${res.items.length} items`);
    ui.reviewItemId = null;
    afterDecision(res, true);
    if (pendingCount(store.state) > 0) nextPending(1);
    return true;
  }

  function rejectProposalFocused() {
    const itemId = ui.reviewItemId;
    if (!itemId) { notify("No partner item focused: press ] to focus one"); return false; }
    const found = findItem(itemId);
    if (!found) return false;
    const res = rejectAllProposal(store, found.proposal.id);
    if (!res.ok) { notify(`Cannot reject proposal: ${res.reason || "blocked"}`); return false; }
    agent.queueFeedback(`You rejected the whole proposal ${found.proposal.id}.`);
    recordDecisionMessage(found.proposal.id, `Rejected the whole proposal (${res.items.length} items)`);
    notify(`Rejected ${res.items.length} items · u to undo`);
    ui.reviewItemId = null;
    afterDecision(res, false);
    if (pendingCount(store.state) > 0) nextPending(1);
    return true;
  }

  function flipRevision() {
    const found = ui.reviewItemId ? findItem(ui.reviewItemId) : null;
    if (!found) return;
    const snaps = Array.isArray(found.item.history) ? found.item.history : [];
    if (!snaps.length) { notify("This item has only one version"); return; }
    const current = ui.ghostVersion && ui.ghostVersion.itemId === found.item.id ? ui.ghostVersion.index : 0;
    const next = (current + 1) % (snaps.length + 1);
    if (next === 0) ui.ghostVersion = null;
    else ui.ghostVersion = { itemId: found.item.id, index: next, snapshot: snaps[snaps.length - next] };
    refreshAll();
  }

  views = createPartnerViews({
    store, ui, el, notify, requestRender, focusCanvas, getRenderer, getCommands, revealNode,
    jumpToNode, jumpToLink, restoreSelection: opts.restoreSelection,
    agent,
    actions: {
      anchorFromSelection, anchorChipText, threadAnchorOf, describeAnchor,
      addThreadMessage, refreshPanels, reconcile,
      focusItem, nextPending, acceptFocused, rejectFocused,
      acceptProposalFocused, rejectProposalFocused, flipRevision
    }
  });

  /* Where the focused item sits on the canvas, for z (Focus). */
  function focusedPoint() {
    const found = ui.reviewItemId != null ? findItem(ui.reviewItemId) : null;
    return found ? ghostAnchorPoint(store.state, found.proposal, found.item) : null;
  }

  function jumpFocused() {
    const itemId = ui.reviewItemId;
    if (!itemId) { notify("No partner item focused: press ] to focus one"); return; }
    focusItem(itemId, { reveal: true });
    focusCanvas();
  }

  function pendingPosition() {
    const list = orderedPendingItems(store.state, selectionPoint());
    const at = list.findIndex(e => e.item.id === ui.reviewItemId);
    return { index: at < 0 ? null : at + 1, total: list.length };
  }

  function rebaseFocused() {
    const itemId = ui.reviewItemId;
    const found = itemId ? findItem(itemId) : null;
    if (!found) { notify("No partner item focused: press ] to focus one"); return; }
    if (!BA.loadProviderConfig()) { notify("No partner provider: run :partner setup to add the gateway URL, model and token, then r again"); return; }
    const reason = staleReason(store.state, found.proposal, found.item) || (found.item.decisionReason || "changed since");
    addThreadMessage({ proposal: found.proposal.id }, "you", `Rebase item ${itemId}: ${reason}`, []);
    agent.runAgent({
      userText: `Item ${itemId} in proposal ${found.proposal.id} is stale: ${reason}.\nCurrent item: ${itemOpLabel(found.item)} ${itemSummary(store.state, found.proposal, found.item)}.\nCall tree_view and tree_read on the current tree, then revise(proposalId="${found.proposal.id}", items=[{id:"${itemId}", ...}]) against the current wording/values, or withdraw(proposalId="${found.proposal.id}") if it no longer makes sense.`,
      anchor: { kind: "item", itemId, proposalId: found.proposal.id },
      kind: "rebase"
    });
  }

  function replyFocused() {
    const itemId = ui.reviewItemId;
    const found = itemId ? findItem(itemId) : null;
    if (!found) { notify("No partner item focused: press ] to focus one"); return; }
    const label = found.item.op === "addNode" ? (found.item.node.header || "new card") : found.item.op === "addLink"
      ? `${found.item.source}→${found.item.target}` : itemSummary(store.state, found.proposal, found.item).slice(0, 16);
    if (!ui.thinkingItemIds) ui.thinkingItemIds = new Set();
    views.startTalk({ kind: "item", itemId, proposalId: found.proposal.id, label }, { mode: "talk" });
  }

  function replyTextToItem(text, anchor) {
    ui.thinkingItemIds = ui.thinkingItemIds || new Set();
    if (anchor && anchor.itemId) ui.thinkingItemIds.add(anchor.itemId);
    requestRender();
  }

  /* ---- watch mode ---- */

  function watchIssuesFor(node) {
    if (!node) return [];
    const issues = [];
    const text = String(node.text || "");
    const lower = text.toLowerCase();
    const header = (node.header || "").trim();
    if (header && store.state.nodes.some(n => n.id !== node.id && (n.header || "").trim().toLowerCase() === header.toLowerCase())) {
      issues.push("duplicate header");
    }
    if (/\b([a-z]+)\s+and\s+([a-z]+)\b/i.test(text) && lower.includes(" and ")) {
      const clauses = text.split(/\s+and\s+/i);
      if (clauses.length === 2 && clauses[0].trim().split(/\s+/).length > 2 && clauses[1].trim().split(/\s+/).length > 2) {
        issues.push("compound: two states joined with 'and'");
      }
    }
    if (/\b(lack of|lacks|missing|without|no\s+\w+|not enough)\b/i.test(text)) {
      issues.push("missing-solution phrasing: names what is absent instead of a present state");
    }
    if (/\b(maybe|might|perhaps|usually|often|sometimes|soon|fast|slow|better|worse|poor|good|many|few|some)\b/i.test(text)) {
      issues.push("tentative or unmeasurable wording");
    }
    if (/\b(reviewers?|developers?|engineers?|managers?|teams?|people)\b/i.test(text) && /\b(are|is|do|don't|will|won't|slow|busy|lazy|forget|ignore)\b/i.test(text)) {
      issues.push("people as cause: name the measurable action or state instead");
    }
    return issues;
  }

  function onFieldLeave(node, field) {
    if (!node || agent.state().initiative !== "watch") return;
    if (field !== "text" && field !== "header") return;
    const issues = watchIssuesFor(node);
    if (!ui.watchIssues) ui.watchIssues = new Map();
    if (issues.length) ui.watchIssues.set(node.id, issues);
    else ui.watchIssues.delete(node.id);
    requestRender();
  }

  function handleEscape() {
    if (views.handleEscape()) return true;
    if (ui.reviewItemId) {
      ui.reviewItemId = null;
      ui.ghostVersion = null;
      refreshAll();
      return true;
    }
    return false;
  }

  views.bindGlobal();
  if (!BA.pair) BA.pair = {};
  Object.assign(BA.pair, {
    controller: {
      status: () => views.getStatus(),
      running: () => agent.state().running
    }
  });

  return {
    verb: agent.verb,
    startTalk: views.startTalk, closeTalk: views.closeTalk, sendTalk: views.sendTalk,
    stopRun: agent.stopRun, stop: agent.stopRun,
    setInitiative: agent.setInitiative, remember: agent.remember,
    openSetup: views.openSetup, closeSetup: views.closeSetup,
    focusItem, focusedPoint,
    openReview: views.openReview, closeReview: views.closeReview, isReviewOpen: views.isReviewOpen,
    openTranscript: views.openTranscript, closeTranscript: views.closeTranscript, toggleTranscript: views.toggleTranscript,
    nextPending, prevPending: () => nextPending(-1),
    acceptFocused, rejectFocused, acceptProposalFocused, rejectProposalFocused,
    editFocused: views.openGhostEdit, replyFocused, flipRevision, rebaseFocused,
    toggleMarks: views.toggleMarks, jumpPartner: views.jumpPartner, jumpFocused, handleEscape,
    pendingPosition,
    onFieldLeave, onRender: views.onRender, stripChipSpecs: views.stripChipSpecs,
    reconcile, refreshStatus, refreshAll,
    toggleReviewFold: views.toggleReviewFold
  };
}

Object.assign(BA, { createPairController });
})(window.BA = window.BA || {});
