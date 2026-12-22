(function (BA) {
/* Readings: the steps of the reading walk, derived from the graph and never
   stored. A reading is one effect and the causes that combine into it, read as
   one sentence and judged with one key. Steps come out causes before effects,
   depth first, so the next reading usually shares a card with the last one.
   Verdicts are checks (model.js); a step's state is read from them. No DOM. */

const { nodeLabel, checkStamp, MAX_INPUTS } = BA;

/* Which questions a step asks, per pass. The quick pass asks one question per
   reading plus necessity and "is that all?"; the full pass asks the CLR levels
   in handbook order and stops at the first that fails. */
const TESTS = {
  card: { quick: [], full: [1, 2] },
  predicted: { quick: [2], full: [1, 2] },
  overload: { quick: ["gap"], full: ["gap"] },
  cause: { quick: [3], full: [3, 5, 6, 7, 8] },
  same: { quick: [], full: [5] },
  group: { quick: [3], full: [3, 5, 6, 7, 8] },
  sumGroup: { quick: [5], full: [5, 7] },
  nec: { quick: ["nec"], full: ["nec"] },
  add: { quick: [3], full: [3, 6, 8] },
  loop: { quick: [3], full: [3, "start", "break"] },
  absence: { quick: [4], full: [4, 5, 7] }
};

function lower(text) {
  const t = String(text || "").trim().replace(/[.。]+$/, "");
  return t ? t[0].toLowerCase() + t.slice(1) : "";
}

function ctx(state) {
  const byId = new Map(state.nodes.map(n => [n.id, n]));
  const into = new Map();
  const out = new Map();
  for (const l of state.links) {
    if (!into.has(l.target)) into.set(l.target, []);
    into.get(l.target).push(l);
    if (!out.has(l.source)) out.set(l.source, []);
    out.get(l.source).push(l);
  }
  return { state, byId, into: (id) => into.get(id) || [], out: (id) => out.get(id) || [] };
}

function label(c, id) { return nodeLabel(c.byId.get(id), id); }

/* How a node reads inside a sentence: a card by its text, a gate by its inputs. */
function phrase(c, id) {
  const n = c.byId.get(id);
  if (!n) return `#${id}`;
  if (n.type !== "gate") return lower(n.text) || label(c, id);
  const word = { AND: " and ", SUM: " plus ", OR: " or " }[n.gateKind] || " and ";
  return `(${c.into(id).filter(l => !l.loop).map(l => phrase(c, l.source)).join(word)})`;
}

function claimSentence(link) {
  if (!link || !link.claim || !(link.claim.ifText || "").trim()) return null;
  const because = (link.claim.because || "").trim();
  return because ? `${link.claim.ifText.trim()} Because ${lower(because)}.` : link.claim.ifText.trim();
}

/* The joint sentence of an AND: the gate → effect claim, else the claim of an
   input link that names another input (the CRT repeats the joint sentence on
   each cause link and names the partners in parentheses), else composed. */
function groupSentence(c, gate, effectLink, inputs) {
  const own = claimSentence(effectLink);
  if (own) return own;
  const headers = inputs.map(l => label(c, l.source));
  for (const l of inputs) {
    const s = claimSentence(l);
    if (s && headers.some(h => h !== label(c, l.source) && s.includes(`(${h})`))) return s;
  }
  const word = gate.gateKind === "SUM" ? " plus " : ", and ";
  return `If ${inputs.map(l => phrase(c, l.source)).join(word)}, then ${phrase(c, effectLink.target)}.`;
}

function step(kind, fields) {
  return Object.assign({ kind, effect: null, gate: null, focus: null, shown: [], faded: [], others: 0, target: null, related: [], text: "" }, fields);
}

/* The card a gate finally feeds, for a reading whose arrow ends at a gate. */
function cardAfter(c, id) {
  const seen = new Set();
  while (c.byId.get(id) && c.byId.get(id).type === "gate" && !seen.has(id)) {
    seen.add(id);
    const out = c.out(id)[0];
    if (!out) break;
    id = out.target;
  }
  return id;
}

/* Steps for every reading into card E: groups through gates, single causes and
   OR members, then the absence questions. */
function readingsInto(c, E, inScope, emit) {
  const incoming = c.into(E.id).filter(l => !l.loop && inScope(l.source));
  if (!incoming.length) return;
  const alternatives = incoming.map(l => l.source);
  for (const l of incoming) {
    const src = c.byId.get(l.source);
    if (src && src.type === "gate") readingsThroughGate(c, src, l, E, alternatives.filter(id => id !== src.id), inScope, emit);
  }
  const direct = incoming.filter(l => { const s = c.byId.get(l.source); return s && s.type !== "gate"; });
  for (const l of direct) emit(causeStep(c, l, E, alternatives.filter(id => id !== l.source)));
  if (alternatives.length >= 2) {
    emit(step("same", { effect: E.id, target: { node: E.id }, shown: alternatives.slice(0, 2), others: Math.max(0, alternatives.length - 2),
      text: `${alternatives.map(id => label(c, id)).join(", ")} each lead to ${label(c, E.id)} on their own.` }));
  }
  const related = incoming.flatMap(l => (c.byId.get(l.source) || {}).type === "gate" ? c.into(l.source).map(x => x.id) : [l.id]);
  emit(step("absence", { effect: E.id, target: { node: E.id }, related, shown: alternatives.slice(0, MAX_INPUTS),
    others: Math.max(0, alternatives.length - MAX_INPUTS), text: `${label(c, E.id)}: ${E.text || ""}` }));
}

function causeStep(c, link, E, others) {
  const without = others.length ? `, even without ${others.map(id => label(c, id)).join(" and ")}` : "";
  return step("cause", {
    effect: E.id, focus: link.source, shown: [link.source], others: others.length, target: { link: link.id },
    text: claimSentence(link) || `If ${phrase(c, link.source)}, then ${phrase(c, E.id)}${without}.`
  });
}

function readingsThroughGate(c, gate, effectLink, E, others, inScope, emit) {
  const inputs = c.into(gate.id).filter(l => !l.loop && inScope(l.source));
  if (!inputs.length) return;
  const ids = inputs.map(l => l.source);
  // Only an AND is judged as one group, so only an AND overloads the reader; SUM and
  // OR inputs are read one at a time, a page of MAX_INPUTS on the stage.
  if (gate.gateKind === "AND" && c.into(gate.id).length > MAX_INPUTS) {
    emit(step("overload", { effect: E.id, gate: gate.id, target: { node: gate.id },
      text: `The ${gate.gateKind} into ${label(c, E.id)} joins ${c.into(gate.id).length} causes; a reading holds at most ${MAX_INPUTS}.` }));
  }
  for (const l of inputs) {
    const inner = c.byId.get(l.source);
    if (inner && inner.type === "gate") readingsThroughGate(c, inner, l, E, [], inScope, emit);
  }
  const base = { effect: E.id, gate: gate.id, shown: ids, related: inputs.map(l => l.id) };
  if (gate.gateKind === "OR") {
    for (const l of inputs) {
      emit(step("cause", Object.assign({}, base, { focus: l.source, target: { link: l.id },
        text: claimSentence(l) || `If ${phrase(c, l.source)}, then ${phrase(c, E.id)}, even without ${ids.filter(id => id !== l.source).map(id => label(c, id)).join(" and ")}.` })));
    }
    return;
  }
  if (gate.gateKind === "SUM") {
    for (const l of inputs) {
      emit(step("add", Object.assign({}, base, { focus: l.source, target: { link: l.id },
        text: claimSentence(l) || `${phrase(c, l.source)[0].toUpperCase()}${phrase(c, l.source).slice(1)} adds to ${phrase(c, E.id)}.` })));
    }
    emit(step("sumGroup", Object.assign({}, base, { target: { link: effectLink.id }, others: others.length,
      text: `Each of ${ids.map(id => label(c, id)).join(", ")} adds to ${label(c, E.id)}; it stops only when all are gone.` })));
    return;
  }
  emit(step("group", Object.assign({}, base, { target: { link: effectLink.id }, others: others.length,
    text: groupSentence(c, gate, effectLink, inputs) })));
  const joint = groupSentence(c, gate, effectLink, inputs);
  for (const l of inputs) {
    emit(step("nec", Object.assign({}, base, { focus: l.source, faded: [l.source], target: { link: l.id }, related: [l.id], claim: joint,
      text: `${label(c, l.source)}: ${(c.byId.get(l.source) || {}).text || ""}` })));
  }
}

/* The walk: steps for the cards in scope, causes before effects. Loop links are
   left out of the order and read once both their ends have been read. */
function walkSteps(state, scopeIds, { pass = "quick", order = "causes" } = {}) {
  const c = ctx(state);
  const scope = scopeIds ? new Set(scopeIds) : new Set(state.nodes.map(n => n.id));
  const inScope = (id) => scope.has(id);
  const steps = [];
  const done = new Set();
  const loops = state.links.filter(l => l.loop && inScope(l.source) && inScope(l.target));
  const emit = (s) => {
    const tests = TESTS[s.kind][pass];
    if (!tests.length) return;
    s.tests = tests;
    s.key = `${s.kind}:${s.target.link != null ? `l${s.target.link}` : `n${s.target.node}`}`;
    steps.push(s);
  };
  const flushLoops = () => {
    for (let i = loops.length - 1; i >= 0; i--) {
      const l = loops[i];
      const effect = cardAfter(c, l.target);
      if (!done.has(l.source) || !done.has(effect)) continue;
      loops.splice(i, 1);
      emit(step("loop", { effect, focus: l.source, shown: [l.source], target: { link: l.id },
        text: `…and ${phrase(c, l.source)} in turn makes ${phrase(c, effect)} worse.` }));
    }
  };
  const visiting = new Set();
  const visit = (id) => {
    if (done.has(id) || visiting.has(id)) return;
    visiting.add(id);
    const n = c.byId.get(id);
    for (const l of c.into(id)) if (!l.loop && inScope(l.source)) visit(l.source);
    visiting.delete(id);
    done.add(id);
    if (n.type !== "gate") {
      emit(step(n.predicted ? "predicted" : "card", { effect: id, target: { node: id }, text: `${label(c, id)}: ${n.text || ""}` }));
      readingsInto(c, n, inScope, emit);
    }
    flushLoops();
  };
  const sinks = state.nodes.filter(n => inScope(n.id) && !c.out(n.id).some(l => !l.loop && inScope(l.target)))
    .sort((a, b) => (a.y - b.y) || (a.x - b.x));
  for (const n of sinks) visit(n.id);
  for (const n of state.nodes) if (inScope(n.id)) visit(n.id);
  flushLoops();
  if (order === "impact") {
    const reach = udeReach(state, c);
    const weight = (s) => reach.get(s.effect) || 0;
    steps.forEach((s, i) => { s.index = i; });
    steps.sort((a, b) => (weight(b) - weight(a)) || (a.index - b.index));
  }
  return steps;
}

/* The gap pass (:gaps): the tree's structural gaps in scope, as steps with the
   walk's keys. A gap asks the same test on the same card as the walk's own
   question (4 another cause, 7 another effect, 2 seen), so a question answered
   in the walk is not asked again. Cheap and important first: entry points typed
   as effects, then UDEs no entry point reaches, then the rest. */
function gapSteps(state, scopeIds) {
  const c = ctx(state);
  const scope = scopeIds ? new Set(scopeIds) : new Set(state.nodes.map(n => n.id));
  const cards = state.nodes.filter(n => n.type !== "gate" && scope.has(n.id));
  const causesOf = (id) => c.into(id).filter(l => !l.loop);
  const effectsOf = (id) => c.out(id).filter(l => !l.loop);
  const isEffectKind = (n) => n.kind === "effect" || n.kind === "ude";
  const buckets = [[], [], [], []];
  const add = (b, kind, n, fields = {}) => {
    const tests = { gapEntry: [4], gapRoot: [4], gapEffects: [7], gapSoWhat: ["sowhat"], gapCycle: ["cycle"], gapSeen: [2] }[kind] || fields.tests;
    const s = step(kind, Object.assign({ effect: n.id, target: { node: n.id }, text: `${label(c, n.id)}: ${n.text || ""}`, tests }, fields));
    s.key = `${kind}:n${n.id}${fields.keySuffix || ""}`;
    buckets[b].push(s);
  };
  const entries = new Set(cards.filter(n => !causesOf(n.id).length).map(n => n.id));
  for (const n of cards) {
    if (entries.has(n.id) && effectsOf(n.id).length) add(isEffectKind(n) ? 0 : 2, "gapEntry", n);
    if (n.kind === "ude" && !n.predicted && !entries.has(n.id)) {
      const anc = BA.ancestors(state, n.id);
      if (![...anc].some(id => entries.has(id))) add(1, "gapRoot", n);
    }
    const outs = effectsOf(n.id).length;
    if (n.kind !== "ude" && outs === 1) add(3, "gapEffects", n);
    if (n.kind !== "ude" && !outs && causesOf(n.id).length) add(2, "gapSoWhat", n);
    if (n.predicted && !(n.references || []).length) add(2, "gapSeen", n);
  }
  // Cycles with no closing link marked: strongly connected sets over non-loop links.
  for (const comp of cycles(state, scope)) {
    const first = c.byId.get(comp[0]);
    add(2, "gapCycle", first, { shown: comp.slice(0, MAX_INPUTS), others: Math.max(0, comp.length - MAX_INPUTS),
      text: `${comp.map(id => label(c, id)).join(" → ")} form a loop with no closing arrow marked.` });
  }
  // Two cards with no arrow between them that share most of their words.
  const words = new Map(cards.map(n => [n.id, new Set(String(n.text || "").toLowerCase().split(/\W+/).filter(w => w.length > 4))]));
  const linked = new Set(state.links.map(l => `${Math.min(l.source, l.target)}-${Math.max(l.source, l.target)}`));
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      const a = words.get(cards[i].id), b = words.get(cards[j].id);
      if (a.size < 3 || b.size < 3) continue;
      const shared = [...a].filter(w => b.has(w)).length;
      if (shared / Math.min(a.size, b.size) < 0.6) continue;
      const lo = Math.min(cards[i].id, cards[j].id), hi = Math.max(cards[i].id, cards[j].id);
      if (linked.has(`${lo}-${hi}`)) continue;
      add(3, "gapPair", cards[i], { shown: [cards[i].id, cards[j].id], tests: [`pair:${cards[j].id}`], keySuffix: `-${cards[j].id}`,
        text: `${label(c, cards[i].id)} and ${label(c, cards[j].id)} share most of their words but no arrow.` });
    }
  }
  return buckets.flat();
}

