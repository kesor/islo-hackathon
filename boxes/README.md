# Boxes and Arrows — editor architecture

`boxes-and-arrows.html` is a standalone, keyboard-first editor for a current reality
tree. It imports and exports `diagram-*.json` and exports a Markdown changes report. It
never reads or writes `index.html`; converting the CRT page to a diagram file happens
outside the editor.

- [`BEHAVIOUR.md`](BEHAVIOUR.md) states what the editor does, rule by rule.
- [`DESIGN.md`](DESIGN.md) states how it looks and feels, and why, with the decision log.
- [`AGENTS.md`](AGENTS.md) says how to work on it: the owner's priorities, constraints,
  how to run the checks safely, and the documentation rules.

The app is plain browser JavaScript, split into small files under `boxes/`.
Each file is an IIFE that adds its API to `window.BA`; classic `<script>` tags
are used on purpose so the editor works from `file://` without a build step.

## Design rules

- One source of truth: `BA.store.state`, with undo/redo snapshots in `store`.
- Selection and open panels are UI state in `app.js` (`ui`), not graph state.
- No modal editing and no graph modes. Keys are direct commands; text fields
  keep native browser editing/selection.
- A command is described once (`boxes/commands.js`) and reused by the keyboard,
  corner toolbars and menus, tooltips, footer key legend and the `?` cheatsheet.
- Viewport geometry (usable canvas excludes the sidebar) lives in
  `boxes/viewport.js`; centering, fit, zoom and placement all read it.
- Reference data is kept alongside the working fields as `source`, `references`,
  `falseIf`, link `claim`, written CLR `checks` and open `reservations`, so rewording,
  recolouring or partner proposals never lose evidence or the reason for a change.
- Partner proposals live in the document snapshot (`state.proposals`). A proposal
  is sealed with the review decision; accepting or rejecting is one undo step.
  Nothing changes the tree without a decision key.

## Theme

UI colours are CSS custom properties in `boxes/style.css` (`:root` for light,
`html.dark` overrides). Card `fill`, `headerFill` and `border` are stored document data
from the kind palette or manual colours. Dark mode draws cards dark by applying
`invert(1) hue-rotate(180deg)` to card surfaces and card swatches only, which flips
lightness and keeps hue; coloured headers and the `?` badge are flipped back. There is
no page-wide filter. Selection/focus/link-selected tokens are chosen for
contrast in both themes: focus ring and selected link use `--accent` (`#2563eb` on
`#f8f9fb` is 4.91:1; `#93c5fd` on `#0f172a` is 9.90:1); disabled button text is 3.52:1
light and 4.66:1 dark (above the 2.98:1 and 4.06:1 minimums). The preference persists in
`localStorage["boxes-and-arrows:theme"]`.

## Accessibility

