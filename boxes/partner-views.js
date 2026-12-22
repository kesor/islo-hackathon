(function (BA) {
/* Partner views: review list, talk line, transcript, provider setup, ghost-edit
   form, status chip, cursor and toast. DOM and view state live here; proposal
   actions and the agent arrive through callbacks. */

const {
  nodeLabel, nodeSourceId, CLR_GLYPHS,
  itemIsStale, staleReason, pendingCount, ghostVisibility,
  itemOpLabel, itemSummary, parseMentions,
  PROPOSAL_OPS, loadProviderConfig, saveProviderConfig, PARTNER_DEFAULTS
} = BA;

function escapeHtmlSafe(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function messageHtml(text, mentions, state) {
  const ids = new Set(Array.isArray(mentions) ? mentions : []);
  const byHeader = new Map();
  for (const id of ids) {
    const n = state.nodes.find(x => x.id === id);
    if (n) {
      if (n.header) byHeader.set(n.header.toLowerCase(), id);
      if (nodeSourceId(n)) byHeader.set(nodeSourceId(n).toLowerCase(), id);
      byHeader.set(`#${n.id}`, id);
    }
  }
  let html = escapeHtmlSafe(text || "");
  html = html.replace(/#([A-Za-z][A-Za-z0-9_-]*|\d+)/g, (whole, token) => {
    const id = byHeader.get(token.toLowerCase());
    if (id == null) return whole;
    return `<button type="button" class="chip-link" data-node-id="${id}">${whole}</button>`;
  });
  for (const id of ids) {
    const n = state.nodes.find(x => x.id === id);
    if (!n) continue;
    const label = nodeLabel(n);
    if (!html.includes(`data-node-id="${id}"`)) {
      html += ` <button type="button" class="chip-link" data-node-id="${id}">${escapeHtmlSafe(label)}</button>`;
    }
  }
  return html;
}

function createPartnerViews(opts) {
  const {
    store, ui, el, notify = () => {}, requestRender = () => {}, focusCanvas = () => {},
    getRenderer = () => null, getCommands = () => null, revealNode = () => {},
    jumpToNode = () => {}, jumpToLink = () => {},
    agent, actions = {}, onProviderChange = () => {}
  } = opts;

  let status = { busy: false, kind: "idle", text: "", reading: [], progress: null };
  let talkMode = "talk";
  let talkAnchor = null;
  let talkMentions = new Set();
  let talkDraft = "";
  let talkHistory = ["", ""];
  let talkHistoryIndex = 0;
  let talkSuggestions = [];
  let talkSuggestIndex = 0;
  let talkSuggestRange = null;
  let reviewOpen = false;
  let reviewRows = [];
  let reviewActive = 0;
  let reviewFolded = new Set();
  let reviewPendingZ = false;
  let transcriptOpen = false;
  let transcriptRows = [];
  let transcriptActive = 0;
  let toastTimer = null;
  let pointTimer = null;
  let lastPartnerTargets = [];
  let lastPartnerText = "";
  let ghostEditContext = null;
  let cursorLastMove = 0;
  let jumpBack = null;
  let atPartnerFocus = false;

  function nodeById(id) { return store.getNode(id); }
  function linkById(id) { return store.getLink(id); }
  function labelOfNode(id) { const n = nodeById(id); return n ? nodeLabel(n) : `#${id}`; }
  function linkLabel(l) {
    if (!l) return "link";
    const s = nodeById(l.source), t = nodeById(l.target);
    return `${nodeLabel(s, l.source)}→${nodeLabel(t, l.target)}`;
  }

  function setStatus(patch) {
    status = Object.assign({}, status, patch);
    refreshStatus();
    updateCursor();
  }

  function getStatus() { return status; }

  function refreshStatus() {
    const chip = el("partner-chip");
    if (!chip) return;
    const info = agent ? agent.state() : { running: false, waiting: false, lastError: null };
    const cfg = loadProviderConfig();
    const pending = pendingCount(store.state);
    let text, cls = "";
    if (info.running || status.busy) {
      if (status.kind === "reading" && status.reading && status.reading.length) {
        const first = status.reading[0];
        text = `◐ reading ${typeof first === "number" ? labelOfNode(first) : first}…`;
      } else if (status.kind === "searching") {
        text = `◐ ${status.text || "searching evidence"}${status.progress ? ` (${status.progress})` : ""}…`;
      } else {
        text = `◐ ${status.text || "working"}…`;
      }
      cls = "busy";
    } else if (info.waiting) {
      text = `● waiting for review (${pending})`;
      cls = "review";
    } else if (pending > 0) {
      text = `● ${pending} to review`;
      cls = "review";
    } else if (!cfg) {
      text = "● no partner";
    } else if (info.lastError) {
      text = "● partner error";
    } else {
      text = "● idle";
    }
    chip.hidden = false;
    // A chip with something to review shows the key that opens the list.
    if (cls === "review") chip.innerHTML = `<kbd>R</kbd> ${text.replace(/^● /, "")}`;
    else chip.textContent = text;
    chip.className = `footer-chip${cls ? " " + cls : ""}`;
    chip.title = info.lastError ? `Partner error: ${info.lastError}. Click or press R to review proposals`
      : !cfg && !pending ? "No partner yet: click to add a provider (:partner setup)" : "Partner status; click or press R to review proposals";
  }

  function updateCursor() {
    const cur = el("partner-cursor");
    if (!cur) return;
    if (ui.partnerMarks === false || document.body.classList.contains("presenting")) { cur.hidden = true; return; }
    let id = null;
    if (status.reading && status.reading.length) {
      for (const v of status.reading) {
        if (typeof v === "number" && nodeById(v)) { id = v; break; }
      }
    }
    if (id == null && lastPartnerTargets.length) {
      const n = lastPartnerTargets.find(t => t.type === "node" && nodeById(t.id));
      if (n) id = n.id;
    }
    if (id == null) { cur.hidden = true; return; }
    const n = nodeById(id);
    const r = getRenderer();
    if (!n || !r || !r.getTransform) { cur.hidden = true; return; }
    const view = store.getViewModel();
    if (!view.visibleNodeIds.has(id)) { cur.hidden = true; return; }
    const now = Date.now();
    const t = r.getTransform();
    const size = BA.getSize(n);
    const sx = n.x * t.k + t.x;
    const sy = n.y * t.k + t.y;
    const halfW = (size.w / 2) * t.k;
    const usable = BA.viewport ? BA.viewport.usableRect : { right: window.innerWidth - 20 };
    let left = sx + halfW + 8;
    let transform = "translate(0, -50%)";
    if (left + 86 > usable.right) {
      left = sx - halfW - 8;
      transform = "translate(-100%, -50%)";
    }
    cur.hidden = false;
    cur.textContent = "◀ partner";
    cur.style.left = `${Math.round(left)}px`;
    cur.style.top = `${Math.round(sy)}px`;
    cur.style.transform = transform;
    cursorLastMove = now;
  }

  function partnerToast(text, mentions) {
    const t = el("partner-toast");
    if (!t) return;
    if (!text || !String(text).trim()) { t.hidden = true; return; }
    const html = messageHtml(text, mentions, store.state);
    // A reply after proposals says how to start reviewing them.
    const pending = ui.reviewItemId == null ? pendingCount(store.state) : 0;
    const next = pending ? `<div class="muted"><kbd>]</kbd> reviews the ${pending} proposed change${pending === 1 ? "" : "s"} on the canvas</div>` : "";
    t.innerHTML = `<div class="partner-toast-text">${html}</div>${next}`;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 8000);
    t.querySelectorAll(".chip-link").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.nodeId);
        jumpToNode(id);
      });
    });
  }

  function resetToastTimer() {
    const t = el("partner-toast");
    if (!t || t.hidden) return;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 8000);
  }

  function pointAt(targets, text) {
    lastPartnerTargets = targets;
    lastPartnerText = text || "";
    ui.partnerPoint = targets;
    clearTimeout(pointTimer);
    pointTimer = setTimeout(() => { ui.partnerPoint = []; requestRender(); updateCursor(); }, 8000);
  }

  function refreshAll() {
    requestRender();
    if (actions.refreshPanels) actions.refreshPanels();
    updateCursor();
    if (reviewOpen) renderReview();
    if (transcriptOpen) renderTranscript();
    refreshStatus();
  }

  /* ---- ghost edit panel ---- */

  function closeGhostEdit({ keepFocus = false } = {}) {
    const box = el("ghost-edit");
    if (box) { box.hidden = true; box.innerHTML = ""; }
    ghostEditContext = null;
    const panel = el("panel");
    if (panel && (ui.nodeId != null || ui.linkId != null || (ui.nodeIds && ui.nodeIds.size))) panel.classList.add("visible");
    if (!keepFocus) focusCanvas();
  }

  function openGhostEdit() {
    const itemId = ui.reviewItemId;
    const found = itemId && BA.itemById(store.state, itemId);
    if (!found) { notify("No partner item focused: press ] to focus one"); return; }
    if (itemIsStale(store.state, found.proposal, found.item)) {
      notify("Stale item: press r to rebase it or x to reject it");
      return;
    }
    const box = el("ghost-edit");
    if (!box) return;
    const item = found.item;
    const op = PROPOSAL_OPS[item.op];
    if (!op || !op.form) {
      notify("Nothing to edit in this item: Enter accepts, x rejects");
      return;
    }
    const values = op.form.values(item, { nodeById, linkById });
    const fields = op.form.fields.map(f => Object.assign({}, f, {
      options: typeof f.options === "function" ? f.options() : f.options
    }));
    ghostEditContext = { itemId, proposalId: found.proposal.id, op: item.op, values };
    let html = `<div class="panel-head"><h3>Edit ${escapeHtmlSafe(itemOpLabel(item))}</h3><button type="button" class="btn btn-secondary" id="ghost-edit-cancel">Cancel <kbd>Esc</kbd></button></div>`;
    html += `<div class="ghost-edit-fields">`;
    for (const f of fields) {
      const val = values[f.key] == null ? "" : values[f.key];
      html += `<div class="field"><label for="ge-${f.key}">${escapeHtmlSafe(f.label)}</label>`;
      if (f.type === "textarea") html += `<textarea id="ge-${f.key}" data-key="${f.key}">${escapeHtmlSafe(val)}</textarea>`;
      else if (f.type === "select") html += `<select id="ge-${f.key}" data-key="${f.key}">${f.options.map(o => `<option value="${escapeHtmlSafe(o)}"${o === val ? " selected" : ""}>${escapeHtmlSafe(o)}</option>`).join("")}</select>`;
      else html += `<input id="ge-${f.key}" data-key="${f.key}" type="${f.type === "number" ? "number" : "text"}" value="${escapeHtmlSafe(val)}" autocomplete="off">`;
      html += `</div>`;
    }
    html += `</div><p class="partner-setup-note">Enter from the last field or Ctrl+Enter accepts your edited version. Esc leaves the ghost pending.</p>`;
    html += `<div class="partner-setup-actions"><button type="button" class="btn btn-secondary" id="ghost-edit-accept">Accept edited <kbd>Ctrl+Enter</kbd></button></div>`;
    box.innerHTML = html;
    box.hidden = false;
    const panel = el("panel");
    if (panel) panel.classList.remove("visible");
    const inputs = [...box.querySelectorAll("input,textarea,select")];
    const collect = () => {
      const out = {};
      for (const inp of inputs) out[inp.dataset.key] = inp.value;
      return out;
    };
    const doAccept = () => {
      const vals = collect();
      // An untouched kind stays automatic: sending it would pin the card's kind.
      if ("kind" in vals && vals.kind === String(values.kind == null ? "" : values.kind)) delete vals.kind;
      const edit = op.form.buildEdit(item, vals);
      const id = item.id;
      closeGhostEdit({ keepFocus: true });
      actions.acceptFocused(id, { edits: [edit] });
      focusCanvas();
    };
    box.querySelector("#ghost-edit-cancel").addEventListener("click", () => closeGhostEdit());
    box.querySelector("#ghost-edit-accept").addEventListener("click", doAccept);
    inputs.forEach((inp, index) => {
      inp.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          event.preventDefault(); event.stopPropagation(); closeGhostEdit(); return;
        }
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
          event.preventDefault(); event.stopPropagation(); doAccept(); return;
        }
        if (event.key === "Enter" && !event.shiftKey && inp.tagName !== "TEXTAREA" && index === inputs.length - 1) {
          event.preventDefault(); event.stopPropagation(); doAccept(); return;
        }
        if (event.key === "Enter" && inp.tagName === "TEXTAREA" && !event.shiftKey && !event.ctrlKey && !event.metaKey) {
          // Textarea keeps newlines; Ctrl+Enter or the button accepts.
        }
      });
    });
    if (inputs[0]) { inputs[0].focus(); if (inputs[0].select) inputs[0].select(); }
  }

  /* ---- talk line ---- */

  function resizeTalkInput() {
    const input = el("talk-input");
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(96, input.scrollHeight)}px`;
  }

  function updateTalkChip() {
    const chip = el("talk-anchor");
    const prompt = el("talk-prompt");
    if (chip) chip.textContent = actions.anchorChipText ? actions.anchorChipText(talkAnchor) : "@view";
    if (prompt) {
      if (talkMode === "remember") {
        prompt.textContent = "Remember rule ›";
      } else {
        prompt.textContent = "›";
      }
    }
  }

  function startTalk(anchorOverride, options = {}) {
    const talk = el("talk");
    const input = el("talk-input");
    if (!talk || !input) return;
    // Talking with nobody to answer wastes the typing; setup is the next step.
    if ((options.mode || "talk") === "talk" && !loadProviderConfig()) {
      notify("No partner yet: add a provider here, then Space talks to it");
      openSetup();
      return;
    }
    talkMode = options.mode || "talk";
    talkAnchor = anchorOverride || (actions.anchorFromSelection ? actions.anchorFromSelection() : { kind: "view" });
    talkMentions = new Set();
    input.value = options.prefill != null ? options.prefill : (talkMode === "talk" ? talkDraft : "");
    talkDraft = "";
    document.body.classList.add("talking");
    talk.hidden = false;
    updateTalkChip();
    resizeTalkInput();
    input.focus();
    const len = input.value.length;
    input.setSelectionRange(len, len);
    hideTalkSuggest();
    if (options.selectAll && input.select) input.select();
  }

  function closeTalk({ keepDraft = true } = {}) {
    const talk = el("talk");
    const input = el("talk-input");
    if (!talk) return;
    if (keepDraft && input && talkMode === "talk") talkDraft = input.value;
    else talkDraft = "";
    talk.hidden = true;
    document.body.classList.remove("talking");
    hideTalkSuggest();
    if (reviewOpen) {
      const rv = el("review");
      if (rv) rv.focus();
    } else {
      focusCanvas();
    }
  }

  function talkInputText() {
    const input = el("talk-input");
    return input ? input.value : "";
  }

  function mentionsIn(text) {
    const ids = new Set(talkMentions);
    for (const id of parseMentions(text, store.state)) ids.add(id);
    return [...ids];
  }

  function hideTalkSuggest() {
    const box = el("talk-suggest");
    if (box) { box.hidden = true; box.innerHTML = ""; }
    talkSuggestions = [];
    talkSuggestRange = null;
  }

  function updateTalkSuggest() {
    const input = el("talk-input");
    const box = el("talk-suggest");
    if (!input || !box) return;
    const before = input.value.slice(0, input.selectionStart);
    const m = before.match(/#([A-Za-z0-9_-]*)$/);
    if (!m) { hideTalkSuggest(); return; }
    const query = m[1].toLowerCase();
    const nodes = store.state.nodes.filter(n => {
      const id = (n.header || nodeSourceId(n) || "").toLowerCase();
      return !query || id.includes(query) || (n.text || "").toLowerCase().includes(query);
    }).slice(0, 6);
    if (!nodes.length) { hideTalkSuggest(); return; }
    talkSuggestions = nodes;
    talkSuggestIndex = 0;
    talkSuggestRange = { start: input.selectionStart - m[0].length, end: input.selectionStart };
    box.innerHTML = nodes.map((n, i) => `<div class="find-row${i === talkSuggestIndex ? " active" : ""}" data-index="${i}"><div class="find-title">${escapeHtmlSafe(nodeLabel(n))}</div><div class="find-snippet">${escapeHtmlSafe((n.text || "").replace(/\s+/g, " ").slice(0, 90))}</div></div>`).join("");
    box.hidden = false;
    box.querySelectorAll(".find-row").forEach(row => {
      row.addEventListener("mousedown", (event) => {
        event.preventDefault();
        chooseTalkSuggestion(Number(row.dataset.index));
      });
    });
  }

  function chooseTalkSuggestion(index) {
    const input = el("talk-input");
    const node = talkSuggestions[index];
    if (!input || !node || !talkSuggestRange) return;
    const label = node.header || nodeSourceId(node) || `#${node.id}`;
    const text = input.value;
    const range = { start: talkSuggestRange.start, end: talkSuggestRange.end };
    const next = text.slice(0, range.start) + "#" + label + " " + text.slice(range.end);
    input.value = next;
    talkMentions.add(node.id);
    hideTalkSuggest();
    input.focus();
    const pos = range.start + label.length + 2;
    input.setSelectionRange(pos, pos);
    resizeTalkInput();
  }

  function talkHistoryPush(text) {
    if (!text) return;
    talkHistory = talkHistory.filter(x => x !== text);
    talkHistory.push(text);
    if (talkHistory.length > 50) talkHistory.shift();
    talkHistoryIndex = talkHistory.length;
  }

  function bindTalkEvents() {
    const input = el("talk-input");
    if (!input) return;
    input.addEventListener("input", () => { resizeTalkInput(); updateTalkSuggest(); });
    input.addEventListener("keydown", (event) => {
      event.stopPropagation();
      const suggestionsVisible = talkSuggestions.length > 0;
      if (event.key === "Escape") {
        event.preventDefault();
        if (suggestionsVisible) { hideTalkSuggest(); return; }
        closeTalk();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "c" && agent && agent.state().running) {
        event.preventDefault();
        agent.stopRun();
        return;
      }
      if (event.key === "Tab" && suggestionsVisible) {
        event.preventDefault();
        chooseTalkSuggestion(talkSuggestIndex);
        return;
      }
      if (event.key === "ArrowDown" && suggestionsVisible) {
        event.preventDefault();
        talkSuggestIndex = Math.min(talkSuggestions.length - 1, talkSuggestIndex + 1);
        renderTalkSuggestActive();
        return;
      }
      if (event.key === "ArrowUp" && suggestionsVisible) {
        event.preventDefault();
        talkSuggestIndex = Math.max(0, talkSuggestIndex - 1);
        renderTalkSuggestActive();
        return;
      }
      if (event.key === "Backspace" && input.value === "" && talkAnchor && talkAnchor.kind !== "tree") {
        event.preventDefault();
        talkAnchor = { kind: "tree", label: "tree" };
        updateTalkChip();
        return;
      }
      if (event.key === "ArrowUp" && !suggestionsVisible && input.selectionStart === 0) {
        event.preventDefault();
        if (talkHistory.length && talkHistoryIndex > 0) {
          talkHistoryIndex--;
          input.value = talkHistory[talkHistoryIndex] || "";
          resizeTalkInput();
        }
        return;
      }
      if (event.key === "ArrowDown" && !suggestionsVisible && input.selectionStart === input.value.length) {
        event.preventDefault();
        if (talkHistoryIndex < talkHistory.length - 1) {
          talkHistoryIndex++;
          input.value = talkHistory[talkHistoryIndex] || "";
        } else {
          talkHistoryIndex = talkHistory.length;
          input.value = "";
        }
        resizeTalkInput();
        return;
      }
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        if (suggestionsVisible) { chooseTalkSuggestion(talkSuggestIndex); return; }
        submitTalk();
        return;
      }
    });
  }

  function renderTalkSuggestActive() {
    const box = el("talk-suggest");
    if (!box) return;
    box.querySelectorAll(".find-row").forEach((row, i) => {
      row.classList.toggle("active", i === talkSuggestIndex);
      if (i === talkSuggestIndex) row.scrollIntoView({ block: "nearest" });
    });
  }

  function submitTalk() {
    const input = el("talk-input");
    const text = input ? input.value.trim() : "";
    if (!text) { closeTalk(); return; }
    talkHistoryPush(text);
    const mentions = mentionsIn(text);
    if (talkMode === "remember") {
      agent.remember(text);
      closeTalk({ keepDraft: false });
      return;
    }
    const anchor = talkAnchor || (actions.anchorFromSelection ? actions.anchorFromSelection() : { kind: "view" });
    actions.addThreadMessage(actions.threadAnchorOf(anchor), "you", text, mentions);
    if (anchor.kind === "item" && anchor.itemId) {
      ui.thinkingItemIds = ui.thinkingItemIds || new Set();
      ui.thinkingItemIds.add(anchor.itemId);
      requestRender();
    }
    if (agent.state().running) {
      agent.queuedSteering({ text, anchor });
      notify("Sent steering to the partner");
      input.value = "";
      resizeTalkInput();
      return;
    }
    closeTalk({ keepDraft: false });
    agent.runAgent({
      userText: `The user says (anchor: ${actions.describeAnchor(anchor)}):\n${text}`,
      anchor, kind: "talk"
    });
  }

  /* ---- review list ---- */

  function refreshReviewRows() {
    const filterEl = el("review-filter");
    const raw = filterEl ? filterEl.value.trim().toLowerCase() : "";
    const terms = raw.split(/\s+/).filter(Boolean);
    const flags = terms.filter(t => ["pending", "accepted", "rejected", "stale"].includes(t));
    const texts = terms.filter(t => !flags.includes(t));
    const proposals = [...(store.state.proposals || [])].sort((a, b) => {
      if ((b.createdAt || 0) !== (a.createdAt || 0)) return (b.createdAt || 0) - (a.createdAt || 0);
      return String(b.id).localeCompare(String(a.id));
    });
    const groups = [];
    for (const p of proposals) {
      const items = (p.items || []).filter(it => {
        const stale = itemIsStale(store.state, p, it);
        const st = it.status === "pending" && stale ? "stale" : (it.autoWithdrawn ? "stale" : it.status);
        if (flags.length && !flags.includes(st)) return false;
        if (!texts.length) return true;
        const hay = `${p.title} ${p.reason} ${itemOpLabel(it)} ${itemSummary(store.state, p, it)}`.toLowerCase();
        return texts.every(t => hay.includes(t));
      });
      if (items.length) groups.push({ proposal: p, items });
    }
    const rows = [];
    const flat = [];
    for (const g of groups) {
      const folded = reviewFolded.has(g.proposal.id);
      for (const it of g.items) {
        if (!folded) flat.push({ proposal: g.proposal, item: it });
      }
      rows.push({ group: g, folded });
    }
    reviewRows = flat;
    if (reviewActive >= flat.length) reviewActive = Math.max(0, flat.length - 1);
    return { groups: rows, flat };
  }

  function renderReview() {
    const title = el("review-title");
    const list = el("review-list");
    if (!list) return;
    const { groups, flat } = refreshReviewRows();
    const pending = pendingCount(store.state);
    if (title) title.textContent = `Review · ${groups.length} proposal${groups.length === 1 ? "" : "s"} · ${flat.length} item${flat.length === 1 ? "" : "s"}${pending ? ` · ${pending} pending` : ""}`;
    if (!groups.length) {
      list.innerHTML = `<div class="review-empty">No partner proposals match this filter</div>`;
      return;
    }
    let html = "";
    let flatIndex = 0;
    for (const row of groups) {
      const p = row.group.proposal;
      const age = p.createdAt ? relTime(p.createdAt) : "";
      html += `<div class="review-proposal-head" data-proposal-id="${escapeHtmlSafe(p.id)}"><button type="button" class="btn btn-secondary" data-fold-toggle="${escapeHtmlSafe(p.id)}" style="padding:1px 5px">${row.folded ? "▸" : "▾"}</button> ${p.clr != null ? escapeHtmlSafe(CLR_GLYPHS[p.clr] || "") + " " : ""}${escapeHtmlSafe(p.title)}<span class="meta">${row.group.items.length} item${row.group.items.length === 1 ? "" : "s"}${age ? ` · ${escapeHtmlSafe(age)}` : ""}</span></div>`;
      if (row.folded) continue;
      if (p.reason) html += `<div class="review-proposal-why">${escapeHtmlSafe(p.reason)}</div>`;
      for (const it of row.group.items) {
        const idx = flatIndex++;
        const stale = itemIsStale(store.state, p, it);
        const statusLabel = stale && it.status === "pending" ? "stale" : (it.autoWithdrawn ? "withdrawn" : it.status);
        const staleNote = stale && it.status === "pending" ? ` · ${staleReason(store.state, p, it) || "stale"}` : (it.decisionReason ? ` · ${it.decisionReason}` : "");
        html += `<div class="review-row${stale ? " stale" : ""}${idx === reviewActive ? " active" : ""}" data-index="${idx}" data-item-id="${escapeHtmlSafe(it.id)}"><span class="op">${escapeHtmlSafe(itemOpLabel(it))}</span><span class="summary">${escapeHtmlSafe(itemSummary(store.state, p, it))}${it.reason ? `<span class="why">${escapeHtmlSafe(it.reason)}</span>` : ""}</span><span class="status">${escapeHtmlSafe(statusLabel + staleNote)}</span></div>`;
      }
    }
    list.innerHTML = html;
    list.querySelectorAll("[data-fold-toggle]").forEach(btn => {
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        toggleReviewFold(btn.dataset.foldToggle);
      });
    });
    list.querySelectorAll(".review-row").forEach(row => {
      row.addEventListener("click", () => {
        reviewActive = Number(row.dataset.index);
        renderReview();
      });
      row.addEventListener("dblclick", () => {
        reviewActive = Number(row.dataset.index);
        const target = reviewRows[reviewActive];
        if (target) {
          ui.reviewItemId = target.item.id;
          closeReview();
          actions.focusItem(target.item.id);
        }
      });
    });
    const active = list.querySelector(".review-row.active");
    if (active) active.scrollIntoView({ block: "nearest" });
  }

  function relTime(at) {
    const s = Math.max(0, Math.round((Date.now() - at) / 1000));
    if (s < 60) return "just now";
    const m = Math.round(s / 60);
    if (m < 60) return `${m} min ago`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} h ago`;
    return `${Math.round(h / 24)} d ago`;
  }

  function toggleReviewFold(proposalId) {
    if (reviewFolded.has(proposalId)) reviewFolded.delete(proposalId);
    else reviewFolded.add(proposalId);
    renderReview();
  }

  function openReview() {
    const overlay = el("review");
    if (!overlay) return;
    reviewOpen = true;
    overlay.hidden = false;
    renderReview();
    overlay.focus();
    requestRender();
  }

  function closeReview() {
    const overlay = el("review");
    reviewOpen = false;
    if (overlay) overlay.hidden = true;
    focusCanvas();
    requestRender();
  }

  function reviewActiveItem() {
    renderReviewSoft();
    return reviewRows[reviewActive] || null;
  }

  function renderReviewSoft() {
    if (!reviewOpen) return;
    // kept separate to avoid rebuilding while reading the active row in handlers
  }

  function acceptFocusedDirect(itemId) {
    const previous = ui.reviewItemId;
    ui.reviewItemId = itemId;
    const ok = actions.acceptFocused(itemId);
    if (!ok) ui.reviewItemId = previous;
    return ok;
  }

  function rejectFocusedDirect(itemId) {
    const previous = ui.reviewItemId;
    ui.reviewItemId = itemId;
    const ok = actions.rejectFocused(itemId);
    if (!ok) ui.reviewItemId = previous;
    return ok;
  }

  function bindReviewEvents() {
    const overlay = el("review");
    const filter = el("review-filter");
    if (!overlay) return;
    overlay.tabIndex = -1;
    if (filter) filter.addEventListener("input", () => { reviewActive = 0; renderReview(); });
    overlay.addEventListener("keydown", (event) => {
      const target = event.target;
      const inFilter = target === filter;
      if (event.key === "Escape") {
        event.preventDefault(); event.stopPropagation();
        if (inFilter) { overlay.focus(); return; }
        closeReview(); return;
      }
      if (!inFilter && event.key === "/") {
        event.preventDefault(); event.stopPropagation();
        if (filter) { filter.focus(); filter.select(); }
        return;
      }
      if (inFilter) {
        if (event.key === "Enter") {
          event.preventDefault(); event.stopPropagation();
          const row = reviewRows[reviewActive];
          if (!row) return;
          if (acceptFocusedDirect(row.item.id)) renderReview();
        }
        return;
      }
      const key = event.key;
      if (key === "A") {
        event.preventDefault(); event.stopPropagation();
        const row = reviewRows[reviewActive];
        if (!row) return;
        const previous = ui.reviewItemId;
        ui.reviewItemId = row.item.id;
        const ok = actions.acceptProposalFocused();
        if (!ok) ui.reviewItemId = previous;
        renderReview();
        return;
      }
      if (key === "X") {
        event.preventDefault(); event.stopPropagation();
        const row = reviewRows[reviewActive];
        if (!row) return;
        const previous = ui.reviewItemId;
        ui.reviewItemId = row.item.id;
        const ok = actions.rejectProposalFocused();
        if (!ok) ui.reviewItemId = previous;
        renderReview();
        return;
      }
      if (key === "j" || key === "ArrowDown") {
        event.preventDefault(); event.stopPropagation();
        if (reviewRows.length) { reviewActive = Math.min(reviewRows.length - 1, reviewActive + 1); renderReview(); }
        return;
      }
      if (key === "k" || key === "ArrowUp") {
        event.preventDefault(); event.stopPropagation();
        if (reviewRows.length) { reviewActive = Math.max(0, reviewActive - 1); renderReview(); }
        return;
      }
      if (key === "z") {
        event.preventDefault(); event.stopPropagation();
        reviewPendingZ = true;
        setTimeout(() => { reviewPendingZ = false; }, 700);
        return;
      }
      if (key === "a" && reviewPendingZ) {
        event.preventDefault(); event.stopPropagation();
        reviewPendingZ = false;
        const row = reviewRows[reviewActive];
        if (row) toggleReviewFold(row.proposal.id);
        return;
      }
      if (key === "Enter") {
        event.preventDefault(); event.stopPropagation();
        const row = reviewRows[reviewActive];
        if (!row) return;
        if (acceptFocusedDirect(row.item.id)) renderReview();
        return;
      }
      if (key === "x" || key === "Delete" || key === "Backspace") {
        event.preventDefault(); event.stopPropagation();
        const row = reviewRows[reviewActive];
        if (!row) return;
        if (rejectFocusedDirect(row.item.id)) renderReview();
        return;
      }
      if (key === " ") {
        event.preventDefault(); event.stopPropagation();
        const row = reviewRows[reviewActive];
        if (!row) return;
        closeReview();
        startTalk({ kind: "item", itemId: row.item.id, proposalId: row.proposal.id, label: itemSummary(store.state, row.proposal, row.item).slice(0, 16) });
        return;
      }
      if (key === "o") {
        event.preventDefault(); event.stopPropagation();
        const row = reviewRows[reviewActive];
        if (!row) return;
        closeReview();
        ui.reviewItemId = row.item.id;
        actions.focusItem(row.item.id);
        focusCanvas();
        return;
      }
    });
  }

  /* ---- transcript ---- */

  function renderTranscript() {
    const list = el("transcript-list");
    if (!list) return;
    const entries = [];
    for (const t of store.state.threads || []) {
      for (const m of t.messages || []) {
        entries.push({ thread: t, message: m });
      }
    }
    entries.sort((a, b) => (a.message.at || 0) - (b.message.at || 0));
    transcriptRows = entries;
    if (transcriptActive >= entries.length) transcriptActive = Math.max(0, entries.length - 1);
    if (!entries.length) {
      list.innerHTML = `<div class="review-empty">No partner conversation yet. Press Space to talk.</div>`;
      return;
    }
    list.innerHTML = entries.map((e, i) => {
      const t = e.thread;
      let label = "";
      if (t.anchor && t.anchor.node != null) label = labelOfNode(t.anchor.node);
      else if (t.anchor && t.anchor.link != null) label = linkLabel(linkById(t.anchor.link));
      else if (t.anchor && t.anchor.proposal != null) label = `proposal ${t.anchor.proposal}`;
      else label = "tree";
      return `<div class="transcript-message${i === transcriptActive ? " active" : ""}" data-index="${i}">
        <div class="who">${e.message.by === "partner" ? "Partner" : "You"}${label ? ` · @${escapeHtmlSafe(label)}` : ""}</div>
        <div class="text">${messageHtml(e.message.text, e.message.mentions, store.state)}</div>
      </div>`;
    }).join("");
    list.querySelectorAll(".chip-link").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.nodeId);
        jumpToNode(id);
      });
    });
    const active = list.querySelector(".transcript-message.active");
    if (active) active.scrollIntoView({ block: "nearest" });
  }

  function openTranscript() {
    const panel = el("transcript");
    if (!panel) return;
    transcriptOpen = true;
    panel.hidden = false;
    document.documentElement.classList.add("transcript-open");
    document.body.classList.add("transcript-open");
    renderTranscript();
    panel.tabIndex = -1;
    panel.focus();
  }

  function closeTranscript() {
    const panel = el("transcript");
    transcriptOpen = false;
    if (panel) panel.hidden = true;
    document.documentElement.classList.remove("transcript-open");
    document.body.classList.remove("transcript-open");
    focusCanvas();
  }

  function toggleTranscript() {
    if (transcriptOpen) closeTranscript();
    else openTranscript();
  }

  function bindTranscriptEvents() {
    const panel = el("transcript");
    if (!panel) return;
    const closeBtn = el("transcript-close");
    if (closeBtn) closeBtn.addEventListener("click", () => closeTranscript());
    panel.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeTranscript(); return; }
      if (event.key === "j" || event.key === "ArrowDown") {
        event.preventDefault(); event.stopPropagation();
        if (transcriptRows.length) { transcriptActive = Math.min(transcriptRows.length - 1, transcriptActive + 1); renderTranscript(); }
        return;
      }
      if (event.key === "k" || event.key === "ArrowUp") {
        event.preventDefault(); event.stopPropagation();
        if (transcriptRows.length) { transcriptActive = Math.max(0, transcriptActive - 1); renderTranscript(); }
        return;
      }
      if (event.key === "Enter") {
        const row = transcriptRows[transcriptActive];
        if (row && row.message.mentions && row.message.mentions.length) {
          event.preventDefault(); event.stopPropagation();
          jumpToNode(row.message.mentions[0]);
        }
      }
    });
  }

  /* ---- provider setup ---- */

  function openSetup() {
    const overlay = el("partner-setup");
    if (!overlay) return;
    // There is nothing to remove before a provider is saved.
    el("partner-setup-clear").hidden = !loadProviderConfig();
    const cfg = loadProviderConfig() || { baseUrl: PARTNER_DEFAULTS.baseUrl, model: PARTNER_DEFAULTS.model, token: "" };
    const base = el("partner-base-url");
    const model = el("partner-model");
    const token = el("partner-token");
    if (base) base.value = cfg.baseUrl;
    if (model) model.value = cfg.model;
    if (token) token.value = cfg.token || "";
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    if (base) base.focus();
  }

  function closeSetup() {
    const overlay = el("partner-setup");
    if (overlay) { overlay.hidden = true; overlay.setAttribute("aria-hidden", "true"); }
    focusCanvas();
  }

  function bindSetupEvents() {
    const overlay = el("partner-setup");
    if (!overlay) return;
    const close = () => closeSetup();
    const closeBtn = el("partner-setup-close");
    if (closeBtn) closeBtn.addEventListener("click", close);
    const saveBtn = el("partner-setup-save");
    if (saveBtn) saveBtn.addEventListener("click", () => {
      const baseUrl = (el("partner-base-url").value || "").trim();
      const model = (el("partner-model").value || "").trim();
      const token = (el("partner-token").value || "").trim();
      if (!baseUrl || !model) { notify("Provider needs a base URL and a model id"); return; }
      saveProviderConfig({ baseUrl, model, token });
      if (agent) agent.resetConversation();
      onProviderChange({ removed: false, model });
      closeSetup();
      refreshStatus();
      notify(`Partner provider: ${model}`);
    });
    const clearBtn = el("partner-setup-clear");
    if (clearBtn) clearBtn.addEventListener("click", () => {
      saveProviderConfig(null);
      if (agent) agent.resetConversation();
      onProviderChange({ removed: true });
      closeSetup();
      refreshStatus();
      notify("Partner provider removed");
    });
    overlay.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeSetup(); }
    });
    overlay.addEventListener("click", (event) => { if (event.target === overlay) closeSetup(); });
  }

  /* ---- partner marks and focus jump ---- */

  function toggleMarks() {
    ui.partnerMarks = ui.partnerMarks === false ? true : false;
    document.documentElement.classList.toggle("partner-marks-hidden", ui.partnerMarks === false);
    requestRender();
    if (actions.refreshPanels) actions.refreshPanels();
    updateCursor();
  }

  function jumpPartner() {
    if (atPartnerFocus && jumpBack) {
      const back = jumpBack;
      jumpBack = null;
      atPartnerFocus = false;
      if (back.transform && getRenderer() && getRenderer().setTransform) getRenderer().setTransform(back.transform);
      if (back.selection && opts.restoreSelection) opts.restoreSelection(back.selection);
      requestRender();
      return;
    }
    let targets = Array.isArray(lastPartnerTargets) ? lastPartnerTargets.slice() : [];
    if (!targets.length && status.reading) {
      targets = status.reading.filter(v => typeof v === "number").map(id => ({ type: "node", id }));
    }
    if (!targets.length) { notify("The partner has not pointed anywhere yet"); return; }
    const r = getRenderer();
    jumpBack = {
      transform: r && r.getTransform ? r.getTransform() : null,
      selection: { nodeId: ui.nodeId, nodeIds: [...(ui.nodeIds || [])], linkId: ui.linkId }
    };
    atPartnerFocus = true;
    const t = targets.find(x => x.type === "node" && nodeById(x.id)) ||
      targets.find(x => x.type === "link" && linkById(x.id));
    if (!t) { notify("The partner's target is gone"); return; }
    if (t.type === "node") jumpToNode(t.id);
    else if (t.type === "link" && jumpToLink) jumpToLink(t.id);
    requestRender();
  }

  function stripChipSpecs() {
    const out = [];
    if (ui.partnerMarks === false) {
      out.push({
        key: "partner-marks", className: "partner-hidden", title: "Show partner marks (\\)",
        text: "Partner marks hidden ×", click: () => toggleMarks()
      });
    }
    // The walk hides ghosts on purpose; saying they are hidden would read as a fault.
    if (ui.partnerMarks !== false && !ui.walking) {
      const vis = ghostVisibility(store.state, store.getViewModel(), ui);
      if (vis.hiddenCount > 0) {
        out.push({
          key: "partner-hidden", className: "partner-marks",
          title: "Jump to hidden partner items (])",
          text: `${vis.hiddenCount} partner item${vis.hiddenCount === 1 ? "" : "s"} hidden`,
          click: () => actions.nextPending(1)
        });
      }
    }
    return out;
  }

  function handleEscape() {
    const setup = el("partner-setup");
    if (setup && !setup.hidden) { closeSetup(); return true; }
    const edit = el("ghost-edit");
    if (edit && !edit.hidden) { closeGhostEdit(); return true; }
    const talk = el("talk");
    if (talk && !talk.hidden) { closeTalk(); return true; }
    if (reviewOpen) { closeReview(); return true; }
    if (transcriptOpen) { closeTranscript(); return true; }
    return false;
  }

  /* True when the canvas already shows the whole change: a new card, or a word diff
     of text, header or kind, at a zoom where cards show their text. */
  function changeIsOnCanvas(it, scale) {
    if (scale < BA.COMPACT_THRESHOLD) return false;
    if (it.op === "addNode") return !!it.node && it.node.type !== "gate";
    if (it.op !== "editNode") return false;
    const node = nodeById(it.node), patch = it.patch || {};
    // A kind change takes the header's place on the card, so both at once need words.
    return !!node && node.type !== "gate" && !("header" in patch && "kind" in patch) &&
      Object.keys(patch).every(k => ["text", "header", "kind"].includes(k));
  }

  /* The focused ghost's card: what accepting it changes and the partner's reason,
     beside the ghost, so Enter and x are a judgement and not a guess. */
  function renderGhostCard() {
    const card = el("ghost-card");
    if (!card) return;
    const found = ui.reviewItemId != null ? BA.itemById(store.state, ui.reviewItemId) : null;
    const r = getRenderer();
    const pt = found ? BA.ghostAnchorPoint(store.state, found.proposal, found.item) : null;
    if (!found || !pt || !r || !r.getTransform || reviewOpen || ui.walking || ui.partnerMarks === false ||
        document.body.classList.contains("presenting") || !el("ghost-edit").hidden) {
      card.hidden = true;
      return;
    }
    const { proposal: p, item: it } = found;
    const stale = it.status === "pending" && itemIsStale(store.state, p, it);
    const why = it.reason || p.reason || "";
    // Tab shows an older version on the canvas; the card shows the same one.
    const v = ui.ghostVersion && ui.ghostVersion.itemId === it.id ? ui.ghostVersion : null;
    const total = (Array.isArray(it.history) ? it.history.length : 0) + 1;
    const shown = v ? Object.assign({}, it, v.snapshot, { id: it.id }) : it;
    const op = `<span class="op">${escapeHtmlSafe(itemOpLabel(shown))}</span>`;
    const onCanvas = changeIsOnCanvas(shown, r.getTransform().k);
    card.innerHTML =
      `<div class="ghost-card-head">${escapeHtmlSafe(p.title || "Partner proposal")}${onCanvas ? op : ""}</div>` +
      (v ? `<div class="ghost-card-stale">Version ${total - v.index} of ${total}, an older one: Tab shows the next, Enter accepts only the newest</div>` : "") +
      (onCanvas ? "" : `<div class="ghost-card-change">${op} ${escapeHtmlSafe(itemSummary(store.state, p, shown))}</div>`) +
      (why ? `<div class="ghost-card-why"><b>Why:</b> ${escapeHtmlSafe(why)}</div>` : "") +
      (stale ? `<div class="ghost-card-stale">↻ ${escapeHtmlSafe(staleReason(store.state, p, it) || "the tree changed since the partner proposed this")}</div>` : "") +
      ghostCardKeys(stale);
    card.hidden = false;
    // Below the ghost, or above it when there is no room; inside the usable canvas.
    const t = r.getTransform();
    const targetId = BA.nodeTargetId(it);
    const node = it.op === "addNode" ? it.node : (targetId != null ? nodeById(targetId) : null);
    const half = node ? ((r.drawnSize(node.id) || BA.getSize(node)).h / 2) * t.k : 12;
    // Below the card tools when they show, so neither covers the other.
    const below = half + (node && node.id === ui.nodeId ? BA.NODE_TOOL_SLOT_H + 2 * BA.NODE_TOOL_GAP : 12);
    const sx = pt.x * t.k + t.x, sy = pt.y * t.k + t.y;
    const usable = BA.viewport.usableRect;
    const w = card.offsetWidth, h = card.offsetHeight;
    const left = Math.max(12, Math.min(sx - w / 2, usable.right - w - 12));
    let top = sy + below;
    if (top + h > usable.bottom - 52) top = sy - half - 12 - h;
    card.style.left = `${Math.round(left)}px`;
    card.style.top = `${Math.round(Math.max(52, top))}px`;
  }

  /* The decision keys, from the footer's own list, on the card itself: the footer
     drops hints that do not fit, and on a narrow screen reject went first. */
  function ghostCardKeys(stale) {
    const cmds = getCommands();
    if (!cmds) return "";
    const ids = BA.KEY_HINTS[stale ? "stale" : "suggestion"].filter(id => !["partnerNext", "partnerPrev", "escape"].includes(id));
    return `<div class="ghost-card-keys">${ids.map(id => {
      const cmd = cmds.byId.get(id);
      const hint = id === "partnerTalk" ? "reply" : id === "partnerAcceptAll" ? "accept all" : cmd.hint;
      return `<span><kbd>${escapeHtmlSafe(cmd.kbd)}</kbd> ${escapeHtmlSafe(hint)}</span>`;
    }).join("")}</div>`;
  }

  function onRender() {
    if (actions.reconcile) actions.reconcile();
    refreshStatus();
    updateCursor();
    renderGhostCard();
  }

  function bindGlobal() {
    bindTalkEvents();
    bindReviewEvents();
    bindTranscriptEvents();
    bindSetupEvents();
    const chip = el("partner-chip");
    // Without a provider and with nothing to review, the chip is the way to setup.
    if (chip) chip.addEventListener("click", () => (!loadProviderConfig() && !pendingCount(store.state) ? openSetup() : openReview()));
    const toast = el("partner-toast");
    if (toast) toast.addEventListener("click", (event) => {
      const btn = event.target.closest && event.target.closest(".chip-link");
      if (btn) { jumpToNode(Number(btn.dataset.nodeId)); }
    });
    document.addEventListener("pointermove", resetToastTimer, { passive: true });
    document.addEventListener("keydown", resetToastTimer, true);
    window.addEventListener("resize", updateCursor);
    refreshStatus();
  }

  return {
    setStatus, getStatus, refreshStatus, updateCursor, partnerToast, resetToastTimer,
    pointAt, refreshAll, onRender,
    openGhostEdit, closeGhostEdit,
    startTalk, closeTalk, talkInputText, sendTalk: submitTalk,
    openReview, closeReview, isReviewOpen: () => reviewOpen, renderReview, toggleReviewFold,
    openTranscript, closeTranscript, toggleTranscript, isTranscriptOpen: () => transcriptOpen, renderTranscript,
    openSetup, closeSetup,
    toggleMarks, jumpPartner, stripChipSpecs, handleEscape,
    bindGlobal
  };
}

Object.assign(BA, { createPartnerViews, messageHtml });
})(window.BA = window.BA || {});
