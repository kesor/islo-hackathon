/* The reading walk (t): one reading at a time on a stage of its own, judged with
   one key. The steps come from readings.js; verdicts and repairs go through the
   apply* functions in actions.js, each one undo step. Keys are the commands in
   commands.js with layer "walk"; this file only routes them while the walk is
   open. BEHAVIOUR.md §5.11. */

(function (BA) {
const { el, nodeLabel } = BA;

const PROMPTS = [
  "Think of a team where {E} does not happen. What is different there?",
  "Think of the last time {E} happened. What came first?",
  "Who else would say {E} happens, and why would they?"
];

function createWalk({ store, ui, notify, requestRender, show, getScope, getCommands, isBlocked, onClose, partner, isPresenting }) {
  const box = el("walk");
  const stageEl = el("walk-stage");
  const input = el("walk-input");
  let open = false;
  let steps = [];
  let index = 0;
  let opts = { pass: "quick", order: "causes", limit: null, scope: null, gaps: false };
  let builtAt = -1;
  let mode = null;          // null | { kind: "fail" | "add" | "claim" | "doubt" | "name", ... }
  let offer = null;         // fix keys offered after n: { kind: "nec" | "add" }
  let promptAt = 0;
  let session = null;
  let ended = false;
  let matches = [];
  let matchAt = -1;
  let grouping = null;      // overload repair: { target, causes, groups, at, cmp, naming }
  let stepGone = false;     // the current reading was replaced by an edit
  let known = new Set();    // card ids when the walk started
  let before = new Map();   // reading key → status when the walk started

  const speech = createSpeech({
    onPart: (id) => { ui.hoverNodeId = id; highlight(id); requestRender(); },
    onDone: () => { if (open && opts.tour && !ended) go(1); }
  });
  const listener = createListener({ onWord: heard, notify });

  const state = () => store.state;
  const label = (id) => nodeLabel(store.getNode(id), id);
  const current = () => steps[index] || null;

  function build() {
    const s = state();
    steps = opts.gaps ? BA.gapSteps(s, opts.scope) : BA.walkSteps(s, opts.scope, opts);
    if (opts.limit) steps = steps.slice(0, opts.limit);
    builtAt = store.revision;
  }

  /* After an edit the steps are derived again; the walk stays on the same reading,
     or the one that took its place. */
  function rebuild() {
    const key = current() && current().key;
    growScope();
    build();
    const at = steps.findIndex(x => x.key === key);
    // When the reading is gone, the one now at its place is still to be read.
    stepGone = at < 0;
    index = at >= 0 ? at : Math.min(index, Math.max(0, steps.length - 1));
    // An undo can take back the arrows being sorted.
    if (grouping && grouping.naming < 0 && !grouping.causes.every(x => { const l = store.getLink(x.link); return l && l.target === grouping.target; })) grouping = null;
  }

  /* Cards added during the walk join its scope when they connect to it. */
  function growScope() {
    if (!opts.scope) return;
    const inScope = new Set(opts.scope);
    for (let grew = true; grew;) {
      grew = false;
      for (const l of state().links) for (const [a, b] of [[l.source, l.target], [l.target, l.source]]) {
        if (inScope.has(a) && !inScope.has(b) && !known.has(b)) { inScope.add(b); grew = true; }
      }
    }
    opts.scope = [...inScope];
  }

  const isRead = (s) => { const st = BA.stepState(state(), s).status; return st === "held" || st === "failed"; };
  const firstOpen = (from = 0) => {
    for (let i = from; i < steps.length; i++) if (!isRead(steps[i])) return i;
    return -1;
  };

  function start(arg) {
    const words = String(arg || "").toLowerCase().split(/\s+/).filter(Boolean);
    const limit = words.map(Number).find(n => Number.isInteger(n) && n > 0) || null;
    // ":walk E30 U12" reads only those cards' own readings: each card, its
    // causes and the gates between them.
    const named = words.filter(w => !/^\d+$/.test(w)).map(w => BA.findNode(state(), w)).filter(n => n && n.type !== "gate");
    const own = (id) => {
      const out = [id];
      for (const l of state().links) if (l.target === id) out.push(...(store.getNode(l.source).type === "gate" ? own(l.source) : [l.source]));
      return out;
    };
    opts = {
      pass: words.includes("full") ? "full" : "quick",
      order: words.includes("impact") ? "impact" : "causes",
      limit, scope: named.length ? [...new Set(named.flatMap(n => own(n.id)))] : getScope(), gaps: words.includes("gaps"),
      partner: words.includes("partner"),
      tour: words.includes("aloud") && isPresenting()
    };
    speech.setOn(words.includes("aloud"));
    build();
    if (!steps.length) {
      notify(opts.gaps ? "No gaps in scope: every entry point, end card and loop is accounted for"
        : "Nothing to read here: the scope has no arrows. Select a card with causes, or clear the selection to walk the view");
      return;
    }
    // t on a card starts at that card's own first unread reading, not at the
    // deepest cause of its branch; the rest of the branch follows in order.
    const sel = ui.nodeId != null ? ui.nodeId : (ui.linkId != null && store.getLink(ui.linkId) ? store.getLink(ui.linkId).target : null);
    const card = sel != null ? cardAfter(sel) : null;
    const atSel = !named.length && card != null ? steps.findIndex(x => x.effect === card && !isRead(x)) : -1;
    const first = atSel >= 0 ? atSel : firstOpen();
    index = first >= 0 ? first : 0;
    session = { skipped: 0, at: Date.now() };
    known = new Set(state().nodes.map(n => n.id));
    before = new Map(steps.map(x => [x.key, BA.stepState(state(), x).status]));
    ended = first < 0;
    open = true;
    mode = null; offer = null; grouping = null; promptAt = 0;
    box.hidden = false;
    ui.walking = true;
    document.body.classList.add("walking");
    document.documentElement.classList.add("walking");
    if (opts.partner) partner.readAhead(steps);
    focusStep();
  }

  function close() {
    if (!open) return;
    open = false;
    speech.stop();
    box.hidden = true;
    ui.walking = false;
    document.body.classList.remove("walking");
    document.documentElement.classList.remove("walking");
    const reserved = BA.viewport.usableRect.bottom;
    document.documentElement.style.removeProperty("--bottom-reserve");
    ui.walkCoverage = ui.coverageOn ? BA.coverage(state(), BA.walkSteps(state(), null)).links : null;
    const t = tally();
    if (session && (t.held || t.doubted || session.skipped)) notify(summary());
    onClose(reserved);
    requestRender();
  }

  /* Verdicts given in this walk, from the readings themselves, so undo takes them back. */
  function tally() {
    const t = { held: 0, doubted: 0 };
    for (const x of steps) {
      const st = BA.stepState(state(), x).status;
      if (before.get(x.key) === st) continue;
      if (st === "held") t.held++;
      if (st === "failed") t.doubted++;
    }
    return t;
  }

  function summary() {
    const min = Math.max(1, Math.round((Date.now() - session.at) / 60000));
    const t = tally();
    return `Walk: ${t.held} held, ${t.doubted} doubted, ${session.skipped} skipped · ${min} min`;
  }

  /* The card an arrow into a gate finally feeds. */
  function cardAfter(id) {
    for (let hops = 0; id != null && store.getNode(id) && store.getNode(id).type === "gate" && hops < 8; hops++) {
      const out = state().links.find(l => l.source === id);
      if (!out) break;
      id = out.target;
    }
    return id;
  }

  function focusStep() {
    const s = current();
    mode = null; matches = []; matchAt = -1; stepGone = false;
    render();
    if (s && !ended) {
      show(s.effect, s.target.link);
      speech.say(phrases(s));
      // Showing the card opens its panel, which can narrow the box.
      if (stageWidth() !== drawnWidth) render();
    }
    box.focus();
  }

  function go(delta) {
    if (!steps.length) return;
    offer = null; grouping = null; promptAt = 0;
    if (ended && delta < 0) { ended = false; render(); return; }
    const next = index + delta;
    if (next < 0) return;
    if (next >= steps.length) { ended = true; render(); return; }
    index = next;
    ended = false;
    focusStep();
  }

  /* After a repair that reshapes the effect's readings: its first one still
     unread, so the new shape is read before the walk moves on. */
  function rereadEffect(effect) {
    const at = steps.findIndex(x => x.effect === effect && !isRead(x));
    if (at < 0) { advance(); return; }
    offer = null; promptAt = 0;
    index = at;
    focusStep();
  }

  /* After a verdict: the next reading in this walk that is not read yet. */
  function advance() {
    offer = null; grouping = null; promptAt = 0;
    const next = firstOpen(stepGone ? index : index + 1);
    if (next < 0) { ended = true; speech.stop(); render(); return; }
    index = next;
    focusStep();
  }

  function commit(fn) {
    const out = store.commitDocument(fn);
    rebuild();
    requestRender();
    return out;
  }

  /* ---- verdicts ---- */

  function hold() {
    const s = current();
    if (!s || ended) return;
    if (s.kind === "overload") { startGrouping(s); return; }
    const st = BA.stepState(state(), s);
    if (st.next == null) { advance(); return; }
    commit(d => BA.applyRecordCheck(d, s.target, st.next, "holds", { answer: st.written || "" }));
    // A prediction seen, with evidence attached, has come true.
    const card = store.getNode(s.effect);
    if (st.next === 2 && card && card.predicted && (card.references || []).length) {
      offer = { kind: "seen" }; render(); box.focus(); return;
    }
    // The full pass asks the next question on the same reading.
    const now = current();
    const after = now && now.key === s.key ? BA.stepState(state(), now) : null;
    if (after && after.next != null && after.status !== "failed") { render(); return; }
    afterVerdict(s);
  }

  function fail() {
    const s = current();
    if (!s || ended) return;
    if (s.kind === "overload") { skip(); return; }
    const st = BA.stepState(state(), s);
    if (st.next == null) { advance(); return; }
    openLine({ kind: "fail", test: st.next }, "", "Why not? One line, Enter saves it as a doubt, Esc cancels");
  }

  function saveFail(text) {
    const s = current();
    const test = mode.test;
    commit(d => BA.applyRecordCheck(d, s.target, test, "fails", { answer: text, reservationText: text }));
    const fix = fixFor(s, test);
    if (fix) { offer = fix; mode = null; render(); box.focus(); return; }
    afterVerdict(s);
  }

  /* The partner's doubt on this reading shows only after your own verdict. */
  function afterVerdict(s) {
    const theirs = opts.partner ? partner.doubtFor(s) : null;
    if (theirs) { offer = { kind: "partner", item: theirs }; mode = null; render(); box.focus(); return; }
    advance();
  }

  function skip() {
    if (!current() || ended) return;
    session.skipped++;
    advance();
  }

  function raise(category) {
    const s = current();
    if (!s || ended) return;
    openLine({ kind: "doubt", category: Number(category) }, "", `Doubt ${"①②③④⑤⑥⑦⑧"[category - 1] || category}: one line, Enter adds it to this reading`);
  }

  /* ---- repairs ---- */

  /* What n leaves on offer: necessity has o and Enter, the rest + when a card
     would answer the question. */
  function fixFor(s, test) {
    if (test === "nec") return { kind: "nec" };
    if (addPlan(s, test)) return { kind: "add" };
    return null;
  }

  /* What + does on this step, for the hint and the action. */
  function addPlan(s, test = BA.stepState(state(), s).next) {
    if (!s) return null;
    const E = label(s.effect);
    const link = s.target.link != null ? store.getLink(s.target.link) : null;
    switch (s.kind) {
      case "absence":
      case "gapEntry": case "gapRoot":
        if (test === 5) return { hint: `needed for ${E}`, run: (d, f) => BA.applyAddNeeded(d, s.effect, f), linkExisting: (d, id) => linkInto(d, id, s.effect, true) };
        if (test === 7) return { hint: `effect of ${E}`, run: (d, f) => BA.applyAddPredicted(d, s.effect, f), linkExisting: (d, id) => BA.applyCreateLink(d, s.effect, id) };
        return { hint: `cause of ${E}`, run: (d, f) => BA.applyAddCause(d, s.effect, f), linkExisting: (d, id) => BA.applyCreateLink(d, id, s.effect) };
      case "gapEffects": case "gapSoWhat":
        return { hint: `effect of ${E}`, run: (d, f) => BA.applyAddPredicted(d, s.effect, f), linkExisting: (d, id) => BA.applyCreateLink(d, s.effect, id) };
      case "group": case "sumGroup":
        return { hint: `input to the ${store.getNode(s.gate).gateKind}`, run: (d, f) => BA.applyAddCause(d, s.gate, f), linkExisting: (d, id) => BA.applyCreateLink(d, id, s.gate) };
      case "same": {
        const l = state().links.find(x => x.source === s.shown[0] && x.target === s.effect);
        return l ? { hint: `situation for ${label(s.shown[0])}`, run: (d, f) => BA.applyAddPartner(d, l.id, f), linkExisting: (d, id) => BA.applyAddPartner(d, l.id, { nodeId: id }) } : null;
      }
      case "cause": case "add": case "loop":
        if (!link) return null;
        if (test === 5) return { hint: `condition with ${label(link.source)}`, run: (d, f) => BA.applyAddPartner(d, link.id, f), linkExisting: (d, id) => BA.applyAddPartner(d, link.id, { nodeId: id }) };
        return { hint: `card between ${label(link.source)} and ${E}`, run: (d, f) => BA.applySplitLink(d, link.id, f) };
      default: return null;
    }
  }

  function linkInto(d, id, effectId) {
    const and = d.links.map(l => d.nodes.find(n => n.id === l.source && l.target === effectId && n.type === "gate" && n.gateKind === "AND")).find(Boolean);
    return BA.applyCreateLink(d, id, and ? and.id : effectId);
  }

  function add() {
    const s = current();
    if (grouping) return;
    const plan = s && !ended ? addPlan(s) : null;
    if (!plan) { notify("Nothing to add here: + adds a card on a reading's 'all the reasons?', 'enough?' or 'anything between?' question"); return; }
    openLine({ kind: "add", plan }, "", `New ${plan.hint}: its text, Enter adds it${plan.linkExisting ? "; ↓ picks a matching card instead" : ""}`);
  }

  function saveAdd(text) {
    const { plan } = mode;
    const pick = matchAt >= 0 ? matches[matchAt] : null;
    const had = new Set(state().nodes.map(n => n.id));
    const made = commit(d => pick ? plan.linkExisting(d, pick.id) : plan.run(d, { text }));
    if (!made || made.ok === false) { notify(`Could not ${pick ? "link" : "add"} it: ${(made && made.reason) || "the reading changed"}`); return; }
    // The new arrow is read next, so the walk does not pass it by.
    const added = pick ? pick.id : (state().nodes.find(n => !had.has(n.id)) || {}).id;
    const at = steps.findIndex(x => (x.focus === added || x.effect === added) && !isRead(x));
    notify(`${pick ? "Linked" : "Added"} ${label(added)}${at >= 0 ? ": read its arrow now" : ""}`);
    offer = null;
    if (at >= 0) { index = at; focusStep(); return; }
    mode = null;
    render();
    box.focus();
  }

  function moveOut() {
    const s = current();
    if (!s || s.kind !== "nec" || !offer || offer.kind !== "nec") { notify("o moves an input out of an AND: answer n on a 'Take away …?' question first"); return; }
    const res = commit(d => BA.applyMoveOutOfGate(d, s.target.link));
    if (!res.ok) { notify(`Cannot move it out: ${res.reason}`); return; }
    notify(`${label(s.focus)} now causes ${label(s.effect)} on its own`);
    rereadEffect(s.effect);
  }

  function toSum() {
    const s = current();
    if (offer && offer.kind === "seen") {
      commit(d => { d.nodes.find(n => n.id === s.effect).predicted = false; });
      notify(`${label(s.effect)} is no longer marked predicted: it has been seen`);
      advance();
      return;
    }
    if (offer && offer.kind === "partner") { partner.decide(offer.item, true); advance(); return; }
    if (!s || s.kind !== "nec" || !offer || offer.kind !== "nec") { notify("Enter turns an AND into a SUM: answer n on a 'Take away …?' question first"); return; }
    commit(d => { const g = d.nodes.find(n => n.id === s.gate); g.gateKind = "SUM"; g.text = "SUM"; });
    notify(`The AND into ${label(s.effect)} is a SUM now: each cause adds`);
    rereadEffect(s.effect);
  }

  function editClaim() {
    const s = current();
    const link = s && s.target.link != null ? store.getLink(s.target.link) : null;
    if (!link) { notify("i edits a reading's sentence: this question is about a card, not an arrow"); return; }
    openLine({ kind: "claim", link: link.id }, (link.claim && link.claim.ifText) || s.claim || s.text, "The sentence: Enter saves it on the arrow");
  }

  function nextPrompt() {
    const s = current();
    if (!s || !(s.kind === "absence" || String(s.kind).startsWith("gap"))) { notify(", gives a thinking prompt on an 'all the reasons?' question"); return; }
    promptAt++;
    render();
    speech.say([{ text: PROMPTS[(promptAt - 1) % PROMPTS.length].replace("{E}", `"${store.getNode(s.effect).text || label(s.effect)}"`) }]);
  }

  /* ---- grouping an overloaded card, two causes at a time ---- */

  function startGrouping(s) {
    const target = s.gate;
    const causes = state().links.filter(l => l.target === target && !l.loop).map(l => ({ link: l.id, id: l.source }));
    grouping = { target, effect: s.effect, causes, groups: [[causes[0]]], at: 1, cmp: 0, naming: -1 };
    render();
  }

  function groupAnswer(same) {
    const g = grouping;
    const cause = g.causes[g.at];
    if (same) g.groups[g.cmp].push(cause);
    else if (g.cmp + 1 < g.groups.length) { g.cmp++; skipFullGroups(); render(); return; }
    else g.groups.push([cause]);
    g.at++; g.cmp = 0;
    skipFullGroups();
    if (g.at >= g.causes.length) nextGroupToName();
    render();
  }

  /* A cause is compared only with groups that have room; when none has, it
     starts a group of its own. */
  function skipFullGroups() {
    const g = grouping;
    while (g.at < g.causes.length) {
      while (g.cmp < g.groups.length && g.groups[g.cmp].length >= BA.MAX_INPUTS) g.cmp++;
      if (g.cmp < g.groups.length) return;
      g.groups.push([g.causes[g.at]]);
      g.at++; g.cmp = 0;
    }
  }

  function nextGroupToName() {
    const g = grouping;
    g.naming = g.groups.findIndex((m, i) => i > g.naming && m.length >= 2);
    if (g.naming < 0) {
      const left = state().links.filter(l => l.target === g.target).length;
      notify(left > BA.MAX_INPUTS ? `${label(g.effect)} still has ${left} inputs: y sorts the rest, s leaves it` : `${label(g.effect)} now has ${left} inputs`);
      grouping = null;
      rereadEffect(g.effect);
      return;
    }
    openLine({ kind: "name" }, "", `Name what ${g.groups[g.naming].map(c => label(c.id)).join(", ")} add up to: one state, Enter groups them`);
  }

  function saveGroup(text) {
    const g = grouping;
    const members = g.groups[g.naming];
    const res = BA.addProposal(store, {
      title: `Group ${members.length} causes of ${label(g.effect)}`,
      reason: "Sorted by mechanism in the walk",
      items: [{ op: "joinCauses", node: g.target, links: members.map(c => c.link), card: { text } }]
    }, { by: "you" });
    if (!res.ok) { notify(`Could not group them: ${res.error || res.reason}`); return; }
    const applied = BA.acceptAllProposal(store, res.proposal.id);
    if (!applied.ok) { notify(`Could not group them: ${applied.reason}`); return; }
    rebuild();
    requestRender();
    mode = null;
    nextGroupToName();
    render();
  }

  /* ---- the one-line input ---- */

  function openLine(next, value, placeholder) {
    mode = next;
    input.value = value;
    input.placeholder = placeholder;
    matches = []; matchAt = -1;
    render();
    input.focus();
    input.select();
  }

  function submitLine() {
    const text = input.value.trim();
    const m = mode;
    if (!m) return;
    if (!text && !(m.kind === "add" && matchAt >= 0)) { notify("Type a line first, or Esc to cancel"); return; }
    if (m.kind === "fail") saveFail(text);
    else if (m.kind === "add") saveAdd(text);
    else if (m.kind === "name") saveGroup(text);
    else if (m.kind === "doubt") {
      commit(d => BA.applyAddReservation(d, current().target, { category: m.category, text }));
      mode = null; render(); box.focus();
    } else if (m.kind === "claim") {
      commit(d => { const l = d.links.find(x => x.id === m.link); l.claim = Object.assign({ because: "" }, l.claim, { ifText: text }); });
      mode = null; render(); box.focus();
    }
  }

  /* Look before you add: existing cards whose words match what you type. */
  function refreshMatches() {
    if (!mode || mode.kind !== "add" || !mode.plan.linkExisting) return;
    const words = input.value.toLowerCase().split(/\W+/).filter(w => w.length > 3);
    matches = !words.length ? [] : state().nodes
      .filter(n => n.type !== "gate" && n.id !== current().effect)
      .map(n => ({ id: n.id, score: words.filter(w => `${n.header || ""} ${n.text}`.toLowerCase().includes(w)).length }))
      .filter(x => x.score >= Math.min(2, words.length)).sort((a, b) => b.score - a.score).slice(0, 3);
    matchAt = Math.min(matchAt, matches.length - 1);
    renderLine();
  }

  /* ---- drawing ---- */

  function cardEl(id, role) {
    const n = store.getNode(id);
    const div = document.createElement("div");
    div.className = `walk-card ${role}`;
    div.dataset.nodeId = id;
    if (!n) return div;
    if (n.type === "gate") {
      div.classList.add("gate");
      div.textContent = n.gateKind || "AND";
      return div;
    }
    // The card's own colours, inline as on the canvas (render-nodes.js).
    div.classList.add("card-surface");
    Object.assign(div.style, { background: n.fill || "#ffffff", color: "#1f2937" });
    const head = document.createElement("div");
    head.className = "walk-card-head";
    Object.assign(head.style, { background: n.headerFill || "#64748b", color: "#ffffff" });
    head.textContent = `${n.header || label(id)}${n.predicted ? " · predicted" : ""}`;
    const text = document.createElement("div");
    text.className = "walk-card-text";
    text.textContent = n.text || "";
    div.append(head, text);
    return div;
  }

  /* Rows top to bottom, each node centred in its column; arrows from the top
     middle of a node to the bottom middle of the one above. */
  function drawStage(layout, marks = new Map()) {
    stageEl.replaceChildren();
    const width = stageWidth();
    const rowH = [];
    const placed = new Map();
    let y = 6;
    for (let r = 0; r < layout.rows; r++) {
      const row = layout.cards.filter(c => c.row === r);
      const cols = row.length ? row[0].cols + (layout.slot && r === layout.rows - 1 ? 1 : 0) : 1;
      const isGate = row.length === 1 && store.getNode(row[0].id) && store.getNode(row[0].id).type === "gate";
      const h = isGate ? 34 : 74;
      for (const c of row) {
        const div = cardEl(c.id, c.role);
        const w = isGate ? 34 : Math.min(190, width / cols - 14);
        const x = width * (c.col + 0.5) / cols;
        Object.assign(div.style, { left: `${x - w / 2}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
        stageEl.append(div);
        // Beside the card, not in it: card colours invert in dark mode, the mark does not.
        if (marks.has(c.id)) {
          const mark = document.createElement("span");
          mark.className = `walk-mark ${marks.get(c.id)}`;
          mark.textContent = marks.get(c.id) === "held" ? "✓" : "?";
          mark.title = marks.get(c.id) === "held" ? "You said it holds" : "You doubted it";
          Object.assign(mark.style, { left: `${x + w / 2 - 17}px`, top: `${y + 1}px` });
          stageEl.append(mark);
        }
        placed.set(c.id, { x, top: y, bottom: y + h });
      }
      if (layout.slot && r === layout.rows - 1) {
        const slot = document.createElement("div");
        slot.className = "walk-card slot";
        slot.textContent = "+ another?";
        const w = Math.min(190, width / cols - 14), x = width * (cols - 0.5) / cols;
        Object.assign(slot.style, { left: `${x - w / 2}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
        stageEl.append(slot);
      }
      rowH.push(h);
      y += h + 26;
    }
    if (layout.more) {
      const more = document.createElement("div");
      more.className = "walk-more";
      more.textContent = `+${layout.more} more`;
      more.style.top = `${y - 24}px`;
      stageEl.append(more);
    }
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "walk-arrows");
    svg.setAttribute("width", width);
    svg.setAttribute("height", y - 20);
    svg.innerHTML = `<defs><marker id="walk-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z"/></marker></defs>`;
    for (const a of layout.arrows) {
      const from = placed.get(a.from), to = placed.get(a.to);
      if (!from || !to) continue;
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", from.x); line.setAttribute("y1", from.top);
      line.setAttribute("x2", to.x); line.setAttribute("y2", to.bottom + 2);
      line.setAttribute("marker-end", "url(#walk-arrow)");
      line.setAttribute("class", `${a.faded ? "faded" : ""} ${a.dashed ? "dashed" : ""}`);
      svg.append(line);
    }
    stageEl.prepend(svg);
    stageEl.style.height = `${y - (layout.more ? 6 : 20)}px`;
    drawnWidth = width;
  }

  function drawGrouping() {
    const g = grouping;
    if (g.naming >= 0) {
      // The effect, its gate if any, and the group's members under it.
      const viaGate = g.target !== g.effect;
      const row = viaGate ? 2 : 1;
      drawStage({ rows: row + 1, slot: false, more: 0,
        cards: [{ id: g.effect, row: 0, role: "effect", col: 0, cols: 1 },
          ...(viaGate ? [{ id: g.target, row: 1, role: "gate", col: 0, cols: 1 }] : []),
          ...g.groups[g.naming].map((c, i, all) => ({ id: c.id, row, role: "input", col: i, cols: all.length }))],
        arrows: [...(viaGate ? [{ from: g.target, to: g.effect }] : []), ...g.groups[g.naming].map(c => ({ from: c.id, to: g.target }))] });
      return;
    }
    const a = g.groups[g.cmp][0], b = g.causes[g.at];
    drawStage({ rows: 1, slot: false, more: 0, arrows: [],
      cards: [{ id: a.id, row: 0, role: "input", col: 0, cols: 2 }, { id: b.id, row: 0, role: "focus", col: 1, cols: 2 }] });
  }

  const STATUS = { unread: "", written: "written answer", held: "✓ held", failed: "? doubted", stale: "↻ changed since you judged it" };

  let drawnAt = -1;
  let drawnWidth = 0;
  // The box's content width (the empty stage is hidden, so it cannot be measured).
  const stageWidth = () => Math.max(240, box.clientWidth - 24);
  function render() {
    if (!open) return;
    if (builtAt !== store.revision) rebuild();
    drawnAt = store.revision;
    const s = current();
    const cov = BA.coverage(state(), steps);
    ui.walkCoverage = cov.links;
    const t = session ? tally() : { held: 0, doubted: 0 };
    const shown = t.held || t.doubted ? ` · ✓ ${t.held} · ? ${t.doubted}` : "";
    el("walk-count").textContent = (ended ? `${cov.read} / ${steps.length} read` : `${index + 1} / ${steps.length}`) + shown;
    const kindEl = el("walk-kind");
    const stateEl = el("walk-state");
    const sentence = el("walk-sentence");
    const questionEl = el("walk-question");
    const written = el("walk-written");
    const extra = el("walk-extra");
    extra.textContent = ""; written.textContent = ""; written.hidden = true;
    if (ended || !s) {
      kindEl.textContent = opts.gaps ? "Gaps" : "Walk";
      stateEl.textContent = "";
      sentence.textContent = summary();
      const left = cov.counts.unread + cov.counts.written + cov.counts.stale;
      questionEl.textContent = left ? `${left} reading${left === 1 ? " is" : "s are"} still unread or changed: k goes back, t walks them again.${cov.counts.failed ? " F lists the doubts." : ""}`
        : cov.counts.failed ? "Every reading in scope is read. F lists the doubts, Esc closes." : "Every reading in scope is read. Esc closes.";
      stageEl.replaceChildren(); stageEl.style.height = "0px";
      renderKeys();
      renderLine();
      reserve();
      return;
    }
    const st = BA.stepState(state(), s);
    kindEl.textContent = KIND_NAMES[grouping ? "overload" : s.kind] || s.kind;
    stateEl.textContent = STATUS[st.status] || "";
    stateEl.className = `walk-state ${st.status}`;
    if (grouping) {
      const g = grouping;
      sentence.textContent = `${label(g.effect)} has ${g.causes.length} causes. Sorting them by mechanism, two at a time.`;
      questionEl.textContent = g.naming >= 0 ? "What do these add up to?"
        : `Same mechanism? Does ${label(g.causes[g.at].id)} act the same way as ${label(g.groups[g.cmp][0].id)}${g.groups[g.cmp].length > 1 ? ` (group of ${g.groups[g.cmp].length})` : ""}?`;
      extra.textContent = `Groups so far: ${g.groups.map(m => m.map(c => label(c.id)).join("+")).join(" · ")}`;
      drawGrouping();
    } else {
      sentence.textContent = s.text;
      questionEl.textContent = st.next != null ? BA.question(state(), s, st.next) : (st.status === "failed" ? "Doubted. j goes on." : "Held. j goes on.");
      if (st.written) { written.textContent = st.written; written.hidden = false; }
      if (s.kind === "absence" || String(s.kind).startsWith("gap")) {
        if (promptAt > 0) extra.textContent = PROMPTS[(promptAt - 1) % PROMPTS.length].replace("{E}", label(s.effect));
      }
      if (offer && offer.kind === "partner") extra.textContent = `Partner: ${offer.item.text}`;
      if (offer && offer.kind === "seen") extra.textContent = `${label(s.effect)} has been seen and has evidence. The prediction came true.`;
      // The inputs of this effect already judged carry their verdict.
      const marks = new Map();
      for (const x of steps) {
        if (x.effect !== s.effect || x.focus == null) continue;
        const v = BA.stepState(state(), x).status;
        if (v === "failed" || (v === "held" && !marks.has(x.focus))) marks.set(x.focus, v);
      }
      drawStage(BA.stageOf(state(), s), marks);
    }
    renderKeys();
    renderLine();
    reserve();
  }

  // The canvas centres above the box (viewport.js reads --bottom-reserve).
  function reserve() {
    document.documentElement.style.setProperty("--bottom-reserve", `${box.offsetHeight + 64}px`);
  }

  function renderLine() {
    const line = el("walk-line");
    line.hidden = !mode;
    const list = el("walk-matches");
    list.replaceChildren(...matches.map((m, i) => {
      const row = document.createElement("div");
      row.className = `walk-match${i === matchAt ? " active" : ""}`;
      row.textContent = `${label(m.id)}: ${store.getNode(m.id).text}`;
      return row;
    }));
    list.hidden = !matches.length;
  }

  /* The keys that act now, from the walk's commands. */
  function renderKeys() {
    const s = current();
    const cmds = getCommands().byId;
    let ids;
    if (mode) ids = [];
    else if (ended) ids = ["walkPrev", "findReservations", "escape"];
    else if (grouping) ids = grouping.naming >= 0 ? [] : ["walkHold", "walkFail", "walkSkip", "escape"];
    else if (offer && offer.kind === "nec") ids = ["walkMoveOut", "walkToSum", "walkNext", "escape"];
    else if (offer && offer.kind === "add") ids = ["walkAdd", "walkNext", "escape"];
    else if (offer && (offer.kind === "partner" || offer.kind === "seen")) ids = ["walkToSum", "walkNext", "escape"];
    else if (s.kind === "overload") ids = ["walkHold", "walkSkip", "walkNext", "escape"];
    else {
      ids = ["walkHold", "walkFail", "walkSkip", "walkNext"];
      if (addPlan(s)) ids.push("walkAdd");
      if (s.kind === "absence" || String(s.kind).startsWith("gap")) ids.push("walkPrompt");
      ids.push("escape");
    }
    el("walk-keys").replaceChildren(...ids.map(id => {
      const cmd = cmds.get(id);
      const item = document.createElement("span");
      const kbd = document.createElement("kbd");
      kbd.textContent = cmd.kbd;
      let hint = cmd.hint;
      if (id === "walkHold") hint = grouping ? "same" : s.kind === "overload" ? "sort them in pairs" : BA.stepState(state(), s).written ? "agree" : "holds";
      if (id === "walkFail") hint = grouping ? "different" : "doubt";
      if (id === "walkSkip" && (grouping || s.kind === "overload")) hint = "leave as is";
      if (id === "walkAdd") hint = `add ${(addPlan(s) || {}).hint || "card"}`;
      if (id === "walkToSum" && offer && offer.kind === "partner") hint = "keep partner's doubt";
      if (id === "walkToSum" && offer && offer.kind === "seen") hint = "clear the predicted flag";
      if (id === "walkNext" && offer && offer.kind === "partner") hint = "drop it, go on";
      if (id === "escape") hint = "leave";
      item.append(kbd, ` ${hint}`);
      return item;
    }));
  }

  const KIND_NAMES = {
    card: "Card", predicted: "Prediction", overload: "Too many causes", cause: "Cause", same: "Same situations?",
    group: "All of these", sumGroup: "Each adds", nec: "Necessity", add: "Adds to", loop: "Loop", absence: "Anything missing?",
    gapEntry: "Entry point", gapEffects: "One effect only", gapSoWhat: "So what?", gapCycle: "Unmarked loop",
    gapSeen: "Prediction unchecked", gapRoot: "UDE with no root"
  };

  /* ---- keys ---- */

  const ACTIONS = {
    walkHold: () => (grouping && grouping.naming < 0 ? groupAnswer(true) : hold()),
    walkFail: () => (grouping && grouping.naming < 0 ? groupAnswer(false) : fail()),
    walkSkip: () => { if (grouping) { grouping = null; skip(); } else skip(); },
    walkNext: () => { if (offer && offer.kind === "partner") partner.decide(offer.item, false); go(1); },
    walkPrev: () => go(-1),
    walkAdd: add,
    walkMoveOut: moveOut,
    walkToSum: toSum,
    walkPrompt: nextPrompt,
    walkClaim: editClaim,
    walkDoubt: raise,
    walkSay: () => { if (current()) speech.say(phrases(current()), { force: true }); },
    walkMute: () => { notify(speech.toggle() ? "Speech on for this walk" : "Speech off"); }
  };

  function run(id, arg) {
    if (!open || !ACTIONS[id]) return false;
    speech.stop();
    return ACTIONS[id](arg);
  }

  /* ---- speech ---- */

  /* A reading as short parts, each lighting its card: "If" · cause · "and" ·
     cause · "then" · effect, then the question. Ids are shown, not spoken. */
  function phrases(s) {
    const d = state();
    const text = (id) => { const n = store.getNode(id); return n && n.type !== "gate" ? (n.text || label(id)) : ""; };
    const spoken = (q) => q.replace(/\b[A-Z]{1,2}\d+\b/g, (m) => {
      const n = d.nodes.find(x => x.header === m || label(x.id) === m);
      return n ? `"${String(n.text || m).split(/\s+/).slice(0, 6).join(" ")}"` : m;
    });
    const parts = [];
    const causes = s.kind === "group" || s.kind === "sumGroup" ? s.shown : s.focus != null ? [s.focus] : [];
    if (causes.length && s.kind !== "nec") {
      parts.push({ text: "If" });
      causes.forEach((id, i) => { if (i) parts.push({ text: s.kind === "sumGroup" ? "plus" : "and" }); parts.push({ text: text(id), id }); });
      parts.push({ text: "then" }, { text: text(s.effect), id: s.effect });
    } else {
      parts.push({ text: text(s.effect), id: s.effect });
    }
    const st = BA.stepState(d, s);
    if (!opts.tour && st.next != null) parts.push({ text: spoken(BA.question(d, s, st.next)) });
    return parts;
  }

  function highlight(id) {
    for (const c of stageEl.querySelectorAll(".walk-card")) c.classList.toggle("speaking", id != null && Number(c.dataset.nodeId) === id);
  }

  /* Spoken answers (:voice listen). Silence never answers: nothing happens
     until a word is heard. */
  function heard(word) {
    if (!open) return;
    if (mode && (mode.kind === "fail" || mode.kind === "doubt" || mode.kind === "add")) {
      if (/^(done|save)$/.test(word)) { submitLine(); return; }
      input.value = `${input.value} ${word}`.trim();
      return;
    }
    const map = { yes: "walkHold", holds: "walkHold", agree: "walkHold", no: "walkFail", skip: "walkSkip",
      next: "walkNext", back: "walkPrev", again: "walkSay", repeat: "walkSay" };
    if (word === "stop" || word === "leave") { close(); return; }
    if (map[word]) run(map[word]);
  }

  function voice(arg) {
    const words = String(arg || "").trim().split(/\s+/).filter(Boolean);
    if (words[0] === "listen") { listener.toggle(); return; }
    if (words[0] === "rate" && Number(words[1]) > 0) { speech.setRate(Number(words[1])); notify(`Speech rate ${Number(words[1])}`); return; }
    if (Number.isInteger(Number(words[0])) && words.length) { notify(speech.pick(Number(words[0]))); return; }
    notify(speech.list());
  }

  function bind() {
    input.addEventListener("input", refreshMatches);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault(); event.stopPropagation();
        // Esc while naming a group ends the sorting; the groups made so far stay.
        if (mode && mode.kind === "name" && grouping) { const g = grouping; grouping = null; mode = null; rereadEffect(g.effect); return; }
        mode = null; render(); box.focus(); return;
      }
      if (event.key === "Enter") { event.preventDefault(); event.stopPropagation(); submitLine(); return; }
      if ((event.key === "ArrowDown" || event.key === "ArrowUp") && matches.length) {
        event.preventDefault();
        matchAt = Math.max(-1, Math.min(matches.length - 1, matchAt + (event.key === "ArrowDown" ? 1 : -1)));
        renderLine();
      }
    });
    // Capture: while the walk is open its keys win over the canvas keys they
    // share (y, n, s, j, k, o, i, Enter), wherever focus is outside a field.
    document.addEventListener("keydown", (event) => {
      if (!open || isBlocked()) return;
      const t = event.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); return; }
      const list = getCommands().list.filter(c => c.layer === "walk");
      const match = BA.findCommandBinding({ list, layer: "walk" }, event);
      if (!match) return;
      const result = run(match.command.id, match.binding.arg);
      if (result !== false) { event.preventDefault(); event.stopPropagation(); }
    }, true);
    el("walk-close").addEventListener("click", close);
    window.addEventListener("resize", () => { if (open) render(); });
  }

  bind();
  /* t on the end screen: back to the first reading still unread, same options. */
  function again() {
    const first = firstOpen();
    if (first < 0) { close(); return; }
    index = first; ended = false;
    offer = null; grouping = null; promptAt = 0;
    focusStep();
  }

  return { start, close, again, atEnd: () => open && ended, isOpen: () => open, run, render, refresh: () => { if (open && drawnAt !== store.revision) render(); }, current, voice, steps: () => steps };
}