Canvas nodes and links carry `role="img"` and `aria-label`/`<title>` names; links name
their endpoints. `#toast` and the visually hidden `#view-announcer` are polite live
regions; the announcer reports fold, isolate, filter and visible counts once per view
state change. The corner toolbars, view strip, overlay tools and panel fields stay in
native Tab order (only body/canvas Tab hands focus to the selected card's tools/fields).
The bottom-left `#key-legend` shows the keys for the current selection; toolbar buttons
and panel actions show their own key next to their label. Panel actions sit
behind a closed `Actions` disclosure, so Delete is absent from the tab order until opened. Escape closes
overlays and returns focus to `<svg id="canvas" tabindex="-1">`. Selection uses a thick
ring plus halo, and hidden/isolated state has text chips, status counts and search flags,
not colour alone. `prefers-reduced-motion: reduce` skips d3 zoom transitions and sets CSS
transition durations to near zero.

## Performance

`node boxes/tests/bench-view.mjs` times `computeView` on 500 nodes, 800 links and 5
folded targets. On the owner's machine (Node 24, December 2026) the median is about
0.6 ms with a warm cache; an earlier per-ancestor `exclusiveFeeders` loop took about
20 ms, which is the regression to watch for.

`computeView` builds adjacency once per call (`buildAdjacency`), caches each
`exclusiveFeeders` result in `feedersOf` and reuses that cache for fold counts, badges
and the renderer-backed `toolModel`. `exclusiveFeeders` itself is linear per target
after the reverse leak mark. The link route cache in `render-links.js` keys paths on
endpoint geometry and is invalidated on edits/import and at the end of a drag;
during a drag only links connected to the moving card are re-routed, so unrelated
visible obstacles keep cached paths until the drag ends.

## Persistence and errors

`store.save()` clears the pending timer, writes `boxes-and-arrows:v3`, and returns
`true` or `false`; on failure it stores `lastSaveError` and calls `onSave`. The app
shows `#save-warning` (`Not saved — export JSON to keep changes`, with the browser's
reason in its title) until a later save succeeds. Export JSON remains the manual fallback.
Import parse/read errors are caught before any store change and toast
`<file name>: <reason>`; the current diagram stays intact. Reset asks before replacing
cards, links, folds and isolation, and undo restores the previous document and view.

## Module map

Loaded in this order by `boxes-and-arrows.html`:

| File | Role |
| --- | --- |
| `model.js` | Shared `makeNode()`, `makeLink()`, `makeReference()`, `makeReservation()`, `makeCheck()`, `makeThread()`, `nodeLabel()` constructors/defaults, including gate label fallback, and `checkStamp()`, what a check read. No DOM. |
| `kinds.js` | Semantic kinds (`ude`, `effect`, `condition`, `root`, `constraint`, `default`, `gate`), `KIND_STYLE`, `inferKind`/`suggestKind`/`resolveKind`/`applyKindStyle`/`colorsMatchKind`, gate kind mapping. No DOM. |
| `dom.js` | `el(id)`, `kindOptionsHtml()` option builder, and `arrowNav()` (arrows/hjkl/Home/End between the visible buttons of a menu or swatch row). |
| `store.js` | Document state (schema v6: nodes, links, reservations, threads, proposals, checks), view state slice and single `normalizeViewState`, localStorage persistence (`boxes-and-arrows:v3`, migration from v2/v3), `save()`/`lastSaveError`/`onSave`, document undo/redo, `getNode`/`getLink` maps rebuilt on every document change, and memoised `getViewModel()` keyed by document/view revisions. No DOM. |
| `viewport.js` | Sidebar reserve and virtual canvas center/usable rect. |
| `geometry.js` | Card sizing with wrapped text, `COMPACT_THRESHOLD`, connection ports, hit tests, `rectsOverlap`, `escapeHtml`. |
| `routing.js` | Cubic link routing that tries bends and avoids boxes. |
| `graph.js` | Graph queries for folds and isolation: adjacency, ancestors, exclusive feeders, branch area, and `overloadedNodes()`, cards and gates with more than `MAX_INPUTS` (4) inputs. One adjacency build per caller. No DOM. |
| `readings.js` | The reading walk, derived and never stored: `walkSteps(state, scope, {pass, order})` lists the readings (one effect and the causes that combine into it) causes first, with necessity, "is that all?", overload and loop steps; `stepState()` reads a step's verdict from its checks (unread, written, held, failed or stale); `question()` words each CLR test so that y means the logic holds; `gapSteps()` lists the structural gaps for `:gaps`; `stageOf()` lays a reading out in rows for the stage; `coverage()` counts verdicts and gives each arrow its state. No DOM. |
| `view.js` | `computeView(document, view)` returns visible node/link ids, badge counts, isolation area, neighbours; `toolModel()` builds the card tool model (fold, isolate, link); `iconSvg(name)` draws a Lucide icon (loaded from cdnjs) for card tools and toolbars. No DOM. |
| `walk.js` | The reading walk's DOM controller (`createWalk`): the box with the stage and strip, routing the `layer: "walk"` commands while open, verdicts and repairs through the `apply*` actions, grouping overloaded cards two causes at a time, `:gaps`, speech out (`speechSynthesis`) and spoken answers (`SpeechRecognition`, after `:voice listen`). The partner's read-ahead and judge-first doubts come in through an adapter from `app.js`. |
| `actions.js` | Document/view use cases over a store: `toggleFold`, `toggleIsolate`, `showAll`, `revealNode`, `createLink`, `deleteLink`, `deleteNodes`, `deleteSelection`, `setKind`, `normalizeColorsByKind`, `foldNodes`, `reverseLink`, `recordDeletedLink`, `canLink`, add, update and delete for reservations and references, and the walk's verdicts and repairs (`applyRecordCheck`, `applyMoveOutOfGate`, `applyAddPartner`, `applyAddCause`, `applyAddNeeded`, `applyAddPredicted`, `applySplitLink`, which place new cards beside their anchor and move none), whose state-level `apply*` functions `pair.js` also uses for accepted partner items. No DOM templates. |
| `selection.js` | `createSelectionController` (selection, hit-test, reveal/nearest movement), `collectYank`, `pasteGroup`. |
| `proposal-rules.js` | Pure proposal rules and the single `PROPOSAL_OPS` table: validation, normalization, dependencies, staleness, accept/reject/revise/withdraw, apply, ghost descriptors, labels, summaries, word diff and tree text. No DOM, no network. |
| `provider.js` | OpenAI-compatible provider adapter: endpoint, auth header, request shape, retry, tool-call decoding into neutral messages and run budgets. |
| `partner-agent.js` | Partner agent loop and tool-dispatch table: runtime skill catalog, messages, steering, proposal calls, file reads/grep and verb prompts. UI effects arrive as callbacks. |
| `partner-views.js` | Partner DOM views: review list, talk line, transcript, provider setup, ghost-edit form, status chip, cursor and toast. Proposal actions and the agent arrive as callbacks. |
| `pair.js` | Composition function wiring proposal rules, the partner agent and partner views into the controller app.js uses. |
| `files.js` | `parseImportText`, dated `exportDiagramFile`/`exportChangesFile`. |
| `demo.js` | Embedded demo document, `demoDocument`, `resetDocument`. |
| `gesture.js` | Pointer state machine: idle/pressed/drag/released, 4 px threshold, modifier table for shift-link, ctrl/cmd multi-select and drag, shared `isOverlayTarget` selector; DOM binding on the SVG. d3.zoom keeps wheel/pinch/background pan. |
| `node-tools.js` | Screen-space HTML overlay for node hover controls: fold/isolate/link tools from `toolModel` (the link tool is also a drag source; a click opens the `a` picker), 140 ms hide union, obstacle-aware placement inside the usable canvas, focus/aria/title. Pure placement helpers tested in Node. |
| `layout.js` | First placement of an imported diagram, Fit bounds, free spots and the local `pushNeighbors()` nudge on resize/drop. |
| `export.js` | Export adapter: `diagram.json` and the Markdown changes report (`buildChangesReport`), endpoint labels via `nodeLabel`. |
| `render-links.js` | Link layer: route/path cache keyed by endpoint geometry, node map passed into `linkSig`/`pathFor`/`linkAria` so drawing is O(links + nodes), connected-link updates while dragging, preview path (`linkPreviewPath`). Needs D3. |
| `render-nodes.js` | Node layer: card/gate drawing, compact card HTML, ghost/diff/delete overlays, reservation/thread/reference badges, watch-mode dot, tooltip/aria text (`nodeAria`), drag transforms, selected/neighbour/link-target classes. Needs D3. |
| `render-ghosts.js` | Partner ghost layer: dashed cards, links, badges, point glow and move previews from `ghostDescriptors`. Needs D3. |
| `render.js` | Canvas setup and render orchestration: d3 zoom/pan, fit/center/ensureVisible/setTransform, drag lifecycle, view filtering and emphasis, reduced-motion zoom helper, node map for link preview, delegates link/node/ghost drawing to the render layers. |
| `editor-controls.js` | Panel control factories: kind selector/swatches, 20-colour palette and colour pickers, field editing with one undo per focus session. |
| `editor.js` | Right-sidebar inspector: shows one mode (node, gate, link, multi) only while something is selected; no selection closes the panel and frees the canvas reserve. |
| `commands.js` | Command registry (`createCommands`) and key matcher (`findCommandBinding`); toolbar/file-group metadata for toolbar and File menu. |
| `keyboard.js` | Context-aware keydown dispatcher over the command registry. |
| `search.js` | One keyboard picker in `#find`: Find (`/`, filters, `n`/`N` repeat), card picker for `a`/`Shift+A` linking, and the `:` command list. Ctrl+J/K or arrows move, Enter picks, closes on outside pointerdown. |
| `help.js` | Cheatsheet overlay; rows reference command ids so key labels/descriptions stay with the commands. |
| `app.js` | Composition root/controller: creates modules, builds the command actions table, toolbar + File menu + theme icon, cached view strip/legend nodes, status and save warning, presentation mode, link preview/editor/search handlers; boots in small named functions. |
| `style.css` | Tokenised light/dark palette (one semantic token set), shared `.btn` button classes, responsive panel and overlay layout. |
| `tests/` | Node tests for pure modules (`node --test`), fixtures from the example diagrams, the CDP client and scripted Chrome flow checks (`flow-checks.mjs`), and the view benchmark (`bench-view.mjs`). |
## Data flow

```
keydown / toolbar click / drop file
        -> command or app action
        -> actions.js use case (selection, paste, import/export, ...)
        -> store.commitDocument(mutator)   (snapshot + mutate + schedule save)
        -> renderer.invalidateRoutes() / renderNow() / renderSoon()
        -> render-links.js + render-nodes.js draw the visible view
        -> editor.showPanel(ui) / toast()
```

Export and import are adapters at the edge:

```
diagram-*.json --parseImportText--> store.state
store.state --buildChangesReport--> boxes-changes.md
store.state --serialize--> diagram.json
```

## Patterns that fit here

### Command registry (Command pattern)

`commands.js` is the single table for actions that can be triggered from the
keyboard or toolbar. Each command has:

```js
{
  id: "find",
  label: "Find",                 // button or menu text
  buttonId: "btn-find",          // DOM id for the button
  kbd: "/",                      // key shown in the footer/menu/help
  toolbar: true,
  place: "edit",                 // "edit" top-left, "meta" top-right, "view" bottom-right
  title: "Find a card by id or text",
  bindings: [{ key: "/" }],      // optional key combos; arg is passed to run()
  help: { keys: ["/"], desc: "..." },
  run: (arg) => actions.find(arg)
}
```

- `keyboard.js` uses `findCommandBinding()` to match a key event to a command
  and calls `run(binding.arg)`.
- `app.js` builds the three corner toolbars from commands with `toolbar: true` and
  `place`; `group: "new"` and `group: "file"` become menu items, and `place: "footer"`
  binds the static `#btn-help` button in the bottom-left key legend.
  A toolbar button shows the command's `icon` (a Lucide name), `label` and `kbd`;
  `iconOnly` commands (zoom, theme) keep the label as `aria-label`.
- `help.js` builds each cheatsheet row from `{ command: "find" }` and keeps only
  mouse/static rows inline.
- Non-keyboard contextual rules remain in `keyboard.js`: editable fields keep
  native behavior, panel fields still allow app undo/redo, open overlays consume
  close keys, and a command may return `false` to skip `preventDefault()`
  (`Tab` does this when there is no single selected card).

To add an action: put the use case in `actions.js` when it is state logic
(selection, paste, import/export, ...) and wire it into the command
actions table in `app.js` `boot()`; add one command entry in `commands.js`
with its binding / toolbar / help metadata, and (if it is a keyboard command
whose help belongs in the cheatsheet) add a `{ command: "id" }` row in
`help.js`. No separate keyboard switch or toolbar listener is needed. Give the command a
`kbd` and a one-word `hint` and list its id in `KEY_HINTS` (`commands.js`) to show it in the
bottom-left footer for that selection context (none, card, multi, link). Every command
with a label also appears in the `:` command list unless it sets `palette: false`.

### Memento + commit helper (undo/redo)

Undo/redo is whole-state snapshot Memento: `beforeChange()` pushes a snapshot
(capped at 80), `restore()` replaces state after normalization, and
`commit(mutator, { undo=true, save=true })` wraps a mutation:

```js
store.commit(state => {
  state.links.push(makeLink({ id: state.nextLinkId++, source, target }));
});
```

`commit` is the default for discrete edits (create/delete/paste/import/
reset/editor fields). Things that intentionally do not use it:

- **Coalesced typing sessions** in `editor.js`: the first input of a field
  session calls `commit` with `undo: true`, later inputs call it with
  `undo: false` so one focus session is one undo step.
- **Drag gestures** in `render.js`: `onBeforeDragMove` takes the snapshot when
  dragging starts, then the drag updates positions live and `onDragEnd` nudges
  neighbours and schedules a save.

`store.markTouched(node)` stays the only way to flag edited cards; call it
inside the commit mutator when the change counts as a user edit.

### Partner proposals

The partner is a browser loop over any OpenAI-compatible chat completions endpoint.
Configure the base URL, model id and token in `:partner setup` (stored only in
`localStorage` under `boxes-and-arrows:partner`). The default is the Cloudflare AI
Gateway's MiniMax route, `https://ai.kabarnit.net/custom-mmx-oai/v1` with
`DeepSeek-Flash`. The rules are in `BEHAVIOUR.md` §5.10 and `DESIGN.md` §6.6; the planned local
server and pi harness are in `PAIR.md`. The loop exposes `tree_read`, `tree_view`,
`propose`, `revise`, `withdraw`, `point`, `reserve`, `read_skill`, `read_file` and
`grep`; only `propose`/`revise`/`withdraw` write, and they write sealed proposals, never
the tree. `applyItem` is the only code that changes the tree from a proposal, and it
runs on a review key. Run `:partner watch` to mark entity issues after leaving a text
field, `:partner drive` to work towards a stated goal, `:remember <rule>` to save a rule,
and `:partner quiet` (default) to act only on verbs and talk. Ghost marks and the partner
chip are hidden in presentation mode; `Space` still opens the talk line. A command with a
`name` takes the rest of the `:` line as its argument: `:expand E30 depth 2`,
`:remember UDE ids start with U`, `:core`, `:loops`, `:trim`.

`node boxes/serve.mjs [dir]` serves the editor on `127.0.0.1:8000` (the origin the gateway's
CORS list allows) and adds the endpoints the partner needs beyond static files:
`/api/grep` for the `grep` tool, `GET /api/skills` for the runtime list of
`.agents/skills/<name>/SKILL.md` directories used by the `read_skill` tool, and
`POST /api/pair-rules`, which writes `pair.rules.md` for `:remember` and refuses other
origins. Under any other static server `grep` reports that it is unavailable, the skill
list is empty until `serve.mjs` is used, and rules stay in the browser; `read_file` and
`read_skill` work over any http server.

### Layering / ports and adapters

- **Core/model**: `model.js`, `store.js`, `geometry.js`, `viewport.js`.
- **Use cases**: `actions.js`, `selection.js`,
  `export.js` report generation, `layout.js` placement helpers,
  `proposal-rules.js` proposal logic.
- **Partner boundary**: `provider.js` is the chat-completions adapter;
  `partner-agent.js` holds the model loop and tool table; `partner-views.js` holds the
  DOM overlays; `pair.js` wires them.
- **Presentation**: `render.js` (graph), `render-ghosts.js` (partner marks),
  `editor.js` (inspector), `search.js`, `help.js` (overlays).
- **Composition root**: `app.js` passes callbacks/collaborators to views and
  turns DOM events into commands. Dependencies point inward; `diagram-*.json` is
  the only input format.

### Small strategies (where variants are likely)

Routing and neighbour pushback are plain functions (`splinePath`, `pushNeighbors`).
If a second routing option is added, pass a strategy function at the call site instead
of branching inside render code.

### Observer (not used globally)

Views update through explicit callbacks wired in `boot()` (`requestRender`,
`onChanged`, `notify`, `onResult`). There is no global event bus. If several
independent views later need to react to the same state change (status,
filters, extra panels), a small `store.subscribe()` with change categories is
the natural next step; full “re-render everything on every keystroke” would
break field focus/caret.

## What to avoid here

- **Global state machine for the editor**: would reintroduce modes the UI
  deliberately avoids. Only local flags/sessions exist (field session, overlay
  open/closed, drag gesture).
- **Redux/Flux boilerplate, event sourcing, CRDTs**: state is tiny (~100 cards)
  and snapshots are simpler and make undo trivial.
- **Event bus**: explicit callbacks are easier to follow at this size.
- **Writing back to `index.html`**: downloads (`diagram-YYYY-MM-DD.json`,
  `boxes-changes-YYYY-MM-DD.md`) are the only egress; converting the diagram back to
  the CRT is a separate step.

## Checks

```sh
for f in boxes/*.js; do node --check "$f"; done
node --test boxes/tests/*.test.mjs
```

Node 24 treats positional arguments as globs, so pass the test files, not the directory.
Fixtures live in `boxes/tests/fixtures/`: `demo.json`, `diagram1.json` and
`diagram2.json`. Keyboard, pointer and layout flows run in Chrome through
`boxes/tests/flow-checks.mjs`; `AGENTS.md` explains how to start a throwaway Chrome for
it and why it must never run against a browser holding real work.