/* Strongly connected sets of two or more cards over links not marked as loops. */
function cycles(state, scope) {
  const c = ctx(state);
  let index = 0;
  const idx = new Map(), low = new Map(), stack = [], on = new Set(), out = [];
  const visit = (v) => {
    idx.set(v, index); low.set(v, index); index++;
    stack.push(v); on.add(v);
    for (const l of c.out(v)) {
      if (l.loop || !scope.has(l.target)) continue;
      if (!idx.has(l.target)) { visit(l.target); low.set(v, Math.min(low.get(v), low.get(l.target))); }
      else if (on.has(l.target)) low.set(v, Math.min(low.get(v), idx.get(l.target)));
    }
    if (low.get(v) === idx.get(v)) {
      const comp = [];
      let w;
      do { w = stack.pop(); on.delete(w); comp.push(w); } while (w !== v);
      const cardsIn = comp.filter(id => (c.byId.get(id) || {}).type !== "gate");
      if (cardsIn.length >= 2) out.push(cardsIn);
    }
  };
  for (const id of scope) if (c.byId.has(id) && !idx.has(id)) visit(id);
  return out;
}

/* How many UDEs each node reaches downstream, for the impact order. */
function udeReach(state, c) {
  const memo = new Map();
  const reach = (id, seen) => {
    if (memo.has(id)) return memo.get(id);
    if (seen.has(id)) return new Set();
    seen.add(id);
    const set = new Set();
    const n = c.byId.get(id);
    if (n && n.kind === "ude" && !n.predicted) set.add(id);
    for (const l of c.out(id)) if (!l.loop) for (const u of reach(l.target, seen)) set.add(u);
    memo.set(id, set);
    return set;
  };
  const out = new Map();
  for (const n of state.nodes) out.set(n.id, reach(n.id, new Set()).size);
  return out;
}

