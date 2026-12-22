(function (BA) {
/* Partner agent: the model loop, tool dispatch, budget, steering, runtime
   skill catalog and provider adapter. DOM stays outside through callbacks. */

const {
  CLR_LABELS, findNode, findLink, itemSummary,
  pendingCount, withdrawProposal, reviseProposal, addProposal,
  treeReadText, treeViewData, parseMentions,
  PROPOSAL_OPS, proposeOpListText, runBudget,
  loadProviderConfig, saveProviderConfig, createProvider, providerMessageToWire
} = BA;

function proposeToolDescription() {
  const ops = proposeOpListText();
  const categories = Object.keys(CLR_LABELS).map(k => `${k} ${CLR_LABELS[k]}`).join(", ");
  return "Seal a proposal of changes the user will review as ghost cards and arrows. The user accepts/rejects each item; nothing changes until they accept. Use this for every tree change. Ops: " +
    ops +
    ". joinCauses puts a gate between a card and 2+ of its cause links; with card:{text, header?, kind?} instead of gateKind it puts a new intermediate card there, naming what those causes add up to (use it to group the causes of a card with more than 4 inputs, one item per group, a reason per item). " +
    "Use item refs ('n1') for cards added in the same proposal and refer to them in links or reservations; dependencies are added automatically. Max 12 items per proposal and 30 pending overall. Categories: " +
    categories + ".";
}

function buildToolDefs(skills = []) {
  const skillList = skills && skills.length ? skills.join(", ") : "(start node boxes/serve.mjs to list .agents/skills)";
  const opNames = Object.keys(PROPOSAL_OPS);
  return [
    {
      type: "function",
      function: {
        name: "tree_read",
        description: "Read the causal tree as text, one line per card and arrow with reservations, references and claim. scope: 'tree' (all), 'view' (visible cards), 'selection' (the user's selected cards/link), or 'ids:E30,C31'.",
        parameters: {
          type: "object",
          properties: { scope: { type: "string", description: "tree | view | selection | ids:E30,C31" } }
        }
      }
    },
    {
      type: "function",
      function: {
        name: "tree_view",
        description: "What the user is looking at now: selection, folds, isolation, visible and hidden card ids, pending item count, revision.",
        parameters: { type: "object", properties: {} }
      }
    },
    {
      type: "function",
      function: {
        name: "propose",
        description: proposeToolDescription(),
        parameters: {
          type: "object",
          properties: {
            title: { type: "string" },
            reason: { type: "string", description: "One or two sentences, the CLR reason for this change." },
            clr: { type: "integer", description: "Main CLR category 0-8, if any." },
            anchor: { type: "object", properties: { node: { type: "integer" }, link: { type: "integer" } } },
            items: {
              type: "array",
              items: {
                type: "object",
                properties: { op: { type: "string", enum: opNames } },
                required: ["op"]
              }
            }
          },
          required: ["title", "items"]
        }
      }
    },
    {
      type: "function",
      function: {
        name: "revise",
        description: "Revise pending items of your own proposal in place after the user argues back. items may contain partial fields with item id or ref and the changed properties; history is kept for Tab version flipping.",
        parameters: {
          type: "object",
          properties: {
            proposalId: { type: "string" },
            reason: { type: "string" },
            items: { type: "array", items: { type: "object", properties: { id: { type: "string" }, ref: { type: "string" } } } }
          },
          required: ["proposalId", "items"]
        }
      }
    },
    {
      type: "function",
      function: {
        name: "withdraw",
        description: "Withdraw a pending proposal or items of it when the user's objection is right. Proposals already decided stay in history.",
        parameters: {
          type: "object",
          properties: { proposalId: { type: "string" }, reason: { type: "string" } },
          required: ["proposalId"]
        }
      }
    },
    {
      type: "function",
      function: {
        name: "point",
        description: "Point at cards or arrows on the canvas with a soft glow and a short message, without changing the tree. targets: array of {node:<id|header>} or {link:<id|'A→B'>}.",
        parameters: {
          type: "object",
          properties: {
            targets: { type: "array", items: { type: "object", properties: { node: { type: "string" }, link: { type: "string" } } } },
            text: { type: "string" }
          },
          required: ["targets", "text"]
        }
      }
    },
    {
      type: "function",
      function: {
        name: "reserve",
        description: "Shortcut for a proposal with one addReservation item. target is {node:<id|header>} or {link:<id|'A→B'>}; category 0-8; text is the doubt; settle is the measurement or query that would settle it.",
        parameters: {
          type: "object",
          properties: {
            target: { type: "object", properties: { node: { type: "string" }, link: { type: "string" } } },
            category: { type: "integer" },
            text: { type: "string" },
            settle: { type: "string" }
          },
          required: ["target", "category", "text"]
        }
      }
    },
    {
      type: "function",
      function: {
        name: "read_skill",
        description: `Read a project skill from .agents/skills/<name>/SKILL.md. Available skills: ${skillList}.`,
        parameters: {
          type: "object",
          properties: { name: { type: "string" } },
          required: ["name"]
        }
      }
    },
    {
      type: "function",
      function: {
        name: "read_file",
        description: "Read a project file (for example research/notes-*.md or index.html) when the editor is served over http. Quote evidence exactly; never invent a source.",
        parameters: {
          type: "object",
          properties: { path: { type: "string" } },
          required: ["path"]
        }
      }
    },
    {
      type: "function",
      function: {
        name: "grep",
        description: "Search project text files for a pattern (regex or substring). Needs node boxes/serve.mjs; returns file paths, line numbers and matching lines.",
        parameters: {
          type: "object",
          properties: { pattern: { type: "string" }, path: { type: "string" } },
          required: ["pattern"]
        }
      }
    }
  ];
}

function createPartnerAgent(opts) {
  const {
    store, ui, provider: providerOpt,
    notify = () => {}, requestRender = () => {},
    setStatus = () => {}, refreshStatus = () => {}, refreshPanels = () => {},
    setPoint = () => {}, partnerToast = () => {}, addThreadMessage = () => {},
    anchorFromSelection = () => ({ kind: "view" }),
    describeAnchor = () => "the visible tree",
    labelOfNode = (id) => `#${id}`
  } = opts;

  const PARTNER_LEVEL_KEY = "boxes-and-arrows:partner-level";
  const PAIR_RULES_KEY = "boxes-and-arrows:pair-rules";
  const provider = providerOpt || createProvider({ getConfig: loadProviderConfig });
  let running = false;
  let abortController = null;
  let steering = [];
  let feedbackQueue = [];
  let messages = [];
  let lastError = null;
  let waiting = false;
  let lastReading = [];
  let initiative = "quiet";
  try { const lvl = localStorage.getItem(PARTNER_LEVEL_KEY); if (["quiet", "watch", "drive"].includes(lvl)) initiative = lvl; } catch (e) { /* ignore */ }
  let remoteRules = "";
  let skillCache = new Map();
  let skillCatalog = [];
  let skillsReady = null;
  let skillCatalogPromise = null;

  function nodeById(id) { return store.getNode(id); }
  function linkById(id) { return store.getLink(id); }

  function updateStatus(patch) {
    if (patch && Object.prototype.hasOwnProperty.call(patch, "reading") && Array.isArray(patch.reading)) {
      lastReading = patch.reading;
    }
    setStatus(patch);
  }

  function loadRemoteRules() {
    if (typeof fetch !== "function") return;
    fetch("pair.rules.md", { cache: "no-store" }).then(r => r.ok ? r.text() : "").then(t => {
      remoteRules = String(t || "").split("\n").filter(line => line.trim() && !line.trim().startsWith("#")).join("\n");
    }).catch(() => {});
  }

  function loadSkillCatalog() {
    if (typeof fetch !== "function") return Promise.resolve(skillCatalog);
    return fetch("/api/skills", { cache: "no-store" })
      .then(r => r.ok ? r.json() : [])
      .then(list => {
        if (Array.isArray(list)) skillCatalog = list.map(String).filter(Boolean).sort();
        return skillCatalog;
      })
      .catch(() => skillCatalog);
  }

  function rulesText() {
    let local = "";
    try { local = localStorage.getItem(PAIR_RULES_KEY) || ""; } catch (e) { /* ignore */ }
    return [local.trim(), remoteRules.trim()].filter(Boolean).join("\n");
  }

  function systemPrompt() {
    const rules = rulesText();
    return [
      "You are pairing with the user on a causal tree in Boxes and Arrows. The user decides; you propose.",
      "Rules:",
      "- Show, don't tell: put every change in propose(). Chat is for reasons, at most three sentences.",
      "- Before proposing, read the tree with tree_view and tree_read on the right scope. Never guess card wording or ids.",
      "- Anchor to the user's selection unless they name something else.",
      "- Raise reservations in handbook order: 1 clarity, 2 entity existence, 3 causality, 4 additional cause, 5 insufficiency, 6 reversal, 7 predicted effect, 8 tautology. Stop at the first level that fails.",
      "- Quote evidence exactly, with a source and locator. Never invent a source. If unsure, say so.",
      "- Use read_skill for the method named by the verb; the read_skill tool lists the available project skills.",
      "- The partner proposes; only the user changes the tree.",
      "- Initiative level: " + initiative + ".",
      rules ? "\nUser rules for this project:\n" + rules : ""
    ].filter(Boolean).join("\n");
  }

  function trimHistory() {
    if (messages.length <= 66) return;
    const system = messages[0] && messages[0].role === "system" ? messages[0] : null;
    let rest = messages.filter(m => m !== system);
    // Keep the most recent messages, but never cut between an assistant tool_calls message and its tool results.
    rest = rest.slice(-60);
    while (rest.length && rest[0].role === "tool") rest.shift();
    messages = system ? [system, ...rest] : rest;
  }

  const toolHandlers = {
    tree_read: async (args, runCtx) => {
      const state = store.state;
      let scope = args && args.scope ? args.scope : "view";
      if (scope === "selection") {
        const anchor = runCtx.anchor;
        if (anchor && anchor.kind === "node") scope = `ids:${anchor.nodeId}`;
        else if (anchor && anchor.kind === "link") {
          const l = linkById(anchor.linkId);
          scope = l ? { ids: [labelOfNode(l.source), labelOfNode(l.target)] } : "view";
        } else if (anchor && anchor.kind === "multi") scope = { ids: anchor.nodeIds || [] };
      }
      const text = treeReadText(state, scope, { ui, view: store.getViewModel(), revision: store.revision });
      const ids = [...text.matchAll(/id=(\d+)/g)].slice(0, 6).map(m => Number(m[1]));
      updateStatus({ busy: true, kind: "reading", reading: ids, text: "", progress: null });
      return { content: text };
    },
    tree_view: async () => {
      const state = store.state;
      const data = treeViewData(state, store.view, ui, store.revision);
      updateStatus({ busy: true, kind: "reading", reading: data.selection.nodeIds || [], text: "" });
      return { content: JSON.stringify(data, null, 2) };
    },
    propose: async (args, runCtx) => {
      const state = store.state;
      const input = {
        title: args.title, reason: args.reason, clr: args.clr,
        anchor: args.anchor || (runCtx.anchor && runCtx.anchor.kind === "node" ? { node: runCtx.anchor.nodeId } : (runCtx.anchor && runCtx.anchor.kind === "link" ? { link: runCtx.anchor.linkId } : null)),
        items: args.items
      };
      const rawItems = Array.isArray(args.items) ? args.items : [];
      if (pendingCount(state) + rawItems.length > 30) {
        waiting = true;
        refreshStatus();
        return { content: `Refused: there are already ${pendingCount(state)} pending items (limit 30). Wait for the user to review before proposing more.` };
      }
      const res = addProposal(store, input, { by: "partner" });
      if (!res.ok) return { content: `Proposal refused: ${res.error}` };
      const p = res.proposal;
      const anchorNode = input.anchor && input.anchor.node != null ? findNode(state, input.anchor.node) : null;
      const ghostIds = [];
      if (anchorNode) ghostIds.push(anchorNode.id);
      for (const it of p.items) if (it.op === "addNode" && it.node && Number.isFinite(it.node.x)) ghostIds.push(null);
      if (!anchorNode) {
        const firstNode = p.items.find(it => it.op === "addNode");
        if (firstNode && firstNode.node) { ghostIds.length = 0; ghostIds.push("new card"); }
      }
      updateStatus({ busy: true, kind: "reading", reading: ghostIds.filter(x => x != null), text: `proposed ${p.items.length} item${p.items.length === 1 ? "" : "s"}` });
      requestRender();
      refreshPanels();
      runCtx.proposals.push(p);
      queueMicrotask(() => { refreshStatus(); });
      return { content: JSON.stringify({ ok: true, proposalId: p.id, itemIds: p.items.map(i => i.id) }) };
    },
    revise: async (args) => {
      const res = reviseProposal(store, args.proposalId, args.items || [], { reason: args.reason || "" });
      if (!res.ok) return { content: `Revise refused: ${res.reason}` };
      if (ui.thinkingItemIds) for (const it of res.items) ui.thinkingItemIds.delete(it.id);
      requestRender();
      refreshPanels();
      return { content: JSON.stringify({ ok: true, proposalId: args.proposalId, itemIds: res.items.map(i => i.id) }) };
    },
    withdraw: async (args) => {
      const res = withdrawProposal(store, args.proposalId, args.reason || "");
      if (!res.ok) return { content: `Withdraw refused: ${res.reason || "no pending items"}` };
      if (ui.thinkingItemIds) for (const it of res.proposal.items || []) ui.thinkingItemIds.delete(it.id);
      requestRender();
      refreshPanels();
      return { content: JSON.stringify({ ok: true, proposalId: args.proposalId }) };
    },
    point: async (args, runCtx) => {
      const state = store.state;
      const targets = [];
      for (const raw of Array.isArray(args.targets) ? args.targets : []) {
        if (typeof raw === "string") {
          const n = findNode(state, raw);
          if (n) targets.push({ type: "node", id: n.id });
        } else if (raw && raw.node != null) {
          const n = findNode(state, raw.node);
          if (n) targets.push({ type: "node", id: n.id });
        } else if (raw && raw.link != null) {
          const l = findLink(state, raw.link);
          if (l) targets.push({ type: "link", id: l.id });
        }
      }
      setPoint(targets, args.text || "");
      const reading = targets.filter(t => t.type === "node").map(t => t.id);
      updateStatus({ busy: true, kind: "reading", reading });
      if (args.text) partnerToast(args.text, parseMentions(args.text, state));
      requestRender();
      runCtx.pointed = true;
      return { content: JSON.stringify({ ok: true, targets }) };
    },
    reserve: async (args, runCtx) => {
      const input = {
        title: `Reservation ${BA.CLR_GLYPHS[Number(args.category) || 0] || "◇"}`,
        reason: args.text || "",
        clr: Number(args.category) || 0,
        anchor: args.target || null,
        items: [{ op: "addReservation", target: args.target, category: Number(args.category) || 0, text: args.text, settle: args.settle || "" }]
      };
      const res = addProposal(store, input, { by: "partner" });
      if (!res.ok) return { content: `Reservation refused: ${res.error}` };
      runCtx.proposals.push(res.proposal);
      requestRender();
      return { content: JSON.stringify({ ok: true, proposalId: res.proposal.id, itemIds: res.proposal.items.map(i => i.id) }) };
    },
    read_skill: async (args) => {
      const skillName = String(args.name || "").trim();
      if (!/^[a-z0-9-]+$/.test(skillName)) return { content: "Invalid skill name" };
      if (skillCache.has(skillName)) return { content: skillCache.get(skillName) };
      updateStatus({ busy: true, kind: "searching", text: `reading skill ${skillName}`, progress: null });
      try {
        const res = await fetch(`.agents/skills/${skillName}/SKILL.md`, { cache: "no-store" });
        if (!res.ok) return { content: `Skill ${skillName} not found (${res.status})` };
        const text = (await res.text()).slice(0, 16000);
        skillCache.set(skillName, text);
        return { content: text };
      } catch (err) {
        return { content: `Could not read skill ${skillName}: ${err.message}` };
      }
    },
    read_file: async (args) => {
      const path = String(args.path || "").trim().replace(/^\/+/, "");
      if (!path || path.includes("..")) return { content: "Invalid path" };
      updateStatus({ busy: true, kind: "searching", text: `reading ${path}`, progress: null });
      try {
        const res = await fetch(path, { cache: "no-store" });
        if (!res.ok) return { content: `${path}: HTTP ${res.status}` };
        const text = await res.text();
        return { content: text.length > 30000 ? text.slice(0, 30000) + "\n…[truncated]" : text };
      } catch (err) {
        return { content: `Could not read ${path}: ${err.message}. The editor needs to be served over http (node boxes/serve.mjs).` };
      }
    },
    grep: async (args) => {
      const pattern = String(args.pattern || "");
      if (!pattern) return { content: "pattern is required" };
      updateStatus({ busy: true, kind: "searching", text: `grep ${pattern}`, progress: null });
      try {
        const q = new URLSearchParams({ pattern });
        if (args.path) q.set("path", String(args.path));
        const res = await fetch(`/api/grep?${q.toString()}`, { cache: "no-store" });
        if (!res.ok) return { content: `grep unavailable (HTTP ${res.status}); start the editor with node boxes/serve.mjs to search project files` };
        return { content: (await res.text()).slice(0, 24000) };
      } catch (err) {
        return { content: `grep unavailable: ${err.message}. Start the editor with node boxes/serve.mjs.` };
      }
    }
  };

  async function executeTool(name, args, runCtx) {
    const handler = toolHandlers[name];
    if (!handler) return { content: `Unknown tool: ${name}` };
    return handler(args || {}, runCtx);
  }

  async function runAgent({ userText, anchor, kind = "talk", onDone = null }) {
    if (running) {
      steering.push({ text: userText, anchor });
      return;
    }
    const cfg = loadProviderConfig();
    if (!cfg) {
      lastError = null;
      notify("No partner provider: run :partner setup to add the gateway URL, model and token");
      refreshStatus();
      return;
    }
    running = true;
    lastError = null;
    waiting = false;
    abortController = new AbortController();
    steering = [];
    const runCtx = { anchor: anchor || null, kind, proposals: [], pointed: false };
    updateStatus({ busy: true, kind: "reading", reading: [], text: kind === "talk" ? "thinking" : kind, progress: null });
    try {
      if (!messages.length || !messages[0] || messages[0].role !== "system") messages.unshift({ role: "system", content: "" });
      messages[0] = { role: "system", content: systemPrompt() };
      if (feedbackQueue.length) {
        messages.push({ role: "user", content: "Decisions since your last turn:\n- " + feedbackQueue.join("\n- ") });
        feedbackQueue = [];
      }
      messages.push({ role: "user", content: userText });
      trimHistory();
      const signal = abortController.signal;
      if (skillsReady) await skillsReady;
      // Model calls per run; past it, one last call without tools must answer.
      const budget = runBudget(initiative);
      let guard = 0;
      while (true) {
        if (signal.aborted) break;
        const overBudget = ++guard > budget.limit;
        if (guard === budget.warnAt) {
          messages.push({ role: "user", content: "Three model calls left in this turn: stop reading and put what you found in propose() now." });
        }
        if (overBudget) {
          messages.push({ role: "user", content: "Tool budget for this turn reached. Stop and report briefly what you found; propose nothing more." });
        }
        if (steering.length) {
          const s = steering.shift();
          const about = s.anchor ? ` (about ${describeAnchor(s.anchor)})` : "";
          messages.push({ role: "user", content: `Steering from the user while you work${about}: ${s.text}` });
        }
        const msg = await provider.complete(messages, { tools: overBudget ? null : buildToolDefs(skillCatalog), signal });
        const toolCalls = overBudget ? [] : msg.toolCalls;
        const assistantMsg = providerMessageToWire({ content: msg.content, toolCalls });
        messages.push(assistantMsg);
        trimHistory();
        if (toolCalls.length) {
          for (const tc of toolCalls) {
            if (signal.aborted) break;
            if (tc.parseError) {
              messages.push({ role: "tool", tool_call_id: tc.id, content: `Invalid JSON arguments: ${tc.parseError}` });
              continue;
            }
            const result = await executeTool(tc.name, tc.args, runCtx);
            messages.push({ role: "tool", tool_call_id: tc.id, content: typeof result.content === "string" ? result.content : JSON.stringify(result.content) });
            trimHistory();
          }
          continue;
        }
        const finalText = (msg.content || "").trim();
        if (finalText) {
          const mentions = parseMentions(finalText, store.state);
          const tAnchor = opts.threadAnchorOf ? opts.threadAnchorOf(anchor) : null;
          addThreadMessage(tAnchor, "partner", finalText, mentions);
          partnerToast(finalText, mentions);
        } else if (runCtx.proposals.length && !runCtx.pointed) {
          const last = runCtx.proposals[runCtx.proposals.length - 1];
          const text = last.reason || last.title;
          if (text) {
            addThreadMessage({ proposal: last.id }, "partner", text, []);
            partnerToast(text, []);
          }
        }
        break;
      }
    } catch (err) {
      if (err && err.name === "AbortError") {
        partnerToast("Stopped. Proposals already sealed stay on the canvas.", []);
      } else {
        lastError = err && err.message ? err.message : String(err);
        partnerToast(`Partner error: ${lastError}`, []);
      }
    } finally {
      running = false;
      abortController = null;
      if (ui.thinkingItemIds) ui.thinkingItemIds.clear();
      updateStatus({ busy: false, kind: "idle", reading: lastReading, text: "", progress: null });
      refreshStatus();
      if (onDone) onDone();
    }
  }

  function stopRun() {
    if (!running) { notify("The partner is not running"); return; }
    if (abortController) abortController.abort();
    steering = [];
    notify("Stopped the partner run");
  }

  function remember(text) {
    const rule = String(text || "").trim();
    if (!rule) { notify("Nothing to remember: run :remember <rule>"); return; }
    let existing = "";
    try { existing = localStorage.getItem(PAIR_RULES_KEY) || ""; } catch (e) { /* ignore */ }
    const lines = existing.split("\n").filter(Boolean);
    if (!lines.includes(rule)) lines.push(rule);
    try { localStorage.setItem(PAIR_RULES_KEY, lines.join("\n")); } catch (e) { /* ignore */ }
    if (typeof fetch === "function") {
      fetch("/api/pair-rules", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rules: lines.join("\n") }) })
        .catch(() => {});
    }
    messages = [];
    notify(`Remembered: ${rule}`);
  }

  function setInitiative(level) {
    if (!["quiet", "watch", "drive"].includes(level)) { notify("Use :partner quiet, :partner watch or :partner drive"); return; }
    initiative = level;
    try { localStorage.setItem(PARTNER_LEVEL_KEY, level); } catch (e) { /* ignore */ }
    notify(`Partner level: ${level}`);
    refreshStatus();
  }

  const VERB_PROMPTS = {
    question: {
      skill: "clr-audit, entity-formulation",
      text: "Question (scrutinize) the anchor. On a card run the entity checks (clarity 1, entity existence 2, then the level-3 checks) and stop at the first level that fails. On a link run the CLR audit in handbook order and draft the if-then-because sentence if missing. On several cards check duplicates, compound pairs, missing links among them. On the view review the weakest links, orphans and unlabelled joins. Put every doubt in propose() as reservations and, where one makes sense, a concrete change."
    },
    wording: {
      skill: "entity-formulation, metric-design",
      text: "Wording (w) on the anchor. On a card rewrite the text as one measurable present-tense state; if it is compound, propose splitting it into two cards and moving each arrow to the right card as one group. On a link draft the if … then … because … claim. On several cards make the set consistent: same units, same tense, no duplicates."
    },
    expand: {
      skill: "crt-construction",
      text: "Expand (e) the anchor. On a card with more than 4 inputs do :group instead (joinCauses items with a card per group). On a card propose causes below it with joins labelled. On a link propose an intermediate entity inserted on the link. On several cards propose the arrows among them, adding an intermediate entity when needed. On the view propose what is missing between the entry points and the UDEs."
    },
    evidence: {
      skill: "evidence-grading, citation-verify, settling-measurement",
      text: "Find evidence (f) for the anchor. On a card propose references with source, exact quote, locator and grade. On a link propose evidence for the claim or a settling measurement. Never invent a source; if the project files have no support, say so in chat and raise a reservation with a settling measurement instead."
    },
    core: {
      skill: "narrowest-point, crt-construction",
      text: "Find the core cause in the visible tree using the narrowest point method. Point at the entry points and the share of UDEs each reaches; if every one passes, say so and point at the narrowest point. Do not propose tree edits."
    },
    loops: {
      skill: "crt-construction",
      text: "Find loops in the visible tree. Point at each cycle and propose which edge is the closure if a change is warranted."
    },
    group: {
      skill: "crt-construction, entity-formulation",
      text: "Group the causes (:group) of the anchor card, or of every card in the view that has more than 4 inputs (tree_read marks them 'inputs=N, over 4'). A reader can judge at most 4 inputs at once. Sort the causes by mechanism: causes that act through the same intermediate state form one group. For each group of 2 to 4 causes propose one joinCauses item with card:{text} naming that intermediate state as one measurable present-tense effect, and a reason that says what the members share. Leave a cause that stands alone as it is. Also raise a reservation when a cause restates the effect (8 tautology) or the arrow runs backwards (6 reversal)."
    },
    trim: {
      skill: "crt-construction",
      text: "Trim shooters in the visible tree: propose deleting entities that connect no entry point to a UDE, each with its reason. Use deleteNode items grouped per card."
    }
  };

  function verb(name, arg) {
    const spec = VERB_PROMPTS[name];
    if (!spec) { notify(`Unknown verb: ${name}`); return; }
    const cfg = loadProviderConfig();
    if (!cfg) {
      notify("No partner provider: run :partner setup to add the gateway URL, model and token");
      return;
    }
    let anchor = anchorFromSelection();
    let extra = "";
    const argText = arg == null ? "" : String(arg).trim();
    if (argText) {
      // Scope override: ids or words in the argument, e.g. ":expand E30 depth 2"
      const tokens = argText.split(/\s+/);
      const ids = [];
      for (const t of tokens) {
        const n = findNode(store.state, t);
        if (n) ids.push(n.id);
      }
      if (ids.length === 1) anchor = { kind: "node", nodeId: ids[0], label: labelOfNode(ids[0]) };
      else if (ids.length > 1) anchor = { kind: "multi", nodeIds: ids, label: `${ids.length} cards` };
      const rest = tokens.filter(t => !findNode(store.state, t));
      if (rest.length) extra = `\nExtra instructions from the command: ${rest.join(" ")}`;
      if (!ids.length) extra = `\nScope words from the command: ${argText}`;
    }
    if (name === "question" && anchor.kind === "node") {
      const issues = ui.watchIssues && ui.watchIssues.get(anchor.nodeId);
      if (issues && issues.length) {
        extra += `\nWatch-mode notes on ${anchor.label}: ${issues.join("; ")}. Expand these into reservations in handbook order.`;
        ui.watchIssues.delete(anchor.nodeId);
        requestRender();
      }
    }
    const userText = [
      `Verb: ${name}`,
      `Anchor: ${describeAnchor(anchor)}`,
      `Scope: ${anchor.kind === "view" ? "visible tree (respect folds and isolation)" : describeAnchor(anchor)}`,
      `Method: read and follow the project skill(s): ${spec.skill}. Call read_skill before deciding.`,
      spec.text,
      `Call tree_view and tree_read first (scope "selection" for the anchor, or "view" for nothing selected).`,
      `Put all changes in propose(). Reply with one short paragraph at most, or point() when pointing is the answer.`,
      extra
    ].filter(Boolean).join("\n");
    runAgent({ userText, anchor, kind: name });
  }

  function queueFeedback(text) {
    if (!text) return;
    feedbackQueue.push(text);
    if (running) steering.push({ text: `Decision: ${text}` });
  }

  function waitingNow() {
    if (waiting && pendingCount(store.state) < 30) waiting = false;
    return waiting;
  }

  loadRemoteRules();
  skillCatalogPromise = loadSkillCatalog();
  skillsReady = skillCatalogPromise;

  return {
    runAgent, stopRun, remember, setInitiative, verb, queueFeedback,
    loadRemoteRules, loadSkillCatalog,
    availableSkills: () => skillCatalog.slice(),
    state: () => ({ running, waiting: waitingNow(), lastError, initiative }),
    clearError: () => { lastError = null; },
    resetConversation: () => { messages = []; lastError = null; },
    queuedSteering: (item) => { if (running) steering.push(item); }
  };
}

Object.assign(BA, {
  proposeToolDescription, buildToolDefs, createPartnerAgent
});
})(window.BA = window.BA || {});
