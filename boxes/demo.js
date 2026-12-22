(function (BA) {
/* Demo document used on first load and Reset to demo. */

const DEMO_DOCUMENT = BA.normalizeState({
  // A tiny current reality tree: a policy and a condition that together cause an
  // undesirable effect. It shows the kinds, a gate and the reading direction
  // (causes on the left, effects on the right) on first open.
  nodes: [
    { id: 1, type: "card", x: -220, y: -90, header: "R1 (policy)", text: "Leadership judges teams by how many pull requests they merge.", fill: "#eff6ff", headerFill: "#2563eb", border: "#60a5fa" },
    { id: 2, type: "card", x: -220, y: 90, header: "C1 (condition)", text: "An AI agent writes a working change in minutes.", fill: "#f8fafc", headerFill: "#475569", border: "#94a3b8" },
    { id: 3, type: "gate", x: 0, y: 0, text: "AND", fill: "#fef3c7" },
    { id: 4, type: "card", x: 220, y: 0, header: "U1", text: "The review queue grows every week.", fill: "#fef2f2", headerFill: "#dc2626", border: "#f87171" }
  ],
  links: [
    { id: 1, source: 1, target: 3, color: "#555" },
    { id: 2, source: 2, target: 3, color: "#555" },
    { id: 3, source: 3, target: 4, color: "#555" }
  ],
  nextNodeId: 5,
  nextLinkId: 4
});

function demoDocument() {
  return JSON.parse(JSON.stringify(DEMO_DOCUMENT));
}

function resetDocument(store) {
  store.replaceDocument(demoDocument(), BA.emptyView(), { save: false });
}

Object.assign(BA, { DEMO_DOCUMENT, demoDocument, resetDocument });
})(window.BA = window.BA || {});