function sameTarget(a, b) {
  return a && b && (a.link != null ? a.link === b.link : a.node === b.node);
}

/* A step's verdicts: per test, the check that answers it and whether it still
   reads what it read. status is unread, written, held, failed or stale; next is
   the first test still to ask (none once one failed). */
function stepState(state, s) {
  const current = JSON.stringify(checkStamp(state, s.target));
  const per = s.tests.map(test => {
    const check = (state.checks || []).find(k => k.test === test && sameTarget(k.target, s.target)) || null;
    const fresh = !!check && JSON.stringify(check.stamp) === current;
    return { test, check, fresh };
  });
  const failed = per.find(p => p.check && p.fresh && p.check.result === "fails");
  const open = per.find(p => !(p.check && p.fresh && p.check.result === "holds"));
  let status;
  if (failed) status = "failed";
  else if (!open) status = "held";
  else if (per.some(p => p.check && !p.fresh && p.check.result !== "written")) status = "stale";
  else if (open.check && open.check.result === "written") status = "written";
  else status = "unread";
  if (status === "unread" && open && !open.check) {
    // The CRT writes its answers on the cause links: a group, necessity or
    // "is that all?" step shows the one written on its input links.
    const want = open.test === "nec" ? 5 : open.test;
    const found = (state.checks || []).find(k => k.result === "written" && k.test === want &&
      k.target.link != null && s.related.includes(k.target.link));
    if (found) return { status: "written", read: false, next: open.test, written: found.answer, checks: per };
  }
  return {
    status,
    read: status === "held" || status === "failed",
    next: failed ? null : (open ? open.test : null),
    written: open && open.check && open.check.result === "written" ? open.check.answer : null,
    checks: per
  };
}

