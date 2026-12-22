(function (BA) {
/* Command registry: one table drives keyboard dispatch, toolbar buttons, the
   `:` command list, the footer key hints and the help cheatsheet. Commands are
   plain objects with a run(arg) function; `hint` is the footer word and
   `name` is what you type after `:` to run a command with an argument
   (`:expand E30 depth 2`), and `palette: false` keeps key-only commands (they need an argument or a key
   context) out of the `:` list. A command with a `layer` (the walk's keys) is
   matched only by that layer while it is open, never globally. Contextual keys
   (overlays, editable fields, panel undo) stay in keyboard.js. */

function createCommands(actions) {
  const commands = [
    {
      id: "find", label: "Find", icon: "Search", buttonId: "btn-find", kbd: "/", hint: "find", toolbar: true, place: "edit",
      title: "Find a card by id or text (/)",
      bindings: [{ key: "/" }],
      help: { keys: ["/"], desc: "Find a card by id or text, with filters" },
      run: () => actions.find()
    },
    {
      id: "findReservations", name: "reservations", label: "Open reservations", kbd: "F", hint: "reservations",
      title: "Find the cards with open reservations (F)",
      bindings: [{ key: "F" }],
      help: { keys: ["F"], desc: "Find cards with open reservations" },
      run: () => actions.findReservations()
    },
    {
      id: "searchNext", label: "Next match", kbd: "n", palette: false,
      bindings: [{ key: "n", arg: 1 }, { key: "N", arg: -1 }],
      help: { keys: ["n", "N"], desc: "Next or previous match of the last Find" },
      run: (step) => actions.searchNext(step)
    },
    {
      id: "palette", label: "Commands", kbd: ":", hint: "commands", palette: false,
      title: "Run any command by name (:)",
      bindings: [{ key: ":" }],
      help: { keys: [":"], desc: "Run a command by name, with an argument" },
      run: () => actions.palette()
    },
    {
      id: "help", label: "Keys", buttonId: "btn-help", kbd: "?", hint: "keys", toolbar: true, place: "footer",
      title: "Show all keybindings (? or F1)",
      bindings: [{ key: "?" }, { key: "F1" }],
      help: { keys: ["?", "F1"], desc: "Toggle this cheatsheet" },
      run: () => actions.help()
    },
    {
      id: "edit", label: "Edit", buttonId: "btn-edit", kbd: "Enter", hint: "edit",
      title: "Edit selected card text (Enter or i)",
      bindings: [{ key: "Enter", arg: "enter" }, { key: "i", arg: "edit" }],
      help: { keys: ["Enter", "i"], desc: "Focus the selected card's text field" },
      run: (mode) => actions.edit(mode)
    },
    {
      id: "newOut", label: "New effect", buttonId: "btn-new-out", kbd: "o", hint: "effect", group: "new",
      title: "New card linked from selected (selected → new) (o)",
      bindings: [{ key: "o" }],
      help: { keys: ["o"], desc: "New effect: selected → new card" },
      run: () => actions.newOut()
    },
    {
      id: "newIn", label: "New cause", buttonId: "btn-new-in", kbd: "Shift+O", hint: "cause", group: "new",
      title: "New card linked into selected (new → selected) (Shift+O)",
      bindings: [{ key: "O" }],
      help: { keys: ["Shift+O"], desc: "New cause: new card → selected" },
      run: () => actions.newIn()
    },
    {
      id: "linkTo", label: "Link to…", kbd: "a", hint: "link to",
      title: "Link the selected card to a card you pick (a)",
      bindings: [{ key: "a" }],
      help: { keys: ["a"], desc: "Link selected → a card you pick" },
      run: () => actions.link("out")
    },
    {
      id: "linkFrom", label: "Link from…", kbd: "Shift+A", hint: "link from",
      title: "Link a card you pick into the selected card (Shift+A)",
      bindings: [{ key: "A" }],
      help: { keys: ["Shift+A"], desc: "Link a card you pick → selected" },
      run: () => actions.link("in")
    },
    {
      id: "reverse", label: "Reverse link", kbd: "r", hint: "reverse",
      title: "Reverse the selected link (r)",
      bindings: [{ key: "r" }],
      help: { keys: ["r"], desc: "Reverse the selected link's direction" },
      run: () => actions.reverse()
    },
    {
      id: "toggleLoop", name: "loop", label: "Closes a loop", kbd: "L", hint: "loop",
      title: "Mark the selected link as the one that closes its loop, or unmark it (L)",
      bindings: [{ key: "L" }],
      help: { keys: ["L"], desc: "Mark the link that closes its loop" },
      run: () => actions.toggleLoop()
    },
    {
      id: "togglePredicted", name: "predicted", label: "Predicted card", kbd: "!", hint: "predicted",
      title: "Mark the selected card as predicted, not yet observed, or unmark it (!)",
      bindings: [{ key: "!" }],
      help: { keys: ["!"], desc: "Mark a card predicted, not yet seen" },
      run: () => actions.togglePredicted()
    },
    {
      id: "yank", label: "Yank", buttonId: "btn-yank", kbd: "y", hint: "yank",
      title: "Yank selected card(s) (y)",
      bindings: [{ key: "y" }],
      help: { keys: ["y"], desc: "Yank selected cards and their links" },
      run: () => actions.yank()
    },
    {
      id: "paste", label: "Paste", buttonId: "btn-paste", kbd: "p", hint: "paste",
      title: "Paste yanked card below selected (p) or above (P)",
      bindings: [{ key: "p", arg: false }, { key: "P", arg: true }],
      help: { keys: ["p", "P"], desc: "Paste below (p) or above (P) the selection" },
      run: (above) => actions.paste(above)
    },
    {
      id: "addGate", label: "Gate", buttonId: "btn-add-gate", kbd: "g", hint: "gate", group: "new",
      title: "Add a gate circle (g or Shift + double-click canvas)",
      bindings: [{ key: "g" }],
      help: { keys: ["g", "Shift + double-click"], desc: "Add a gate at the centre, or there on empty canvas" },
      run: () => actions.addGate()
    },
    {
      id: "fold", label: "Fold branch", kbd: "c", hint: "fold",
      bindings: [{ key: "c" }],
      help: { keys: ["c"], desc: "Fold or expand the branch that only leads to the primary selected card" },
      run: () => actions.foldSelected()
    },
    {
      id: "isolate", label: "Isolate branch", kbd: "Shift+C", hint: "isolate",
      bindings: [{ key: "C" }],
      help: { keys: ["Shift+C"], desc: "Show only the card's causes and effects; again or Esc leaves" },
      run: () => actions.isolateSelected()
    },
    {
      id: "legend", label: "Legend", icon: "Palette", buttonId: "btn-legend", kbd: "m", toolbar: true, place: "view",
      title: "Kinds with swatch and count; click one to filter (m)",
      bindings: [{ key: "m" }],
      help: { keys: ["m"], desc: "Kinds and counts; click one to filter" },
      run: () => actions.legend()
    },
    {
      id: "showAll", label: "Show all", buttonId: "btn-show-all",
      title: "Show every hidden card and leave the isolated branch",
      bindings: [],
      help: { keys: ["Show all"], desc: "Reveal every folded branch and leave the isolated branch" },
      run: () => actions.showAll()
    },
    {
      id: "present", label: "Present", buttonId: "btn-present", kbd: "v", hint: "present",
      title: "Presentation mode (v): hide editor chrome; Esc leaves",
      bindings: [{ key: "v" }],
      help: { keys: ["v"], desc: "Presentation: hide the editing chrome" },
      run: () => actions.present()
    },
    {
      id: "focus", label: "Focus", icon: "Focus", buttonId: "btn-focus", kbd: "z", toolbar: true, place: "view",
      title: "Zoom to selected card, centered in the canvas (z)",
      bindings: [{ key: "z" }],
      help: { keys: ["z"], desc: "Centre the selection or ghost, readable" },
      run: () => actions.focus()
    },
    {
      id: "fit", label: "Fit", icon: "Maximize", buttonId: "btn-fit", kbd: "=", hint: "fit", toolbar: true, place: "view",
      title: "Fit all cards in the window (=)",
      bindings: [{ key: "=" }],
      help: { keys: ["=", "Fit button"], desc: "Fit the visible cards in the window" },
      run: () => actions.fit()
    },
    {
      id: "zoomOut", label: "Zoom out", icon: "ZoomOut", iconOnly: true, kbd: "-", buttonId: "btn-zoom-out", toolbar: true, place: "view",
      title: "Zoom out (-)",
      bindings: [{ key: "-" }],
      help: { keys: ["-"], desc: "Zoom out around the centre" },
      run: () => actions.zoom(0.8)
    },
    {
      id: "zoomIn", label: "Zoom in", icon: "ZoomIn", iconOnly: true, kbd: "+", buttonId: "btn-zoom-in", toolbar: true, place: "view",
      title: "Zoom in (+)",
      bindings: [{ key: "+" }],
      help: { keys: ["+"], desc: "Zoom in around the centre" },
      run: () => actions.zoom(1.25)
    },
    {
      id: "undo", label: "Undo", icon: "Undo2", buttonId: "btn-undo", kbd: "u", hint: "undo", toolbar: true, place: "edit",
      title: "Undo (u or Ctrl+Z)",
      bindings: [{ key: "u" }, { key: "z", ctrl: true, shift: false }],
      help: { keys: ["u", "Ctrl+Z"], desc: "Undo the last change, even in a field" },
      run: () => actions.undo()
    },
    {
      id: "redo", label: "Redo", icon: "Redo2", buttonId: "btn-redo", kbd: "Ctrl+R", toolbar: true, place: "edit",
      title: "Redo (Ctrl+R, Ctrl+Shift+Z or Ctrl+Y)",
      bindings: [
        { key: "r", ctrl: true, shift: false },
        { key: "z", ctrl: true, shift: true },
        { key: "y", ctrl: true }
      ],
      help: { keys: ["Ctrl+R", "Ctrl+Shift+Z", "Ctrl+Y"], desc: "Redo the last undone change" },
      run: () => actions.redo()
    },
    {
      id: "import", label: "Import / Replace…", buttonId: "btn-import", group: "file",
      title: "Import diagram.json, replacing the current diagram (undo restores it; or drop a file on the page)",
      bindings: [],
      help: { keys: ["Import / Replace…"], desc: "Replace the diagram with a diagram JSON file" },
      run: () => actions.importFile()
    },
    {
      id: "exportJson", label: "Export JSON", buttonId: "btn-export-json", group: "file",
      title: "Download the full working diagram as JSON",
      bindings: [],
      help: { keys: ["Export JSON"], desc: "Download diagram-YYYY-MM-DD.json" },
      run: () => actions.exportJson()
    },
    {
      id: "exportChanges", label: "Export changes", buttonId: "btn-export-changes", group: "file",
      title: "Download a changes report (does not modify index.html)",
      bindings: [],
      help: { keys: ["Export changes"], desc: "Download a report of what changed" },
      run: () => actions.exportChanges()
    },
    {
      id: "theme", label: "Dark mode", iconOnly: true, buttonId: "btn-theme", toolbar: true, place: "meta",
      title: "Dark mode",
      bindings: [],
      help: { keys: ["Dark / Light"], desc: "Dark mode; card colours stay as stored" },
      run: () => actions.toggleTheme()
    },
    {
      id: "reset", label: "Reset", buttonId: "btn-reset", group: "file",
      title: "Reset to the demo diagram",
      bindings: [],
      help: { keys: ["Reset"], desc: "Replace with the demo (asks first)" },
      run: () => actions.reset()
    },
    {
      id: "extend", label: "Extend selection", kbd: "Shift+arrows", hint: "extend", palette: false,
      bindings: [
        { key: "ArrowLeft", shift: true, arg: "left" }, { key: "ArrowRight", shift: true, arg: "right" },
        { key: "ArrowDown", shift: true, arg: "down" }, { key: "ArrowUp", shift: true, arg: "up" }
      ],
      help: { keys: ["Shift+arrows"], desc: "Add the nearest card in that direction to the selection" },
      run: (dir) => actions.extend(dir)
    },
    {
      id: "nudge", label: "Nudge", kbd: "Alt+hjkl", hint: "nudge", palette: false,
      bindings: [
        { key: "h", code: "KeyH", alt: true, arg: "left" }, { key: "ArrowLeft", alt: true, arg: "left" },
        { key: "l", code: "KeyL", alt: true, arg: "right" }, { key: "ArrowRight", alt: true, arg: "right" },
        { key: "j", code: "KeyJ", alt: true, arg: "down" }, { key: "ArrowDown", alt: true, arg: "down" },
        { key: "k", code: "KeyK", alt: true, arg: "up" }, { key: "ArrowUp", alt: true, arg: "up" }
      ],
      help: { keys: ["Alt+hjkl", "Alt+arrows"], desc: "Move the selected cards; a burst is one undo step" },
      run: (dir) => actions.nudge(dir)
    },
    {
      id: "move", label: "Move", kbd: "hjkl", hint: "move", palette: false,
      bindings: [
        { key: "h", arg: "left" }, { key: "ArrowLeft", arg: "left" },
        { key: "l", arg: "right" }, { key: "ArrowRight", arg: "right" },
        { key: "j", arg: "down" }, { key: "ArrowDown", arg: "down" },
        { key: "k", arg: "up" }, { key: "ArrowUp", arg: "up" }
      ],
      help: { keys: ["hjkl", "arrows"], desc: "Select the nearest visible card in that direction" },
      run: (dir) => actions.move(dir)
    },
    {
      id: "selectAll", label: "Select all",
      bindings: [{ key: "a", ctrl: true, shift: false }],
      help: { keys: ["Ctrl+A"], desc: "Select all cards (only on the canvas; in a text field it selects all text)" },
      run: () => actions.selectAll()
    },
    {
      id: "escape", label: "Escape", kbd: "Esc", hint: "back", palette: false,
      bindings: [{ key: "Escape" }],
      help: { keys: ["Esc"], desc: "Clear selection, leave a text field, or close an overlay" },
      run: () => actions.escape()
    },
    {
      id: "tab", label: "Tab to fields", palette: false,
      bindings: [
        { key: "Tab", shift: false, arg: false },
        { key: "Tab", shift: true, arg: true }
      ],
      help: { keys: ["Tab"], desc: "From a card: its title (Shift+Tab: text); then the next field" },
      run: (fromEnd) => actions.tab(fromEnd)
    },
    {
      id: "delete", label: "Delete", kbd: "x", hint: "delete",
      bindings: [{ key: "x" }, { key: "Delete" }, { key: "Backspace" }],
      help: { keys: ["x", "Delete", "Backspace"], desc: "Delete selected card(s), or the selected link" },
      run: () => actions.delete()
    },
    {
      id: "partnerTalk", label: "Talk to partner", kbd: "Space", hint: "talk",
      title: "Talk to the partner about the selection (Space); on a focused ghost, reply to that item",
      bindings: [{ key: " ", shift: false }],
      help: { keys: ["Space"], desc: "Talk about the selection; on a ghost, reply" },
      run: () => actions.partnerTalk()
    },
    {
      id: "partnerTranscript", label: "Partner transcript", kbd: "Shift+Space",
      title: "Open the full partner transcript (Shift+Space)",
      bindings: [{ key: " ", shift: true }],
      help: { keys: ["Shift+Space"], desc: "Open the full partner conversation as a right panel; j/k move, Enter on a mention jumps" },
      run: () => actions.partnerTranscript()
    },
    {
      id: "partnerNext", label: "Next partner item", kbd: "]", hint: "next",
      title: "Focus the next pending partner item (])",
      bindings: [{ key: "]", arg: 1 }],
      help: { keys: ["]"], desc: "Move review focus to the next pending partner item, in reading order from the selection" },
      run: (step) => actions.partnerNext(step)
    },
    {
      id: "partnerPrev", label: "Previous partner item", kbd: "[", hint: "prev",
      title: "Focus the previous pending partner item ([)",
      bindings: [{ key: "[", arg: -1 }],
      help: { keys: ["["], desc: "Move review focus to the previous pending partner item" },
      run: (step) => actions.partnerNext(step)
    },
    {
      id: "partnerReview", label: "Review proposals", buttonId: "btn-partner-review", kbd: "R", hint: "review",
      title: "Open the partner proposal review list (R)",
      bindings: [{ key: "R" }],
      help: { keys: ["R"], desc: "Open the review list: proposals grouped newest first, with filter for pending, accepted, rejected and stale" },
      run: () => actions.partnerReview()
    },
    {
      id: "partnerQuestion", name: "question", label: "Partner: Question", kbd: "q", hint: "question",
      title: "Ask the partner to scrutinize the selection (q): entity checks or CLR audit",
      bindings: [{ key: "q" }],
      help: { keys: ["q"], desc: "Verb Question: entity checks on a card, CLR audit on a link, duplicates and gaps on several cards, weakest links on the view" },
      run: (arg) => actions.partnerVerb("question", arg)
    },
    {
      id: "partnerWording", name: "wording", label: "Partner: Wording", kbd: "w", hint: "wording",
      title: "Ask the partner to rewrite the wording or draft the link claim (w)",
      bindings: [{ key: "w" }],
      help: { keys: ["w"], desc: "Verb Wording: one measurable present-tense state, split if compound; drafts the if-then-because claim on a link" },
      run: (arg) => actions.partnerVerb("wording", arg)
    },
    {
      id: "partnerExpand", name: "expand", label: "Partner: Expand", kbd: "e", hint: "expand",
      title: "Ask the partner to expand causes or insert an intermediate entity (e)",
      bindings: [{ key: "e" }],
      help: { keys: ["e"], desc: "Verb Expand: causes below a card, an intermediate entity on a link, arrows among several cards, gaps in the view" },
      run: (arg) => actions.partnerVerb("expand", arg)
    },
    {
      id: "partnerEvidence", name: "evidence", label: "Partner: Find evidence", kbd: "f", hint: "evidence",
      title: "Ask the partner to find evidence and propose references (f)",
      bindings: [{ key: "f" }],
      help: { keys: ["f"], desc: "Verb Find evidence: references with exact quote, locator and grade on a card or link, or a settling measurement" },
      run: (arg) => actions.partnerVerb("evidence", arg)
    },
    {
      id: "partnerCore", name: "core", label: "Partner: Core cause",
      title: "Point at the entry points and the share of UDEs each reaches, or the narrowest point (:core)",
      bindings: [],
      help: { keys: [":core"], desc: "Point at the entry points and the share of UDEs each reaches, or the narrowest point" },
      run: (arg) => actions.partnerVerb("core", arg)
    },
    {
      id: "partnerLoops", name: "loops", label: "Partner: Find loops",
      title: "Point at each cycle in the visible tree and propose which edge closes it (:loops)",
      bindings: [],
      help: { keys: [":loops"], desc: "Point at each cycle in the visible tree and propose which edge closes it" },
      run: (arg) => actions.partnerVerb("loops", arg)
    },
    {
      id: "partnerGroup", name: "group", label: "Partner: Group causes",
      title: "Propose grouping the causes of a card with more than 4 inputs into intermediate effects (:group)",
      bindings: [],
      help: { keys: [":group"], desc: "Group an overloaded card's causes" },
      run: (arg) => actions.partnerVerb("group", arg)
    },
    {
      id: "partnerTrim", name: "trim", label: "Partner: Trim shooters",
      title: "Propose deleting cards that connect no entry point to a UDE, each with its reason (:trim)",
      bindings: [],
      help: { keys: [":trim"], desc: "Propose deleting cards that connect no entry point to a UDE, each with its reason" },
      run: (arg) => actions.partnerVerb("trim", arg)
    },
    {
      id: "addReservation", name: "reservation", label: "Add reservation", kbd: "Q", hint: "reservation",
      title: "Add a reservation to the selected card or link and type the doubt (Q)",
      bindings: [{ key: "Q" }],
      help: { keys: ["Q"], desc: "Add a reservation to the card or link; edit it in the panel" },
      run: () => actions.addReservation()
    },
    {
      id: "addEvidence", name: "evidence add", label: "Add evidence", kbd: "E", hint: "evidence",
      title: "Add a piece of evidence to the selected card or link and type its source (E)",
      bindings: [{ key: "E" }],
      help: { keys: ["E"], desc: "Add evidence to the card or link; edit it in the panel" },
      run: () => actions.addEvidence()
    },
    {
      id: "partnerMarks", label: "Partner marks", kbd: "\\", hint: "marks",
      title: "Show or hide partner marks on the canvas (\\)",
      bindings: [{ key: "\\" }],
      help: { keys: ["\\"], desc: "Hide or show every partner mark: ghosts, cursor, toast and point glow; presentation hides them automatically" },
      run: () => actions.partnerMarks()
    },
    {
      id: "partnerJump", label: "Jump to partner focus", kbd: "'", hint: "partner",
      title: "Jump to what the partner last pointed at or is working on (')",
      bindings: [{ key: "'" }],
      help: { keys: ["'"], desc: "Jump to the partner's last pointed card or arrow; press again to return to where you were" },
      run: () => actions.partnerJump()
    },
    {
      id: "partnerStop", name: "partner stop", label: "Partner: Stop run", kbd: "Ctrl+C", hint: "stop",
      title: "Stop the running partner loop (Ctrl+C in the talk line)",
      bindings: [{ key: "c", ctrl: true, shift: false }],
      help: { keys: ["Ctrl+C"], desc: "Stop the run; sealed proposals stay" },
      run: () => actions.partnerStop()
    },
    {
      id: "partnerSetup", name: "partner setup", label: "Partner setup…",
      title: "Set the partner provider base URL, model and token (:partner setup)",
      bindings: [],
      help: { keys: ["Partner setup…"], desc: "Set the OpenAI-compatible provider base URL, model id and token; stored only in this browser" },
      run: () => actions.partnerSetup()
    },
    {
      id: "partnerRemember", name: "remember", label: "Partner: Remember a rule…",
      title: "Save a project rule the partner follows on every turn (:remember)",
      bindings: [],
      help: { keys: ["Remember a rule…"], desc: "Save a project rule (also kept in the browser) that the partner reads on every turn" },
      run: (text) => actions.partnerRemember(text)
    },
    {
      id: "partnerLevelQuiet", name: "partner quiet", label: "Partner quiet",
      title: "Partner quiet: it acts only on verbs and talk (:partner quiet)",
      bindings: [],
      help: { keys: ["Partner quiet"], desc: "Quiet: the partner does nothing until you press a verb or talk" },
      run: () => actions.partnerLevel("quiet")
    },
    {
      id: "partnerLevelWatch", name: "partner watch", label: "Partner watch",
      title: "Partner watch: check a card after you leave its text field (:partner watch)",
      bindings: [],
      help: { keys: ["Partner watch"], desc: "Watch: after you leave a card's text field, underline entity issues; q expands them" },
      run: () => actions.partnerLevel("watch")
    },
    {
      id: "partnerLevelDrive", name: "partner drive", label: "Partner drive",
      title: "Partner drive: work toward a goal and stream proposals (:partner drive)",
      bindings: [],
      help: { keys: ["Partner drive"], desc: "Drive: give the partner a goal; it streams proposals while you keep editing elsewhere" },
      run: () => actions.partnerLevel("drive")
    },
    {
      id: "partnerAccept", label: "Accept partner item", kbd: "Enter", hint: "accept", palette: false,
      title: "Accept the focused partner item (Enter)",
      bindings: [{ key: "Enter" }],
      help: { keys: ["Enter"], desc: "Accept the focused partner item and move to the next pending item" },
      run: () => actions.partnerAccept()
    },
    {
      id: "partnerReject", label: "Reject partner item", kbd: "x", hint: "reject", palette: false,
      title: "Reject the focused partner item (x)",
      bindings: [{ key: "x" }],
      help: { keys: ["x"], desc: "Reject the focused partner item and move to the next pending item; u undoes it" },
      run: () => actions.partnerReject()
    },
    {
      id: "partnerEditItem", label: "Edit partner item", kbd: "i", hint: "edit", palette: false,
      title: "Edit the focused partner item's values before accepting (i)",
      bindings: [{ key: "i" }],
      help: { keys: ["i"], desc: "Open the focused partner item's proposed values in editable fields; Enter or Ctrl+Enter accepts your edited version" },
      run: () => actions.partnerEditItem()
    },
    {
      id: "partnerAcceptAll", label: "Accept whole proposal", kbd: "A", hint: "all", palette: false,
      title: "Accept every pending item in the focused item's proposal (A)",
      bindings: [{ key: "A" }],
      help: { keys: ["A"], desc: "Accept every pending item in the focused item's proposal in one undo step" },
      run: () => actions.partnerAcceptAll()
    },
    {
      id: "partnerRejectAll", label: "Reject whole proposal", kbd: "X", hint: "reject all", palette: false,
      title: "Reject every pending item in the focused item's proposal (X)",
      bindings: [{ key: "X" }],
      help: { keys: ["X"], desc: "Reject every pending item in the focused item's proposal in one undo step" },
      run: () => actions.partnerRejectAll()
    },
    {
      id: "partnerRebase", label: "Rebase stale item", kbd: "r", hint: "rebase", palette: false,
      title: "Ask the partner to redo the stale focused item against the current tree (r)",
      bindings: [{ key: "r" }],
      help: { keys: ["r"], desc: "Ask the partner to rebase a stale focused item against the current card wording or link" },
      run: () => actions.partnerRebase()
    },
    {
      id: "partnerVersions", label: "Flip item version", kbd: "Tab", hint: "version", palette: false,
      title: "Flip the focused ghost between its versions (Tab)",
      bindings: [{ key: "Tab" }],
      help: { keys: ["Tab"], desc: "Flip the focused ghost between versions after the partner revised it" },
      run: () => actions.partnerVersions()
    },
    {
      id: "walk", name: "walk", label: "Walk the readings", kbd: "t", hint: "walk",
      title: "Read the tree one reading at a time and judge each (t; :walk E30, full, impact, 20, partner)",
      bindings: [{ key: "t" }],
      help: { keys: ["t", ":walk …"], desc: "Walk the readings in the branch or view; :walk E30 (its own), full, impact, 20, partner" },
      run: (arg) => actions.walk(arg)
    },
    {
      id: "walkAloud", name: "walk aloud", label: "Walk the readings aloud", kbd: "T", hint: "aloud",
      title: "Walk the readings and hear each one (T)",
      bindings: [{ key: "T" }],
      help: { keys: ["T"], desc: "Walk aloud; in presentation, a spoken tour of the branch" },
      run: (arg) => actions.walk(`${arg || ""} aloud`)
    },
    {
      id: "gaps", name: "gaps", label: "Walk the gaps",
      title: "Walk the structural gaps: entry points, single effects, unmarked loops, unchecked predictions (:gaps)",
      bindings: [],
      help: { keys: [":gaps"], desc: "Walk the gaps: entry points, one-effect cards, loops, look-alike cards" },
      run: (arg) => actions.walk(`${arg || ""} gaps`)
    },
    {
      id: "coverage", name: "coverage", label: "Show reading coverage",
      title: "Draw arrows by how far their readings are judged (:coverage)",
      bindings: [],
      help: { keys: [":coverage"], desc: "Draw arrows by reading state: held, written, unread, doubted" },
      run: () => actions.coverage()
    },
    {
      id: "voice", name: "voice", label: "Walk voice…",
      title: "Pick the walk's voice and rate, or listen for spoken answers (:voice list, :voice 2, :voice rate 1.2, :voice listen)",
      bindings: [],
      help: { keys: [":voice …"], desc: "Voice and rate for T; :voice listen takes spoken yes, no, skip" },
      run: (arg) => actions.voice(arg)
    },
    // The walk's own keys: matched only while the walk is open (walk.js).
    { id: "walkHold", layer: "walk", label: "Holds", kbd: "y", hint: "holds", palette: false, bindings: [{ key: "y" }],
      help: { keys: ["y"], desc: "In the walk: the reading holds (or agree with its written answer)" }, run: () => actions.walkKey("walkHold") },
    { id: "walkFail", layer: "walk", label: "Doubt", kbd: "n", hint: "doubt", palette: false, bindings: [{ key: "n" }],
      help: { keys: ["n"], desc: "In the walk: it fails; type one line, kept as a doubt of that kind" }, run: () => actions.walkKey("walkFail") },
    { id: "walkSkip", layer: "walk", label: "Skip", kbd: "s", hint: "skip", palette: false, bindings: [{ key: "s" }],
      help: { keys: ["s"], desc: "In the walk: skip, leave it unread" }, run: () => actions.walkKey("walkSkip") },
    { id: "walkNext", layer: "walk", label: "Next reading", kbd: "j", hint: "next", palette: false, bindings: [{ key: "j" }, { key: "ArrowDown" }],
      help: { keys: ["j", "k"], desc: "In the walk: next or previous reading" }, run: () => actions.walkKey("walkNext") },
    { id: "walkPrev", layer: "walk", label: "Previous reading", kbd: "k", hint: "back", palette: false, bindings: [{ key: "k" }, { key: "ArrowUp" }],
      help: { keys: ["k"], desc: "In the walk: previous reading" }, run: () => actions.walkKey("walkPrev") },
    { id: "walkAdd", layer: "walk", label: "Add the missing card", kbd: "+", hint: "add", palette: false, bindings: [{ key: "+" }],
      help: { keys: ["+"], desc: "In the walk: add the card the question implies" }, run: () => actions.walkKey("walkAdd") },
    { id: "walkMoveOut", layer: "walk", label: "Move out of the AND", kbd: "o", hint: "not needed", palette: false, bindings: [{ key: "o" }],
      help: { keys: ["o"], desc: "In the walk: an AND input not needed becomes its own cause" }, run: () => actions.walkKey("walkMoveOut") },
    { id: "walkToSum", layer: "walk", label: "Make it a SUM", kbd: "Enter", hint: "make SUM", palette: false, bindings: [{ key: "Enter" }],
      help: { keys: ["Enter"], desc: "In the walk: an AND whose inputs each add becomes a SUM" }, run: () => actions.walkKey("walkToSum") },
    { id: "walkPrompt", layer: "walk", label: "Thinking prompt", kbd: ",", hint: "prompt", palette: false, bindings: [{ key: "," }],
      help: { keys: [","], desc: "In the walk: a prompt to think of what is missing" }, run: () => actions.walkKey("walkPrompt") },
    { id: "walkClaim", layer: "walk", label: "Edit the sentence", kbd: "i", hint: "sentence", palette: false, bindings: [{ key: "i" }],
      help: { keys: ["i"], desc: "In the walk: edit the reading's sentence on its arrow" }, run: () => actions.walkKey("walkClaim") },
    { id: "walkDoubt", layer: "walk", label: "Raise another doubt", kbd: "1–8", hint: "doubt kind", palette: false,
      bindings: [1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ key: String(n), arg: n })),
      help: { keys: ["1–8"], desc: "In the walk: raise a doubt of another kind" }, run: (n) => actions.walkKey("walkDoubt", n) },
    { id: "walkSay", layer: "walk", label: "Say it again", kbd: ".", hint: "again", palette: false, bindings: [{ key: "." }],
      help: { keys: ["."], desc: "In the walk: say the reading again" }, run: () => actions.walkKey("walkSay") },
    { id: "walkMute", layer: "walk", label: "Speech on or off", kbd: "m", hint: "speech", palette: false, bindings: [{ key: "m" }],
      help: { keys: ["m"], desc: "In the walk: speech on or off" }, run: () => actions.walkKey("walkMute") },
    {
      id: "partnerJumpItem", label: "Jump to focused item", kbd: "o", hint: "open", palette: false,
      title: "Jump to the focused partner item on the canvas and close the review list (o)",
      bindings: [{ key: "o" }],
      help: { keys: ["o"], desc: "In the review list, jump to the active item on the canvas and close the list" },
      run: () => actions.partnerJumpItem()
    }
  ];
  const byId = new Map(commands.map(c => [c.id, c]));
  return { list: commands, byId };
}

