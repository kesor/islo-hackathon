import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { loadModules, installStorage, BOXES_DIR } from "./helpers.mjs";

installStorage();
const BA = loadModules(["model", "kinds", "geometry", "layout", "graph", "readings", "store", "view", "actions", "pair", "export"]);
const pulledFixture = fs.readFileSync(path.join(BOXES_DIR, "tests", "fixtures", "tree-pulled.json"), "utf8");

/* A tree with joint causes behind AND gates and contributing causes behind
   SUM gates, and written checks for the CLR answers. */
function pulled() {
  BA.store.loadState(BA.normalizeState(JSON.parse(pulledFixture)), BA.emptyView());
  return BA.store.state;
}
const idOf = (s, h) => s.nodes.find(n => n.header === h).id;

test("E30 reads as one AND group, a necessity question per cause, then 'is that all?'", () => {
  const s = pulled();
  const steps = BA.walkSteps(s, null, { pass: "quick" }).filter(x => x.effect === idOf(s, "E30"));
  assert.deepEqual(steps.map(x => x.kind), ["group", "nec", "nec", "absence"]);
  assert.match(BA.question(s, steps[0], steps[0].tests[0]), /C12, C31 together cause E30/);
  assert.deepEqual(steps.filter(x => x.kind === "nec").map(x => x.focus).sort(), [idOf(s, "C12"), idOf(s, "C31")].sort());
  for (const x of steps) {
    const st = BA.stepState(s, x);
    assert.equal(st.status, "written", `${x.key} shows the CRT's written answer`);
    assert.ok(st.written && st.written.length > 10);
  }
});

test("a loop link is read only after both of its ends", () => {
  const s = pulled();
  const steps = BA.walkSteps(s, null, { pass: "full" });
  const loops = steps.filter(x => x.kind === "loop");
  assert.ok(loops.length > 0);
  for (const loop of loops) {
    const link = s.links.find(l => l.id === loop.target.link);
    const at = steps.indexOf(loop);
    for (const end of [link.source, loop.effect]) {
      const read = steps.findIndex(x => (x.kind === "card" || x.kind === "predicted") && x.effect === end);
      assert.ok(read >= 0 && read < at, `card ${end} is read before loop ${loop.key}`);
    }
  }
});

test("an AND with more inputs than a reading holds gets an overload step; a SUM pages through its inputs", () => {
  const s = pulled();
  const u12 = idOf(s, "U12");
  // After Pull, U12's nine contributing causes sit behind one SUM gate.
  const gate = s.links.find(l => l.target === u12).source;
  const inputs = s.links.filter(l => l.target === gate).map(l => l.source);
  assert.equal(inputs.length, 9);
  const sum = BA.walkSteps(s, null, { pass: "quick" }).filter(x => x.effect === u12);
  assert.ok(!sum.some(x => x.kind === "overload"), "a SUM is read one input at a time");
  const adds = sum.filter(x => x.kind === "add");
  assert.equal(adds.length, 9);
  // The seventh input is on the stage, on the second page beside its neighbours.
  const stage = BA.stageOf(s, adds[6]);
  const row = stage.cards.filter(x => x.row === 2).map(x => x.id);
  assert.deepEqual(row, inputs.slice(4, 8));
  assert.equal(stage.more, 5);
  s.nodes.find(n => n.id === gate).gateKind = "AND";
  const and = BA.walkSteps(s, null, { pass: "quick" }).filter(x => x.effect === u12);
  assert.equal(and[0].kind, "overload");
  assert.equal(and[0].gate, gate);
});

