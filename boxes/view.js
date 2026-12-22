(function (BA) {
/* View selector: one call computes what is visible, which fold badges exist,
   and the tool model behind the hover toolbar. Pure, no DOM. */

const { buildAdjacency, exclusiveFeeders, branchArea } = BA;
const normalizeView = BA.normalizeViewState;

function computeView(doc, rawView) {
  const view = normalizeView(doc, rawView);
  const adj = buildAdjacency(doc);
  const feedersCache = new Map();
  const feedersOf = (id) => {
    if (!feedersCache.has(id)) feedersCache.set(id, exclusiveFeeders(doc, id, adj));
    return feedersCache.get(id);
  };

  const hiddenByFold = new Set();
  for (const target of view.folded) {
    for (const f of feedersOf(target)) hiddenByFold.add(f);
  }

  const isolate = view.isolate;
  const isolateArea = isolate != null ? branchArea(doc, isolate, adj) : null;
  const hiddenByIsolation = new Set();
  if (isolateArea) {
    for (const n of doc.nodes) {
      if (!isolateArea.has(n.id)) hiddenByIsolation.add(n.id);
    }
  }
  const legacyHidden = new Set(view.legacyHidden);

  const visibleNodeIds = new Set();
  const hiddenNodeIds = new Set();
  for (const n of doc.nodes) {
    const byFold = hiddenByFold.has(n.id) && n.id !== isolate;
    const byIsolation = hiddenByIsolation.has(n.id);
    const byLegacy = legacyHidden.has(n.id);
    if (byFold || byIsolation || byLegacy) hiddenNodeIds.add(n.id);
    else visibleNodeIds.add(n.id);
  }

  const visibleLinkIds = new Set();
  for (const l of doc.links) {
    if (visibleNodeIds.has(l.source) && visibleNodeIds.has(l.target)) visibleLinkIds.add(l.id);
  }

  const foldCounts = new Map();
  for (const target of view.folded) {
    if (!visibleNodeIds.has(target)) continue;
    let count = 0;
    for (const f of feedersOf(target)) {
      if (!hiddenByIsolation.has(f) && !legacyHidden.has(f)) count++;
    }
    foldCounts.set(target, count);
  }

  const foldedSet = new Set(view.folded);

  function neighbourIds(nodeId) {
    const ids = new Set();
    for (const l of doc.links) {
      if (l.source === nodeId && visibleNodeIds.has(l.target)) ids.add(l.target);
      if (l.target === nodeId && visibleNodeIds.has(l.source)) ids.add(l.source);
    }
    return ids;
  }

  function neighbourLinkIds(nodeId) {
    const ids = new Set();
    for (const l of doc.links) {
      if (!visibleLinkIds.has(l.id)) continue;
      if (l.source === nodeId || l.target === nodeId) ids.add(l.id);
    }
    return ids;
  }

  return {
    view,
    adjacency: adj,
    visibleNodeIds,
    visibleLinkIds,
    hiddenNodeIds,
    folded: foldedSet,
    foldCounts,
    hiddenByFold,
    hiddenByIsolation,
    legacyHidden,
    isolate,
    isolateArea,
    feedersOf: feedersOf,
    isFolded: (id) => foldedSet.has(id),
    isHidden: (id) => hiddenNodeIds.has(id),
    visibleCount: visibleNodeIds.size,
    totalNodes: doc.nodes.length,
    neighbourIds,
    neighbourLinkIds
  };
}

/* Why fold is unavailable, and the step that gets the user what fold was for. */
const NOTHING_TO_FOLD = "Nothing to fold: no upstream cards lead only here. Shift+C isolates the branch instead";
const NOTHING_TO_FOLD_MULTI = "Nothing to fold: no selected card has upstream cards that lead only to it";

/* One icon set for card tools and toolbars: Lucide, loaded from cdnjs as
   plain shape data (lucide.icons.Name = [[tag, attrs], ...]). Without the
   script (Node tests, offline) a button keeps its text and loses the icon. */
const svgAttrs = (attrs) => Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(" ");
function iconSvg(name) {
  const shapes = globalThis.lucide && globalThis.lucide.icons[name];
  if (!shapes) return "";
  return `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes.map(([tag, attrs]) => `<${tag} ${svgAttrs(attrs)}/>`).join("")}</svg>`;
}

/* Pure button model for a node's screen-space toolbar: fold, isolate, link. */
function toolModel(node, doc, viewOrModel) {
  const model = viewOrModel && viewOrModel.feedersOf
    ? viewOrModel
    : computeView(doc, viewOrModel);
  const id = node.id;
  const feeders = model.feedersOf(id);
  const folded = model.folded.has(id);
  const isolated = model.isolate === id;
  const foldable = feeders.size > 0;
  const hiddenCount = folded ? (model.foldCounts.get(id) || 0) : feeders.size;
  const noun = (n) => `${n} card${n === 1 ? "" : "s"}`;
  const label = BA.nodeLabel(node);
  const tools = [
    {
      action: "fold",
      active: folded,
      disabled: !folded && !foldable,
      glyphHtml: iconSvg(folded ? "Plus" : "Minus"),
      label: folded ? `Expand branch (${noun(hiddenCount)})` : `Fold branch (${noun(feeders.size)})`,
      title: folded
        ? `Expand ${noun(hiddenCount)} folded under ${label} (c)`
        : (foldable ? `Fold ${noun(feeders.size)} that only lead to ${label} (c)`
          : NOTHING_TO_FOLD),
      count: folded ? hiddenCount : feeders.size
    },
    {
      action: "isolate",
      active: isolated,
      disabled: false,
      glyphHtml: iconSvg("Crosshair"),
      label: isolated ? "Leave isolated branch" : "Isolate branch",
      title: isolated ? "Leave the isolated branch (Shift+C or Esc)" : `Show only ${label}'s causes and effects (Shift+C)`,
      count: 0
    },
    {
      action: "link",
      active: false,
      disabled: false,
      glyphHtml: iconSvg("ArrowRight"),
      label: `Link from ${label}`,
      title: `Link from ${label}: drag onto a card, or click to pick one (a)`,
      count: 0
    }
  ];
  return { tools };
}

Object.assign(BA, { computeView, toolModel, iconSvg, NOTHING_TO_FOLD, NOTHING_TO_FOLD_MULTI });
})(window.BA = window.BA || {});
