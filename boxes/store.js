(function (BA) {
/* Document state, view state slice, persistence, migration and document undo.
   No DOM. View changes never enter the undo stack; import entries also carry
   the view they replaced so undoing an import restores both in one step. */

const { makeNode, makeLink, makeReference, makeReservation, makeThread,
  makeCheck, checkStamp, CHECK_TESTS, CHECK_RESULTS, SCHEMA_VERSION, CARD_KINDS, GATE_KINDS,
  resolveKind, inferKind, colorsMatchKind, gateKindFromText } = BA;

const STORAGE_KEY = "boxes-and-arrows:v3";
const LEGACY_STORAGE_KEY = "boxes-and-arrows:v2";
const LEGACY_KEYS = ["undefined"]; // old build saved with an undefined STORAGE_KEY

function emptyView() {
  return { folded: [], isolate: null };
}

function emptyState() {
  return {
    version: SCHEMA_VERSION,
    nodes: [],
    links: [],
    reservations: [],
    threads: [],
    proposals: [],
    checks: [],
    nextNodeId: 1,
    nextLinkId: 1,
    nextReservationId: 1,
    nextCheckId: 1,
    nextThreadId: 1,
    nextReferenceId: 1,
    nextProposalId: 1,
    deleted: { nodes: [], links: [] }
  };
}

function numericSuffix(id, prefix) {
  const m = String(id == null ? "" : id).match(new RegExp(`^${prefix}(\\d+)$`));
  return m ? Number(m[1]) : 0;
}

function nextCounter(rawCounter, list, prefix) {
  let max = Number.isFinite(rawCounter) && rawCounter > 0 ? rawCounter : 1;
  for (const item of list || []) {
    if (item && typeof item.id === "string") {
      const n = numericSuffix(item.id, prefix);
      if (n >= max) max = n + 1;
      const dotted = item.id.match(/^p(\d+)\./);
      if (prefix === "p" && dotted) {
        const pn = Number(dotted[1]);
        if (pn >= max) max = pn + 1;
      }
    }
  }
  return max;
}

function normalizeReference(raw, fallbackId) {
  if (typeof raw === "string") raw = { quote: raw };
  const src = raw && typeof raw === "object" ? raw : {};
  return makeReference({
    id: src.id != null ? String(src.id) : fallbackId,
    source: src.source == null ? "" : String(src.source),
    url: src.url == null ? "" : String(src.url),
    locator: src.locator == null ? "" : String(src.locator),
    quote: src.quote == null ? "" : String(src.quote),
    grade: src.grade == null ? "" : String(src.grade),
    verified: !!src.verified,
    by: src.by === "partner" ? "partner" : "you",
    at: Number.isFinite(src.at) ? src.at : 0,
    acceptedFrom: src.acceptedFrom || null
  });
}

function normalizeReservation(raw, fallbackId) {
  const src = raw && typeof raw === "object" ? raw : {};
  let target = null;
  if (src.target && typeof src.target === "object") {
    if (src.target.node != null && Number.isFinite(Number(src.target.node))) target = { node: Number(src.target.node) };
    else if (src.target.link != null && Number.isFinite(Number(src.target.link))) target = { link: Number(src.target.link) };
  }
  const cat = Number.isFinite(Number(src.category)) ? Math.max(0, Math.min(8, Math.round(Number(src.category)))) : 0;
  const status = ["open", "answered", "dropped"].includes(src.status) ? src.status : "open";
  return makeReservation({
    id: src.id != null ? String(src.id) : fallbackId,
    target,
    category: cat,
    text: src.text == null ? "" : String(src.text),
    settle: src.settle == null ? "" : String(src.settle),
    status,
    answer: src.answer == null ? null : String(src.answer),
    by: src.by === "partner" ? "partner" : "you",
    at: Number.isFinite(src.at) ? src.at : 0,
    acceptedFrom: src.acceptedFrom || null
  });
}

function normalizeCheck(raw, fallbackId) {
  const src = raw && typeof raw === "object" ? raw : {};
  const anchor = normalizeAnchor(src.target);
  const target = anchor && (anchor.node != null || anchor.link != null) ? anchor : null;
  const test = CHECK_TESTS.includes(src.test) ? src.test
    : (CHECK_TESTS.includes(Number(src.test)) ? Number(src.test) : 0);
  return makeCheck({
    id: src.id != null ? String(src.id) : fallbackId,
    target,
    test,
    result: CHECK_RESULTS.includes(src.result) ? src.result : "written",
    answer: src.answer == null ? "" : String(src.answer),
    reservation: src.reservation == null ? null : String(src.reservation),
    stamp: src.stamp && typeof src.stamp === "object" ? JSON.parse(JSON.stringify(src.stamp)) : null,
    by: ["partner", "import"].includes(src.by) ? src.by : "you",
    at: Number.isFinite(src.at) ? src.at : 0
  });
}

function normalizeAnchor(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.node != null && Number.isFinite(Number(raw.node))) return { node: Number(raw.node) };
  if (raw.link != null && Number.isFinite(Number(raw.link))) return { link: Number(raw.link) };
  if (raw.proposal != null) return { proposal: String(raw.proposal) };
  if (raw.item != null) return { item: String(raw.item) };
  return null;
}

function normalizeThread(raw, fallbackId) {
  const src = raw && typeof raw === "object" ? raw : {};
  const messages = (Array.isArray(src.messages) ? src.messages : []).map(m => {
    const msg = m && typeof m === "object" ? m : {};
    return {
      by: msg.by === "partner" ? "partner" : "you",
      text: msg.text == null ? "" : String(msg.text),
      mentions: Array.isArray(msg.mentions)
        ? msg.mentions.map(Number).filter(Number.isFinite)
        : [],
      at: Number.isFinite(msg.at) ? msg.at : 0
    };
  });
  return makeThread({
    id: src.id != null ? String(src.id) : fallbackId,
    anchor: normalizeAnchor(src.anchor),
    messages
  });
}

const ITEM_STATUSES = ["pending", "accepted", "rejected", "withdrawn", "stale"];

function normalizeProposal(raw, fallbackId) {
  const src = raw && typeof raw === "object" ? raw : {};
  const id = src.id != null ? String(src.id) : fallbackId;
  const rawItems = Array.isArray(src.items) ? src.items : [];
  const items = rawItems.map((rawItem, index) => {
    const item = Object.assign({}, rawItem && typeof rawItem === "object" ? rawItem : {});
    for (const k of Object.keys(item)) if (k.startsWith("_")) delete item[k];
    item.id = item.id != null ? String(item.id) : `${id}.${index + 1}`;
    item.op = item.op || "editNode";
    item.status = ITEM_STATUSES.includes(item.status) ? item.status : "pending";
    item.needs = Array.isArray(item.needs) ? item.needs.map(String) : [];
    if (!Array.isArray(item.history)) item.history = [];
    item.revision = Number.isFinite(item.revision) ? item.revision : 1;
    if (item.decisionReason != null) item.decisionReason = String(item.decisionReason);
    return item;
  });
  const created = Number.isFinite(src.createdAt) ? src.createdAt : 0;
  return {
    id,
    by: ["you", "import"].includes(src.by) ? src.by : "partner",
    title: src.title == null ? "" : String(src.title),
    reason: src.reason == null ? "" : String(src.reason),
    clr: Number.isFinite(Number(src.clr)) ? Math.max(0, Math.min(8, Math.round(Number(src.clr)))) : null,
    anchor: normalizeAnchor(src.anchor),
    baseRev: Number.isFinite(src.baseRev) ? src.baseRev : 0,
    createdAt: created,
    revision: Number.isFinite(src.revision) ? src.revision : 1,
    status: src.status === "withdrawn" ? "withdrawn" : (src.status === "sealed" || src.status == null ? "sealed" : String(src.status)),
    reasonWithdrawn: src.reasonWithdrawn || null,
    items
  };
}

function normalizeSource(raw) {
  if (raw.source && typeof raw.source === "object") {
    const s = raw.source;
    return {
      adapter: s.adapter || "crt",
      id: s.id == null ? null : String(s.id),
      type: s.type == null ? null : String(s.type),
      original: s.original && typeof s.original === "object"
        ? Object.assign({}, s.original)
        : null
    };
  }
  return null;
}

function normalizeNode(raw, index) {
  const type = raw.type === "gate" ? "gate" : "card";
  const node = makeNode({
    id: Number.isFinite(raw.id) ? raw.id : index + 1,
    type,
    x: Number.isFinite(raw.x) ? raw.x : 0,
    y: Number.isFinite(raw.y) ? raw.y : 0,
    text: typeof raw.text === "string" ? raw.text : "",
    header: raw.header == null ? null : String(raw.header),
    width: raw.width == null || raw.width === "" ? null : (Number.isFinite(Number(raw.width)) ? Number(raw.width) : null),
    fill: raw.fill || (type === "gate" ? "#fef3c7" : "#ffffff"),
    headerFill: raw.headerFill || "#64748b",
    border: raw.border || null,
    source: normalizeSource(raw),
    references: (Array.isArray(raw.references) ? raw.references : []).map((r, i) => normalizeReference(r, `ref${i + 1}`)),
    falseIf: typeof raw.falseIf === "string" ? raw.falseIf : "",
    touched: !!raw.touched,
    predicted: type === "card" && !!raw.predicted,
    acceptedFrom: raw.acceptedFrom || null
  });
  if (type === "gate") {
    const fromField = GATE_KINDS.includes(raw.gateKind) ? raw.gateKind : null;
    const fromText = gateKindFromText(node.text);
    node.gateKind = fromField || fromText || "AND";
    if (!node.text) node.text = node.gateKind;
    node.kind = "gate";
    node.kindChoice = null;
    node.styleMode = raw.styleMode === "auto" || raw.styleMode === "manual"
      ? raw.styleMode
      : (colorsMatchKind(node, "gate") ? "auto" : "manual");
  } else {
    node.kindChoice = CARD_KINDS.includes(raw.kindChoice) ? raw.kindChoice : null;
    if (!node.kindChoice && CARD_KINDS.includes(raw.kind) && raw.kind !== inferKind(node)) {
      node.kindChoice = raw.kind;
    }
    node.kind = resolveKind(node);
    node.gateKind = null;
    node.styleMode = raw.styleMode === "auto" || raw.styleMode === "manual"
      ? raw.styleMode
      : (colorsMatchKind(node, node.kind) ? "auto" : "manual");
  }
  const sourceStyle = raw.origStyle && typeof raw.origStyle === "object" ? raw.origStyle : null;
  node.origStyle = {
    fill: sourceStyle && sourceStyle.fill != null ? sourceStyle.fill : node.fill,
    headerFill: sourceStyle && sourceStyle.headerFill != null ? sourceStyle.headerFill : node.headerFill,
    border: sourceStyle && sourceStyle.border !== undefined ? sourceStyle.border : node.border,
    kind: sourceStyle && sourceStyle.kind ? sourceStyle.kind : node.kind,
    styleMode: sourceStyle && sourceStyle.styleMode ? sourceStyle.styleMode : node.styleMode
  };
  return node;
}

function normalizeLink(raw, index) {
  const claim = raw.claim && typeof raw.claim === "object"
    ? {
      ifText: raw.claim.ifText == null ? "" : String(raw.claim.ifText),
      because: raw.claim.because == null ? "" : String(raw.claim.because)
    }
    : null;
  return makeLink({
    id: Number.isFinite(raw.id) ? raw.id : index + 1,
    source: raw.source,
    target: raw.target,
    color: raw.color || "#555",
    crtKey: raw.crtKey || null,
    claim,
    loop: !!raw.loop,
    references: (Array.isArray(raw.references) ? raw.references : []).map((r, i) => normalizeReference(r, `ref${i + 1}`)),
    acceptedFrom: raw.acceptedFrom || null
  });
}

const isObject = (x) => !!x && typeof x === "object";
const asId = (v) => (typeof v === "string" && /^\d+$/.test(v.trim()) ? Number(v) : v);

/* Document only: drops legacy hidden flags and any view fields. A hand-edited
   file is repaired, not refused: ids written as strings become numbers, a
   repeated id gets a new one, and links to missing cards or to themselves are
   dropped. Each repair is counted in `report`. */
function normalizeState(data, report = {}) {
  const src = data && typeof data === "object" ? data : {};
  const count = (key) => { report[key] = (report[key] || 0) + 1; };
  const rawNodes = (Array.isArray(src.nodes) ? src.nodes : []).filter(r => isObject(r) || (count("badEntries"), false));
  const rawLinks = (Array.isArray(src.links) ? src.links : []).filter(r => isObject(r) || (count("badEntries"), false));
  const numeric = (list) => list.map(r => Number(asId(r.id))).filter(Number.isFinite);
  let maxNodeId = Math.max(0, ...numeric(rawNodes));
  let maxLinkId = Math.max(0, ...numeric(rawLinks));
  const nodeIds = new Set();
  const nodes = rawNodes.map((raw, index) => {
    const node = normalizeNode(Object.assign({}, raw, { id: asId(raw.id) }), index);
    if (nodeIds.has(node.id)) { node.id = ++maxNodeId; count("renumbered"); }
    nodeIds.add(node.id);
    if (node.id > maxNodeId) maxNodeId = node.id;
    return node;
  });
  const linkIds = new Set();
  const links = [];
  rawLinks.forEach((raw, index) => {
    const link = normalizeLink(Object.assign({}, raw, { id: asId(raw.id), source: asId(raw.source), target: asId(raw.target) }), index);
    if (!nodeIds.has(link.source) || !nodeIds.has(link.target)) { count("dangling"); return; }
    if (link.source === link.target) { count("selfLinks"); return; }
    if (linkIds.has(link.id)) link.id = ++maxLinkId;
    linkIds.add(link.id);
    if (link.id > maxLinkId) maxLinkId = link.id;
    links.push(link);
  });
  const deletedSrc = src.deleted && typeof src.deleted === "object" ? src.deleted : {};
  const deleted = {
    nodes: Array.isArray(deletedSrc.nodes) ? deletedSrc.nodes : [],
    links: Array.isArray(deletedSrc.links) ? deletedSrc.links : []
  };
  const reservations = (Array.isArray(src.reservations) ? src.reservations : [])
    .map((r, i) => normalizeReservation(r, `r${i + 1}`));
  const threads = (Array.isArray(src.threads) ? src.threads : [])
    .map((t, i) => normalizeThread(t, `t${i + 1}`));
  const proposals = (Array.isArray(src.proposals) ? src.proposals : [])
    .map((p, i) => normalizeProposal(p, `p${i + 1}`));
  const checks = (Array.isArray(src.checks) ? src.checks : [])
    .map((c, i) => normalizeCheck(c, `k${i + 1}`)).filter(c => c.target);
  const state = {
    version: SCHEMA_VERSION,
    nodes,
    links,
    reservations,
    threads,
    proposals,
    checks,
    nextNodeId: Math.max(Number.isFinite(src.nextNodeId) ? src.nextNodeId : 0, maxNodeId + 1),
    nextLinkId: Math.max(Number.isFinite(src.nextLinkId) ? src.nextLinkId : 0, maxLinkId + 1),
    nextReservationId: nextCounter(src.nextReservationId, reservations, "r"),
    nextCheckId: nextCounter(src.nextCheckId, checks, "k"),
    nextThreadId: nextCounter(src.nextThreadId, threads, "t"),
    nextReferenceId: Number.isFinite(src.nextReferenceId) ? src.nextReferenceId : 1,
    nextProposalId: nextCounter(src.nextProposalId, proposals, "p"),
    deleted
  };
  let maxRef = state.nextReferenceId - 1;
  for (const n of nodes) {
    for (const r of n.references) {
      const num = numericSuffix(r.id, "ref");
      if (num > maxRef) maxRef = num;
    }
  }
  for (const l of links) {
    for (const r of l.references) {
      const num = numericSuffix(r.id, "ref");
      if (num > maxRef) maxRef = num;
    }
  }
  state.nextReferenceId = maxRef + 1;
  state.nextReservationId = Math.max(state.nextReservationId,
    ...state.reservations.map(r => numericSuffix(r.id, "r") + 1), 1);
  state.nextThreadId = Math.max(state.nextThreadId,
    ...state.threads.map(t => numericSuffix(t.id, "t") + 1), 1);
  if (state.nextProposalId < 1) state.nextProposalId = 1;
  return state;
}

function normalizeViewState(doc, raw) {
  const ids = new Set(doc.nodes.map(n => n.id));
  const folded = [];
  const rawFolded = raw && Array.isArray(raw.folded) ? raw.folded : [];
  for (const id of rawFolded) {
    const n = Number(id);
    if (ids.has(n) && !folded.includes(n)) folded.push(n);
  }
  const rawIsolate = raw && raw.isolate != null ? Number(raw.isolate) : null;
  const isolate = rawIsolate != null && ids.has(rawIsolate) ? rawIsolate : null;
  const legacy = (raw && Array.isArray(raw.legacyHidden) ? raw.legacyHidden : [])
    .map(Number).filter(id => ids.has(id));
  return { folded, isolate, legacyHidden: [...new Set(legacy)] };
}

/* Read a stored or exported payload of any version into { document, view }. */
function normalizeSaved(data, report = {}) {
  const raw = data && typeof data === "object" ? data : {};
  const document = normalizeState(raw, report);
  if (raw.view && typeof raw.view === "object") {
    return { document, view: normalizeViewState(document, raw.view), migrated: false, legacyHiddenCount: 0 };
  }
  // v2 payload: hidden flags on nodes, isolate at top level
  const ids = new Set(document.nodes.map(n => n.id));
  const hidden = new Set();
  for (const n of (Array.isArray(raw.nodes) ? raw.nodes : [])) {
    if (n && n.hidden && ids.has(Number(n.id))) hidden.add(Number(n.id));
  }
  const rawIsolate = raw.isolate != null ? Number(raw.isolate) : null;
  const isolate = rawIsolate != null && ids.has(rawIsolate) ? rawIsolate : null;
  if (!hidden.size) {
    return { document, view: normalizeViewState(document, { isolate }), migrated: true, legacyHiddenCount: 0 };
  }
  const folded = [];
  const covered = new Set();
  if (typeof BA.buildAdjacency === "function" && typeof BA.exclusiveFeeders === "function") {
    const adj = BA.buildAdjacency(document);
    const candidates = [];
    for (const l of document.links) {
      if (hidden.has(l.source) && !hidden.has(l.target) && !candidates.includes(l.target)) {
        candidates.push(l.target);
      }
    }
    for (const target of candidates) {
      if (hidden.has(target)) continue;
      const feeders = BA.exclusiveFeeders(document, target, adj);
      if (!feeders.size) continue;
      let contained = true;
      for (const id of feeders) if (!hidden.has(id)) { contained = false; break; }
      if (!contained) continue;
      folded.push(target);
      for (const id of feeders) covered.add(id);
    }
  }
  const legacyHidden = [...hidden].filter(id => !covered.has(id));
  const view = normalizeViewState(document, { folded, isolate, legacyHidden });
  return {
    document,
    view,
    migrated: true,
    legacyHiddenCount: legacyHidden.length
  };
}

/* The fields an accept or reject writes on a proposal item. */
const DECISION_FIELDS = ["status", "decisionReason", "acceptedAt", "rejectedAt", "edited", "editedPatch", "editedNode", "autoWithdrawn"];

/* Current proposals with each item's decision taken from the snapshot. An item
   decided after the snapshot, in a proposal the snapshot does not know, goes
   back to pending; a partner's own withdrawal stays. */
function mergeDecisions(current, snapshot) {
  const before = new Map();
  for (const p of snapshot) for (const it of p.items || []) before.set(`${p.id}/${it.id}`, it);
  const out = JSON.parse(JSON.stringify(current));
  for (const p of out) {
    for (const it of p.items || []) {
      if (it.status === "withdrawn" && !it.autoWithdrawn) continue;
      const old = before.get(`${p.id}/${it.id}`);
      for (const f of DECISION_FIELDS) delete it[f];
      if (old) { for (const f of DECISION_FIELDS) if (old[f] !== undefined) it[f] = old[f]; }
      else it.status = "pending";
    }
  }
  // A proposal of your own (a walk grouping) only records an edit you made; with
  // that edit undone it has nothing left to say.
  const kept = out.filter(p => !(p.by === "you" && (p.items || []).every(it => it.status === "pending")));
  const known = new Set(out.map(p => p.id));
  return kept.concat(snapshot.filter(p => !known.has(p.id)));
}

class Store {
  constructor() {
    this.state = emptyState();
    this.view = emptyView();
    this._undo = [];
    this._redo = [];
    this._saveTimer = null;
    this.lastSaveError = null;
    this.onSave = null;
    this._byId = new Map();
    this._linksById = new Map();
    this.revision = 0;
    this.viewRevision = 0;
    this._viewCache = null;
    this.rebuildIndex();
  }

  rebuildIndex() {
    this._byId = new Map(this.state.nodes.map(n => [n.id, n]));
    this._linksById = new Map(this.state.links.map(l => [l.id, l]));
  }

  getViewModel() {
    if (!this._viewCache ||
        this._viewCache.rev !== this.revision ||
        this._viewCache.viewRev !== this.viewRevision) {
      this._viewCache = {
        rev: this.revision,
        viewRev: this.viewRevision,
        model: BA.computeView(this.state, this.view)
      };
    }
    return this._viewCache.model;
  }

  snapshotDocument() {
    const clean = (obj) => Object.fromEntries(
      Object.entries(obj).filter(([k]) => !k.startsWith("_"))
    );
    const cleanDeep = (value) => JSON.parse(JSON.stringify(value, (k, v) => (k.startsWith("_") ? undefined : v)));
    const payload = {
      version: SCHEMA_VERSION,
      nodes: this.state.nodes.map(clean),
      links: this.state.links.map(clean),
      reservations: cleanDeep(this.state.reservations || []),
      threads: cleanDeep(this.state.threads || []),
      proposals: cleanDeep(this.state.proposals || []),
      checks: cleanDeep(this.state.checks || []),
      nextNodeId: this.state.nextNodeId,
      nextLinkId: this.state.nextLinkId,
      nextReservationId: this.state.nextReservationId,
      nextCheckId: this.state.nextCheckId,
      nextThreadId: this.state.nextThreadId,
      nextReferenceId: this.state.nextReferenceId,
      nextProposalId: this.state.nextProposalId,
      deleted: this.state.deleted
    };
    return JSON.parse(JSON.stringify(payload));
  }

  snapshotView() {
    return JSON.parse(JSON.stringify(this.view));
  }

  /* Save one content snapshot. `captureView` is used by import so undo can
     restore the view that belonged to the replaced document. */
  beforeChange({ captureView = false } = {}) {
    this._undo.push({
      document: this.snapshotDocument(),
      view: captureView ? this.snapshotView() : null
    });
    if (this._undo.length > 80) this._undo.shift();
    this._redo.length = 0;
  }

  /* Apply one undoable document mutation. Rendering stays with the caller.
     `undo: false` is for coalesced input sessions in editor.js and for
     proposal arrival/update, which are not edits to the tree. */
  commitDocument(mutator, { undo = true, save = true } = {}) {
    if (undo) this.beforeChange();
    const result = mutator(this.state);
    this.rebuildIndex();
    this.revision++;
    if (save) this.saveSoon();
    return result;
  }

  /* View changes are not document edits: no undo snapshot. */
  setView(next, { save = true } = {}) {
    this.view = normalizeViewState(this.state, next);
    this.viewRevision++;
    if (save) this.saveSoon();
    return this.view;
  }

  /* `whole` restores everything (import and reset). Otherwise proposals and talk
     are not undone: they arrive without an undo step, so a snapshot taken before
     them would erase them. Only your decisions on their items go back. */
  restoreDocument(snap, { whole = false } = {}) {
    const next = normalizeState(snap);
    this.state.version = next.version;
    this.state.nodes = next.nodes;
    this.state.links = next.links;
    this.state.reservations = next.reservations;
    if (whole) {
      this.state.threads = next.threads;
      this.state.proposals = next.proposals;
    } else {
      this.state.proposals = mergeDecisions(this.state.proposals || [], next.proposals);
      next.nextThreadId = Math.max(next.nextThreadId, this.state.nextThreadId || 1);
      next.nextProposalId = Math.max(next.nextProposalId, this.state.nextProposalId || 1);
    }
    this.state.checks = next.checks;
    this.state.nextCheckId = next.nextCheckId;
    this.state.nextNodeId = next.nextNodeId;
    this.state.nextLinkId = next.nextLinkId;
    this.state.nextReservationId = next.nextReservationId;
    this.state.nextThreadId = next.nextThreadId;
    this.state.nextReferenceId = next.nextReferenceId;
    this.state.nextProposalId = next.nextProposalId;
    this.state.deleted = next.deleted;
    this.rebuildIndex();
    this.revision++;
  }

  loadState(data, view = emptyView()) {
    this.state = normalizeState(data);
    this.view = normalizeViewState(this.state, view);
    this.rebuildIndex();
    this.revision++;
    this.viewRevision++;
  }

  /* Import/reset boundary: replaces the document, resets (or restores) the
     view, and records one undo step that can restore both. */
  replaceDocument(data, view = emptyView(), { undo = true, save = true, restoreView = true } = {}) {
    if (undo) this.beforeChange({ captureView: restoreView });
    this.state = normalizeState(data);
    this.view = normalizeViewState(this.state, view);
    this.rebuildIndex();
    this.revision++;
    this.viewRevision++;
    if (save) this.saveSoon();
  }

  canUndo() { return this._undo.length > 0; }
  canRedo() { return this._redo.length > 0; }

  undo() {
    if (!this._undo.length) return false;
    const entry = this._undo.pop();
    this._redo.push({
      document: this.snapshotDocument(),
      view: entry.view ? this.snapshotView() : null
    });
    this.restoreDocument(entry.document, { whole: !!entry.view });
    this.view = normalizeViewState(this.state, entry.view || this.view);
    this.viewRevision++;
    this.saveSoon();
    return true;
  }

  redo() {
    if (!this._redo.length) return false;
    const entry = this._redo.pop();
    this._undo.push({
      document: this.snapshotDocument(),
      view: entry.view ? this.snapshotView() : null
    });
    this.restoreDocument(entry.document, { whole: !!entry.view });
    this.view = normalizeViewState(this.state, entry.view || this.view);
    this.viewRevision++;
    this.saveSoon();
    return true;
  }

  getNode(id) { return this._byId.get(id) || null; }
  getLink(id) { return this._linksById.get(id) || null; }

  markTouched(node) {
    if (node && !node.touched) node.touched = true;
  }

  serialize() {
    return { ...this.snapshotDocument(), view: this.snapshotView() };
  }

  save() {
    clearTimeout(this._saveTimer);
    this._saveTimer = null;
    let ok = true;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.serialize()));
      this.lastSaveError = null;
    } catch (e) {
      this.lastSaveError = e;
      ok = false;
    }
    if (typeof this.onSave === "function") this.onSave(ok, this.lastSaveError);
    return ok;
  }

  saveSoon() {
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this.save(), 200);
  }

  loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const loaded = normalizeSaved(JSON.parse(raw));
        this.loadState(loaded.document, loaded.view);
        if (loaded.legacyHiddenCount) {
          console.warn(`boxes: kept ${loaded.legacyHiddenCount} legacy hidden node(s) that do not match a fold target`);
        }
        return true;
      }
    } catch (e) { /* ignore corrupt storage and fall through */ }
    for (const key of [LEGACY_STORAGE_KEY, ...LEGACY_KEYS]) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const data = JSON.parse(raw);
        if (!data || !Array.isArray(data.nodes)) continue;
        const loaded = normalizeSaved(data);
        this.loadState(loaded.document, loaded.view);
        if (loaded.legacyHiddenCount) {
          console.warn(`boxes: kept ${loaded.legacyHiddenCount} legacy hidden node(s) that do not match a fold target`);
        }
        this.save();
        localStorage.removeItem(key);
        return true;
      } catch (e) { /* ignore */ }
    }
    return false;
  }
}

const store = new Store();
Object.assign(BA, {
  STORAGE_KEY,
  LEGACY_STORAGE_KEY,
  emptyState,
  emptyView,
  normalizeState,
  normalizeViewState,
  normalizeSaved,
  Store,
  store
});
})(window.BA = window.BA || {});
