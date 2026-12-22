import test from "node:test";
import assert from "node:assert/strict";
import { loadModules, loadFixture, installStorage } from "./helpers.mjs";

const BA = loadModules(["model", "kinds", "geometry", "layout", "graph", "store", "view", "actions", "pair"]);
const raw = loadFixture("diagram2.json");

function fresh() {
  installStorage();
  BA.store.loadState(BA.normalizeState(raw), BA.emptyView());
  const node = BA.store.state.nodes.find(n => n.header === "E30" || n.crtId === "E30");
  const link = BA.store.state.links.find(l => l.source === node.id || l.target === node.id);
  return { store: BA.store, node, link };
}

test("proposal items stay pending, accept resolves ghost links with their card, undo returns them", () => {
  const { store, node } = fresh();
  const res = BA.addProposal(store, {
    title: "Add cause",
    reason: "test",
    clr: 4,
    anchor: { node: node.id },
    items: [
      { op: "addNode", ref: "n1", node: { header: "Z99", text: "New cause" } },
      { op: "addLink", source: "n1", target: node.id, claim: { ifText: "Z99 holds", because: "because test" } }
    ]
  }, { by: "partner" });
  assert.equal(res.ok, true);
  const p = res.proposal;
  assert.equal(BA.pendingCount(store.state), 2);
  assert.equal(store.state.proposals.length, 1);
  const beforeNodes = store.state.nodes.length;
  const beforeLinks = store.state.links.length;
  const linkItem = p.items.find(i => i.op === "addLink");
  const cardItem = p.items.find(i => i.op === "addNode");
  const set = BA.collectAcceptSet(store.state, p.id, linkItem.id);
  assert.equal(set.ok, true);
  assert.deepEqual(set.items.map(i => i.id).sort(), [cardItem.id, linkItem.id].sort());
  const accepted = BA.applyItem(store, p.id, linkItem.id);
  assert.equal(accepted.ok, true);
  assert.equal(store.state.nodes.length, beforeNodes + 1);
  assert.equal(store.state.links.length, beforeLinks + 1);
  assert.equal(p.items.every(i => i.status === "accepted"), true);
  const newLink = store.state.links.find(l => l.claim && l.claim.ifText === "Z99 holds");
  assert.ok(newLink, "claim landed on the new link");
  assert.equal(newLink.acceptedFrom, p.id);
  assert.equal(store.undo(), true);
  assert.equal(store.state.nodes.length, beforeNodes);
  assert.equal(store.state.links.length, beforeLinks);
  assert.equal(store.state.proposals[0].items.every(i => i.status === "pending"), true);
});

test("rejecting a ghost card cascades to the ghost link that needs it, and undo restores both", () => {
  const { store, node } = fresh();
  const p = BA.addProposal(store, {
    title: "Split",
    anchor: { node: node.id },
    items: [
      { op: "addNode", ref: "n1", node: { header: "Z1", text: "One" } },
      { op: "addNode", ref: "n2", node: { header: "Z2", text: "Two" } },
      { op: "addLink", source: "n1", target: "n2" }
    ]
  }, { by: "partner" }).proposal;
  const card = p.items[0];
  const dep = p.items[2];
  const out = BA.rejectItem(store, p.id, card.id, "duplicate");
  assert.equal(out.ok, true);
  assert.equal(out.items.length, 2);
  assert.equal(card.status, "rejected");
  assert.equal(dep.status, "rejected");
  assert.equal(BA.pendingCount(store.state), 1);
  assert.equal(store.undo(), true);
  const restored = store.state.proposals[0].items;
  assert.equal(restored[0].status, "pending");
  assert.equal(restored[2].status, "pending");
});

