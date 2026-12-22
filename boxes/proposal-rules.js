(function (BA) {
/* Pair: proposals as document data, validation, staleness, apply/reject,
   review order, word diff and the tree as text for the agent. No DOM. */

const { nodeLabel, nodeOriginal, nodeSourceId, nodeSourceType } = BA;

const CLR_LABELS = {
  0: "Uncategorized", 1: "Clarity", 2: "Entity existence", 3: "Causality",
  4: "Additional cause", 5: "Insufficiency", 6: "Reversal", 7: "Predicted effect", 8: "Tautology"
};
const CLR_GLYPHS = { 0: "◇", 1: "①", 2: "②", 3: "③", 4: "④", 5: "⑤", 6: "⑥", 7: "⑦", 8: "⑧" };

function nodeStamp(state, id) {
  const n = state.nodes.find(x => x.id === id);
  if (!n) return null;
  return {
    type: n.type,
    header: n.header || "",
    text: n.text || "",
    kind: n.kind,
    gateKind: n.gateKind || null,
    width: n.width == null ? null : n.width
  };
}

function linkStamp(state, id) {
  const l = state.links.find(x => x.id === id);
  if (!l) return null;
  return {
    source: l.source,
    target: l.target,
    color: l.color || "",
    claim: l.claim ? { ifText: l.claim.ifText || "", because: l.claim.because || "" } : null
  };
}

function referenceStamp(ref) {
  if (!ref) return null;
  return {
    source: ref.source || "", url: ref.url || "", locator: ref.locator || "",
    quote: ref.quote || "", grade: ref.grade || "", verified: !!ref.verified
  };
}

function reservationStamp(r) {
  if (!r) return null;
  return {
    category: r.category, text: r.text || "", settle: r.settle || "",
    status: r.status || "open", answer: r.answer == null ? null : r.answer
  };
}

function findNode(state, value) {
  if (value == null) return null;
  if (typeof value === "number" && Number.isFinite(value)) return state.nodes.find(n => n.id === value) || null;
  if (typeof value === "string") {
    const s = value.trim();
    if (/^\d+$/.test(s)) return state.nodes.find(n => n.id === Number(s)) || null;
    const lower = s.toLowerCase();
    return state.nodes.find(n => (n.header || "").toLowerCase() === lower ||
      (nodeSourceId(n) || "").toLowerCase() === lower) || null;
  }
  return null;
}

function findLink(state, value) {
  if (value == null) return null;
  if (typeof value === "number" && Number.isFinite(value)) return state.links.find(l => l.id === value) || null;
  if (typeof value === "string") {
    const s = value.trim();
    if (/^\d+$/.test(s)) return state.links.find(l => l.id === Number(s)) || null;
    const m = s.match(/^(.+?)\s*(?:→|->)\s*(.+)$/);
    if (m) {
      const source = findNode(state, m[1]);
      const target = findNode(state, m[2]);
      if (source && target) {
        return state.links.find(l => l.source === source.id && l.target === target.id) || null;
      }
    }
  }
  return null;
}

function proposalById(state, id) {
  return (state.proposals || []).find(p => p.id === id) || null;
}

function itemById(state, itemId) {
  for (const p of state.proposals || []) {
    for (const it of p.items || []) {
      if (it.id === itemId) return { proposal: p, item: it };
    }
  }
  return null;
}

function itemRefMap(proposal) {
  const map = new Map();
  for (const it of proposal.items || []) {
    if (it.op === "addNode" && it.ref) map.set(it.ref, it);
    if (it.createdNodeId != null && it.ref) map.set(it.ref, it);
  }
  return map;
}

function resolveNodeTarget(state, proposal, value) {
  if (typeof value === "string") {
    const it = (proposal.items || []).find(i => i.op === "addNode" && i.ref === value);
    if (it) return it.createdNodeId != null ? it.createdNodeId : { kind: "ghost", item: it };
  }
  const node = findNode(state, value);
  return node ? node.id : null;
}

function resolveLinkTarget(state, proposal, value) {
  if (typeof value === "string") {
    const it = (proposal.items || []).find(i => i.op === "addLink" && i.ref === value);
    if (it) return it.createdLinkId != null ? it.createdLinkId : { kind: "ghost", item: it };
  }
  const link = findLink(state, value);
  return link ? link.id : null;
}

function resolveTarget(state, proposal, raw) {
  if (!raw) return null;
  if (raw.node != null) {
    const id = resolveNodeTarget(state, proposal, raw.node);
    return id != null && typeof id === "number" ? { node: id } : (id && id.kind === "ghost" ? { ghostNode: id.item, kind: "node" } : null);
  }
  if (raw.link != null) {
    const id = resolveLinkTarget(state, proposal, raw.link);
    return typeof id === "number" ? { link: id } : null;
  }
  return null;
}

/* A joinCauses item puts a new node between a card and two or more of its cause
   links: an AND, SUM or OR gate, or, with item.card, a new intermediate card that
   names what the grouped causes add up to (grouping an overloaded card's causes).
   The new card is predicted: "these add up to this" is a claim still to read. Each link
   is named by id, or by CRT key when known. Returns, per entry, the real link, the pending
   addLink item that will make it, or null when it is gone. */
function joinInputs(state, proposal, item) {
  return (item.links || []).map(entry => {
    if (entry.link != null) {
      const link = state.links.find(l => l.id === entry.link);
      return link ? { link } : null;
    }
    const link = state.links.find(l => l.crtKey === entry.crtKey);
    if (link) return { link };
    const add = (proposal.items || []).find(i => i.op === "addLink" && i.carry && i.carry.crtKey === entry.crtKey &&
      (i.status === "pending" || i.createdLinkId != null));
    return add ? { ghost: add } : null;
  });
}

/* Where a joined gate goes: beside the card, on the side its causes come from,
   at the nearest free spot. The ghost and the accepted gate use the same rule. */
/* The next unused effect id, E50 after E49, for a card made without a header. */
function nextEffectHeader(state) {
  let max = 0;
  for (const n of state.nodes) {
    const m = String(n.header || "").match(/^E(\d+)\b/);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `E${max + 1}`;
}

function joinVia(item, state) {
  if (item.card) {
    const header = item.card.header || nextEffectHeader(state);
    const probe = BA.makeNode({ type: "card", header, text: item.card.text || "", predicted: true });
    probe.kindChoice = BA.CARD_KINDS.includes(item.card.kind) ? item.card.kind : null;
    probe.kind = probe.kindChoice || "effect";
    BA.applyKindStyle(probe, probe.kind);
    return probe;
  }
  const gateKind = BA.GATE_KINDS.includes(item.gateKind) ? item.gateKind : "AND";
  return BA.makeNode({ type: "gate", text: gateKind, gateKind });
}

function joinGatePoint(nodes, card, causes, via) {
  const size = BA.getSize(via);
  const half = via.type === "gate" ? size.r : size.w / 2;
  const mean = causes.length ? causes.reduce((sum, n) => sum + n.x, 0) / causes.length : card.x - 1;
  const side = mean <= card.x ? -1 : 1;
  const cardSize = BA.getSize(card);
  const x = card.x + side * ((card.type === "gate" ? cardSize.r : cardSize.w / 2) + half + 40);
  return BA.findFreeSpot(nodes, size, x, card.y);
}

function targetLabel(state, target) {
  if (!target) return "?";
  if (target.node != null) {
    const n = state.nodes.find(x => x.id === target.node);
    return n ? nodeLabel(n) : `#${target.node}`;
  }
  if (target.link != null) {
    const l = state.links.find(x => x.id === target.link);
    if (!l) return `link ${target.link}`;
    const s = state.nodes.find(x => x.id === l.source);
    const t = state.nodes.find(x => x.id === l.target);
    return `${nodeLabel(s, l.source)}→${nodeLabel(t, l.target)}`;
  }
  if (target.proposal != null) return `proposal ${target.proposal}`;
  return "?";
}

function targetStamp(state, target) {
  if (!target) return null;
  if (target.node != null) return { node: target.node, stamp: nodeStamp(state, target.node) };
  if (target.link != null) return { link: target.link, stamp: linkStamp(state, target.link) };
  return null;
}

/* Find the reference on a node or link. */
function targetReferences(state, target) {
  if (!target) return null;
  if (target.node != null) {
    const n = state.nodes.find(x => x.id === target.node);
    return n ? n.references || [] : null;
  }
  if (target.link != null) {
    const l = state.links.find(x => x.id === target.link);
    return l ? l.references || [] : null;
  }
  return null;
}

function rejectionDependents(state, rejectedIds) {
  const ids = new Set(rejectedIds);
  let grew = true;
  while (grew) {
    grew = false;
    for (const p of state.proposals || []) {
      for (const it of p.items || []) {
        if (it.status !== "pending") continue;
        if (ids.has(it.id)) continue;
        if ((it.needs || []).some(n => ids.has(n))) { ids.add(it.id); grew = true; }
      }
    }
  }
  return ids;
}

/* Why a pending item is stale, or null. A stale item was built on values
   that have changed in the tree since (or its target was deleted). */
function staleReason(state, proposal, item) {
  if (!item || item.status !== "pending") return null;
  const labelFor = (nodeId) => {
    const n = state.nodes.find(x => x.id === nodeId);
    return n ? nodeLabel(n) : `#${nodeId}`;
  };
  const checkNode = (id) => {
    if (id == null) return null;
    if (typeof id !== "number") return null;
    const current = nodeStamp(state, id);
    if (!current) return `${labelFor(id)} was deleted`;
    if (item.before && item.before.stamp && JSON.stringify(current) !== JSON.stringify(item.before.stamp)) {
      return `${labelFor(id)} changed since`;
    }
    return null;
  };
  const checkLink = (id) => {
    if (typeof id !== "number") return null;
    const current = linkStamp(state, id);
    if (!current) return `link ${id} was deleted`;
    if (item.before && item.before.stamp && JSON.stringify(current) !== JSON.stringify(item.before.stamp)) {
      return `link ${targetLabel(state, { link: id })} changed since`;
    }
    return null;
  };
  const spec = PROPOSAL_OPS[item.op];
  if (!spec || !spec.stale) return null;
  return spec.stale(state, proposal, item, { labelFor, checkNode, checkLink });
}

function missingTarget(state, proposal, item) {
  if (!item || item.status !== "pending") return false;
  const spec = PROPOSAL_OPS[item.op];
  return !!(spec && spec.missing && spec.missing(state, proposal, item));
}

/* Mark pending items whose target vanished as withdrawn (no undo step). */
function reconcileStale(store) {
  const state = store.state;
  let changed = false;
  for (const p of state.proposals || []) {
    for (const it of p.items || []) {
      if (it.status === "pending" && missingTarget(state, p, it)) {
        it.status = "withdrawn";
        it.autoWithdrawn = true;
        it.decisionReason = staleReason(state, p, it) || "target deleted";
        changed = true;
      }
    }
  }
  if (changed) {
    store.commitDocument(() => {}, { undo: false, save: true });
  }
  return changed;
}

function itemIsStale(state, proposal, item) {
  if (!item) return false;
  if (item.status === "pending") return !!staleReason(state, proposal, item);
  return !!item.autoWithdrawn;
}

function pendingItems(state) {
  const out = [];
  for (const p of state.proposals || []) {
    for (const it of p.items || []) {
      if (it.status === "pending") out.push({ proposal: p, item: it });
    }
  }
  return out;
}

function pendingCount(state) {
  return pendingItems(state).length;
}

/* Order pending items by distance from a point (current selection or view
   center), then by proposal age and item order. */
function orderedPendingItems(state, anchorPoint) {
  const list = pendingItems(state);
  const ax = anchorPoint && Number.isFinite(anchorPoint.x) ? anchorPoint.x : 0;
  const ay = anchorPoint && Number.isFinite(anchorPoint.y) ? anchorPoint.y : 0;
  const pointFor = (p, it) => ghostAnchorPoint(state, p, it);
  return list.map((entry, index) => {
    const pt = pointFor(entry.proposal, entry.item);
    const d = pt ? Math.hypot(pt.x - ax, pt.y - ay) : Infinity;
    return { ...entry, index, dist: d };
  }).sort((a, b) => {
    if (a.dist !== b.dist) return a.dist - b.dist;
    const ca = a.proposal.createdAt || 0, cb = b.proposal.createdAt || 0;
    if (ca !== cb) return ca - cb;
    if (a.proposal.id !== b.proposal.id) return a.proposal.id < b.proposal.id ? -1 : 1;
    return a.index - b.index;
  });
}

function ghostAnchorPoint(state, proposal, item) {
  if (item.op === "addNode") {
    const x = item.node && Number.isFinite(item.node.x) ? item.node.x : null;
    const y = item.node && Number.isFinite(item.node.y) ? item.node.y : null;
    return x != null && y != null ? { x, y } : null;
  }
  const targetId = nodeTargetId(item);
  if (targetId != null) {
    const n = state.nodes.find(x => x.id === targetId);
    if (n) return { x: n.x, y: n.y };
  }
  // An item about an existing arrow sits at the arrow's middle.
  const linkRef = item.link != null ? item.link : (item.target && item.target.link != null ? item.target.link : null);
  const link = linkRef != null ? findLink(state, linkRef) : null;
  if (link) {
    const s = state.nodes.find(x => x.id === link.source), t = state.nodes.find(x => x.id === link.target);
    if (s && t) return { x: (s.x + t.x) / 2, y: (s.y + t.y) / 2 };
  }
  if (item.op === "addLink") {
    const s = resolveNodeTarget(state, proposal, item.source);
    const t = resolveNodeTarget(state, proposal, item.target);
    const coord = (v) => {
      if (typeof v === "number") {
        const n = state.nodes.find(x => x.id === v);
        return n ? { x: n.x, y: n.y } : null;
      }
      if (v && v.kind === "ghost" && v.item && v.item.node && Number.isFinite(v.item.node.x) && Number.isFinite(v.item.node.y)) {
        return { x: v.item.node.x, y: v.item.node.y };
      }
      return null;
    };
    const sc = coord(s), tc = coord(t);
    const sGhost = s && typeof s === "object";
    const tGhost = t && typeof t === "object";
    if (sGhost && sc) return sc;
    if (tGhost && tc) return tc;
    if (sc && tc) return { x: (sc.x + tc.x) / 2, y: (sc.y + tc.y) / 2 };
    if (sc) return sc;
    if (tc) return tc;
  }
  if (proposal.anchor && proposal.anchor.node != null) {
    const n = state.nodes.find(x => x.id === proposal.anchor.node);
    if (n) return { x: n.x, y: n.y };
  }
  return null;
}

function nodeTargetId(item) {
  if (item.node != null && typeof item.node === "number") return item.node;
  if (item.target && item.target.node != null) return item.target.node;
  if (item.link != null && typeof item.link === "number") return null;
  return null;
}

/* Collect the accept set in dependency order: the item and every pending
   item it needs (transitively). Returns order first-dependencies-first. */
function collectAcceptSet(state, proposalId, itemId) {
  const proposal = proposalById(state, proposalId);
  if (!proposal) return { ok: false, reason: "proposal not found" };
  const item = (proposal.items || []).find(i => i.id === itemId);
  if (!item) return { ok: false, reason: "item not found" };
  if (item.status !== "pending") return { ok: false, reason: `item already ${item.status}` };
  const byId = new Map((proposal.items || []).map(i => [i.id, i]));
  const set = new Map();
  function visit(it) {
    if (it.status !== "pending") return `needed item ${it.id} is ${it.status}`;
    if (set.has(it.id)) return null;
    for (const needId of it.needs || []) {
      const need = byId.get(needId);
      if (!need) return `needed item ${needId} is missing`;
      const err = visit(need);
      if (err) return err;
    }
    const stale = staleReason(state, proposal, it);
    if (stale) return `stale: ${stale}`;
    set.set(it.id, it);
    return null;
  }
  const err = visit(item);
  if (err) return { ok: false, reason: err };
  return { ok: true, proposal, items: [...set.values()] };
}

function collectAllProposalItems(state, proposalId) {
  const proposal = proposalById(state, proposalId);
  if (!proposal) return { ok: false, reason: "proposal not found" };
  const byId = new Map((proposal.items || []).map(i => [i.id, i]));
  const set = new Map();
  function visit(it) {
    if (it.status !== "pending") return null;
    if (set.has(it.id)) return null;
    for (const needId of it.needs || []) {
      const need = byId.get(needId);
      if (!need) return `needed item ${needId} is missing`;
      if (need.status !== "pending" && need.status !== "accepted") {
        return `needed item ${needId} is ${need.status}`;
      }
      if (need.status === "pending") {
        const err = visit(need);
        if (err) return err;
      }
    }
    const stale = staleReason(state, proposal, it);
    if (stale) return `stale: ${stale}`;
    set.set(it.id, it);
    return null;
  }
  for (const it of proposal.items || []) {
    if (it.status !== "pending") continue;
    const err = visit(it);
    if (err) return { ok: false, reason: err };
  }
  if (!set.size) return { ok: false, reason: "no pending items" };
  return { ok: true, proposal, items: [...set.values()] };
}

function applyNodePatch(node, patch, store) {
  if (!patch) return;
  if ("header" in patch) node.header = patch.header == null || patch.header === "" ? null : String(patch.header);
  if ("text" in patch) node.text = patch.text == null ? "" : String(patch.text);
  if ("width" in patch) {
    const v = Number(patch.width);
    node.width = patch.width === "" || patch.width == null || !Number.isFinite(v) || v <= 0 ? null : v;
  }
  if ("kind" in patch && patch.kind && node.type !== "gate") {
    node.kindChoice = patch.kind === "auto" ? null : patch.kind;
    node.kind = BA.resolveKind(node);
    if (node.styleMode === "auto") BA.applyKindStyle(node, node.kind);
  }
  if ("gateKind" in patch && node.type === "gate") {
    node.gateKind = BA.GATE_KINDS.includes(patch.gateKind) ? patch.gateKind : "AND";
    node.text = node.gateKind;
    node.kind = "gate";
  }
  if (("header" in patch) || ("text" in patch)) {
    if (node.type !== "gate" && node.styleMode === "auto") {
      node.kind = BA.resolveKind(node);
      BA.applyKindStyle(node, node.kind);
    }
  }
  if (store) store.markTouched(node);
}

/* Data an imported card or link arrives with: its CRT source, references,
   open reservations and written checks. Accepting a link whose CRT key was deleted restores it. */
function applyCarry(state, carry, obj, target) {
  if (!carry) return;
  if (carry.source) obj.source = carry.source;
  if (carry.falseIf) obj.falseIf = carry.falseIf;
  if (carry.crtKey) {
    obj.crtKey = carry.crtKey;
    state.deleted.links = state.deleted.links.filter(l => !l || l.crtKey !== carry.crtKey);
  }
  for (const ref of carry.references || []) {
    obj.references.push(Object.assign({}, ref, { id: `ref${state.nextReferenceId++}` }));
  }
  for (const res of carry.reservations || []) {
    state.reservations.push(Object.assign({}, res, { id: `r${state.nextReservationId++}`, target }));
  }
  const stamp = (carry.checks || []).length ? BA.checkStamp(state, target) : null;
  for (const check of carry.checks || []) {
    state.checks.push(BA.makeCheck(Object.assign({}, check, { id: `k${state.nextCheckId++}`, target, stamp })));
  }
}

function applyItemsInState(store, state, proposal, items, editedItems) {
  const editsById = editedItems instanceof Map ? editedItems : new Map();
  const refToNode = new Map();
  const refToLink = new Map();
  for (const it of proposal.items || []) {
    if (it.createdNodeId != null && it.ref) refToNode.set(it.ref, it.createdNodeId);
    if (it.createdLinkId != null && it.ref) refToLink.set(it.ref, it.createdLinkId);
  }
  const resolveNode = (value) => {
    if (typeof value === "string" && refToNode.has(value)) return refToNode.get(value);
    if (typeof value === "string") {
      const it = (proposal.items || []).find(i => i.op === "addNode" && i.ref === value);
      if (it && it.createdNodeId != null) return it.createdNodeId;
    }
    const n = findNode(state, value);
    return n ? n.id : null;
  };
  const resolveLink = (value) => {
    if (typeof value === "string" && refToLink.has(value)) return refToLink.get(value);
    const l = findLink(state, value);
    return l ? l.id : null;
  };
  const resolveT = (raw) => {
    if (!raw) return null;
    if (raw.node != null) {
      const id = resolveNode(raw.node);
      return id != null ? { node: id } : null;
    }
    if (raw.link != null) {
      const id = resolveLink(raw.link);
      return id != null ? { link: id } : null;
    }
    return null;
  };
  const createdIds = { nodes: [], links: [], removedNodes: new Set() };
  for (const item of items) {
    const edits = editsById.get(item.id) || null;
    const wasEdited = !!edits;
    const pid = proposal.id;
    const spec = PROPOSAL_OPS[item.op];
    if (!spec || !spec.apply) throw new Error(`unknown op ${item.op}`);
    spec.apply({
      store, state, proposal, item, edits, wasEdited, pid,
      refToNode, refToLink, resolveNode, resolveLink, resolveT, createdIds, editsById
    });
    item.status = "accepted";
    item.acceptedAt = Date.now();
    if (wasEdited) item.edited = true;
    if (editsById.has(item.id)) {
      const editsForItem = editsById.get(item.id);
      if (editsForItem && editsForItem.patch) item.editedPatch = editsForItem.patch;
      if (editsForItem && editsForItem.node) item.editedNode = editsForItem.node;
    }
  }
  return createdIds;
}

/* Copy attribution metadata (e.g. claimed reservation details) onto accepted objects. */
function copyProposalMetadata(item, obj) {
  if (!item || !obj) return;
  if (item.meta && typeof item.meta === "object") Object.assign(obj, item.meta);
}

function applyItems(store, proposal, items, { edits = [] } = {}) {
  const editsById = new Map();
  for (const e of edits) if (e && e.id) editsById.set(e.id, e);
  let result;
  try {
    result = store.commitDocument(state => {
      const created = applyItemsInState(store, state, proposal, items, editsById);
      return created;
    });
  } catch (err) {
    return { ok: false, reason: err && err.message ? err.message : "apply failed" };
  }
  if (result && result.removedNodes && result.removedNodes.size) {
    BA.cleanupViewForDeleted(store, result.removedNodes);
  }
  return { ok: true, items, created: result };
}

function applyItem(store, proposalId, itemId, { edits = [] } = {}) {
  const set = collectAcceptSet(store.state, proposalId, itemId);
  if (!set.ok) return set;
  const out = applyItems(store, set.proposal, set.items, { edits });
  if (!out.ok) return out;
  return { ok: true, proposal: set.proposal, items: set.items, created: out.created };
}

function acceptAllProposal(store, proposalId, { edits = [] } = {}) {
  const set = collectAllProposalItems(store.state, proposalId);
  if (!set.ok) return set;
  const out = applyItems(store, set.proposal, set.items, { edits });
  if (!out.ok) return out;
  return { ok: true, proposal: set.proposal, items: set.items, created: out.created };
}

function rejectItem(store, proposalId, itemId, reason = "") {
  const state = store.state;
  const proposal = proposalById(state, proposalId);
  if (!proposal) return { ok: false, reason: "proposal not found" };
  const item = (proposal.items || []).find(i => i.id === itemId);
  if (!item) return { ok: false, reason: "item not found" };
  if (item.status !== "pending") return { ok: false, reason: `item already ${item.status}` };
  const ids = rejectionDependents(state, [itemId]);
  const rejected = [];
  store.commitDocument(() => {
    for (const it of proposal.items || []) {
      if (ids.has(it.id) && it.status === "pending") {
        it.status = "rejected";
        it.decisionReason = reason || (it.id === itemId ? "" : `needs ${itemId}`);
        it.rejectedAt = Date.now();
        rejected.push(it);
      }
    }
  });
  return { ok: true, proposal, items: rejected };
}

function rejectAllProposal(store, proposalId, reason = "") {
  const proposal = proposalById(store.state, proposalId);
  if (!proposal) return { ok: false, reason: "proposal not found" };
  const pending = (proposal.items || []).filter(i => i.status === "pending");
  if (!pending.length) return { ok: false, reason: "no pending items" };
  store.commitDocument(() => {
    for (const it of pending) {
      it.status = "rejected";
      it.decisionReason = reason;
      it.rejectedAt = Date.now();
    }
  });
  return { ok: true, proposal, items: pending };
}

/* Withdraw a whole proposal (partner action; not an undo step). */
function withdrawProposal(store, proposalId, reason = "") {
  const proposal = proposalById(store.state, proposalId);
  if (!proposal) return { ok: false, reason: "proposal not found" };
  let changed = false;
  store.commitDocument(() => {
    for (const it of proposal.items || []) {
      if (it.status === "pending") {
        it.status = "withdrawn";
        it.decisionReason = reason || "withdrawn by partner";
        it.withdrawnAt = Date.now();
        changed = true;
      }
    }
    proposal.status = "withdrawn";
    proposal.reasonWithdrawn = reason || "";
  }, { undo: false });
  return { ok: changed, proposal };
}

function reviseProposal(store, proposalId, rawItems, { reason = "" } = {}) {
  const proposal = proposalById(store.state, proposalId);
  if (!proposal) return { ok: false, reason: "proposal not found" };
  const state = store.state;
  const pending = (proposal.items || []).filter(i => i.status === "pending");
  if (!pending.length) return { ok: false, reason: "no pending items to revise" };
  const byId = new Map(proposal.items.map(i => [i.id, i]));
  const byRef = new Map(proposal.items.filter(i => i.ref).map(i => [i.ref, i]));
  const updated = [];
  const edits = Array.isArray(rawItems) ? rawItems : [];
  for (const raw of edits) {
    const existing = raw.id ? byId.get(String(raw.id)) : (raw.ref ? byRef.get(String(raw.ref)) : null);
    if (!existing || existing.status !== "pending") continue;
    if (raw.ref != null && existing.ref == null) existing.ref = String(raw.ref);
    const snapshot = JSON.parse(JSON.stringify(existing));
    delete snapshot.history;
    existing.history = Array.isArray(existing.history) ? existing.history : [];
    existing.history.push(snapshot);
    existing.revision = (existing.revision || 1) + 1;
    const next = normalizeItemAgainstState(state, proposal, existing, raw);
    Object.assign(existing, next, {
      id: existing.id,
      ref: existing.ref,
      history: existing.history,
      revision: existing.revision,
      status: "pending"
    });
    delete existing.autoWithdrawn;
    delete existing.decisionReason;
    updated.push(existing);
  }
  if (updated.length) {
    proposal.revision = (proposal.revision || 1) + 1;
    proposal.updatedAt = Date.now();
    if (reason) proposal.reviseReason = reason;
    store.commitDocument(() => {}, { undo: false });
  }
  return { ok: updated.length > 0, proposal, items: updated };
}

function normalizeItemAgainstState(state, proposal, previous, raw) {
  const merged = Object.assign({}, previous, raw);
  for (const key of ["patch", "node", "claim", "reference"]) {
    if (previous[key] && typeof previous[key] === "object" && raw[key] && typeof raw[key] === "object" &&
        !Array.isArray(previous[key]) && !Array.isArray(raw[key])) {
      merged[key] = Object.assign({}, previous[key], raw[key]);
    }
  }
  if (!raw.op) merged.op = previous.op;
  const normalized = normalizeSingleItem(state, proposal, merged, merged.id, normalizedItemContext(proposal));
  return normalized;
}

function normalizedItemContext(proposal) {
  const refs = new Map();
  for (const it of proposal.items || []) if (it.op === "addNode" && it.ref) refs.set(it.ref, it);
  return { refs };
}

/* Validate and normalize one item from model input. Returns the item fields
   (without status/id) or throws with a readable error. */
function normalizeSingleItem(state, proposal, raw, itemId, ctx = {}) {
  const op = raw.op;
  const spec = PROPOSAL_OPS[op];
  if (!spec) throw new Error(`unknown op: ${op}`);
  const item = { id: itemId, op };
  spec.normalize(state, proposal, raw, item, ctx);
  return item;
}

function normalizeClaim(raw) {
  if (typeof raw === "string") return { ifText: raw, because: "" };
  return {
    ifText: raw && raw.ifText != null ? String(raw.ifText) : "",
    because: raw && raw.because != null ? String(raw.because) : ""
  };
}

function normalizeTargetInput(state, ctx, raw, opName) {
  let target = raw.target;
  if (!target) {
    if (raw.node != null) target = { node: raw.node };
    else if (raw.link != null) target = { link: raw.link };
  }
  if (!target || typeof target !== "object") throw new Error(`${opName}: target is required`);
  if (target.node != null) {
    if (typeof target.node === "string" && ctx.refs && ctx.refs.has(target.node)) {
      return { node: target.node };
    }
    const n = findNode(state, target.node);
    if (!n) throw new Error(`${opName}: card ${target.node} not found`);
    return { node: n.id };
  }
  if (target.link != null) {
    const l = findLink(state, target.link);
    if (!l) throw new Error(`${opName}: link ${target.link} not found`);
    return { link: l.id };
  }
  throw new Error(`${opName}: target must be {node} or {link}`);
}

/* Validate a propose() payload against the current document. Assigns item
   ids and dependency edges from ghost refs. Returns {ok, items, ...}. */
function validateProposalInput(state, input, { proposalId = "p0", anchor = null, maxItems = 12 } = {}) {
  const src = input && typeof input === "object" ? input : {};
  const rawItems = Array.isArray(src.items) ? src.items : [];
  if (!rawItems.length) return { ok: false, error: "proposal has no items" };
  if (rawItems.length > maxItems) return { ok: false, error: `a proposal can hold at most ${maxItems} items` };
  const ctx = { refs: new Map() };
  const items = rawItems.map((raw, index) => {
    const itemId = `${proposalId}.${index + 1}`;
    const it = { id: itemId, op: raw.op };
    if (raw.op === "addNode" && raw.ref) it.ref = String(raw.ref);
    return it;
  });
  // Collect addNode refs first so later items can point at them.
  rawItems.forEach((raw, index) => {
    if (raw.op === "addNode") {
      const ref = raw.ref ? String(raw.ref) : `n${index + 1}`;
      items[index].ref = ref;
      ctx.refs.set(ref, { id: items[index].id, status: "pending" });
    }
  });
  const proposalShell = {
    id: proposalId,
    anchor: anchor || src.anchor || null,
    items: items.map((it, index) => ({
      ...it,
      node: rawItems[index].node,
      source: rawItems[index].source,
      target: rawItems[index].target
    }))
  };
  const needsFromRaw = [];
  for (let i = 0; i < rawItems.length; i++) {
    const raw = rawItems[i];
    let normalized;
    try {
      normalized = normalizeSingleItem(state, proposalShell, raw, items[i].id, ctx);
    } catch (err) {
      return { ok: false, error: `item ${i + 1}: ${err.message}` };
    }
    Object.assign(items[i], normalized);
    if (raw.group) items[i].group = String(raw.group);
    needsFromRaw.push(raw.needs);
  }
  // Resolve repair: after normalization, addNode refs keep refs on items.
  // Build dependency edges: explicit needs plus ghost refs used by an item.
  for (let i = 0; i < rawItems.length; i++) {
    const item = items[i];
    const needs = new Set();
    const rawNeeds = Array.isArray(needsFromRaw[i]) ? needsFromRaw[i] : [];
    for (const n of rawNeeds) {
      const s = String(n);
      if (ctx.refs.has(s)) needs.add(ctx.refs.get(s).id);
      else if (items.some(it => it.id === s)) needs.add(s);
    }
    const refsUsed = [];
    if (typeof item.source === "string" && ctx.refs.has(item.source)) refsUsed.push(item.source);
    if (typeof item.target === "string" && ctx.refs.has(item.target)) refsUsed.push(item.target);
    if (item.target && typeof item.target === "object" && typeof item.target.node === "string" && ctx.refs.has(item.target.node)) {
      refsUsed.push(item.target.node);
    }
    if (item.op === "joinCauses") {
      if (typeof item.node === "string" && ctx.refs.has(item.node)) refsUsed.push(item.node);
      for (const entry of item.links) {
        const add = entry.crtKey && items.find(it => it.op === "addLink" && it.carry && it.carry.crtKey === entry.crtKey);
        if (add) needs.add(add.id);
      }
    }
    for (const ref of refsUsed) {
      const needId = ctx.refs.get(ref).id;
      if (needId !== item.id) needs.add(needId);
    }
    item.needs = [...needs];
  }
  // Position ghost cards that had no x/y: anchor them to the proposal anchor
  // or to the centre of existing cards, then nudge clear of real cards and
  // earlier ghosts in this proposal.
  const ghostNodes = [];
  for (const item of items) {
    if (item.op !== "addNode") continue;
    const spec = item.node;
    // A ghost joined by a ghost arrow to a real card sits beside that card, on
    // the side where its causes (or effects) already are, as o and Shift+O do.
    const link = items.find(it => it.op === "addLink" &&
      ((it.source === item.ref && typeof it.target === "number") || (it.target === item.ref && typeof it.source === "number")));
    const real = link ? state.nodes.find(n => n.id === (link.source === item.ref ? link.target : link.source)) : null;
    if (spec.x != null && spec.y != null) {
      // still checked against other ghosts below
    } else if (real) {
      const asCause = link.source === item.ref;
      let sum = 0, count = 0;
      for (const l of state.links) {
        const otherId = asCause ? (l.target === real.id ? l.source : null) : (l.source === real.id ? l.target : null);
        const other = otherId != null ? state.nodes.find(n => n.id === otherId) : null;
        if (other) { sum += other.x - real.x; count++; }
      }
      const sign = count ? (sum >= 0 ? 1 : -1) : (asCause ? -1 : 1);
      const ghostSize = BA.getSize(BA.makeNode({ type: spec.type === "gate" ? "gate" : "card", text: spec.text || "", header: spec.header || null, width: spec.width }));
      spec.x = real.x + sign * (BA.getSize(real).w / 2 + ghostSize.w / 2 + 70);
      spec.y = real.y;
    } else {
      let baseX = 0, baseY = 0;
      const anchorNode = resolveAnchorNode(state, anchor || src.anchor);
      if (anchorNode) {
        let minX = anchorNode.x, maxX = anchorNode.x;
        for (const n of state.nodes) { if (n.x < minX) minX = n.x; if (n.x > maxX) maxX = n.x; }
        const side = anchorNode.x - minX <= maxX - anchorNode.x ? 1 : -1;
        baseX = anchorNode.x + side * 220;
        baseY = anchorNode.y;
      } else if (state.nodes.length) {
        let maxX = -Infinity, minY = Infinity;
        for (const n of state.nodes) {
          const s = BA.getSize(n);
          maxX = Math.max(maxX, n.x + s.w / 2);
          minY = Math.min(minY, n.y);
        }
        baseX = maxX + 200;
        baseY = minY + (ghostNodes.length % 5) * 110;
      }
      spec.x = baseX;
      spec.y = baseY;
    }
    const probe = BA.makeNode({
      type: spec.type === "gate" ? "gate" : "card",
      x: spec.x, y: spec.y, text: spec.text || "", header: spec.header || null, width: spec.width
    });
    const size = BA.getSize(probe);
    const collisionNodes = state.nodes.concat(ghostNodes);
    const spot = BA.findFreeSpot(collisionNodes, size, spec.x, spec.y);
    spec.x = spot.x; spec.y = spot.y;
    ghostNodes.push({ ...probe, x: spot.x, y: spot.y, id: `ghost:${proposalId}:${item.ref}` });
  }
  return {
    ok: true,
    items,
    anchor: anchor || src.anchor || null,
    title: src.title == null ? "" : String(src.title),
    reason: src.reason == null ? "" : String(src.reason),
    clr: Number.isFinite(Number(src.clr)) ? Math.max(0, Math.min(8, Math.round(Number(src.clr)))) : null
  };
}

function resolveAnchorNode(state, anchor) {
  if (!anchor || typeof anchor !== "object") return null;
  if (anchor.node != null) return findNode(state, anchor.node);
  return null;
}

/* Build and store a sealed proposal. Uses undo:false; accepting an item
   later takes a snapshot that includes this proposal, so undo brings the
   ghost back pending. */
/* by: "partner" for the agent, "you" for your own reservations, "import" for
   the CRT adapter, whose proposals have no item limit. */
function addProposal(store, input, { proposalId = null, by = "partner", anchor = null } = {}) {
  const state = store.state;
  const pid = proposalId || `p${state.nextProposalId}`;
  const maxItems = by === "import" ? Infinity : 12;
  const validated = validateProposalInput(state, input, { proposalId: pid, anchor, maxItems });
  if (!validated.ok) return validated;
  let proposal;
  store.commitDocument(s => {
    const id = pid;
    if (Number.isFinite(Number(id.replace(/^p/, "")))) {
      s.nextProposalId = Math.max(s.nextProposalId, Number(id.replace(/^p/, "")) + 1);
    }
    proposal = {
      id,
      by: ["you", "import"].includes(by) ? by : "partner",
      title: validated.title,
      reason: validated.reason,
      clr: validated.clr,
      anchor: validated.anchor,
      baseRev: store.revision,
      createdAt: Date.now(),
      revision: 1,
      status: "sealed",
      items: validated.items.map(it => ({ ...it, status: "pending", history: [], revision: 1 }))
    };
    s.proposals.push(proposal);
  }, { undo: false, save: true });
  return { ok: true, proposal };
}

/* Word diff: tokens with type same/del/add. */
function diffWords(before, after) {
  const a = String(before || "").match(/\s+|[^\s]+/g) || [];
  const b = String(after || "").match(/\s+|[^\s]+/g) || [];
  const n = a.length, m = b.length;
  if (n * m > 60000) {
    return [
      ...(a.length ? [{ type: "del", text: before }] : []),
      ...(b.length ? [{ type: "add", text: after }] : [])
    ];
  }
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out = [];
  let i = 0, j = 0;
  const push = (type, text) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last && last.type === type) last.text += text;
    else out.push({ type, text });
  };
  while (i < n && j < m) {
    if (a[i] === b[j]) { push("same", a[i]); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { push("del", a[i]); i++; }
    else { push("add", b[j]); j++; }
  }
  while (i < n) { push("del", a[i]); i++; }
  while (j < m) { push("add", b[j]); j++; }
  return groupChanges(out);
}

/* One run of changes reads as the removed words, then the added words: a space
   between two changed words joins the run instead of splitting it word by word. */
function groupChanges(tokens) {
  const out = [];
  let del = "", add = "";
  const flush = () => {
    if (del) out.push({ type: "del", text: del });
    if (add) out.push({ type: "add", text: add });
    del = ""; add = "";
  };
  tokens.forEach((t, k) => {
    const next = tokens[k + 1];
    if (t.type === "del") del += t.text;
    else if (t.type === "add") add += t.text;
    else if ((del || add) && /^\s+$/.test(t.text) && next && next.type !== "same") { del += t.text; add += t.text; }
    else { flush(); out.push(t); }
  });
  flush();
  return out;
}

function formatDiffHtml(before, after, escapeHtml) {
  return diffWords(before, after).map(tok => {
    if (tok.type === "del") return `<span class="diff-del">${escapeHtml(tok.text)}</span>`;
    if (tok.type === "add") return `<span class="diff-add">${escapeHtml(tok.text)}</span>`;
    return escapeHtml(tok.text);
  }).join("");
}

/* Pending items whose anchor or target is hidden by folds/isolation. Returns
   the hidden items and the fold targets that hide them (for teal dots). */
function ghostVisibility(state, view, ui) {
  const items = pendingItems(state);
  const hidden = [];
  const visible = [];
  const hiddenFoldTargets = new Set();
  for (const entry of items) {
    const { proposal, item } = entry;
    let nodeId = nodeTargetId(item);
    // A gate for a card that is itself still a ghost shows with that card.
    if (item.op === "joinCauses" && typeof item.node === "string") { visible.push(entry); continue; }
    if (item.op === "addNode") {
      const anchor = proposal.anchor;
      let anchorNodeId = null;
      if (anchor && anchor.node != null) {
        const n = state.nodes.find(x => x.id === anchor.node);
        if (n) anchorNodeId = n.id;
      } else if (anchor && anchor.link != null) {
        const l = state.links.find(x => x.id === anchor.link);
        if (l) {
          if (view.visibleNodeIds.has(l.source) && view.visibleNodeIds.has(l.target)) { visible.push(entry); continue; }
          anchorNodeId = view.visibleNodeIds.has(l.source) ? l.target : l.source;
        }
      } else {
        // A ghost card without an anchor sits in the open view.
        visible.push(entry);
        continue;
      }
      if (anchorNodeId != null && view.visibleNodeIds.has(anchorNodeId)) { visible.push(entry); continue; }
      nodeId = anchorNodeId;
    }
    if (item.op === "addLink") {
      const s = resolveNodeTarget(state, proposal, item.source);
      const t = resolveNodeTarget(state, proposal, item.target);
      const realIds = [s, t].filter(v => typeof v === "number");
      if (realIds.length && realIds.every(id => view.visibleNodeIds.has(id))) { visible.push(entry); continue; }
      if (realIds.length && realIds.some(id => view.visibleNodeIds.has(id))) {
        // If one endpoint is a ghost card, keep it visible when the real end is.
        if ((typeof s === "number" || typeof t === "number") &&
            realIds.some(id => view.visibleNodeIds.has(id))) { visible.push(entry); continue; }
      }
      nodeId = realIds[0] != null ? realIds[0] : null;
    }
    if (item.link != null && typeof item.link === "number") {
      const l = state.links.find(x => x.id === item.link);
      if (l) {
        const sVis = view.visibleNodeIds.has(l.source), tVis = view.visibleNodeIds.has(l.target);
        if (sVis && tVis) { visible.push(entry); continue; }
        nodeId = sVis ? l.target : l.source;
      }
    }
    if (nodeId != null && view.visibleNodeIds.has(nodeId)) { visible.push(entry); continue; }
    if (nodeId != null && view.hiddenByFold.has(nodeId)) {
      for (const target of view.folded || []) {
        if (view.feedersOf(target).has(nodeId)) hiddenFoldTargets.add(target);
      }
    }
    hidden.push(entry);
  }
  // A reader holds about three things: past GHOST_LIMIT pending items, and
  // always while walking (so your verdict comes before the partner's), only the
  // focused ghost is drawn; ] steps through the rest, which the strip counts.
  if (visible.length > GHOST_LIMIT || (ui && ui.walking)) {
    const keep = visible.filter(e => ui && e.item.id === ui.reviewItemId);
    for (const e of visible) if (!keep.includes(e)) hidden.push(e);
    return { visible: keep, hidden, hiddenFoldTargets, hiddenCount: hidden.length };
  }
  return { visible, hidden, hiddenFoldTargets, hiddenCount: hidden.length };
}
const GHOST_LIMIT = 5;

/* Ghost descriptors for the renderer. Resolves proposal-local refs to pseudo
   nodes and returns each pending item's drawing kind and target data. */
function ghostDescriptors(state, view, ui) {
  const out = [];
  for (const proposal of state.proposals || []) {
    const refNodes = new Map();
    for (const item of proposal.items || []) {
      if (item.status !== "pending" || item.op !== "addNode") continue;
      const spec = item.node || {};
      const node = {
        id: `ghost:${proposal.id}:${item.ref || item.id}`,
        type: spec.type === "gate" ? "gate" : "card",
        x: Number(spec.x) || 0,
        y: Number(spec.y) || 0,
        text: spec.text || (spec.type === "gate" ? (spec.gateKind || "AND") : ""),
        header: spec.header == null ? null : spec.header,
        width: spec.width == null ? null : spec.width,
        kind: spec.type === "gate" ? "gate" : (BA.CARD_KINDS.includes(spec.kind) ? spec.kind : BA.inferKind({ type: "card", header: spec.header || "" })),
        kindChoice: spec.kind || null,
        gateKind: spec.gateKind || "AND",
        fill: spec.fill || null,
        headerFill: spec.headerFill || null,
        border: spec.border || null,
        styleMode: spec.fill && spec.headerFill ? "manual" : "auto"
      };
      if (node.styleMode === "auto") BA.applyKindStyle(node, node.kind);
      refNodes.set(item.ref || item.id, node);
    }
    for (const rawItem of proposal.items || []) {
      if (rawItem.status !== "pending") continue;
      let item = rawItem;
      if (ui && ui.ghostVersion && ui.ghostVersion.itemId === rawItem.id && ui.ghostVersion.snapshot) {
        item = Object.assign({}, rawItem, ui.ghostVersion.snapshot, { id: rawItem.id, ref: rawItem.ref, status: rawItem.status });
      }
      const stale = staleReason(state, proposal, rawItem);
      const thinking = !!(ui && ui.thinkingItemIds && ui.thinkingItemIds.has(rawItem.id));
      const base = { itemId: rawItem.id, proposalId: proposal.id, proposal, item, stale, thinking, revision: rawItem.revision || 1, focused: false };
      if (item.op === "addNode") {
        const node = refNodes.get(item.ref || item.id);
        out.push({ ...base, kind: node.type === "gate" ? "addGate" : "addCard", node });
      } else if (item.op === "editNode") {
        const node = state.nodes.find(n => n.id === item.node);
        if (node) out.push({ ...base, kind: "diffCard", node, patch: item.patch });
      } else if (item.op === "deleteNode") {
        const node = state.nodes.find(n => n.id === item.node);
        if (node) out.push({ ...base, kind: "deleteCard", node });
      } else if (item.op === "addLink") {
        const resolveEnd = (v) => {
          if (typeof v === "string" && refNodes.has(v)) return refNodes.get(v);
          const n = typeof v === "number" ? state.nodes.find(x => x.id === v) : findNode(state, v);
          return n || null;
        };
        const s = resolveEnd(item.source), t = resolveEnd(item.target);
        if (s && t) out.push({ ...base, kind: "addLink", source: s, target: t, claim: item.claim });
      } else if (item.op === "deleteLink") {
        const link = state.links.find(l => l.id === item.link);
        if (link) out.push({ ...base, kind: "deleteLink", link });
      } else if (item.op === "reverseLink") {
        const link = state.links.find(l => l.id === item.link);
        if (link) out.push({ ...base, kind: "reverseLink", link });
      } else if (item.op === "editLink") {
        const link = state.links.find(l => l.id === item.link);
        if (link) out.push({ ...base, kind: "editLink", link, patch: item.patch });
      } else if (item.op === "addReference") {
        const target = resolveTarget(state, proposal, item.target);
        if (target) out.push({ ...base, kind: "refChip", target, reference: item.reference });
      } else if (item.op === "editReference") {
        const target = resolveTarget(state, proposal, item.target);
        if (target) out.push({ ...base, kind: "refChip", target, referenceId: item.referenceId });
      } else if (item.op === "addReservation") {
        const target = resolveTarget(state, proposal, item.target);
        if (target) out.push({ ...base, kind: "reservationBadge", target, category: item.category, reservation: item });
      } else if (item.op === "answerReservation") {
        const r = (state.reservations || []).find(x => x.id === item.reservation);
        if (r) out.push({ ...base, kind: "answerReservation", reservation: r, answer: item.answer });
      } else if (item.op === "moveNode") {
        const node = state.nodes.find(n => n.id === item.node);
        if (node) out.push({ ...base, kind: "moveNode", node, x: item.x, y: item.y });
      } else if (item.op === "joinCauses") {
        const resolveEnd = (v) => (typeof v === "string" && refNodes.has(v) ? refNodes.get(v) : state.nodes.find(x => x.id === v) || null);
        const card = resolveEnd(item.node);
        const causes = joinInputs(state, proposal, rawItem)
          .map(i => i && (i.link ? state.nodes.find(n => n.id === i.link.source) : resolveEnd(i.ghost.source)))
          .filter(Boolean);
        if (card && causes.length) {
          const gate = joinVia(item, state);
          const spot = joinGatePoint(state.nodes, card, causes, gate);
          Object.assign(gate, { id: `ghost:${proposal.id}:${rawItem.id}`, x: spot.x, y: spot.y });
          out.push({ ...base, kind: "joinCauses", gate, causes, target: card });
        }
      }
    }
  }
  return out;
}

function parseMentions(text, state) {
  const out = [];
  const re = /#([A-Za-z][A-Za-z0-9_-]*|\d+)/g;
  let m;
  while ((m = re.exec(String(text || "")))) {
    const node = findNode(state, m[1]);
    if (node && !out.includes(node.id)) out.push(node.id);
  }
  return out;
}

const PROPOSAL_OP_DEFS = [
  {
    name: "addNode",
    signature: "{op:'addNode', ref?:'n1', node:{header,kind,text,x?,y?,width?,type?,gateKind?}}",
    label: (item) => (item.node && item.node.type === "gate") ? "+ gate" : "+ card",
    summary: (state, proposal, item) => {
      const spec = item.node || {};
      return `${spec.header ? spec.header + " " : ""}${spec.text || ""}`.trim();
    },
    normalize(state, proposal, raw, item) {
      const spec = Object.assign({}, raw.node || {});
      if (raw.ref) item.ref = String(raw.ref);
      item.node = {
        type: spec.type === "gate" ? "gate" : "card",
        header: spec.header == null || spec.header === "" ? null : String(spec.header),
        text: spec.text == null ? "" : String(spec.text),
        kind: spec.kind || null,
        gateKind: spec.gateKind || null,
        width: spec.width == null ? null : Number(spec.width),
        x: Number.isFinite(Number(spec.x)) ? Number(spec.x) : null,
        y: Number.isFinite(Number(spec.y)) ? Number(spec.y) : null,
        fill: spec.fill || null,
        headerFill: spec.headerFill || null,
        border: spec.border || null
      };
      if (raw.carry) item.carry = JSON.parse(JSON.stringify(raw.carry));
    },
    stale: () => null,
    missing: () => false,
    apply(c) {
      const { state, proposal, item, store, wasEdited, pid, edits, refToNode, createdIds } = c;
      const spec = Object.assign({}, item.node || {}, edits && edits.node ? edits.node : {});
      let x = Number.isFinite(Number(spec.x)) ? Number(spec.x) : null;
      let y = Number.isFinite(Number(spec.y)) ? Number(spec.y) : null;
      if (x == null || y == null) {
        const pt = ghostAnchorPoint(state, proposal, item) || { x: 0, y: 0 };
        x = pt.x; y = pt.y;
      }
      const type = spec.type === "gate" ? "gate" : "card";
      const probe = BA.makeNode({
        type, x, y, text: spec.text || (type === "gate" ? "AND" : ""),
        header: spec.header == null ? null : String(spec.header),
        width: spec.width == null ? null : Number(spec.width)
      });
      const size = BA.getSize(probe);
      const spot = BA.findFreeSpot(state.nodes, size, x, y);
      const kind = type === "gate" ? "gate" : (BA.CARD_KINDS.includes(spec.kind) ? spec.kind : BA.inferKind(probe));
      const node = BA.makeNode({
        id: state.nextNodeId++,
        type,
        x: spot.x, y: spot.y,
        text: spec.text == null ? (type === "gate" ? (spec.gateKind || "AND") : "") : String(spec.text),
        header: spec.header == null || spec.header === "" ? null : String(spec.header),
        width: spec.width == null ? null : Number(spec.width),
        kind,
        kindChoice: type === "card" && BA.CARD_KINDS.includes(spec.kind) ? spec.kind : null,
        gateKind: type === "gate" ? (BA.GATE_KINDS.includes(spec.gateKind) ? spec.gateKind : BA.gateKindFromText(spec.text) || "AND") : null,
        styleMode: "auto",
        acceptedFrom: pid
      });
      if (type === "gate") node.text = node.gateKind;
      if (spec.fill && spec.headerFill) {
        node.fill = spec.fill;
        node.headerFill = spec.headerFill;
        node.border = spec.border || spec.headerFill;
        node.styleMode = "manual";
      } else {
        BA.applyKindStyle(node, node.kind);
      }
      if (wasEdited) node.proposedEdited = true;
      state.nodes.push(node);
      applyCarry(state, item.carry, node, { node: node.id });
      if (item.ref) refToNode.set(item.ref, node.id);
      item.createdNodeId = node.id;
      createdIds.nodes.push(node.id);
      BA.pushNeighbors(state.nodes, node);
    },
    form: {
      fields: [
        { key: "header", label: "ID / header", type: "text" },
        { key: "kind", label: "Kind", type: "select", options: () => BA.CARD_KINDS },
        { key: "text", label: "Text", type: "textarea" },
        { key: "width", label: "Card width (px)", type: "number" }
      ],
      values(item) {
        const spec = item.node || {};
        return {
          header: spec.header || "", text: spec.text || "",
          kind: spec.kind || "default", gateKind: spec.gateKind || "AND",
          width: spec.width == null ? "" : String(spec.width),
          type: spec.type || "card"
        };
      },
      buildEdit(item, vals) {
        const patch = {
          header: vals.header || null,
          text: vals.text || "",
          width: vals.width === "" ? null : Number(vals.width)
        };
        if (vals.kind != null) patch.kind = vals.kind;
        if (item.node && item.node.type === "gate") patch.gateKind = vals.gateKind || item.node.gateKind || "AND";
        return { id: item.id, node: patch };
      }
    }
  },
  {
    name: "editNode",
    signature: "{op:'editNode', node:<id|header>, patch:{header?,text?,kind?,gateKind?,width?}}",
    label: () => "~ text",
    summary: (state, proposal, item) => {
      const n = state.nodes.find(x => x.id === item.node);
      const ell = n ? nodeLabel(n) : `#${item.node}`;
      const p = item.patch || {};
      if (p.text != null && n) return `${ell}: "${n.text}" → "${p.text}"`;
      if (p.header != null) return `${ell}: header → ${p.header}`;
      return `${ell}: ${Object.keys(p).join(", ")}`;
    },
    normalize(state, proposal, raw, item) {
      const node = findNode(state, raw.node);
      if (!node) throw new Error(`editNode: card ${raw.node} not found`);
      item.node = node.id;
      const patch = Object.assign({}, raw.patch || {});
      for (const key of ["header", "text", "kind", "gateKind", "width"]) {
        if (key in raw && !(key in patch)) patch[key] = raw[key];
      }
      if (!Object.keys(patch).length) throw new Error("editNode: empty patch");
      item.patch = patch;
      item.before = { stamp: nodeStamp(state, node.id) };
    },
    stale(state, proposal, item, h) { return h.checkNode(item.node); },
    missing(state, proposal, item) { return typeof item.node === "number" && !state.nodes.some(n => n.id === item.node); },
    apply(c) {
      const { state, proposal, item, store, wasEdited, pid, edits } = c;
      const id = c.resolveNode(item.node);
      const node = state.nodes.find(n => n.id === id);
      if (!node) throw new Error("target card is gone");
      const patch = Object.assign({}, item.patch || {}, edits && edits.patch ? edits.patch : {});
      applyNodePatch(node, patch, store);
      node.acceptedFrom = pid;
      if (wasEdited) node.proposedEdited = true;
      copyProposalMetadata(item, node);
      if (("header" in patch) || ("text" in patch) || ("width" in patch)) BA.pushNeighbors(state.nodes, node);
    },
    form: {
      fields: [
        { key: "header", label: "ID / header", type: "text" },
        { key: "kind", label: "Kind", type: "select", options: () => BA.CARD_KINDS },
        { key: "text", label: "Text", type: "textarea" },
        { key: "width", label: "Card width (px)", type: "number" }
      ],
      values(item, ctx) {
        const n = ctx.nodeById(item.node);
        const base = n ? { header: n.header || "", text: n.text || "", kind: n.kind, gateKind: n.gateKind || "AND", width: n.width == null ? "" : String(n.width) } : {};
        const patch = item.patch || {};
        return {
          header: patch.header != null ? patch.header : base.header,
          text: patch.text != null ? patch.text : base.text,
          kind: patch.kind || base.kind,
          gateKind: patch.gateKind || base.gateKind,
          width: patch.width != null ? String(patch.width) : base.width
        };
      },
      buildEdit(item, vals) {
        const patch = { header: vals.header || null, text: vals.text || "", width: vals.width === "" ? null : Number(vals.width) };
        if (vals.kind != null) patch.kind = vals.kind;
        return { id: item.id, patch };
      }
    }
  },
  {
    name: "deleteNode",
    signature: "{op:'deleteNode', node:<id|header>}",
    label: () => "− card",
    summary: (state, proposal, item) => {
      const n = state.nodes.find(x => x.id === item.node);
      return n ? nodeLabel(n) : `#${item.node}`;
    },
    normalize(state, proposal, raw, item) {
      const node = findNode(state, raw.node);
      if (!node) throw new Error(`deleteNode: card ${raw.node} not found`);
      item.node = node.id;
      item.before = { stamp: nodeStamp(state, node.id) };
    },
    stale(state, proposal, item, h) { return h.checkNode(item.node); },
    missing(state, proposal, item) { return typeof item.node === "number" && !state.nodes.some(n => n.id === item.node); },
    apply(c) {
      const { state, item, createdIds } = c;
      const id = c.resolveNode(item.node);
      const res = BA.applyDeleteNodes(state, [id]);
      for (const rid of res.removeIds) createdIds.removedNodes.add(rid);
    }
  },
  {
    name: "joinCauses",
    signature: "{op:'joinCauses', node:<card>, links:[<link id|'A→B'>, …], gateKind:'AND'|'SUM'|'OR'} or card:{text, header?, kind?}",
    label: (item) => item.card ? "+ grouping card" : `+ ${item.gateKind} gate`,
    summary: (state, proposal, item, h) => {
      const labelOf = h.labelOf;
      const causes = (item.links || []).map(e => e.crtKey ? e.crtKey.split(">")[0] : labelOf((state.links.find(l => l.id === e.link) || {}).source));
      if (item.card) return `${causes.join(", ")} → ${item.card.header ? item.card.header + " " : ""}${item.card.text.slice(0, 60)} → ${labelOf(item.node)}`;
      return `${causes.join(` ${item.gateKind} `)} → ${labelOf(item.node)}`;
    },
    normalize(state, proposal, raw, item, ctx) {
      let node = raw.node;
      if (!isGhostRef(ctx, node)) {
        const n = findNode(state, node);
        // A gate takes a grouping card (its inputs regrouped), not another gate.
        if (!n || (n.type === "gate" && !(raw.card && typeof raw.card === "object"))) throw new Error(`joinCauses: card ${node} not found`);
        node = n.id;
      }
      const links = (Array.isArray(raw.links) ? raw.links : []).map(v => {
        if (v && typeof v === "object" && v.crtKey) return { crtKey: String(v.crtKey) };
        const l = findLink(state, v && typeof v === "object" ? v.link : v);
        if (!l) throw new Error(`joinCauses: link ${JSON.stringify(v)} not found`);
        return { link: l.id };
      });
      if (links.length < 2) throw new Error("joinCauses: a join takes at least two cause links");
      item.node = node;
      item.links = links;
      if (raw.card && typeof raw.card === "object") {
        const text = String(raw.card.text || "").trim();
        if (!text) throw new Error("joinCauses: a grouping card needs text naming what the causes add up to");
        item.card = { header: raw.card.header ? String(raw.card.header) : null, text, kind: BA.CARD_KINDS.includes(raw.card.kind) ? raw.card.kind : "effect" };
        if (raw.reason) item.reason = String(raw.reason);
      } else {
        item.gateKind = BA.GATE_KINDS.includes(raw.gateKind) ? raw.gateKind : "AND";
      }
    },
    stale(state, proposal, item, h) {
      const card = resolveNodeTarget(state, proposal, item.node);
      if (card == null) return `${h.labelFor(item.node)} was deleted`;
      const inputs = joinInputs(state, proposal, item);
      const lost = inputs.findIndex(i => !i);
      if (lost >= 0) return `cause link ${item.links[lost].crtKey || item.links[lost].link} is gone`;
      if (typeof card === "number") {
        const moved = inputs.find(i => i.link && i.link.target !== card);
        if (moved) return `${h.labelFor(moved.link.source)} no longer feeds ${h.labelFor(card)}`;
      }
      return null;
    },
    missing(state, proposal, item) {
      return (typeof item.node === "number" && !state.nodes.some(n => n.id === item.node)) ||
        joinInputs(state, proposal, item).some(i => !i);
    },
    apply(c) {
      const { state, proposal, item, store, wasEdited, pid, edits, createdIds } = c;
      const card = state.nodes.find(n => n.id === c.resolveNode(item.node));
      if (!card) throw new Error("joined card is gone");
      const inputs = joinInputs(state, proposal, item);
      if (inputs.some(i => !i || !i.link || i.link.target !== card.id)) throw new Error("a cause link is gone or moved");
      const causes = inputs.map(i => state.nodes.find(n => n.id === i.link.source)).filter(Boolean);
      const spec = Object.assign({}, item, edits && edits.card ? { card: Object.assign({}, item.card, edits.card) } : {});
      const gate = joinVia(spec, state);
      const spot = joinGatePoint(state.nodes, card, causes, gate);
      Object.assign(gate, { id: state.nextNodeId++, x: spot.x, y: spot.y, acceptedFrom: pid });
      if (gate.type === "gate") BA.applyKindStyle(gate, "gate");
      else store.markTouched(gate);
      state.nodes.push(gate);
      // The cause links keep their ids, claims, checks and CRT keys; only their target
      // moves. Written answers (the CRT's own) already assumed this join, so they
      // stay current; a verdict you gave on the old shape goes stale.
      for (const i of inputs) {
        i.link.target = gate.id;
        const stamp = BA.checkStamp(state, { link: i.link.id });
        for (const ch of state.checks) if (ch.target.link === i.link.id && ch.result === "written") ch.stamp = stamp;
      }
      const res = BA.applyCreateLink(state, gate.id, card.id, {});
      if (!res.ok) throw new Error(`link refused: ${res.reason}`);
      res.link.acceptedFrom = pid;
      item.createdNodeId = gate.id;
      createdIds.nodes.push(gate.id);
      createdIds.links.push(res.link.id);
      BA.pushNeighbors(state.nodes, gate);
    }
  },
  {
    name: "addLink",
    signature: "{op:'addLink', source:<id|header|ref>, target:<id|header|ref>, claim?:{ifText,because}, color?}",
    label: () => "+ link",
    summary: (state, proposal, item, h) => `${h.labelOf(item.source)} → ${h.labelOf(item.target)}`,
    normalize(state, proposal, raw, item, ctx) {
      let source = raw.source, target = raw.target;
      if (isGhostRef(ctx, source)) {
        source = String(source);
      } else {
        const sn = findNode(state, source);
        if (!sn) throw new Error(`addLink: source ${source} not found`);
        source = sn.id;
      }
      if (isGhostRef(ctx, target)) {
        target = String(target);
      } else {
        const tn = findNode(state, target);
        if (!tn) throw new Error(`addLink: target ${target} not found`);
        target = tn.id;
      }
      item.source = source;
      item.target = target;
      if (raw.claim) item.claim = normalizeClaim(raw.claim);
      if (raw.loop) item.loop = true;
      if (raw.color) item.color = String(raw.color);
      if (raw.carry) item.carry = JSON.parse(JSON.stringify(raw.carry));
      item.before = {
        sourceStamp: typeof source === "number" ? nodeStamp(state, source) : null,
        targetStamp: typeof target === "number" ? nodeStamp(state, target) : null
      };
    },
    stale(state, proposal, item, h) {
      const s = resolveNodeTarget(state, proposal, item.source);
      const t = resolveNodeTarget(state, proposal, item.target);
      if (s == null || t == null) {
        const missing = s == null ? item.source : item.target;
        const needed = (proposal.items || []).find(i => i.ref === missing);
        if (needed && ["rejected", "withdrawn"].includes(needed.status)) return "needed card was withdrawn";
        return `endpoint ${missing} is missing`;
      }
      if (typeof s === "number" && item.before && item.before.sourceStamp &&
          JSON.stringify(nodeStamp(state, s)) !== JSON.stringify(item.before.sourceStamp)) {
        return `${h.labelFor(s)} changed since`;
      }
      if (typeof t === "number" && item.before && item.before.targetStamp &&
          JSON.stringify(nodeStamp(state, t)) !== JSON.stringify(item.before.targetStamp)) {
        return `${h.labelFor(t)} changed since`;
      }
      if (typeof s === "number" && typeof t === "number" &&
          state.links.some(l => l.source === s && l.target === t)) {
        return "link already exists";
      }
      return null;
    },
    missing(state, proposal, item) {
      const s = resolveNodeTarget(state, proposal, item.source);
      const t = resolveNodeTarget(state, proposal, item.target);
      const missing = v => (v != null && typeof v === "number" && !state.nodes.some(n => n.id === v));
      return missing(s) || missing(t) ||
        (s && typeof s === "object" && ["rejected", "withdrawn"].includes(s.item.status)) ||
        (t && typeof t === "object" && ["rejected", "withdrawn"].includes(t.item.status));
    },
    apply(c) {
      const { state, proposal, item, wasEdited, pid, edits, refToLink, createdIds } = c;
      const source = c.resolveNode(item.source);
      const target = c.resolveNode(item.target);
      if (source == null || target == null) throw new Error("link endpoint is gone");
      const claim = item.claim || (edits && edits.claim) || null;
      const res = BA.applyCreateLink(state, source, target, { color: item.color });
      if (!res.ok) throw new Error(`link refused: ${res.reason}`);
      res.link.claim = claim ? { ifText: claim.ifText || "", because: claim.because || "" } : null;
      res.link.loop = !!item.loop;
      res.link.acceptedFrom = pid;
      if (wasEdited) res.link.proposedEdited = true;
      if (item.ref) refToLink.set(item.ref, res.link.id);
      item.createdLinkId = res.link.id;
      createdIds.links.push(res.link.id);
      applyCarry(state, item.carry, res.link, { link: res.link.id });
      copyProposalMetadata(item, res.link);
    },
    form: {
      fields: [
        { key: "ifText", label: "If …", type: "text" },
        { key: "because", label: "Then … because …", type: "text" }
      ],
      values(item) {
        const patch = item.claim || {};
        return { ifText: patch.ifText != null ? patch.ifText : "", because: patch.because != null ? patch.because : "" };
      },
      buildEdit(item, vals) {
        return { id: item.id, claim: { ifText: vals.ifText || "", because: vals.because || "" } };
      }
    }
  },
  {
    name: "deleteLink",
    signature: "{op:'deleteLink', link:<id|'A→B'>}",
    label: () => "− link",
    summary: (state, proposal, item, h) => {
      const l = state.links.find(x => x.id === item.link);
      if (!l) return `link #${item.link}`;
      return `${h.labelOf(l.source)} → ${h.labelOf(l.target)}`;
    },
    normalize(state, proposal, raw, item) {
      const link = findLink(state, raw.link);
      if (!link) throw new Error(`deleteLink: link ${raw.link} not found`);
      item.link = link.id;
      item.before = { stamp: linkStamp(state, link.id) };
    },
    stale(state, proposal, item, h) { return h.checkLink(item.link); },
    missing(state, proposal, item) { return typeof item.link === "number" && !state.links.some(l => l.id === item.link); },
    apply(c) {
      const { state, item } = c;
      const id = c.resolveLink(item.link);
      BA.applyDeleteLink(state, id);
    }
  },
  {
    name: "reverseLink",
    signature: "{op:'reverseLink', link:<id|'A→B'>}",
    label: () => "⇄ link",
    summary: (state, proposal, item, h) => {
      const l = state.links.find(x => x.id === item.link);
      if (!l) return `link #${item.link}`;
      return `${h.labelOf(l.source)} → ${h.labelOf(l.target)}`;
    },
    normalize(state, proposal, raw, item) {
      const link = findLink(state, raw.link);
      if (!link) throw new Error(`reverseLink: link ${raw.link} not found`);
      item.link = link.id;
      item.before = { stamp: linkStamp(state, link.id) };
    },
    stale(state, proposal, item, h) { return h.checkLink(item.link); },
    missing(state, proposal, item) { return typeof item.link === "number" && !state.links.some(l => l.id === item.link); },
    apply(c) {
      const { state, item } = c;
      const id = c.resolveLink(item.link);
      const res = BA.applyReverseLink(state, id);
      if (!res.ok) throw new Error(`reverse refused: ${res.reason}`);
    }
  },
  {
    name: "editLink",
    signature: "{op:'editLink', link, patch:{claim?:{ifText,because}, color?, ifText?, because?}}",
    label: () => "~ link",
    summary: (state, proposal, item, h) => {
      const l = state.links.find(x => x.id === item.link);
      if (!l) return `link #${item.link}`;
      return `${h.labelOf(l.source)} → ${h.labelOf(l.target)}`;
    },
    normalize(state, proposal, raw, item) {
      const link = findLink(state, raw.link);
      if (!link) throw new Error(`editLink: link ${raw.link} not found`);
      item.link = link.id;
      const patch = Object.assign({}, raw.patch || {});
      if ("claim" in raw && !("claim" in patch)) patch.claim = raw.claim;
      if ("color" in raw && !("color" in patch)) patch.color = raw.color;
      if ((raw.ifText != null || raw.because != null) && !patch.claim) {
        patch.claim = {
          ifText: raw.ifText != null ? raw.ifText : (link.claim ? link.claim.ifText || "" : ""),
          because: raw.because != null ? raw.because : (link.claim ? link.claim.because || "" : "")
        };
      }
      if (!Object.keys(patch).length) throw new Error("editLink: empty patch");
      if (patch.claim) patch.claim = normalizeClaim(patch.claim);
      item.patch = patch;
      item.before = { stamp: linkStamp(state, link.id) };
    },
    stale(state, proposal, item, h) { return h.checkLink(item.link); },
    missing(state, proposal, item) { return typeof item.link === "number" && !state.links.some(l => l.id === item.link); },
    apply(c) {
      const { state, item, wasEdited, pid, edits } = c;
      const id = c.resolveLink(item.link);
      const link = state.links.find(l => l.id === id);
      if (!link) throw new Error("target link is gone");
      const patch = Object.assign({}, item.patch || {}, edits && edits.patch ? edits.patch : {});
      if (patch.claim) {
        link.claim = {
          ifText: patch.claim.ifText == null ? (link.claim ? link.claim.ifText : "") : String(patch.claim.ifText),
          because: patch.claim.because == null ? (link.claim ? link.claim.because : "") : String(patch.claim.because)
        };
      }
      if (patch.color) link.color = patch.color;
      link.acceptedFrom = pid;
      if (wasEdited) link.proposedEdited = true;
      copyProposalMetadata(item, link);
    },
    form: {
      fields: [
        { key: "ifText", label: "If …", type: "text" },
        { key: "because", label: "Then … because …", type: "text" }
      ],
      values(item, ctx) {
        const l = item.link != null ? ctx.linkById(item.link) : null;
        const baseClaim = l ? l.claim : null;
        const patch = (item.patch && item.patch.claim) || {};
        return {
          ifText: patch.ifText != null ? patch.ifText : (baseClaim ? baseClaim.ifText || "" : ""),
          because: patch.because != null ? patch.because : (baseClaim ? baseClaim.because || "" : "")
        };
      },
      buildEdit(item, vals) {
        return { id: item.id, claim: { ifText: vals.ifText || "", because: vals.because || "" } };
      }
    }
  },
  {
    name: "addReference",
    signature: "{op:'addReference', target:{node:<id|header>|link:<id|'A→B'>}, reference:{source,url,locator,quote,grade,verified}}",
    label: () => "+ reference",
    summary: (state, proposal, item) => {
      const r = item.reference || {};
      return `${r.source || r.url || "reference"}: ${(r.quote || "").slice(0, 70)}`;
    },
    normalize(state, proposal, raw, item, ctx) {
      const target = normalizeTargetInput(state, ctx, raw, "addReference");
      item.target = target;
      const spec = raw.reference || {};
      item.reference = {
        source: spec.source == null ? "" : String(spec.source),
        url: spec.url == null ? "" : String(spec.url),
        locator: spec.locator == null ? "" : String(spec.locator),
        quote: spec.quote == null ? "" : String(spec.quote),
        grade: spec.grade == null ? "" : String(spec.grade),
        verified: !!spec.verified
      };
      if (!item.reference.quote.trim() && !item.reference.url.trim()) {
        throw new Error("addReference: needs a quote or a URL");
      }
      item.before = { stamp: targetStamp(state, target) ? targetStamp(state, target).stamp : null };
    },
    stale(state, proposal, item, h) {
      const target = resolveTarget(state, proposal, item.target);
      if (!target) return `${targetLabel(state, item.target)} was deleted`;
      if (target.node != null && typeof target.node === "number") {
        const cur = nodeStamp(state, target.node);
        if (!cur) return `${h.labelFor(target.node)} was deleted`;
        if (item.before && item.before.stamp && JSON.stringify(cur) !== JSON.stringify(item.before.stamp)) {
          return `${h.labelFor(target.node)} changed since`;
        }
      }
      if (target.link != null) {
        const cur = linkStamp(state, target.link);
        if (!cur) return `link ${target.label || target.link} was deleted`;
        if (item.before && item.before.stamp && JSON.stringify(cur) !== JSON.stringify(item.before.stamp)) {
          return `${targetLabel(state, target)} changed since`;
        }
      }
      return null;
    },
    missing(state, proposal, item) { return !resolveTarget(state, proposal, item.target); },
    apply(c) {
      const { state, proposal, item, store, wasEdited, pid, edits } = c;
      const target = c.resolveT(item.target);
      if (!target) throw new Error("reference target is gone");
      const spec = Object.assign({}, item.reference || {}, edits && edits.reference ? edits.reference : {});
      const ref = BA.applyAddReference(state, target, Object.assign({}, spec, { by: proposal.by }));
      if (!ref) throw new Error("reference target is gone");
      ref.acceptedFrom = pid;
      if (wasEdited) ref.proposedEdited = true;
      copyProposalMetadata(item, ref);
      item.createdReferenceId = ref.id;
      if (target.node != null) {
        const n = state.nodes.find(x => x.id === target.node);
        if (n) store.markTouched(n);
      }
    },
    form: {
      fields: [
        { key: "source", label: "Source", type: "text" },
        { key: "url", label: "URL", type: "text" },
        { key: "locator", label: "Locator (page, line, timestamp)", type: "text" },
        { key: "quote", label: "Exact quote", type: "textarea" },
        { key: "grade", label: "Grade", type: "text" }
      ],
      values(item) {
        const p = item.reference || {};
        return { source: p.source || "", url: p.url || "", locator: p.locator || "", quote: p.quote || "", grade: p.grade || "" };
      },
      buildEdit(item, vals) {
        return { id: item.id, reference: { source: vals.source || "", url: vals.url || "", locator: vals.locator || "", quote: vals.quote || "", grade: vals.grade || "" } };
      }
    }
  },
  {
    name: "editReference",
    signature: "{op:'editReference', target, referenceId, patch:{source?,url?,locator?,quote?,grade?,verified?}}",
    label: () => "~ reference",
    summary: (state, proposal, item) => `reference ${item.referenceId}`,
    normalize(state, proposal, raw, item, ctx) {
      const target = normalizeTargetInput(state, ctx, raw, "editReference");
      item.target = target;
      const refs = targetReferences(state, target);
      if (!refs) throw new Error("editReference: target not found");
      const refId = raw.referenceId || raw.reference_id || raw.id;
      const ref = refs.find(r => r.id === String(refId));
      if (!ref) throw new Error(`editReference: reference ${refId} not found`);
      item.referenceId = ref.id;
      const patch = Object.assign({}, raw.patch || {});
      for (const key of ["source", "url", "locator", "quote", "grade", "verified"]) {
        if (key in raw && !(key in patch)) patch[key] = raw[key];
      }
      item.patch = patch;
      item.before = { stamp: referenceStamp(ref) };
    },
    stale(state, proposal, item) {
      const target = resolveTarget(state, proposal, item.target);
      if (!target) return "target was deleted";
      const refs = targetReferences(state, target);
      if (!refs) return "target was deleted";
      const ref = refs.find(r => r.id === item.referenceId);
      if (!ref) return "reference was deleted";
      if (item.before && item.before.stamp &&
          JSON.stringify(referenceStamp(ref)) !== JSON.stringify(item.before.stamp)) {
        return "reference changed since";
      }
      return null;
    },
    missing(state, proposal, item) {
      const target = resolveTarget(state, proposal, item.target);
      if (!target) return true;
      const refs = targetReferences(state, target);
      return !refs || !refs.some(r => r.id === item.referenceId);
    },
    apply(c) {
      const { state, item, wasEdited, pid, edits } = c;
      const target = c.resolveT(item.target);
      if (!target) throw new Error("reference target is gone");
      const patch = Object.assign({}, item.patch || {}, edits && edits.patch ? edits.patch : {});
      const ref = BA.applyUpdateReference(state, target, item.referenceId, patch);
      if (!ref) throw new Error("reference is gone");
      ref.acceptedFrom = pid;
      if (wasEdited) ref.proposedEdited = true;
      copyProposalMetadata(item, ref);
    },
    form: {
      fields: [
        { key: "source", label: "Source", type: "text" },
        { key: "url", label: "URL", type: "text" },
        { key: "locator", label: "Locator (page, line, timestamp)", type: "text" },
        { key: "quote", label: "Exact quote", type: "textarea" },
        { key: "grade", label: "Grade", type: "text" }
      ],
      values(item) {
        const p = item.patch || {};
        return { source: p.source || "", url: p.url || "", locator: p.locator || "", quote: p.quote || "", grade: p.grade || "" };
      },
      buildEdit(item, vals) {
        return { id: item.id, patch: { source: vals.source || "", url: vals.url || "", locator: vals.locator || "", quote: vals.quote || "", grade: vals.grade || "" } };
      }
    }
  },
  {
    name: "addReservation",
    signature: "{op:'addReservation', target:{node|link}, category:0-8, text, settle}",
    label: (item) => `${CLR_GLYPHS[item.category] || "◇"} reservation`,
    summary: (state, proposal, item) => `${CLR_GLYPHS[item.category] || "◇"} ${item.text || ""}`.trim(),
    normalize(state, proposal, raw, item, ctx) {
      const target = normalizeTargetInput(state, ctx, raw, "addReservation");
      item.target = target;
      item.category = Number.isFinite(Number(raw.category)) ? Math.max(0, Math.min(8, Math.round(Number(raw.category)))) : 0;
      item.text = raw.text == null ? "" : String(raw.text);
      item.settle = raw.settle == null ? "" : String(raw.settle);
      if (!item.text.trim()) throw new Error("addReservation: text is required");
      item.before = { stamp: targetStamp(state, target) ? targetStamp(state, target).stamp : null };
    },
    stale(state, proposal, item, h) {
      const target = resolveTarget(state, proposal, item.target);
      if (!target) return `${targetLabel(state, item.target)} was deleted`;
      if (target.node != null && typeof target.node === "number") {
        const cur = nodeStamp(state, target.node);
        if (!cur) return `${h.labelFor(target.node)} was deleted`;
        if (item.before && item.before.stamp && JSON.stringify(cur) !== JSON.stringify(item.before.stamp)) {
          return `${h.labelFor(target.node)} changed since`;
        }
      }
      if (target.link != null) {
        const cur = linkStamp(state, target.link);
        if (!cur) return `link ${target.label || target.link} was deleted`;
        if (item.before && item.before.stamp && JSON.stringify(cur) !== JSON.stringify(item.before.stamp)) {
          return `${targetLabel(state, target)} changed since`;
        }
      }
      return null;
    },
    missing(state, proposal, item) { return !resolveTarget(state, proposal, item.target); },
    apply(c) {
      const { state, proposal, item, store, wasEdited, pid, edits } = c;
      const target = c.resolveT(item.target);
      if (!target) throw new Error("reservation target is gone");
      const red = edits || {};
      const rawCat = red.category != null ? red.category : item.category;
      const res = BA.applyAddReservation(state, target, {
        category: rawCat,
        text: red.text != null ? red.text : item.text,
        settle: red.settle != null ? red.settle : item.settle,
        by: proposal.by
      });
      res.acceptedFrom = pid;
      if (wasEdited) res.proposedEdited = true;
      copyProposalMetadata(item, res);
      item.createdReservationId = res.id;
      if (target.node != null) {
        const n = state.nodes.find(x => x.id === target.node);
        if (n) store.markTouched(n);
      }
    },
    form: {
      fields: [
        { key: "category", label: "Category (0–8)", type: "number" },
        { key: "text", label: "Reservation", type: "textarea" },
        { key: "settle", label: "Settling measurement", type: "textarea" }
      ],
      values(item) {
        return { category: String(item.category || 0), text: item.text || "", settle: item.settle || "" };
      },
      buildEdit(item, vals) {
        return { id: item.id, category: Number(vals.category) || 0, text: vals.text || "", settle: vals.settle || "" };
      }
    }
  },
  {
    name: "answerReservation",
    signature: "{op:'answerReservation', reservation:'r1', answer, status?}",
    label: () => "answer",
    summary: (state, proposal, item) => `${item.reservation}: ${item.answer || ""}`.trim(),
    normalize(state, proposal, raw, item) {
      const r = (state.reservations || []).find(x => x.id === String(raw.reservation || raw.reservationId || ""));
      if (!r) throw new Error(`answerReservation: reservation ${raw.reservation} not found`);
      item.reservation = r.id;
      item.answer = raw.answer == null ? "" : String(raw.answer);
      if (raw.status) item.statusAnswer = raw.status;
      item.before = { stamp: reservationStamp(r) };
    },
    stale(state, proposal, item) {
      const r = (state.reservations || []).find(x => x.id === item.reservation);
      if (!r) return "reservation was deleted";
      if (item.before && item.before.stamp &&
          JSON.stringify(reservationStamp(r)) !== JSON.stringify(item.before.stamp)) {
        return "reservation changed since";
      }
      return null;
    },
    missing(state, proposal, item) { return !(state.reservations || []).some(r => r.id === item.reservation); },
    apply(c) {
      const { state, item, wasEdited, pid, edits } = c;
      const r = (state.reservations || []).find(x => x.id === item.reservation);
      if (!r) throw new Error("reservation is gone");
      const editsAns = edits && edits.answer != null ? edits.answer : null;
      const statusWanted = (edits && edits.statusAnswer) || item.statusAnswer || item.status;
      BA.applyUpdateReservation(state, r.id, {
        answer: editsAns != null ? editsAns : (item.answer == null ? r.answer : item.answer),
        status: BA.RESERVATION_STATUSES.includes(statusWanted)
          ? statusWanted : (editsAns != null || item.answer != null ? "answered" : r.status)
      });
      r.acceptedFrom = pid;
      if (wasEdited) r.proposedEdited = true;
      copyProposalMetadata(item, r);
    },
    form: {
      fields: [
        { key: "answer", label: "Answer", type: "textarea" },
        { key: "status", label: "Status", type: "select", options: () => ["answered", "open", "dropped"] }
      ],
      values(item) {
        return { answer: item.answer || "", status: item.statusAnswer || "answered" };
      },
      buildEdit(item, vals) {
        return { id: item.id, answer: vals.answer || "", statusAnswer: vals.status || "answered" };
      }
    }
  },
  {
    name: "moveNode",
    signature: "{op:'moveNode', node, x, y}",
    label: () => "move",
    summary: (state, proposal, item, h) => `${h.labelOf(item.node)} → (${Math.round(item.x)}, ${Math.round(item.y)})`,
    normalize(state, proposal, raw, item) {
      const node = findNode(state, raw.node);
      if (!node) throw new Error(`moveNode: card ${raw.node} not found`);
      if (!Number.isFinite(Number(raw.x)) || !Number.isFinite(Number(raw.y))) throw new Error("moveNode: x and y are required");
      item.node = node.id;
      item.x = Number(raw.x);
      item.y = Number(raw.y);
      item.before = { stamp: nodeStamp(state, node.id), x: node.x, y: node.y };
    },
    stale(state, proposal, item, h) { return h.checkNode(item.node); },
    missing(state, proposal, item) { return typeof item.node === "number" && !state.nodes.some(n => n.id === item.node); },
    apply(c) {
      const { state, item, pid } = c;
      const id = c.resolveNode(item.node);
      const node = state.nodes.find(n => n.id === id);
      if (!node) throw new Error("target card is gone");
      node.x = Number(item.x);
      node.y = Number(item.y);
      node.acceptedFrom = pid;
      BA.pushNeighbors(state.nodes, node);
    }
  }
];

const PROPOSAL_OPS = Object.fromEntries(PROPOSAL_OP_DEFS.map(op => [op.name, op]));
const PAIR_OPS = PROPOSAL_OP_DEFS.map(op => op.name);
function proposeOpListText() {
  return PROPOSAL_OP_DEFS.map(op => op.signature).join("; ");
}
function isGhostRef(ctx, v) {
  return typeof v === "string" && !!(ctx && ctx.refs && ctx.refs.has(v));
}


/* Proposal / item text helpers used by the review list and footer. */
function itemOpLabel(item) {
  const spec = PROPOSAL_OPS[item.op];
  return spec ? spec.label(item) : item.op;
}

function itemSummary(state, proposal, item) {
  const labelOf = (v) => {
    if (typeof v === "string") {
      const it = (proposal.items || []).find(i => i.ref === v);
      if (it && it.op === "addNode") return (it.node && it.node.header) || v;
      return v;
    }
    const n = state.nodes.find(x => x.id === v);
    return n ? nodeLabel(n) : `#${v}`;
  };
  const spec = PROPOSAL_OPS[item.op];
  return spec && spec.summary ? spec.summary(state, proposal, item, { labelOf }) : item.op;
}

/* One line per card and arrow, with reservations and reference counts.
   Scope: "tree" | "view" | "selection" | "ids" | comma list of ids. */
function treeReadText(state, scope, { ui, view, revision } = {}) {
  const cls = view || (BA.computeView ? BA.computeView(state, { folded: [], isolate: null }) : null);
  let nodeIds = null;
  let linkIds = null;
  const allNodes = state.nodes;
  const headerMatch = (value) => findNode(state, value);
  if (scope && typeof scope === "object" && Array.isArray(scope.ids)) {
    nodeIds = new Set();
    linkIds = new Set();
    for (const raw of scope.ids) {
      if (typeof raw === "string" && /→|->/.test(raw)) {
        const l = findLink(state, raw);
        if (l) { linkIds.add(l.id); nodeIds.add(l.source); nodeIds.add(l.target); }
      } else {
        const n = headerMatch(raw);
        if (n) nodeIds.add(n.id);
      }
    }
  } else if (typeof scope === "string" && scope.startsWith("ids:")) {
    const raw = scope.slice(4).split(/[,\s]+/).filter(Boolean);
    return treeReadText(state, { ids: raw }, { ui, view: cls, revision });
  } else if (scope === "selection") {
    nodeIds = new Set();
    linkIds = new Set();
    if (ui && ui.nodeIds) for (const id of ui.nodeIds) nodeIds.add(id);
    if (ui && ui.nodeId != null) nodeIds.add(ui.nodeId);
    if (ui && ui.linkId != null) {
      linkIds.add(ui.linkId);
      const l = state.links.find(x => x.id === ui.linkId);
      if (l) { nodeIds.add(l.source); nodeIds.add(l.target); }
    }
    // include adjacent links for selected cards
    for (const l of state.links) {
      if (nodeIds.has(l.source) || nodeIds.has(l.target)) {
        if (linkIds) linkIds.add(l.id);
      }
    }
  } else if (scope === "view") {
    nodeIds = new Set(cls.visibleNodeIds);
    linkIds = new Set(cls.visibleLinkIds);
  } else {
    nodeIds = new Set(allNodes.map(n => n.id));
    linkIds = new Set(state.links.map(l => l.id));
  }
  const nodes = state.nodes.filter(n => nodeIds.has(n.id));
  const links = state.links.filter(l => linkIds.has(l.id) && nodeIds.has(l.source) && nodeIds.has(l.target));
  const lines = [];
  lines.push(`# Tree (${nodes.length} cards, ${links.length} arrows${revision != null ? `, revision ${revision}` : ""})`);
  if (scope === "selection" && !nodes.length && !links.length) lines.push("(nothing selected)");
  for (const n of nodes) {
    const res = (state.reservations || []).filter(r => r.target && r.target.node === n.id);
    const refCount = (n.references || []).length;
    const thread = (state.threads || []).find(t => t.anchor && t.anchor.node === n.id);
    const bits = [];
    bits.push(`${nodeLabel(n)} [${n.kind}] id=${n.id}`);
    const inputs = state.links.filter(l => l.target === n.id).length;
    if (inputs > BA.MAX_INPUTS) bits.push(`inputs=${inputs}, over ${BA.MAX_INPUTS}`);
    const kind = n.type === "gate" ? `gate:${n.gateKind}` : null;
    if (kind && n.kind === "gate") bits.push(kind);
    bits.push((n.text || "").replace(/\n/g, "\\n"));
    if (n.predicted) bits.push("predicted: expected but not yet observed, so not a UDE or entry point for the core cause");
    if (res.length) bits.push(res.map(r => `${CLR_GLYPHS[r.category] || "◇"}:${r.text}${r.settle ? ` (settle: ${r.settle})` : ""}${r.status !== "open" ? ` [${r.status}${r.answer ? `: ${r.answer}` : ""}]` : ""}`).join(" | "));
    if (res.length) bits.push(`reservations=${res.length}`);
    if (refCount) {
      const quotes = (n.references || []).slice(0, 2).map(r => `${r.source || "ref"}: ${(r.quote || "").slice(0, 80)}`).join(" | ");
      bits.push(`references=${refCount}${quotes ? ` (${quotes})` : ""}`);
    }
    if (n.falseIf) bits.push(`false if: ${n.falseIf.slice(0, 120)}`);
    if (thread && thread.messages.length) bits.push(`thread=${thread.messages.length}`);
    lines.push(bits.join(" · "));
  }
  for (const l of links) {
    const s = state.nodes.find(n => n.id === l.source);
    const t = state.nodes.find(n => n.id === l.target);
    const res = (state.reservations || []).filter(r => r.target && r.target.link === l.id);
    const parts = [];
    parts.push(`${nodeLabel(s, l.source)} → ${nodeLabel(t, l.target)} [link id=${l.id}]`);
    if (l.crtKey) parts.push(`crtKey=${l.crtKey}`);
    if (l.loop) parts.push("loop: closes its cycle, read last");
    if (l.claim && (l.claim.ifText || l.claim.because)) {
      parts.push(`claim: if ${l.claim.ifText || "?"} then ${l.claim.because || "?"}`);
      parts.push(`because: ${l.claim.because || ""}`);
    }
    const refCount = (l.references || []).length;
    if (refCount) parts.push(`references=${refCount}`);
    const checks = (state.checks || []).filter(c => c.target.link === l.id);
    if (checks.length) {
      parts.push(`checks: ` + checks.map(c => `${CLR_GLYPHS[c.test] || c.test} ${c.result}${c.answer ? `: ${c.answer.slice(0, 160)}` : ""}`).join(" | "));
    }
    if (res.length) {
      parts.push(`reservations=${res.length} ` + res.map(r => `${CLR_GLYPHS[r.category] || "◇"}:${r.text}${r.settle ? ` (settle: ${r.settle})` : ""}${r.status !== "open" ? ` [${r.status}]` : ""}`).join(" | "));
    }
    lines.push(parts.join(" · "));
  }
  return lines.join("\n");
}

function treeViewData(state, viewState, ui, revision) {
  const view = BA.computeView ? BA.computeView(state, viewState) : null;
  const folded = (viewState && viewState.folded) || [];
  const visible = view ? [...view.visibleNodeIds] : [];
  return {
    revision: revision != null ? revision : null,
    selection: {
      nodeId: ui ? ui.nodeId : null,
      nodeIds: ui && ui.nodeIds ? [...ui.nodeIds] : [],
      linkId: ui ? ui.linkId : null,
      focusedItem: ui ? (ui.reviewItemId || null) : null
    },
    folded,
    isolate: viewState ? viewState.isolate : null,
    visible,
    hidden: view ? [...view.hiddenNodeIds] : [],
    visibleCount: visible.length,
    totalNodes: state.nodes.length,
    kindFilter: ui ? (ui.kindFilter || null) : null,
    pendingItems: pendingCount(state)
  };
}


/* ------------------------------------------------------------------ */

Object.assign(BA, {
  PAIR_OPS, CLR_LABELS, CLR_GLYPHS,
  nodeStamp, linkStamp, referenceStamp, reservationStamp,
  findNode, findLink, proposalById, itemById,
  staleReason, missingTarget, reconcileStale, itemIsStale,
  pendingItems, pendingCount, orderedPendingItems, ghostAnchorPoint,
  collectAcceptSet, collectAllProposalItems,
  applyItem, acceptAllProposal, rejectItem, rejectAllProposal,
  withdrawProposal, reviseProposal, validateProposalInput, addProposal,
  diffWords, formatDiffHtml,
  GHOST_LIMIT, ghostVisibility, ghostDescriptors, itemOpLabel, itemSummary,
  treeReadText, treeViewData, resolveTarget, targetLabel, targetStamp,
  normalizeSingleItem, applyItems, applyItemsInState,
  PROPOSAL_OPS, proposalOps: PROPOSAL_OPS, PROPOSAL_OP_DEFS, proposeOpListText, parseMentions, nodeTargetId
});
})(window.BA = window.BA || {});
