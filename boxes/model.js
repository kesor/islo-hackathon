/* Shared card/link/document constructors and labels. Defaults live in one place. */

(function (BA) {
const SCHEMA_VERSION = 6;

function makeNode(overrides = {}) {
  const node = Object.assign({
    id: 0,
    type: "card",
    x: 0,
    y: 0,
    text: "",
    header: null,
    width: null,
    fill: "#ffffff",
    headerFill: "#64748b",
    border: null,
    source: null,
    references: [],
    falseIf: "",
    touched: false,
    kind: "default",
    kindChoice: null,
    styleMode: "auto",
    gateKind: null,
    predicted: false,
    acceptedFrom: null
  }, overrides);
  if (!Array.isArray(node.references)) node.references = [];
  if (node.type === "gate") {
    if (!overrides.kind) node.kind = "gate";
    if (!overrides.gateKind) node.gateKind = "AND";
  }
  return node;
}

function makeLink(overrides = {}) {
  const link = Object.assign({
    id: 0,
    source: null,
    target: null,
    color: "#555",
    crtKey: null,
    claim: null,
    loop: false,
    references: [],
    acceptedFrom: null
  }, overrides);
  if (!Array.isArray(link.references)) link.references = [];
  return link;
}

function makeReference(overrides = {}) {
  return Object.assign({
    id: null,
    source: "",
    url: "",
    locator: "",
    quote: "",
    grade: "",
    verified: false,
    by: "you",
    at: 0
  }, overrides);
}

function makeReservation(overrides = {}) {
  return Object.assign({
    id: null,
    target: null,
    category: 0,
    text: "",
    settle: "",
    status: "open",
    answer: null,
    by: "you",
    at: 0,
    acceptedFrom: null
  }, overrides);
}

/* One reviewed question on a card or link. test is a CLR level 1–8, "nec"
   (necessity of an AND input) or "gap"; result is "written" (an answer nobody
   has confirmed here), "holds" or "fails" (then reservation names the doubt it
   raised). stamp is what the check read, so an edit since makes it stale. */
const CHECK_TESTS = [1, 2, 3, 4, 5, 6, 7, 8, "nec", "gap"];
const CHECK_RESULTS = ["written", "holds", "fails"];

function makeCheck(overrides = {}) {
  return Object.assign({
    id: null,
    target: null,
    test: 0,
    result: "written",
    answer: "",
    reservation: null,
    stamp: null,
    by: "you",
    at: 0
  }, overrides);
}

/* What a check reads: card texts, gate kind, the link's claim and loop flag
   and its two ends, and when a gate is the source, the gate's inputs (an AND's
   reading names them all). Width, colour and position are left out, so moving or
   recolouring a card never sends a check back to unread. */
function checkStamp(state, target) {
  const card = (id) => {
    const n = state.nodes.find(x => x.id === id);
    return n ? { header: n.header || "", text: n.text || "", gateKind: n.gateKind || null } : null;
  };
  if (!target) return null;
  if (target.node != null) return card(target.node);
  const l = state.links.find(x => x.id === target.link);
  if (!l) return null;
  const source = state.nodes.find(x => x.id === l.source);
  const inputs = source && source.type === "gate"
    ? state.links.filter(x => x.target === source.id).map(x => card(x.source)) : undefined;
  return {
    source: card(l.source),
    inputs,
    target: card(l.target),
    claim: l.claim ? { ifText: l.claim.ifText || "", because: l.claim.because || "" } : null,
    loop: !!l.loop
  };
}

function makeThread(overrides = {}) {
  return Object.assign({
    id: null,
    anchor: null,
    messages: []
  }, overrides);
}

function nodeLabel(node, fallbackId) {
  if (!node) return fallbackId != null ? `#${fallbackId}` : "?";
  if (node.header) return node.header;
  const sourceId = node.source && node.source.id;
  if (sourceId) return sourceId;
  if (node.type === "gate") return node.text || "Gate";
  return `#${node.id}`;
}

/* Original CRT text/header/kind, for reset and the changes report. */
function nodeOriginal(node) {
  return node && node.source && node.source.original ? node.source.original : null;
}

function nodeSourceId(node) {
  return node && node.source && node.source.id ? node.source.id : null;
}

function nodeSourceType(node) {
  return node && node.source && node.source.type ? node.source.type : null;
}

Object.assign(BA, {
  SCHEMA_VERSION, makeNode, makeLink, makeReference, makeReservation, makeThread,
  makeCheck, checkStamp, CHECK_TESTS, CHECK_RESULTS,
  nodeLabel, nodeOriginal, nodeSourceId, nodeSourceType
});
})(window.BA = window.BA || {});