/* Footer key hints per selection context, as command ids ("isolated" is
   nothing selected inside an isolated branch, where Esc is the way back). The footer shows
   each command's kbd and hint, so it fits one line and never names a key
   that does nothing. */
const KEY_HINTS = {
  none: ["move", "walk", "newOut", "addGate", "find", "partnerTalk", "partnerReview", "palette", "undo", "fit", "present"],
  isolated: ["move", "escape", "find", "partnerTalk", "palette", "undo", "fit"],
  card: ["move", "edit", "walk", "newOut", "newIn", "linkTo", "fold", "isolate", "yank", "delete", "nudge"],
  multi: ["move", "extend", "nudge", "fold", "yank", "delete", "escape"],
  link: ["reverse", "toggleLoop", "delete", "escape"],
  suggestion: ["partnerAccept", "partnerReject", "partnerEditItem", "partnerTalk", "partnerNext", "partnerPrev", "partnerAcceptAll", "escape"],
  stale: ["partnerRebase", "partnerReject", "partnerTalk", "partnerNext", "partnerPrev", "escape"],
  // While the review list is open; app.js shows j k for move, the list's own keys.
  reviewList: ["move", "partnerAccept", "partnerReject", "partnerTalk", "partnerJumpItem", "partnerAcceptAll", "find", "escape"]
};

function bindingMatches(binding, event) {
  const ctrl = event.ctrlKey || event.metaKey;
  if (!!binding.ctrl !== ctrl) return false;
  if (!!binding.alt !== !!event.altKey) return false;
  if (binding.shift !== undefined && !!event.shiftKey !== !!binding.shift) return false;
  // macOS turns Alt+h into "˙": fall back to the physical key only when Alt
  // replaced the letter, so other layouts keep the same keys as plain hjkl.
  if (binding.code && !/^[a-z]$/i.test(event.key)) return event.code === binding.code;
  if (binding.ctrl) return event.key.toLowerCase() === binding.key.toLowerCase();
  return event.key === binding.key;
}

function findCommandBinding(commands, event) {
  for (const command of commands.list) {
    // Layer keys (the walk's) are matched by their layer, never globally.
    if (!command.bindings || (command.layer && !commands.layer)) continue;
    for (const binding of command.bindings) {
      if (bindingMatches(binding, event)) return { command, binding };
    }
  }
  return null;
}

Object.assign(BA, { createCommands, findCommandBinding, KEY_HINTS });
})(window.BA = window.BA || {});