test("a pending edit goes stale when the card changes, and revise keeps version history", () => {
  const { store, node } = fresh();
  const p = BA.addProposal(store, {
    title: "Wording",
    anchor: { node: node.id },
    items: [{ op: "editNode", node: node.id, patch: { text: "Partner wording" } }]
  }, { by: "partner" }).proposal;
  const item = p.items[0];
  assert.equal(BA.staleReason(store.state, p, item), null);
  store.commitDocument(() => { node.text = "User wording"; });
  assert.match(BA.staleReason(store.state, p, item), /changed since/);
  assert.equal(BA.rejectFocused, undefined);
  const rev = BA.reviseProposal(store, p.id, [{ id: item.id, patch: { text: "Partner wording v2" } }], { reason: "rebased" });
  assert.equal(rev.ok, true);
  assert.equal(item.revision, 2);
  assert.ok(Array.isArray(item.history) && item.history.length >= 1);
  assert.equal(BA.staleReason(store.state, p, item), null);
  const accepted = BA.applyItem(store, p.id, item.id);
  assert.equal(accepted.ok, true);
  assert.equal(store.state.nodes.find(n => n.id === node.id).text, "Partner wording v2");
});

test("withdraw marks remaining items and proposal limits hold", () => {
  const { store, node } = fresh();
  const items = [];
  for (let i = 0; i < 13; i++) items.push({ op: "addNode", ref: `n${i}`, node: { text: `Card ${i}` } });
  const tooMany = BA.addProposal(store, { title: "Too many", items }, { by: "partner" });
  assert.equal(tooMany.ok, false);
  assert.match(tooMany.error, /at most 12/);
  const p = BA.addProposal(store, {
    title: "One",
    anchor: { node: node.id },
    items: [{ op: "addNode", ref: "n1", node: { text: "One" } }]
  }, { by: "partner" }).proposal;
  const res = BA.withdrawProposal(store, p.id, "not needed");
  assert.equal(res.ok, true);
  assert.equal(p.items[0].status, "withdrawn");
  assert.equal(BA.pendingCount(store.state), 0);
});

test("ghostVisibility hides a ghost whose anchor is folded, with the fold target known", () => {
  const { store, node } = fresh();
  // Find a card hidden when a downstream card is folded, or make a two-node case.
  const doc = {
    version: 4,
    nodes: [
      BA.makeNode({ id: 1, header: "T", text: "Target", x: 0, y: 0 }),
      BA.makeNode({ id: 2, header: "C", text: "Cause", x: -200, y: 0 })
    ],
    links: [BA.makeLink({ id: 1, source: 2, target: 1 })],
    nextNodeId: 3, nextLinkId: 2,
    reservations: [], threads: [], proposals: [],
    nextReservationId: 1, nextThreadId: 1, nextReferenceId: 1, nextProposalId: 1
  };
  BA.store.loadState(BA.normalizeState(doc), BA.emptyView());
  BA.store.view.folded = [1];
  const view = BA.store.getViewModel();
  assert.equal(view.visibleNodeIds.has(2), false);
  const p = BA.addProposal(BA.store, {
    title: "Edit cause",
    anchor: { node: 2 },
    items: [{ op: "editNode", node: 2, patch: { text: "Changed" } }]
  }, { by: "partner" }).proposal;
  const vis = BA.ghostVisibility(BA.store.state, view, { partnerMarks: true });
  assert.equal(vis.hiddenCount, 1);
  assert.ok(vis.hiddenFoldTargets.has(1));
});