/* Question wording per test and step. Every question is worded so that y means
   the logic holds. */
function question(state, s, test) {
  const c = ctx(state);
  const E = label(c, s.effect);
  const A = s.focus != null ? label(c, s.focus) : null;
  const inputs = s.shown.map(id => label(c, id)).join(", ");
  switch (test) {
    case 1: return `Is ${E} clear: one measurable state you could point at?`;
    case 2: return s.kind === "predicted" || s.kind === "gapSeen" ? `${E} is predicted. Has it been seen? Where?` : `Does ${E} exist in your situation?`;
    case "start": return `What started this loop? Is its start already in the tree?`;
    case "break": return `What would break this loop? Is that already in the tree as a card?`;
    case "sowhat": return `${E} ends the tree but is not a UDE. Does it matter as it stands?`;
    case "cycle": return `Is this a real feedback loop? Select the arrow that closes it and press L to mark it`;
    case "gap": return `Can these causes be grouped by mechanism, so ${E} has at most ${MAX_INPUTS} inputs?`;
    case 3:
      if (s.kind === "loop") return `Does ${A} feed back into ${E}?`;
      if (s.kind === "group") return `Do ${inputs} together cause ${E}?`;
      if (s.kind === "add") return `Does ${A} add to ${E}?`;
      return `Does ${A} cause ${E}?`;
    case 4:
      if (s.kind === "gapEntry") {
        const n = c.byId.get(s.effect);
        return n && (n.kind === "effect" || n.kind === "ude")
          ? `Nothing causes ${E}, yet it is typed as an effect. Is it a given after all, with no cause to add?`
          : `Is ${E} where it starts: a policy, condition or constraint you accept as given, with no cause to add?`;
      }
      if (s.kind === "gapRoot") return `No entry point reaches ${E}. Is nothing missing that starts it?`;
      return `Are these all the reasons for ${E}, or is there another important one?`;
    case 5:
      if (s.kind === "same") return `Do ${inputs}${s.others ? " and the others" : ""} produce ${E} in the same situations?`;
      if (s.kind === "absence") return `Are these enough to give ${E}, with nothing else needed?`;
      if (s.kind === "group" || s.kind === "sumGroup") return `Are ${inputs} enough together for ${E}?`;
      return `Is ${A} alone enough for ${E}?`;
    case 6: return `Is it ${s.kind === "group" ? "these" : A} that drives ${E}, and not ${E} that drives ${s.kind === "group" ? "them" : A}?`;
    case 7: if (s.kind === "gapEffects") return `${E} causes only one thing here. Is that all it causes?`;
      return s.kind === "absence" ? `If ${E} is real, does the tree already show every other effect we must also see?` : `If this holds, would you also see the other effects it predicts?`;
    case 8: return `Is ${E} a different fact from ${s.kind === "group" ? "its causes" : A}, not the same thing said again?`;
    case "nec": return `Take away ${A}. Is ${E} gone?`;
    default:
      if (String(test).startsWith("pair:")) return `Are ${label(c, s.shown[0])} and ${label(c, s.shown[1])} different facts, with no arrow between them?`;
      return "Does this read true?";
  }
}

