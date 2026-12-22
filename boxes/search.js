(function (BA) {
const { escapeHtml, nodeLabel, KIND_LABELS, styleForKind, el } = BA;
/* One keyboard picker in the #find overlay, three uses:
   - open():          Find a card (/); filters apply; Enter reveals and selects it.
   - pickCard(opts):  choose a card for another action (a / Shift+A link).
   - openCommands():  run any command by name (:).
   Up/Down or Ctrl+J/K move the highlight, Enter picks, Esc closes. (Ctrl+N
   would be nicer, but browsers keep it for a new window.) */

function scoreNode(node, q, state) {
  const header = (node.header || (node.source && node.source.id) || "").toLowerCase();
  if (header === q) return 0;
  if (header.startsWith(q)) return 1;
  if (header.includes(q)) return 2;
  if ((node.text || "").toLowerCase().includes(q)) return 3;
  if (state) {
    const reservations = (state.reservations || []).filter(r => r.target && r.target.node === node.id);
    if (reservations.some(r => (r.text || "").toLowerCase().includes(q) || (r.settle || "").toLowerCase().includes(q))) return 4;
    const thread = (state.threads || []).find(t => t.anchor && t.anchor.node === node.id);
    if (thread && thread.messages.some(m => (m.text || "").toLowerCase().includes(q))) return 5;
    if ((node.references || []).some(r => (r.quote || "").toLowerCase().includes(q) || (r.source || "").toLowerCase().includes(q))) return 5;
  }
  return Infinity;
}

function scoreCommand(cmd, q) {
  const label = cmd.label.toLowerCase();
  if (cmd.name && cmd.name.startsWith(q)) return 0;
  if (label.startsWith(q)) return 0;
  if (label.includes(q)) return 1;
  if (cmd.id.toLowerCase().includes(q)) return 2;
  if ((cmd.help ? cmd.help.desc : cmd.title || "").toLowerCase().includes(q)) return 3;
  return Infinity;
}

function rank(items, q, score) {
  return items
    .map((item, index) => ({ item, index, score: q ? score(item, q) : 0 }))
    .filter(m => Number.isFinite(m.score))
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .map(m => m.item);
}

const NEXT_KEYS = { ArrowDown: 1, ArrowUp: -1 };
const CTRL_NEXT_KEYS = { j: 1, k: -1 };

function createSearch({ getState, getView, getKindFilter, getCommands, onPick, onClose }) {
  const overlay = el("find");
  const input = el("find-input");
  const list = el("find-results");
  const filters = el("find-filters");
  const prompt = el("find-prompt");
  const editedSelect = el("find-edited-filter");
  const questionsBox = el("find-questions");
  const notesBox = el("find-notes");
  const toolbar = el("toolbar");
  const FIND = { kind: "cards", filters: true, prompt: "/", placeholder: "Find a card by id or text…", choose: (n) => onPick(n.id) };
  let mode = FIND;
  let highlighted = 0;
  let current = [];
  let typedArg = null;
  let lastQuery = "";

  /* A card's own open reservations and those on the arrows into or out of it. */
  function hasOpenReservation(state, id) {
    const linkIds = new Set(state.links.filter(l => l.source === id || l.target === id).map(l => l.id));
    return (state.reservations || []).some(r => r.status === "open" && r.target &&
      (r.target.node === id || linkIds.has(r.target.link)));
  }

  function filteredNodes(m = mode) {
    const state = getState();
    const nodes = state.nodes;
    if (!m.filters) return nodes.filter(n => n.id !== m.exclude);
    const edited = editedSelect.value;
    const kind = getKindFilter ? getKindFilter() : null;
    const hasReservation = n => hasOpenReservation(state, n.id);
    const hasThread = n => (state.threads || []).some(t => t.anchor && t.anchor.node === n.id && t.messages && t.messages.length);
    return nodes.filter(n =>
      !(edited === "untouched" && n.touched) &&
      !(edited === "edited" && !n.touched) &&
      !(questionsBox.checked && !hasReservation(n)) &&
      !(notesBox.checked && !hasThread(n)) &&
      !(kind && n.kind !== kind));
  }

  /* An empty Find names the filters that hid the matches and how to clear them. */
  function emptyCards() {
    if (!mode.filters) return "No matching cards";
    const kind = getKindFilter ? getKindFilter() : null;
    const on = [
      kind && `${KIND_LABELS[kind] || kind} cards only (× on the Kind chip in the view strip clears it)`,
      editedSelect.value && editedSelect.selectedOptions[0].textContent.toLowerCase(),
      questionsBox.checked && "open reservations only",
      notesBox.checked && "threads only"
    ].filter(Boolean);
    return on.length ? `No matching cards with these filters: ${on.join("; ")}. Clear a filter to search every card.` : "No matching cards";
  }

  function cardRow(n, view) {
    const flags = [];
    if (mode.mark && mode.mark(n)) flags.push(`<span class="flag mark">${escapeHtml(mode.mark(n))}</span>`);
    if (view && (view.hiddenByFold.has(n.id) || view.legacyHidden.has(n.id))) flags.push('<span class="flag hidden">hidden</span>');
    if (view && view.hiddenByIsolation.has(n.id)) flags.push('<span class="flag iso">out of isolation</span>');
    // The kind's own colours, as in the legend: blue alone would read as a root cause.
    const style = styleForKind(n.kind);
    flags.push(`<span class="flag kind"><span class="legend-swatch" style="background:${style.fill};border-color:${style.border}"><span class="hdr" style="background:${style.headerFill}"></span></span>${escapeHtml(KIND_LABELS[n.kind] || n.kind)}</span>`);
    const state = getState();
    if (hasOpenReservation(state, n.id)) flags.push('<span class="flag q">? open reservation</span>');
    if ((state.threads || []).some(t => t.anchor && t.anchor.node === n.id && t.messages && t.messages.length)) flags.push('<span class="flag note">thread</span>');
    if (n.touched) flags.push('<span class="flag done">edited</span>');
    if (!n.source) flags.push('<span class="flag new">new</span>');
    const snippet = (n.text || "").replace(/\s+/g, " ").trim().slice(0, 130) || "(empty)";
    return `<div class="find-title">${escapeHtml(nodeLabel(n))} ${flags.join("")}</div>
      <div class="find-snippet">${escapeHtml(snippet)}</div>`;
  }

  function commandRow(cmd) {
    const key = cmd.kbd ? ` <kbd>${escapeHtml(cmd.kbd)}</kbd>` : "";
    const desc = cmd.help ? cmd.help.desc : cmd.title || "";
    const snippet = typedArg ? `Enter runs it with: ${typedArg}` : desc;
    return `<div class="find-title">${escapeHtml(cmd.label)}${key}</div>
      <div class="find-snippet">${escapeHtml(snippet)}</div>`;
  }

  /* ":expand E30 depth 2": the longest command name the line starts with, and
     the rest of the line as that command's argument. */
  function typedCommand(text) {
    const line = text.trim().replace(/\s+/g, " ");
    let best = null;
    for (const command of getCommands()) {
      const name = command.name;
      if (!name || !line.toLowerCase().startsWith(name + " ")) continue;
      if (!best || name.length > best.command.name.length) best = { command, arg: line.slice(name.length + 1) };
    }
    return best;
  }

  function renderResults() {
    const q = input.value.trim().toLowerCase();
    const state = getState();
    typedArg = null;
    const typed = mode.kind === "commands" ? typedCommand(input.value) : null;
    if (typed) { typedArg = typed.arg; current = [typed.command]; }
    else current = mode.kind === "commands"
      ? rank(getCommands().filter(c => c.palette !== false && c.label), q, scoreCommand)
      : rank(filteredNodes(), q, (n, query) => scoreNode(n, query, state));
    highlighted = Math.max(0, Math.min(highlighted, current.length - 1));
    if (!current.length) {
      list.innerHTML = `<div class="find-empty">${escapeHtml(mode.kind === "commands" ? "No matching commands" : emptyCards())}</div>`;
      return;
    }
    const view = getView ? getView() : null;
    list.innerHTML = current.map((item, i) =>
      `<div class="find-row${i === highlighted ? " active" : ""}" data-index="${i}">${
        mode.kind === "commands" ? commandRow(item) : cardRow(item, view)}</div>`).join("");
    const activeEl = list.querySelector(".find-row.active");
    if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
  }

  function show(nextMode) {
    mode = nextMode;
    filters.hidden = !mode.filters;
    prompt.textContent = mode.prompt;
    input.placeholder = mode.placeholder;
    overlay.classList.add("visible");
    if (toolbar) overlay.style.top = `${Math.round(toolbar.getBoundingClientRect().bottom + 8)}px`;
    input.value = "";
    highlighted = 0;
    renderResults();
    input.focus();
  }

  function close() {
    overlay.classList.remove("visible");
    onClose?.();
  }

  function pick(index) {
    const item = current[index];
    if (!item) return;
    if (mode === FIND) lastQuery = input.value.trim().toLowerCase();
    overlay.classList.remove("visible");
    if (mode.kind === "commands") { onClose?.(); item.run(typedArg == null ? undefined : typedArg); }
    else mode.choose(item);
  }

  /* n / N on the canvas: the card after (or before) currentId among the last
     Find query's matches, with the same filters. */
  function nextMatch(step, currentId) {
    if (!lastQuery) return null;
    const matches = rank(filteredNodes(FIND), lastQuery, (n, query) => scoreNode(n, query, getState()));
    if (!matches.length) return null;
    const at = matches.findIndex(n => n.id === currentId);
    const next = at < 0 ? (step > 0 ? 0 : matches.length - 1) : (at + step + matches.length) % matches.length;
    return matches[next].id;
  }

  input.addEventListener("input", () => { highlighted = 0; renderResults(); });
  input.addEventListener("keydown", (event) => {
    event.stopPropagation();
    const ctrl = event.ctrlKey || event.metaKey;
    const step = ctrl ? CTRL_NEXT_KEYS[event.key.toLowerCase()] : NEXT_KEYS[event.key];
    if (step) {
      event.preventDefault();
      highlighted = Math.max(0, Math.min(current.length - 1, highlighted + step));
      renderResults();
    } else if (event.key === "Enter") {
      event.preventDefault();
      pick(highlighted);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  });
  function filterChanged() { highlighted = 0; renderResults(); input.focus(); }
  editedSelect.addEventListener("change", filterChanged);
  questionsBox.addEventListener("change", filterChanged);
  notesBox.addEventListener("change", filterChanged);
  document.addEventListener("pointerdown", (event) => {
    if (overlay.classList.contains("visible") && !overlay.contains(event.target)) close();
  });
  list.addEventListener("click", (event) => {
    const row = event.target.closest(".find-row");
    if (row) pick(Number(row.dataset.index));
  });

  return {
    open: () => show(FIND),
    openReservations: () => { questionsBox.checked = true; show(FIND); },
    pickCard: ({ prompt, placeholder, exclude, mark, onChoose }) =>
      show({ kind: "cards", filters: false, prompt, placeholder, exclude, mark, choose: (n) => onChoose(n.id) }),
    openCommands: () => show({ kind: "commands", filters: false, prompt: ":", placeholder: "Run a command by name…" }),
    nextMatch,
    close,
    refresh: () => { if (overlay.classList.contains("visible")) renderResults(); },
    isOpen: () => overlay.classList.contains("visible")
  };
}
Object.assign(BA, { createSearch });
})(window.BA = window.BA || {});