test("y holds a reading until one of its cards changes; n raises a reservation of that kind", () => {
  const s = pulled();
  const group = BA.walkSteps(s, null, { pass: "quick" }).find(x => x.kind === "group" && x.effect === idOf(s, "E30"));
  BA.applyRecordCheck(s, group.target, 3, "holds");
  assert.equal(BA.stepState(s, group).status, "held");
  s.nodes.find(n => n.header === "C12").text += " Edited.";
  assert.equal(BA.stepState(s, group).status, "stale");

  BA.applyRecordCheck(s, group.target, 3, "fails", { answer: "C31 is not needed" });
  const st = BA.stepState(s, group);
  assert.equal(st.status, "failed");
  const check = s.checks.find(k => k.test === 3 && k.target.link === group.target.link);
  const r = s.reservations.find(x => x.id === check.reservation);
  assert.equal(r.category, 3);
  assert.equal(r.text, "C31 is not needed");
  assert.equal(s.checks.filter(k => k.test === 3 && k.target.link === group.target.link).length, 1, "one verdict per question");
  const report = BA.buildChangesReport(s);
  assert.match(report, /## Review\n\n- Readings: \d+ \(0 held, 1 doubted/);
  assert.match(report, /\*\*E30\*\* Do C12, C31 together cause E30\? No: C31 is not needed \(you\)/);
});

test("moving the last-but-one input out of an AND removes the gate and links both causes directly", () => {
  const s = pulled();
  const e30 = idOf(s, "E30"), c31 = idOf(s, "C31"), c12 = idOf(s, "C12");
  const gateLink = s.links.find(l => l.source === c31 && s.nodes.find(n => n.id === l.target).type === "gate");
  const gate = gateLink.target;
  assert.equal(BA.applyMoveOutOfGate(s, gateLink.id).ok, true);
  assert.ok(!s.nodes.some(n => n.id === gate), "gate removed");
  assert.ok(s.links.some(l => l.source === c31 && l.target === e30));
  assert.ok(s.links.some(l => l.source === c12 && l.target === e30));
});

test("a missing condition on a single-cause card makes an AND of the cause and a new condition", () => {
  const s = pulled();
  const single = s.nodes.find(n => n.type !== "gate" &&
    s.links.filter(l => l.target === n.id).length === 1 &&
    s.nodes.find(x => x.id === s.links.find(l => l.target === n.id).source).type !== "gate");
  const cause = s.links.find(l => l.target === single.id).source;
  const before = s.nodes.map(n => [n.id, n.x, n.y]);
  const card = BA.applyAddNeeded(s, single.id, { text: "The team has time" });
  assert.equal(card.kind, "condition");
  const gateLink = s.links.find(l => l.target === single.id);
  const gate = s.nodes.find(n => n.id === gateLink.source);
  assert.equal(gate.gateKind, "AND");
  assert.deepEqual(s.links.filter(l => l.target === gate.id).map(l => l.source).sort(), [cause, card.id].sort());
  for (const [id, x, y] of before) {
    const n = s.nodes.find(m => m.id === id);
    assert.deepEqual([n.x, n.y], [x, y], "no existing card moves");
  }
});

test("every stage holds at most five cards and one gate, and each arrow points one row up", () => {
  const s = pulled();
  for (const step of BA.walkSteps(s, null, { pass: "full" })) {
    const stage = BA.stageOf(s, step);
    const gates = stage.cards.filter(c => s.nodes.find(n => n.id === c.id).type === "gate").length;
    assert.ok(stage.cards.length - gates <= 5 && gates <= 1, `${step.key}: ${stage.cards.length} on stage`);
    const rowOf = new Map(stage.cards.map(c => [c.id, c.row]));
    for (const a of stage.arrows) assert.equal(rowOf.get(a.from), rowOf.get(a.to) + 1, `${step.key}: arrow ${a.from} → ${a.to}`);
  }
});

test("the gap pass asks what the walk already answered only once", () => {
  const s = pulled();
  const gaps = BA.gapSteps(s, null);
  const entry = gaps.find(x => x.kind === "gapEntry");
  assert.match(BA.question(s, entry, 4), /given/);
  // "Is that all the reasons?" held on a card in the walk also answers its entry-point gap.
  BA.applyRecordCheck(s, entry.target, 4, "holds");
  assert.equal(BA.stepState(s, entry).status, "held");
  const order = gaps.map(x => x.kind);
  assert.ok(order.lastIndexOf("gapRoot") < order.indexOf("gapEffects") || !order.includes("gapRoot"), "UDEs without a root come before single effects");
});

test("grouping three of a SUM's inputs puts a new card between them and the gate", () => {
  const s = pulled();
  const u12 = idOf(s, "U12");
  const gate = s.links.find(l => l.target === u12).source;
  const inputs = s.links.filter(l => l.target === gate).slice(0, 3);
  const res = BA.addProposal(BA.store, { title: "t", reason: "r", items: [{ op: "joinCauses", node: gate, links: inputs.map(l => l.id), card: { text: "Review load grows" } }] }, { by: "you" });
  assert.equal(res.ok, true, res.error);
  assert.equal(BA.acceptAllProposal(BA.store, res.proposal.id).ok, true);
  const st = BA.store.state;
  const card = st.nodes.find(n => n.text === "Review load grows");
  assert.equal(card.predicted, true);
  assert.deepEqual(inputs.map(l => st.links.find(x => x.id === l.id).target), [card.id, card.id, card.id]);
  assert.ok(st.links.some(l => l.source === card.id && l.target === gate));
  assert.equal(st.links.filter(l => l.target === gate).length, 9 - 3 + 1);
});

test("'anything missing?' behind a lone AND shows the causes, not just the gate", () => {
  const s = pulled();
  const absence = BA.walkSteps(s, null, { pass: "quick" }).find(x => x.effect === idOf(s, "E30") && x.kind === "absence");
  const shown = BA.stageOf(s, absence).cards.map(c => s.nodes.find(n => n.id === c.id)).filter(n => n.type !== "gate").map(n => n.header);
  assert.deepEqual(shown.sort(), ["C12", "C31", "E30"]);
});