test("treeReadText carries cards, claims and reservations for the agent", () => {
  const { store, node } = fresh();
  BA.createActions({ store }).addReservation({ node: node.id }, { category: 1, text: "Not measurable", settle: "count" });
  const text = BA.treeReadText(store.state, `ids:${node.header || node.id}`, { ui: {}, view: store.getViewModel(), revision: store.revision });
  assert.match(text, /Not measurable/);
  assert.match(text, /settle: count/);
  assert.match(text, /# Tree \(1 cards/);
});

test("diffWords marks deletions and additions", () => {
  const parts = BA.diffWords("Reviews are slow", "Median wait is 4 days");
  assert.ok(parts.some(p => p.type === "del"), "removed words present");
  assert.ok(parts.some(p => p.type === "add"), "added words present");
  assert.equal(BA.formatDiffHtml("a b", "a c", s => s), 'a <span class="diff-del">b</span><span class="diff-add">c</span>');
  // A run of changed words reads as one removal, then one addition.
  assert.deepEqual(BA.diffWords("Reviews are slow today", "Median wait is 4 days today"), [
    { type: "del", text: "Reviews are slow " }, { type: "add", text: "Median wait is 4 days " }, { type: "same", text: "today" }
  ]);
});

test("a ghost cause without a position sits beside its target, on the side of its other causes", () => {
  const { store, node } = fresh();
  const causes = store.state.links.filter(l => l.target === node.id).map(l => store.getNode(l.source));
  const causeSide = Math.sign(causes.reduce((sum, c) => sum + c.x - node.x, 0)) || -1;
  const res = BA.addProposal(store, { title: "t", items: [
    { op: "addNode", ref: "n1", node: { header: "C60", text: "Reviewers batch reviews twice a day." } },
    { op: "addLink", source: "n1", target: node.id }
  ] });
  assert.equal(res.ok, true, res.error);
  const ghost = res.proposal.items[0].node;
  assert.equal(Math.sign(ghost.x - node.x), causeSide, "on the cause side");
  assert.ok(Math.abs(ghost.x - node.x) < 600 && Math.abs(ghost.y - node.y) < 400, `near E30, got ${ghost.x},${ghost.y} vs ${node.x},${node.y}`);
});

test("an item about an existing arrow is focused at that arrow, not at the proposal's anchor", () => {
  const { store, node } = fresh();
  const far = store.state.links.find(l => l.source !== node.id && l.target !== node.id);
  const res = BA.addProposal(store, {
    title: "Drop an arrow", reason: "test", anchor: { node: node.id },
    items: [{ op: "deleteLink", link: far.id }]
  }, { by: "partner" });
  assert.equal(res.ok, true);
  const s = store.getNode(far.source), t = store.getNode(far.target);
  assert.deepEqual(BA.ghostAnchorPoint(store.state, res.proposal, res.proposal.items[0]),
    { x: (s.x + t.x) / 2, y: (s.y + t.y) / 2 });
});

test("undoing an accept keeps proposals, revisions and talk that arrived after it", () => {
  const { store, node } = fresh();
  const other = store.state.nodes.find(n => n.id !== node.id && n.type !== "gate");
  const p1 = BA.addProposal(store, { title: "One", reason: "t", items: [
    { op: "editNode", node: node.id, patch: { text: "First wording" } },
    { op: "editNode", node: other.id, patch: { text: "Second wording" } }
  ] }, { by: "partner" }).proposal;
  const before = node.text;
  assert.equal(BA.applyItem(store, p1.id, p1.items[0].id).ok, true);
  const p2 = BA.addProposal(store, { title: "Two", reason: "t", items: [{ op: "editNode", node: other.id, patch: { text: "Later" } }] }, { by: "partner" }).proposal;
  BA.reviseProposal(store, p1.id, [{ id: p1.items[1].id, op: "editNode", node: other.id, patch: { text: "Revised wording" } }]);
  store.commitDocument(s => { s.threads.push({ id: "t9", anchor: { node: node.id }, messages: [{ by: "partner", text: "hi" }] }); }, { undo: false });
  assert.equal(store.undo(), true);
  assert.equal(store.getNode(node.id).text, before);
  const ps = store.state.proposals;
  assert.deepEqual(ps.map(p => p.id), [p1.id, p2.id]);
  assert.deepEqual(ps[0].items.map(i => i.status), ["pending", "pending"]);
  assert.equal(ps[0].items[1].patch.text, "Revised wording");
  assert.ok(store.state.threads.some(t => t.id === "t9"));
  assert.equal(store.redo(), true);
  assert.equal(store.state.proposals[0].items[0].status, "accepted");
  assert.equal(store.state.proposals.length, 2);
});

test("an edited ghost card whose kind was left alone keeps its kind automatic", () => {
  const { store } = fresh();
  const p = BA.addProposal(store, { title: "t", items: [{ op: "addNode", node: { header: "Z98", text: "Some cause" } }] }, { by: "partner" }).proposal;
  const item = p.items[0];
  const form = BA.PROPOSAL_OPS.addNode.form;
  const vals = Object.assign({}, form.values(item), { text: "Some cause, edited" });
  delete vals.kind;
  assert.equal(BA.applyItem(store, p.id, item.id, { edits: [form.buildEdit(item, vals)] }).ok, true);
  const made = store.state.nodes.find(n => n.header === "Z98");
  assert.equal(made.text, "Some cause, edited");
  assert.equal(made.kindChoice, null);
});
