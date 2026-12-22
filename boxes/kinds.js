(function (BA) {
/* Semantic kinds, automatic colours and gate kinds. Pure, no DOM. */

const CARD_KINDS = ["ude", "effect", "condition", "root", "constraint", "default"];
const GATE_KINDS = ["AND", "SUM", "OR"];

/* DESIGN.md §6.4 table. One table shared by CRT import, editor, legend and
   export; `gate` is the automatic style for every gate kind. */
const KIND_STYLE = {
  ude:        { fill: "#fef2f2", headerFill: "#dc2626", border: "#f87171" },
  effect:     { fill: "#fffbeb", headerFill: "#d97706", border: "#fbbf24" },
  condition:  { fill: "#f8fafc", headerFill: "#475569", border: "#94a3b8" },
  root:       { fill: "#eff6ff", headerFill: "#2563eb", border: "#60a5fa" },
  constraint: { fill: "#faf5ff", headerFill: "#7c3aed", border: "#c084fc" },
  default:    { fill: "#ffffff", headerFill: "#64748b", border: "#cbd5e1" },
  gate:       { fill: "#fef3c7", headerFill: "#b45309", border: "#b45309", text: "#78350f" }
};

const KIND_LABELS = {
  ude: "UDE",
  effect: "Effect",
  condition: "Condition",
  root: "Policy / root cause",
  constraint: "Constraint / limit",
  default: "Other card",
  gate: "Gate"
};

function kindFromWord(word) {
  const w = String(word || "").toLowerCase().trim();
  if (!w) return null;
  if (w.includes("condition")) return "condition";
  if (w.includes("policy") || w.includes("cause") || w.includes("root")) return "root";
  if (w.includes("limit") || w.includes("constraint")) return "constraint";
  if (w.includes("undesirable") || w === "ude" || w.startsWith("ude ")) return "ude";
  if (w.includes("effect")) return "effect";
  return null;
}

/* Inference order (DESIGN.md §6.4): imported crtType, header parenthetical,
   header prefix, default. Gates resolve to their own kind. */
function inferKind(node) {
  if (!node) return "default";
  if (node.type === "gate") return "gate";
  const sourceType = (node.source && node.source.type) || node.crtType;
  if (sourceType && CARD_KINDS.includes(sourceType)) return sourceType;
  const sourceId = (node.source && node.source.id) || node.crtId;
  const header = String(node.header || sourceId || "");
  const paren = header.match(/\(([^)]*)\)/);
  if (paren) {
    const fromParen = kindFromWord(paren[1]);
    if (fromParen) return fromParen;
  }
  const prefix = header.trim().match(/^([A-Za-z]+)/);
  if (prefix) {
    const map = { u: "ude", e: "effect", c: "condition", r: "root" };
    const k = map[prefix[1][0].toLowerCase()];
    if (k) return k;
  }
  return "default";
}

function suggestKind(header) {
  return inferKind({ type: "card", header: header || "" });
}

function resolveKind(node) {
  if (!node) return "default";
  if (node.type === "gate") return "gate";
  if (node.kindChoice && CARD_KINDS.includes(node.kindChoice)) return node.kindChoice;
  return inferKind(node);
}

function styleForKind(kind) {
  return KIND_STYLE[kind] || KIND_STYLE.default;
}

function sameHex(a, b) {
  if (a == null && b == null) return true;
  if (a == null || b == null) return false;
  return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
}

function colorsMatchKind(node, kind) {
  const k = kind || resolveKind(node);
  const style = styleForKind(k);
  if (node.type === "gate" || k === "gate") {
    const borderOk = node.border == null || sameHex(node.border, style.border);
    return sameHex(node.fill, style.fill) && borderOk;
  }
  return sameHex(node.fill, style.fill) &&
    sameHex(node.headerFill, style.headerFill) &&
    sameHex(node.border || null, style.border || null);
}

function applyKindStyle(node, kind) {
  const k = kind || resolveKind(node);
  const style = styleForKind(node.type === "gate" ? "gate" : k);
  node.fill = style.fill;
  if (node.type === "gate") {
    node.border = style.border;
    node.headerFill = style.headerFill;
  } else {
    node.headerFill = style.headerFill;
    node.border = style.border;
  }
  return node;
}

function gateKindFromText(text) {
  const t = String(text || "").trim().toUpperCase();
  return GATE_KINDS.includes(t) ? t : null;
}

function kindTableForCrt() {
  return {
    ude: KIND_STYLE.ude,
    effect: KIND_STYLE.effect,
    root: KIND_STYLE.root,
    condition: KIND_STYLE.condition,
    constraint: KIND_STYLE.constraint,
    default: KIND_STYLE.default
  };
}

Object.assign(BA, {
  CARD_KINDS,
  GATE_KINDS,
  KIND_STYLE,
  KIND_LABELS,
  kindFromWord,
  inferKind,
  suggestKind,
  resolveKind,
  styleForKind,
  colorsMatchKind,
  applyKindStyle,
  gateKindFromText,
  kindTableForCrt
});
})(window.BA = window.BA || {});
