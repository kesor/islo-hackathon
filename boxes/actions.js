(function (BA) {
/* Use cases over document and view state. Pure state changes through the
   store; no DOM, no rendering. Callers pass a notify callback for toasts. */

const { nodeLabel, nodeSourceId, nodeSourceType } = BA;

function canLink(state, sourceId, targetId) {
  if (sourceId === targetId) return { ok: false, reason: "self" };
  const hasSource = state.nodes.some(n => n.id === sourceId);
  const hasTarget = state.nodes.some(n => n.id === targetId);
  if (!hasSource || !hasTarget) return { ok: false, reason: "missing" };
  const duplicate = state.links.some(l => l.source === sourceId && l.target === targetId);
  if (duplicate) return { ok: false, reason: "duplicate" };
  return { ok: true };
}

/* Why fold is unavailable, and the step that gets the user what fold was for. */
const NOTHING_TO_FOLD = "Nothing to fold: no upstream cards lead only here. Shift+C isolates the branch instead";
const NOTHING_TO_FOLD_MULTI = "Nothing to fold: no selected card has upstream cards that lead only to it";

/* Mutations shared by user actions and accepted partner items. Each caller
   wraps a group in one store.commitDocument, so every rule applies once. */
function recordDeletedLink(state, link) {
  const byId = new Map(state.nodes.map(n => [n.id, n]));
  const s = byId.get(link.source);
  const t = byId.get(link.target);
  const isImported = link.crtKey || (s && nodeSourceId(s)) || (t && nodeSourceId(t));
  if (!isImported) return;
  if (link.crtKey && state.deleted.links.some(l => l.crtKey === link.crtKey)) return;
  state.deleted.links.push({
    crtKey: link.crtKey || null,
    fromLabel: nodeLabel(s, link.source),
    toLabel: nodeLabel(t, link.target)
  });
}

function applyCreateLink(state, sourceId, targetId, { color } = {}) {
  const check = canLink(state, sourceId, targetId);
  if (!check.ok) return { ok: false, reason: check.reason };
  const link = BA.makeLink({ id: state.nextLinkId++, source: sourceId, target: targetId });
  if (color) link.color = color;
  state.links.push(link);
  return { ok: true, link };
}

function applyDeleteLink(state, id) {
  const link = state.links.find(l => l.id === id);
  if (!link) return { ok: false, deletedLinks: 0 };
  recordDeletedLink(state, link);
  state.links = state.links.filter(l => l.id !== id);
  return { ok: true, link, deletedLinks: 1 };
}

function applyDeleteNodes(state, ids) {
  const removeIds = new Set((ids || []).filter(id => state.nodes.some(n => n.id === id)));
  if (!removeIds.size) return { ok: false, deletedNodes: 0, deletedLinks: 0, removeIds };
  const nodes = state.nodes.filter(n => removeIds.has(n.id));
  for (const node of nodes) {
    const sourceId = nodeSourceId(node);
    if (sourceId) {
      state.deleted.nodes.push({
        sourceId,
        header: node.header,
        text: node.text,
        type: nodeSourceType(node)
      });
    }
  }
  const incident = state.links.filter(l => removeIds.has(l.source) || removeIds.has(l.target));
  for (const l of incident) recordDeletedLink(state, l);
  const deletedLinks = incident.length;
  state.links = state.links.filter(l => !removeIds.has(l.source) && !removeIds.has(l.target));
  state.nodes = state.nodes.filter(n => !removeIds.has(n.id));
  if (Array.isArray(state.reservations)) {
    state.reservations = state.reservations.filter(r =>
      !(r.target && r.target.node != null && removeIds.has(r.target.node)) &&
      !(r.target && r.target.link != null && !state.links.some(l => l.id === r.target.link)));
  }
  if (Array.isArray(state.checks)) {
    state.checks = state.checks.filter(c =>
      !(c.target.node != null && removeIds.has(c.target.node)) &&
      !(c.target.link != null && !state.links.some(l => l.id === c.target.link)));
  }
  if (Array.isArray(state.threads)) {
    state.threads = state.threads.filter(t =>
      !(t.anchor && t.anchor.node != null && removeIds.has(t.anchor.node)) &&
      !(t.anchor && t.anchor.link != null && !state.links.some(l => l.id === t.anchor.link)));
  }
  return { ok: true, deletedNodes: removeIds.size, deletedLinks, removeIds };
}

function cleanupViewForDeleted(store, removeIds) {
  const next = { ...store.view };
  let changed = false;
  if (Array.isArray(next.folded)) {
    const folded = next.folded.filter(id => !removeIds.has(id));
    if (folded.length !== next.folded.length) { next.folded = folded; changed = true; }
  }
  if (next.isolate != null && removeIds.has(next.isolate)) { next.isolate = null; changed = true; }
  if (Array.isArray(next.legacyHidden)) {
    const hidden = next.legacyHidden.filter(id => !removeIds.has(id));
    if (hidden.length !== next.legacyHidden.length) { next.legacyHidden = hidden; changed = true; }
  }
  if (changed) store.setView(next);
}

function applySetKind(store, state, ids, kindChoice) {
  const requested = (ids && ids.length ? ids : []).map(id => state.nodes.find(n => n.id === id)).filter(Boolean);
  const cards = requested.filter(n => n.type !== "gate");
  for (const card of cards) {
    card.kindChoice = kindChoice == null ? null : kindChoice;
    card.kind = BA.resolveKind(card);
    if (card.styleMode === "auto") BA.applyKindStyle(card, card.kind);
    store.markTouched(card);
  }
  return { count: cards.length, gates: requested.length - cards.length };
}

function applyReverseLink(state, id) {
  const link = state.links.find(l => l.id === id);
  if (!link) return { ok: false };
  const duplicate = state.links.some(l => l.id !== id && l.source === link.target && l.target === link.source);
  if (duplicate) return { ok: false, reason: "duplicate" };
  if (link.source === link.target) return { ok: false, reason: "self" };
  const oldSource = link.source;
  const oldTarget = link.target;
  recordDeletedLink(state, link);
  link.source = oldTarget;
  link.target = oldSource;
  link.crtKey = null;
  return { ok: true, id };
}

/* Reservations and evidence. The panel edits them through these, and the
   partner's accepted items apply through the same functions, so the partner
   can do nothing to them that the user cannot. */
const RESERVATION_STATUSES = ["open", "answered", "dropped"];
const str = (v) => v == null ? "" : String(v);

function patchReservation(r, patch) {
  if ("category" in patch) r.category = Math.max(0, Math.min(8, Number(patch.category) || 0));
  if ("text" in patch) r.text = str(patch.text);
  if ("settle" in patch) r.settle = str(patch.settle);
  if ("status" in patch && RESERVATION_STATUSES.includes(patch.status)) r.status = patch.status;
  if ("answer" in patch) r.answer = str(patch.answer) || null;
  return r;
}

function applyAddReservation(state, target, fields = {}) {
  const r = BA.makeReservation({
    id: `r${state.nextReservationId++}`,
    target: target.node != null ? { node: target.node } : { link: target.link },
    by: fields.by === "partner" ? "partner" : "you",
    at: Date.now()
  });
  state.reservations.push(patchReservation(r, fields));
  return r;
}

function applyUpdateReservation(state, id, patch) {
  const r = state.reservations.find(x => x.id === id);
  return r ? patchReservation(r, patch) : null;
}

function applyDeleteReservation(state, id) {
  const before = state.reservations.length;
  state.reservations = state.reservations.filter(x => x.id !== id);
  return state.reservations.length < before;
}

function referencesOf(state, target) {
  if (!target) return null;
  const owner = target.node != null ? state.nodes.find(x => x.id === target.node)
    : state.links.find(x => x.id === target.link);
  return owner ? owner.references : null;
}

function patchReference(ref, patch) {
  for (const key of ["source", "url", "locator", "quote", "grade"]) if (key in patch) ref[key] = str(patch[key]);
  if ("verified" in patch) ref.verified = !!patch.verified;
  return ref;
}

function applyAddReference(state, target, fields = {}) {
  const refs = referencesOf(state, target);
  if (!refs) return null;
  const ref = BA.makeReference({
    id: `ref${state.nextReferenceId++}`, by: fields.by === "partner" ? "partner" : "you", at: Date.now()
  });
  refs.push(patchReference(ref, fields));
  return ref;
}

function applyUpdateReference(state, target, refId, patch) {
  const ref = (referencesOf(state, target) || []).find(r => r.id === refId);
  return ref ? patchReference(ref, patch) : null;
}

function applyDeleteReference(state, target, refId) {
  const refs = referencesOf(state, target);
  const at = refs ? refs.findIndex(r => r.id === refId) : -1;
  if (at < 0) return false;
  refs.splice(at, 1);
  return true;
}

/* The free spot beside a card on the side where its causes (or effects) already
   sit, or left for a cause and right for an effect when it has none. o and
   Shift+O and the walk's repairs place new cards with it; no existing card moves. */
function spotBeside(state, anchor, side, type = "card") {
  let sum = 0, count = 0;
  for (const l of state.links) {
    const otherId = side === "cause" ? (l.target === anchor.id ? l.source : null) : (l.source === anchor.id ? l.target : null);
    const other = otherId != null ? state.nodes.find(n => n.id === otherId) : null;
    if (other) { sum += other.x - anchor.x; count++; }
  }
  const sign = count ? (sum >= 0 ? 1 : -1) : (side === "cause" ? -1 : 1);
  const size = BA.getSize(BA.makeNode({ type, text: type === "gate" ? "AND" : "" }));
  const half = type === "gate" ? size.r : size.w / 2;
  return BA.findFreeSpot(state.nodes, size, anchor.x + sign * (BA.getSize(anchor).w / 2 + half + 70), anchor.y);
}

function addCard(state, anchor, side, fields = {}) {
  const spot = spotBeside(state, anchor, side);
  const node = BA.makeNode(Object.assign({ id: state.nextNodeId++, x: spot.x, y: spot.y, touched: true }, fields));
  node.kind = BA.resolveKind(node);
  BA.applyKindStyle(node, node.kind);
  state.nodes.push(node);
  return node;
}

function addGate(state, anchor, gateKind) {
  const spot = spotBeside(state, anchor, "cause", "gate");
  const gate = BA.makeNode({ id: state.nextNodeId++, type: "gate", x: spot.x, y: spot.y, text: gateKind, gateKind });
  BA.applyKindStyle(gate, "gate");
  state.nodes.push(gate);
  return gate;
}

/* One verdict per target and question: the walk's y and n. A failed check raises
   a reservation of the question's kind with your line, and points at it. */
function applyRecordCheck(state, target, test, result, { answer = "", reservationText = "", by = "you" } = {}) {
  state.checks = state.checks.filter(c => !(c.test === test &&
    (target.link != null ? c.target.link === target.link : c.target.node === target.node)));
  let reservation = null;
  if (result === "fails") {
    reservation = applyAddReservation(state, target, { category: BA.testCategory(test), text: reservationText || answer, by });
  }
  const check = BA.makeCheck({
    id: `k${state.nextCheckId++}`, target, test, result, answer,
    reservation: reservation ? reservation.id : null,
    stamp: BA.checkStamp(state, target), by, at: Date.now()
  });
  state.checks.push(check);
  return check;
}

/* An AND input that is not needed: its arrow leaves the gate and points at the
   gate's effect as a cause of its own. A gate left with one input goes, and that
   input points at the effect directly. */
function applyMoveOutOfGate(state, linkId) {
  const link = state.links.find(l => l.id === linkId);
  const gate = link && state.nodes.find(n => n.id === link.target && n.type === "gate");
  const out = gate && state.links.find(l => l.source === gate.id);
  if (!out) return { ok: false, reason: "not a gate input" };
  if (state.links.some(l => l.source === link.source && l.target === out.target)) return { ok: false, reason: "duplicate" };
  link.target = out.target;
  const rest = state.links.filter(l => l.target === gate.id);
  if (rest.length === 1 && !state.links.some(l => l.source === rest[0].source && l.target === out.target)) {
    rest[0].target = out.target;
    applyDeleteNodes(state, [gate.id]);
  }
  return { ok: true };
}

/* A cause that is not enough alone: a new condition, ANDed with it. When the
   cause already feeds an AND, the condition joins that gate. */
function applyAddPartner(state, linkId, fields = {}) {
  const link = state.links.find(l => l.id === linkId);
  if (!link) return null;
  const into = state.nodes.find(n => n.id === link.target);
  const cause = state.nodes.find(n => n.id === link.source);
  let gate = into && into.type === "gate" && into.gateKind === "AND" ? into : null;
  if (!gate) {
    gate = addGate(state, into, "AND");
    link.target = gate.id;
    state.links.push(BA.makeLink({ id: state.nextLinkId++, source: gate.id, target: into.id }));
  }
  const partner = fields.nodeId != null ? state.nodes.find(n => n.id === fields.nodeId)
    : addCard(state, cause, "effect", { text: fields.text || "", kindChoice: "condition" });
  const res = applyCreateLink(state, partner.id, gate.id);
  if (!res.ok) return null;
  return { gate, partner };
}

/* The absence questions' fixes. A missing reason is a new cause of its own; a
   missing condition joins the effect's AND (made from its single cause if
   needed); a missing effect is predicted; something between A and E splits the
   arrow, which keeps its claim and checks on the first half. */
function applyAddCause(state, effectId, fields = {}) {
  const effect = state.nodes.find(n => n.id === effectId);
  if (!effect) return null;
  const node = addCard(state, effect, "cause", { text: fields.text || "" });
  state.links.push(BA.makeLink({ id: state.nextLinkId++, source: node.id, target: effect.id }));
  return node;
}

function applyAddNeeded(state, effectId, fields = {}) {
  const into = state.links.filter(l => l.target === effectId);
  const andLink = into.find(l => { const s = state.nodes.find(n => n.id === l.source); return s && s.type === "gate" && s.gateKind === "AND"; });
  if (andLink) {
    const gate = state.nodes.find(n => n.id === andLink.source);
    const node = addCard(state, gate, "cause", { text: fields.text || "", kindChoice: "condition" });
    state.links.push(BA.makeLink({ id: state.nextLinkId++, source: node.id, target: gate.id }));
    return node;
  }
  if (into.length === 1) {
    const res = applyAddPartner(state, into[0].id, fields);
    return res ? res.partner : null;
  }
  return applyAddCause(state, effectId, fields);
}

function applyAddPredicted(state, effectId, fields = {}) {
  const effect = state.nodes.find(n => n.id === effectId);
  if (!effect) return null;
  const node = addCard(state, effect, "effect", { text: fields.text || "", predicted: true });
  state.links.push(BA.makeLink({ id: state.nextLinkId++, source: effect.id, target: node.id }));
  return node;
}

function applySplitLink(state, linkId, fields = {}) {
  const link = state.links.find(l => l.id === linkId);
  if (!link) return null;
  const target = state.nodes.find(n => n.id === link.target);
  const node = addCard(state, state.nodes.find(n => n.id === link.source), "effect", { text: fields.text || "" });
  state.links.push(BA.makeLink({ id: state.nextLinkId++, source: node.id, target: target.id }));
  link.target = node.id;
  return node;
}

function createActions({ store, notify = () => {} }) {
  const say = (msg) => { notify(msg); };

  function titleOf(id) {
    return nodeLabel(store.getNode(id), id);
  }

  function viewModel() {
    return store.getViewModel();
  }

  function toggleFold(id) {
    const node = store.getNode(id);
    if (!node) return { changed: false };
    const view = viewModel();
    const folded = new Set(view.folded);
    if (folded.has(id)) {
      folded.delete(id);
      store.setView({ ...store.view, folded: [...folded] });
      return { changed: true, folded: false, id };
    }
    const feeders = view.feedersOf(id);
    if (!feeders.size) {
      say(NOTHING_TO_FOLD);
      return { changed: false, reason: "no-feeders", id };
    }
    folded.add(id);
    store.setView({ ...store.view, folded: [...folded] });
    return { changed: true, folded: true, id, count: feeders.size };
  }

  function toggleIsolate(id) {
    const node = store.getNode(id);
    if (!node) return { changed: false };
    const was = store.view.isolate === id;
    store.setView({ ...store.view, isolate: was ? null : id });
    return { changed: true, isolated: !was, id };
  }

  function clearIsolation() {
    if (store.view.isolate == null) return { changed: false };
    store.setView({ ...store.view, isolate: null });
    return { changed: true };
  }

  function showAll() {
    const view = viewModel();
    const hasLegacy = Array.isArray(store.view.legacyHidden) && store.view.legacyHidden.length > 0;
    if (!view.folded.size && store.view.isolate == null && !hasLegacy) return { changed: false };
    store.setView({ folded: [], isolate: null });
    return { changed: true };
  }

  /* Clear isolation if it hides the node, expand folds whose exclusive
     feeders contain it, then the node is visible and can be selected. */
  function revealNode(id) {
    if (!store.getNode(id)) return { changed: false };
    const view = viewModel();
    if (!view.isHidden(id)) return { changed: false, id, revealedFolds: [] };
    const next = { ...store.view };
    let changed = false;
    const revealedFolds = [];
    if (next.isolate != null && view.hiddenByIsolation.has(id)) {
      next.isolate = null;
      changed = true;
    }
    const keep = [];
    for (const target of next.folded || []) {
      if (view.feedersOf(target).has(id)) {
        revealedFolds.push(target);
        changed = true;
      } else {
        keep.push(target);
      }
    }
    if (changed) next.folded = keep;
    if (Array.isArray(next.legacyHidden) && next.legacyHidden.includes(id)) {
      next.legacyHidden = next.legacyHidden.filter(x => x !== id);
      changed = true;
    }
    if (changed) store.setView(next);
    return { changed, id, revealedFolds };
  }

  function createLink(sourceId, targetId, { color } = {}) {
    const check = canLink(store.state, sourceId, targetId);
    if (!check.ok) {
      if (check.reason === "self") say("Cannot link a card to itself");
      else if (check.reason === "duplicate") say("Link already exists");
      return { changed: false, reason: check.reason };
    }
    const res = store.commitDocument(state => applyCreateLink(state, sourceId, targetId, { color }));
    return { changed: true, link: res.link };
  }

  function deleteLink(id) {
    if (!store.getLink(id)) return { changed: false };
    store.commitDocument(state => { applyDeleteLink(state, id); });
    return { changed: true, deletedLinks: 1 };
  }

  function deleteNodes(ids) {
    const res = store.commitDocument(state => applyDeleteNodes(state, ids));
    if (!res.ok) return { changed: false, deletedNodes: 0, deletedLinks: 0 };
    cleanupViewForDeleted(store, res.removeIds);
    return { changed: true, deletedNodes: res.deletedNodes, deletedLinks: res.deletedLinks };
  }

  function deleteSelection(ui) {
    const ids = ui && ui.nodeIds && ui.nodeIds.size
      ? [...ui.nodeIds]
      : (ui && ui.nodeId != null ? [ui.nodeId] : []);
    if (ids.length) return deleteNodes(ids);
    if (ui && ui.linkId != null) return deleteLink(ui.linkId);
    return { changed: false };
  }

  function setKind(ids, kindChoice) {
    let outcome = { count: 0, gates: 0 };
    store.commitDocument(state => {
      outcome = applySetKind(store, state, ids, kindChoice);
    });
    if (!outcome.count) {
      if (outcome.gates) say("Gates keep their gate kind");
      return { changed: false, count: 0 };
    }
    return { changed: true, count: outcome.count };
  }

  /* Batch action: set every target to automatic kind colour in one undo step. */
  function normalizeColorsByKind(ids) {
    const list = (ids && ids.length ? ids : store.state.nodes.map(n => n.id))
      .map(id => store.getNode(id)).filter(Boolean);
    if (!list.length) return { changed: false, count: 0 };
    const differing = list.filter(n => !BA.colorsMatchKind(n));
    if (!differing.length) return { changed: false, count: 0 };
    store.commitDocument(state => {
      for (const card of differing) {
        const node = store.getNode(card.id);
        if (!node) continue;
        node.kind = BA.resolveKind(node);
        node.styleMode = "auto";
        BA.applyKindStyle(node, node.kind);
        store.markTouched(node);
      }
    });
    return { changed: true, count: list.length };
  }

  /* Batch fold: fold every selected card that has exclusive feeders, in one view update. */
  function foldNodes(ids) {
    const list = (ids || []).filter(id => store.getNode(id));
    if (!list.length) return { changed: false, count: 0 };
    const view = viewModel();
    const folded = new Set(view.folded);
    let added = 0;
    for (const id of list) {
      if (folded.has(id)) continue;
      if (!view.feedersOf(id).size) continue;
      folded.add(id);
      added++;
    }
    if (!added) {
      say(NOTHING_TO_FOLD_MULTI);
      return { changed: false, count: 0 };
    }
    store.setView({ ...store.view, folded: [...folded] });
    return { changed: true, count: added };
  }

  /* Reverse a link: keep id, colour, claim and references; an old CRT key is
     recorded as removed and the reversed link becomes an added link. */
  function reverseLink(id) {
    if (!store.getLink(id)) return { changed: false };
    const res = store.commitDocument(state => applyReverseLink(state, id));
    if (!res.ok) {
      if (res.reason === "duplicate") say("Link already exists in that direction");
      return { changed: false, reason: res.reason };
    }
    return { changed: true, id };
  }

  /* L and !: flags the reading walk uses. A loop link closes its cycle and is read
     last; a predicted card is expected but not yet observed. One undo step each. */
  function toggleLoop(id) {
    const link = store.getLink(id);
    if (!link) return { changed: false };
    store.commitDocument(() => { link.loop = !link.loop; });
    return { changed: true, value: link.loop };
  }

  function togglePredicted(id) {
    const node = store.getNode(id);
    if (!node || node.type === "gate") return { changed: false };
    store.commitDocument(() => { node.predicted = !node.predicted; store.markTouched(node); });
    return { changed: true, value: node.predicted };
  }

  /* One undo step each; a card counts as edited when its doubts or evidence change. */
  function editTarget(target, apply) {
    return store.commitDocument(state => {
      const result = apply(state);
      if (result && target.node != null) {
        const n = state.nodes.find(x => x.id === target.node);
        if (n) store.markTouched(n);
      }
      return result;
    });
  }

  return {
    addReservation: (target, fields) => editTarget(target, s => applyAddReservation(s, target, fields)),
    updateReservation: (id, patch) => {
      const r = store.state.reservations.find(x => x.id === id);
      return r ? editTarget(r.target, s => applyUpdateReservation(s, id, patch)) : null;
    },
    deleteReservation: (id) => {
      const r = store.state.reservations.find(x => x.id === id);
      return r ? editTarget(r.target, s => applyDeleteReservation(s, id)) : false;
    },
    addReference: (target, fields) => editTarget(target, s => applyAddReference(s, target, fields)),
    updateReference: (target, refId, patch) => editTarget(target, s => applyUpdateReference(s, target, refId, patch)),
    deleteReference: (target, refId) => editTarget(target, s => applyDeleteReference(s, target, refId)),
    viewModel,
    setKind,
    foldNodes,
    reverseLink,
    toggleLoop,
    togglePredicted,
    normalizeColorsByKind,
    toggleFold,
    toggleIsolate,
    clearIsolation,
    showAll,
    revealNode,
    recordDeletedLink,
    createLink,
    deleteLink,
    deleteNodes,
    deleteSelection
  };
}

Object.assign(BA, {
  createActions, canLink, recordDeletedLink,
  applyAddReservation, applyUpdateReservation, applyDeleteReservation,
  applyAddReference, applyUpdateReference, applyDeleteReference, RESERVATION_STATUSES,
  applyCreateLink, applyDeleteLink, applyDeleteNodes, applySetKind, applyReverseLink,
  applyRecordCheck, applyMoveOutOfGate, applyAddPartner, applyAddCause, applyAddNeeded,
  applyAddPredicted, applySplitLink, spotBeside,
  cleanupViewForDeleted, NOTHING_TO_FOLD, NOTHING_TO_FOLD_MULTI
});
})(window.BA = window.BA || {});
