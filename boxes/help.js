/* Keybindings cheatsheet overlay (?, F1, or the Keys button). */

(function (BA) {
const SECTIONS = [
  {
    title: "Move & select",
    rows: [
      { command: "move" },
      { command: "extend" },
      { keys: ["Ctrl-click"], desc: "Add or remove a card from the selection" },
      { command: "selectAll" },
      { keys: ["Shift-click"], desc: "Link the primary selected card → clicked card" },
      { command: "escape" }
    ]
  },
  {
    title: "Cards and branches",
    rows: [
      { command: "fold" },
      { command: "isolate" },
      { command: "showAll" }
    ]
  },
  {
    title: "Edit a card",
    rows: [
      { command: "edit" },
      { command: "tab" },
      { command: "nudge" },
      { command: "delete" },
      { command: "addReservation" },
      { command: "addEvidence" }
    ]
  },
  {
    title: "Create and link",
    rows: [
      { command: "newOut" },
      { command: "newIn" },
      { command: "addGate" },
      { command: "linkTo" },
      { command: "linkFrom" },
      { command: "reverse" },
      { command: "toggleLoop" },
      { command: "togglePredicted" },
      { keys: ["double-click"], desc: "New card at that point on empty canvas" },
      { keys: ["card tools"], desc: "Tools under a card: fold, isolate, link" }
    ]
  },
  {
    title: "Yank & paste",
    rows: [
      { command: "yank" },
      { command: "paste" }
    ]
  },
  {
    title: "Find",
    rows: [
      { command: "find" },
      { keys: ["Enter in Find"], desc: "Reveal, select and centre the card" },
      { command: "findReservations" },
      { keys: ["Ctrl+J", "Ctrl+K"], desc: "Next or previous row in a list (arrows too)" },
      { command: "searchNext" }
    ]
  },
  {
    title: "View",
    rows: [
      { command: "legend" },
      { command: "present" },
      { keys: ["drag background", "wheel"], desc: "Pan and zoom with the mouse" },
      { command: "zoomIn" },
      { command: "zoomOut" },
      { command: "fit" },
      { command: "focus" }
    ]
  },
  {
    title: "Review",
    rows: [
      { keys: ["t", "T", ":walk …"], desc: "Walk the tree one effect and its causes at a time; T aloud" },
      { keys: ["y", "n", "s", "j", "k"], desc: "Walk: holds, doubt, skip; next, previous" },
      { keys: ["+", "o", "Enter", "1–8"], desc: "Add card, not needed, make SUM, other doubt" },
      { keys: [":gaps", ":coverage", ":voice"], desc: "Gaps; coverage; voice and listening" }
    ]
  },
  {
    title: "Partner",
    rows: [
      { command: "partnerTalk" },
      { keys: ["q", "w", "e", "f"], desc: "Question, wording, expand, evidence" },
      { keys: ["]", "["], desc: "Next, previous ghost: a proposed change" },
      { keys: ["Enter", "x", "i"], desc: "On a ghost: accept, reject, or edit it first" },
      { keys: ["A", "X"], desc: "On a ghost: decide its whole proposal" },
      { keys: ["r", "Tab"], desc: "On a ghost: rebase if stale, flip versions" },
      { keys: ["R", "Shift+Space"], desc: "Review list; full transcript" },
      { keys: ["'", "\\"], desc: "Jump to the partner's focus; hide its marks" },
      { command: "partnerStop" },
      { keys: [":partner …"], desc: "setup, quiet, watch, drive; also :remember, :core, :loops, :trim, :group" }
    ]
  },
  {
    title: "History & files",
    rows: [
      { command: "palette" },
      { command: "undo" },
      { command: "redo" },
      { command: "import" },
      { command: "exportJson" },
      { command: "exportChanges" },
      { command: "theme" },
      { command: "reset" },
      { command: "help" }
    ]
  }
];

function resolveRows(section, byId) {
  return section.rows.map(spec => {
    if (!spec.command) return spec;
    const cmd = byId.get(spec.command);
    if (!cmd) return null;
    const help = cmd.help || {};
    return {
      keys: help.keys || (cmd.kbd ? [cmd.kbd] : [cmd.label]),
      desc: help.desc || cmd.title || cmd.label
    };
  }).filter(Boolean);
}

function buildHelpModel(list) {
  const byId = new Map((list || []).map(c => [c.id, c]));
  return SECTIONS.map(section => ({
    title: section.title,
    rows: resolveRows(section, byId)
  }));
}

/* Split the sections, in reading order, into three columns whose tallest is as
   short as possible. `heights` are the sections' rendered heights; without
   them a row counts as its longer side: the description at about 40
   characters a line, or the key chips at about 22. */
function helpColumns(model, count = 3, heights = null) {
  const rowLines = r => Math.max(Math.ceil(r.desc.length / 40), Math.ceil(r.keys.reduce((n, k) => n + k.length + 3, 0) / 22));
  const weights = heights || model.map(s => 2 + s.rows.reduce((w, r) => w + rowLines(r), 0));
  const sum = (from, to) => weights.slice(from, to).reduce((a, b) => a + b, 0);
  let best = null;
  const n = model.length;
  for (let i = 1; i < n; i++) {
    for (let j = i + 1; j <= (count > 2 ? n - 1 : i + 1); j++) {
      const tallest = Math.max(sum(0, i), sum(i, j), sum(j, n));
      if (!best || tallest < best.tallest) best = { tallest, cuts: [i, j] };
    }
  }
  if (!best) return [model];
  const [i, j] = best.cuts;
  return [model.slice(0, i), model.slice(i, j), model.slice(j)];
}

function createHelp({ commands, onClose } = {}) {
  const overlay = BA.el("help");
  const body = BA.el("help-body");
  const closeBtn = BA.el("help-close");
  const list = commands ? (commands.list || [...commands.byId.values()]) : [];
  const model = buildHelpModel(list);

  const sectionHtml = section => {
    const items = section.rows;
    return `
    <section class="help-section">
      <h4>${section.title}</h4>
      <div class="help-rows">
        ${items.map(item => `
          <div class="help-row">
            <div class="help-keys">${item.keys.map(k => `<kbd>${k}</kbd>`).join(" ")}</div>
            <div class="help-desc">${item.desc}</div>
          </div>
        `).join("")}
      </div>
    </section>
  `;
  };
  const layout = (columns) => {
    body.innerHTML = columns.map(col => `<div class="help-col">${col.map(sectionHtml).join("")}</div>`).join("");
  };
  layout(helpColumns(model));
  let measured = false;

  function open() {
    overlay.classList.add("visible");
    overlay.setAttribute("aria-hidden", "false");
    // Rebalance once by real section heights; columns share one width, so a
    // section measures the same whichever column it lands in.
    if (!measured) {
      measured = true;
      const heights = [...body.querySelectorAll(".help-section")].map(e => e.offsetHeight);
      if (heights.length === model.length && heights.every(h => h > 0)) layout(helpColumns(model, 3, heights));
    }
    if (closeBtn) closeBtn.focus();
  }

  function close() {
    overlay.classList.remove("visible");
    overlay.setAttribute("aria-hidden", "true");
    onClose?.();
  }

  function toggle() {
    if (overlay.classList.contains("visible")) close();
    else open();
  }

  function isOpen() {
    return overlay.classList.contains("visible");
  }

  closeBtn.addEventListener("click", close);
  // Vim scrolling inside the sheet: j/k by a line, d/u by half a screen.
  overlay.addEventListener("keydown", (event) => {
    const half = overlay.clientHeight / 2;
    const step = { j: 60, k: -60, d: half, u: -half }[event.key];
    if (step) overlay.scrollBy({ top: step });
  });
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });

  // Initial HTML lives collapsed
  overlay.setAttribute("aria-hidden", "true");

  return { open, close, toggle, isOpen };
}

Object.assign(BA, { createHelp, buildHelpModel, helpColumns, HELP_SECTIONS: SECTIONS });
})(window.BA = window.BA || {});