/* Speech out through speechSynthesis, which the major browsers ship. A reading is a
   queue of short utterances; every key cancels it at once. Voice and rate are
   kept in this browser. */
const VOICE_KEY = "boxes-and-arrows:voice";
function createSpeech({ onPart, onDone }) {
  const synth = window.speechSynthesis;
  let on = false;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(VOICE_KEY) || "{}") || {}; } catch (e) { saved = {}; }
  const persist = () => { try { localStorage.setItem(VOICE_KEY, JSON.stringify(saved)); } catch (e) { /* ignore */ } };
  const voices = () => (synth ? synth.getVoices() : []);
  function say(parts, { force = false } = {}) {
    if (!synth || (!on && !force)) return;
    synth.cancel();
    const voice = voices().find(v => v.name === saved.voice) || null;
    parts.forEach((p, i) => {
      if (!p.text) return;
      const u = new SpeechSynthesisUtterance(p.text);
      if (voice) u.voice = voice;
      u.rate = saved.rate || 1;
      u.onstart = () => { if (p.id != null) onPart(p.id); };
      if (i === parts.length - 1) u.onend = () => { onPart(null); onDone(); };
      synth.speak(u);
    });
  }
  return {
    say,
    stop: () => { if (synth && (synth.speaking || synth.pending)) { synth.cancel(); onPart(null); } },
    setOn: (v) => { on = !!v && !!synth; },
    toggle: () => { on = !on && !!synth; if (!on && synth) synth.cancel(); return on; },
    setRate: (r) => { saved.rate = Math.max(0.5, Math.min(2, r)); persist(); },
    pick: (n) => {
      const v = voices()[n - 1];
      if (!v) return `No voice ${n}: :voice lists them`;
      saved.voice = v.name; persist();
      return `Voice: ${v.name}${v.localService ? "" : " (network voice: the text goes to its provider)"}`;
    },
    list: () => {
      if (!synth) return "This browser has no speech output";
      const all = voices();
      if (!all.length) return "No voices loaded yet: try :voice again in a moment";
      return `Voices (:voice N picks, :voice rate 1.2): ${all.slice(0, 12).map((v, i) => `${i + 1} ${v.name}${v.localService ? "" : " (network)"}`).join(", ")}`;
    }
  };
}

/* Spoken answers through SpeechRecognition. Off until :voice listen, because
   Chrome sends the audio to Google and Firefox lacks it. */
function createListener({ onWord, notify }) {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  function toggle() {
    if (!Rec) { notify("This browser has no speech recognition: Chrome and Safari have it, Firefox does not"); return; }
    if (rec) { rec.onend = null; rec.stop(); rec = null; notify("Listening off"); return; }
    rec = new Rec();
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const r = event.results[event.results.length - 1];
      for (const w of r[0].transcript.toLowerCase().split(/\s+/).filter(Boolean)) onWord(w);
    };
    rec.onend = () => { if (rec) rec.start(); };
    rec.start();
    notify("Listening: say yes, no, skip, next, back, again; after no, dictate and say done. Chrome sends the audio to Google. :voice listen stops");
  }
  return { toggle };
}

Object.assign(BA, { createWalk, WALK_PROMPTS: PROMPTS });
})(window.BA = window.BA || {});