/* The stage: one reading drawn the way the owner draws by hand, effect on top,
   its gate under it, the inputs in one row beneath. Positions are rows and
   columns of the stage, never canvas positions. An AND or SUM shows every input
   (at most MAX_INPUTS, then "+N"); a single cause on an OR shows the others faded;
   a necessity question fades the input under test. Every arrow ends at the one
   node above it, so none cross. */
function stageOf(state, s) {
  const c = ctx(state);
  const cards = [];
  const arrows = [];
  const put = (id, row, role, extra = {}) => { cards.push(Object.assign({ id, row, role }, extra)); return id; };
  const top = s.effect;
  put(top, 0, "effect");
  const row = (ids, into, rowNo, fadedIds = [], dashed = false) => {
    // The page of inputs that holds the one under question.
    const start = Math.max(0, Math.floor(ids.indexOf(s.focus) / MAX_INPUTS) * MAX_INPUTS);
    const shown = ids.slice(start, start + MAX_INPUTS);
    shown.forEach((id, i) => {
      const faded = fadedIds.includes(id);
      put(id, rowNo, faded ? "faded" : (id === s.focus ? "focus" : "input"), { col: i, cols: shown.length });
      arrows.push({ from: id, to: into, faded, dashed: dashed || faded });
    });
    return ids.length - shown.length;
  };
  let more = 0;
  if (s.gate != null) {
    put(s.gate, 1, "gate");
    arrows.push({ from: s.gate, to: s.effect });
    more = row(c.into(s.gate).filter(l => !l.loop).map(l => l.source), s.gate, 2, s.faded);
  } else if (s.kind === "cause") {
    const others = c.into(s.effect).filter(l => !l.loop && l.source !== s.focus).map(l => l.source);
    more = row([s.focus, ...others], s.effect, 1, others);
  } else if (s.kind === "loop") {
    row([s.focus], s.effect, 1, [], true);
  } else if (s.kind === "gapPair" || s.kind === "gapCycle") {
    s.shown.filter(id => id !== top).forEach((id, i, all) => put(id, 1, "input", { col: i, cols: all.length }));
  } else if (s.kind === "same" || s.kind === "absence") {
    const causes = c.into(s.effect).filter(l => !l.loop).map(l => l.source);
    const lone = causes.length === 1 && c.byId.get(causes[0]).type === "gate" ? causes[0] : null;
    // A lone AND is no answer to "anything missing?": show the causes behind it.
    if (lone != null) {
      put(lone, 1, "gate");
      arrows.push({ from: lone, to: s.effect });
      more = row(c.into(lone).filter(l => !l.loop).map(l => l.source), lone, 2);
    } else more = row(causes, s.effect, 1);
  }
  const lastRow = Math.max(...cards.map(x => x.row));
  for (const x of cards) if (x.cols == null) { x.col = 0; x.cols = 1; }
  return { cards, arrows, more, slot: s.kind === "absence", rows: lastRow + 1 };
}

/* Coverage of a set of steps: counts by status, and per arrow the worst status of
   the steps that read it (an AND's group step covers its input arrows too). */
const WORST = ["failed", "stale", "unread", "written", "held"];
function coverage(state, steps) {
  const counts = { held: 0, failed: 0, stale: 0, unread: 0, written: 0 };
  const links = new Map();
  const mark = (id, status) => {
    const was = links.get(id);
    if (!was || WORST.indexOf(status) < WORST.indexOf(was)) links.set(id, status);
  };
  for (const s of steps) {
    const status = stepState(state, s).status;
    counts[status]++;
    if (s.target.link != null) mark(s.target.link, status);
    if (s.kind === "group" || s.kind === "sumGroup") for (const id of s.related) mark(id, status);
  }
  return { counts, links, read: counts.held + counts.failed, total: steps.length };
}

/* The reservation category a failed test raises. */
function testCategory(test) {
  if (test === "nec") return 5;
  if (test === "gap" || test === "sowhat" || test === "break") return 0;
  if (test === "start") return 4;
  if (test === "cycle" || String(test).startsWith("pair:")) return 3;
  return Number(test) || 0;
}

Object.assign(BA, { walkSteps, stepState, gapSteps, question, testCategory, stageOf, coverage, READING_TESTS: TESTS });
})(window.BA = window.BA || {});
