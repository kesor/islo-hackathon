# Boxes and Arrows — behaviour

This file states what the editor does: vocabulary (§3), folds and isolation (§4),
interaction (§5) and the edge cases the rules must keep (§7). How it looks and feels, and
the log of decisions behind both files, is in [`DESIGN.md`](DESIGN.md). The two files share
one set of section numbers, so each number exists in one of them only.

It describes the current build, not a plan: when behaviour changes, change the rule here in
the same commit. Keys and their descriptions live in `commands.js` and the `?` cheatsheet,
so this file names keys only where a rule depends on them.

## 3. Vocabulary

- **Document state:** nodes, links, id counters, deleted records, schema version.
- **View state:** folded targets and the isolated node. It changes what is shown, not
  what exists.
- **Fold:** a rule on a target card T that hides the cards upstream of T whose every path
  ends at T. T stays visible.
- **Isolation:** a temporary mode around one card that shows the card, its causes and its
  effects, and hides the rest.
- **Compact mode:** rendering below zoom 0.55 (`COMPACT_THRESHOLD`), where a card shows a
  large title only.
- **Primary selection:** the one card that keyboard edits and card actions use. Multi-select
  adds more cards.
- **Card tools:** the screen-space button row under a hovered or selected card: fold,
  isolate, link.
- **Proposal and ghost:** a partner proposal is sealed data in `state.proposals`; its
  pending items draw as teal ghosts or diff overlays. Review focus (`ui.reviewItemId`)
  is UI state, not a graph mode.
- **Reservation, thread, reference:** CLR reserved doubt, anchored conversation and
  evidence with source, quote and locator. They live in the document, not on the side.
- **Check:** one question asked of a card or link (a CLR level, necessity of an AND
  input, or a gap) and its result: `written` (an answer nobody has confirmed in the
  editor, such as the CRT's own), `holds`, or `fails` with the reservation it raised.
  Its `stamp` holds the card texts, gate kind, claim and loop flag it read; when they
  change, the check is stale. Width, colour and position are not in the stamp.

## 4. Folds and isolation

### 4.1 The fold rule

For a node T:

- `ancestors(T)`: nodes with a directed path to T, excluding T.
- `descendants(T)`: nodes reachable from T, excluding T.
- `exclusiveFeeders(T)`: every n in `ancestors(T)` whose downstream, with T treated as a
  sink, stays inside `ancestors(T) ∪ {T}`.
- `branchArea(T)`: `{T} ∪ ancestors(T) ∪ descendants(T)`.

A node is hidden when it is an exclusive feeder of any folded target, or when a node is
isolated and the node is outside its branch area. A link is visible when both ends are.
Visibility is always derived from document and view state; nodes and links carry no
hidden flags. The rule handles targets with outgoing arrows, upstream cycles, several
feeder paths, and gates as ordinary nodes.

On `fixtures/diagram1.json`: folding E20 hides 13 nodes; folding E31 hides gate 44, C31
and E30; folding E31 then E20 hides both branches, and expanding E20 shows E31 still
folded with its own badge.

### 4.2 Fold identity

`view.folded` lists target ids; `view.isolate` is an id or null. Toggling a fold adds or
removes only that target, so inner folds survive an outer expand. A folded target that is
itself hidden keeps its fold. Deleting a folded target removes it from `folded`; deleting
the isolated node clears `isolate`.

### 4.3 Fold badge

Only a visible folded target shows a badge, and its number counts that target's exclusive
feeders (nested folds included). On header cards the badge sits in a fixed 44 px header
gutter (`BADGE_GUTTER`) reserved on every header card, so titles never re-wrap when a
fold toggles. On compact cards and gates it floats in the top-right corner and never
changes the title DOM, font or box. The badge is a button: clicking it expands the fold.

### 4.4 Isolation

Shift+C or the isolate tool isolates a card; pressing it again on the same card leaves,
on another card switches. Selecting another card does not move isolation. The isolated
card stays visible even inside a fold.

### 4.5 View strip

While any fold, isolation or kind filter is active, a strip under the top-left toolbar
lists one chip per fold (`Folded: E20 ×`, hidden count in its title), the isolation
(`Isolated: E20 ×`), the kind filter, and `Show all`. Chips are buttons; the strip is
the recovery path after pan, zoom or reload.

### 4.6 View state and history

Undo covers document edits only: text, kind, colour, cards, links, import. Fold,
isolate and filter are not undo steps; their chips, toggles and `Show all` undo them.
View state is saved with the document and written to Export JSON; Export changes ignores
it.

## 5. Interaction

### 5.1 Screen layout

- Top left: `New` menu, Find, Undo, Redo.
- Top right, left of the panel: `File` menu and the theme toggle.
- Bottom right, left of the panel: Legend, Focus, Fit, zoom out, zoom in. Below 1280 px,
  and whenever the panel is open, these drop their words and keep icon and key.
- Bottom left: one row of key hints for the current selection or open list
  (`KEY_HINTS` in `commands.js`) and `? keys`. It drops whole hints that do not fit
  and ends before the status island.
- Bottom centre: the status island (§5.8), centred on the canvas and moved left only to
  clear the view toolbar. With the panel open it sits against the view toolbar instead,
  so the key hints get the rest of the row.
- Centre, only while the diagram has no cards and no pending proposal: one line that
  names the two ways to start, `o` for a first card or dropping a diagram file.
- Every toolbar, island, the view strip and the talk line are 28 px tall, and the
  bottom ones share one bottom edge.
- Right: the inspector panel, only while something is selected; with nothing selected
  the canvas gets the width back (`--panel-reserve`).

Toolbar buttons show icon, label and key from the command entry. Zoom and theme are
icon-only with the label as `aria-label`.

### 5.2 Escape order

Esc steps back one layer at a time: leave a text field or panel control (an open Actions
menu closes back to its button first) → leave the reading walk → close an overlay (Find, `:`, help, legend,
toolbar menu) → close partner layers (setup, edit-ghost panel, talk line, review list,
transcript, review focus) → leave presentation → leave isolation → clear selection.

### 5.3 Pointer gestures

One pointer state machine (`gesture.js`) owns press, drag and click on the canvas; d3
only pans and zooms. A press becomes a drag after 4 screen pixels; below that it is a
click. Selection changes on click, never on press, and a node is raised in DOM order only
once a drag starts.

| Press and action | Plain | Ctrl/Cmd | Shift |
| --- | --- | --- | --- |
| Click card | Select only it | Toggle it in the selection | Link primary → clicked when a primary exists, else select |
| Drag card | Move the selection if the card is in it, else select and move it | Same as plain | Same as plain; never links |
| Click link | Select it | Ignore | Ignore |
| Click or drag background | Clear selection / pan | Same | Same |
| Click card tool or badge | Run it; selection stays | Same | Same |

A drag is one undo step. Self-links and duplicate links are refused with a toast.

### 5.4 Linking

Three paths create a link, all source → target:

1. `a` (link to) or `Shift+A` (link from) opens a picker; choosing a card that is already
   linked selects that link instead.
2. Drag the link tool (third card tool) onto a card; release elsewhere cancels; a plain
   click opens the same picker as `a`. A preview line follows the pointer.
3. Shift-click a card while another card is primary.

On every path, a link that already exists is selected, with `r` and `x` named, instead
of a bare refusal.

`r` reverses the selected link and keeps its style and references.

`L` marks the selected link as the one that closes its loop, or unmarks it: one undo
step, drawn dashed (in its own colour, never the partner's teal), `· loop` in the
panel title. In a cycle, direction is a question of which turn came first, so the
closing link is the one read last. `!` marks the selected card as predicted (expected
if the tree holds, not yet seen) or unmarks it; a gate cannot be predicted. The
partner reads both flags, and a predicted card is never a UDE or an entry point for
the core cause.

### 5.5 Card tools

The tools are an HTML overlay in screen space, not inside the zoomed SVG: 28×32 px
buttons with the same 16 px icon style as the toolbars. They sit below the card,
left-aligned so the bottom-centre arrow entry stays clear, shift left at the right edge
and move above the card at the bottom edge or when a card below is in the way, never
into the top 52 px band of the toolbar and status island. They show
for the hovered card (with a 140 ms grace period to cross the gap) or the selected card,
stay put while a button is held, and hide for cards outside the usable canvas or hidden
by the kind filter. One `wantedId()` rule decides which card shows tools.
  In compact mode, where a card shows its id only, a hovered card that is not the
  primary selection also shows its text beside it, so the fitted tree can be read
  without zooming card by card.

### 5.6 Inspector panel

One mode at a time: card, gate, link, or several cards.

- The header holds the title and a closed `Actions` menu (fold, isolate, delete; reverse
  and delete for a link; batch actions for several cards). It opens as a floating menu,
  arrows or j/k move inside it, and its buttons stay out of the tab order while it is
  closed, so Delete is never an accidental Tab stop. Changing selection closes it.
- A card shows header, Kind (select plus one swatch row), text and width, then closed
  disclosures: `Evidence` (references, the `False if` test and the original text, with
  `Reset to original text`), `Reservations`, `Thread` and `Custom colours`. A
  disclosure with nothing in it is hidden.
- You manage reservations and evidence yourself, on cards and links. `Q` adds a
  reservation and `E` a piece of evidence to the one selected card or link (also in the
  Actions menu) and puts the caret in it; leaving it with nothing typed takes it back.
  Every field edits in place (a reservation's kind of doubt, status, text, what would
  settle it and its answer; evidence source, quote, locator, link, grade and verified),
  each change is one undo step, and the trash button deletes the item. The partner's
  accepted items apply through the same functions, so it can do nothing to reservations
  or evidence that you cannot.
  `Custom colours · in use` says when the card is off its kind colours. A link shows
  its `If …` / `Then … because …` claim plus Checks (read only: each test, its
  result and the written answer), Reservations and Evidence. The claim's first label
  follows the arrow's place: `Needed because …` into an AND and `Adds to it because …`
  into a SUM (with no second field unless it has text), `If all of these …`,
  `If these add up …` or `If any one of these …` out of a gate.
- Swatch rows are buttons with one tab stop per row; arrows or hjkl move inside.
- A gate shows only Gate kind and its colour.
- Enter or `i` focuses the card text, Tab the header (Shift+Tab the text); on a gate both
  focus the gate kind. Typing in one field session is one undo step.

### 5.7 Find and reveal

Find searches every card, including folded and out-of-isolation ones, and marks those
rows. Choosing a row reveals the card first (clear isolation, expand the folds hiding
it), then selects and centres it. `revealNode(id)` is the one rule for this; a hidden card
is never selected. `n`/`N` repeat the last Find. When the kind filter or Find's own
filters leave no match, the empty list names each filter and how to clear it.

### 5.8 Messages and status

- View changes show in the strip and badges, not in toasts. Toasts report edits with
  counts, exports, imports and errors, centred over the canvas above the footer.
- Status island: `37/45 edited · 35 links`, with `32/45 visible` when anything is
  hidden. A count you can act on is a chip that shows its key and opens its list:
  `F 1 open reservation` opens Find on cards with open reservations, and `R 5 to review`
  opens the review list. Otherwise the partner chip shows busy text, waiting-for-review
  at the 30-item limit, idle or no provider; with no provider and nothing to review,
  clicking it opens the provider setup. With the panel open the plain counts hide
  and the chips stay.
- While walking, the walk's box shows its own keys and the bottom row's hints and counts
  give way to it; the view toolbar stays.
- While the review list is open, the footer shows its keys (`j k`, `Enter`, `x`,
  `Space`, `o`, `A`, `/`, `Esc`).
- A failed save shows `Not saved — export JSON to keep changes` (`#save-warning`) until a
  later save succeeds. Import errors name the file and reason and leave the diagram
  intact.
- A disabled control explains itself in its title with the same text the key gives as a
  toast.

### 5.9 Presentation mode

`v` hides toolbars, footer and panel, keeps the view strip, and hides card tools after
2 s idle. View keys still work; editing keys show `Presenting: press v or Esc to edit
again`. Partner marks hide while presenting; `Space` still opens the talk line.

### 5.10 Partner

The partner is a scrutinizer that reads the tree and answers with proposals drawn on the
canvas. It sees what you see: your selection, folds and isolation are its scope, and its
verbs act on the selection the way a vim operator acts on a motion.

- **It proposes; only you change the tree.** A proposal is a sealed set of items (add or
  edit a card, add, delete, reverse or edit a link, join a card's causes through a new
  gate or card, add a reference, raise or answer a reservation). `applyItem` is the only writer, through the same actions your own edits
  use, so duplicate, self-link, fold and push rules hold. Each accept or reject is one
  undo step; undoing an accept brings the ghost back pending. Undo never removes a
  proposal, a revision or a message that arrived later; it only takes back your decision.
- **Review is a quickfix list.** `]`/`[` visit pending items nearest your selection
  first, revealing folded or isolated ones the way Find does and bringing them into
  view (an item about an existing arrow sits at the arrow's middle). A card beside the
  focused ghost names the proposal, the change in words (old → new for a reword),
  the partner's reason and the decision keys, so the change is readable at any zoom
  and on narrow screens. When the canvas already shows the whole change (a new card, or
  a card's word diff, at zoom 0.55 or more), the words are left out. It sits below the card tools when they show, and the tools sit
  below the card as drawn, with its proposed text. `Enter` accepts, `x`
  rejects, `i` edits before accepting (a kind left alone stays automatic), `A`/`X`
  decide the whole proposal, and `Esc` leaves review focus. Focusing a ghost reveals
  every real card it touches, so a ghost arrow into a fold is seen. Focusing a ghost never changes your selection. When the last
  item is decided, the footer reports the counts.
- **Dependencies follow the items.** Accepting a link accepts the ghost cards it needs;
  rejecting a card rejects the items that need it. The footer names what else changed.
- **Arguing keeps the reason.** `Space` on a ghost anchors the talk line to it. The
  partner revises the ghost in place (a revision dot; `Tab` flips versions), withdraws
  it, or defends it. The card beside the ghost shows the same version as the canvas,
  and `Enter` on an older version says to `Tab` back to the newest instead of
  accepting a version you are not looking at.
- **Stale items cannot be accepted.** Each item records the values it read. When the card
  or link changes after the proposal, the ghost turns grey with `↻`, the footer offers
  `r` to redo it against the current tree (without a provider it says to run
  `:partner setup` and writes nothing), and items whose target is gone are withdrawn.
- **The review list** (`R`) groups items by proposal, newest first, with each
  proposal's reason under its title, and filters by text
  and the flags `pending`, `accepted`, `rejected` and `stale`, so it is also the history
  of what the partner contributed. The changes report says which changes were proposed
  by the partner or edited before accepting.
- **Talk line.** `Space` opens a prompt in the footer's place, anchored to the selection
  (`@E30`, `@C31→E30`, `@3 cards`, a ghost, or `@view`; Backspace on an empty line widens
  it to `@tree`). `#` mentions a card. While a run is going, `Enter` steers it and
  `Ctrl+C` stops it; sealed proposals stay. Replies appear in a toast above the footer
  that fades after 8 s and never takes focus; while proposals are pending it ends
  with `] reviews the N proposed changes`. `Shift+Space` opens the transcript.
- **Verbs.** `q` scrutinizes in handbook order and stops at the first level that fails
  (clarity, then existence, then the level 3 checks). `w` rewrites a card as one
  measurable state or drafts a link's if-then-because claim. `e` proposes causes, an
  intermediate entity on a link, or the arrows among selected cards; on a card with more
  than 4 inputs it groups them instead. `f` proposes references with exact quotes and
  locators, or a settling measurement. `:core`, `:loops`, `:trim` and `:group` ask about
  the whole tree; `:expand E30 depth 2` and similar take a scope the selection cannot
  express.
- **Overloaded cards.** A reader judges at most 4 inputs into one card or gate at once
  (`MAX_INPUTS`). Past that, the causes should be grouped: a join item with a card in
  place of the gate moves 2 to 4 cause links onto a new intermediate card (next free
  `E` id, predicted until its own readings hold) that links to the original card, or to
  the gate when the overloaded node is a gate. The
  partner's tree text marks such cards `inputs=N, over 4`, and `:group` asks it to
  propose groupings, one item per group with its reason.
- **Pointing and presence.** The partner can point (an 8 s glow and a message, no
  change); `'` jumps to its focus and back. A teal cursor marks what it is reading and a
  footer chip shows what it is doing. Partner activity never changes your selection,
  viewport, open field or overlay.
- **Initiative** is `quiet` (default: only verbs and talk), `watch` (after you leave a
  card's text or header, local checks mark compound, tentative, missing-solution,
  people-as-cause and duplicate wording with a wavy underline, like a spellcheck; `q`
  expands it) or `drive` (works
  through a stated goal and streams proposals). Drive never auto-accepts.
- **Limits keep it reviewable.** At most 12 items per proposal and 30 pending in total;
  past that the partner refuses to propose and the chip says it is waiting for review.
  Each run has a budget of 20 model calls (40 in drive), warns three calls before the
  end and makes its last call without tools, so a run always ends with a report.
- **Provider.** `:partner setup` stores a base URL, model and token for any
  OpenAI-compatible chat completions endpoint in this browser only. Without one, the chip
  and every partner action point to setup, and `Space` opens the setup instead of a
  talk line nobody answers; reviewing existing proposals still works.
  `:remember <rule>` keeps the rule in this browser and, when the page is served by
  `boxes/serve.mjs`, in `pair.rules.md`; the partner reads both in its instructions.

### 5.11 Reading walk

A reader holds about three things at once, and a tree of 125 cards and 214 arrows
crosses itself thousands of times on the canvas. So the tree is reviewed as a **walk
through readings**: one effect and the causes that combine into it, drawn on a stage of
its own, read as one sentence and judged with one key. Readings are derived from the
graph (`readings.js`), never stored; verdicts are checks (§3).

| Structure into E | Reading | Questions (quick pass; full pass adds) |
| --- | --- | --- |
| One cause, or several un-gated arrows (an implicit OR) | One per cause: "If A, then E, even without B." | 3 causality; full: 5, 6, 7, 8 |
| AND gate | Once, the joint sentence; then per input "Take away A. Is E gone?" | 3 on the group, necessity per input; full: 5, 6, 7, 8 on the group |
| SUM gate | Per input "A adds to E"; then once "Each adds; E stops only when all are gone" | 3 per input, 5 on the group; full: 6, 8 per input, 7 on the group |
| OR gate | As the implicit OR | As above |
| Loop link | "…and A in turn makes E worse", read once both ends are read | 3; full: what started it, what would break it |
| Predicted card | Its text | 2 "Has it been seen? Where?" |
| AND with more than 4 inputs | "The AND into E joins 9 causes; a reading holds at most 4" | Group them (below) |
| After every effect | E with all its causes and an empty slot | 4 "Are these all the reasons?"; full: 5, 7 |

- **Order and scope.** `t` walks the selected card's branch (or the branch of the card
  the selected arrow points at), else the visible view; causes before effects, depth
  first, so the next reading usually shares a card with the last. `:walk E30` walks
  only that card's own readings. `:walk impact` orders by UDEs reached, `:walk 20`
  stops after 20, `:walk full` asks the CLR levels in handbook order and stops at the
  first `n`. `t` on a card starts at that card's first reading not yet judged and
  goes on in branch order (on an arrow into a gate, the card the gate feeds); otherwise
  it starts at the first reading not yet judged. A number in `:walk` is always the
  limit, never a card id. Cards added during the walk that connect to its scope join
  it, and a repair that replaces the current reading lands on the one in its place.
  There is no stored position.
- **The stage.** Effect on top, its gate under it, every input of an AND or SUM in one
  row beneath (at most 4, then `+N more`; a SUM or OR with more shows the page of 4
  that holds the input under question): no arrow crosses and nothing else competes.
  "Anything missing?" on a card whose only cause is an AND shows the AND and its
  inputs, so the question has the causes to push against.
  A necessity question fades the input under test with a dashed arrow; "is A alone
  enough?" fades the other causes. No canvas card moves. Behind the box the canvas
  reveals, selects and centres the reading (the arrow for a reading about one arrow, so
  `x` and `r` act on it), above the box (`--bottom-reserve`). An input already judged
  for this effect carries its verdict on the stage (✓ held, ? doubted), and the counter
  adds this walk's tally (`16 / 19 · ✓ 1 · ? 0`), counted from the readings, so `u`
  takes a verdict out of it too; every key leaves a visible trace. Leaving the walk keeps the last reading centred
  in the whole canvas. The inspector panel steps aside while walking: the walk edits
  the sentence and the doubts in its own line, and the canvas gets the width back.
- **Keys** are commands with `layer: "walk"`, matched only while the walk is open:
  `y` holds (on a written answer, `y` agrees with it), `n` asks for one line and keeps
  it as a doubt of the question's kind, `s` skips, `j` `k` move, `1`–`8` raise another
  kind of doubt, `i` edits the reading's sentence on its arrow, `,` gives a thinking
  prompt on "all the reasons?", `.` says it again, `m` speech on or off, `Esc` leaves.
  Other keys reach the canvas as usual (`q w e f`, `Space`, `u`, `/`).
- **Judge now, fix where the question implies it.** After `n` on necessity, `o` moves
  the input out of the AND as its own cause (a gate left with one input goes) and
  `Enter` makes the AND a SUM; the walk then reads the effect's new shape. Before that
  `n`, `o` and `Enter` only say what they need; Enter never falls through to the canvas.
  `+` adds the
  card a question implies: another cause, a needed condition (an AND made if needed), a
  predicted effect, a card between cause and effect, or an input to the gate. While you
  type, matching cards are listed and `↓` links one instead; the walk then reads the
  new arrow next. A prediction that holds
  with evidence offers `Enter` to clear its flag. Every repair is one undo step and
  places new cards beside their anchor without moving any.
- **Grouping an overloaded AND.** Only an AND is judged as one group, so only an AND
  with more than 4 inputs stops the walk; SUM and OR inputs, and a card's un-gated
  causes, are read one at a time. `y` on "too many causes" sorts its causes two at a
  time: "Same mechanism? Does U11 act the same way as U9?" `y` joins the group, `n`
  compares with the next group or starts one. Each group of 2 to 4 then gets a name in
  one line and lands as a grouping card (§5.10), predicted until read, with its links'
  ids, claims and checks intact. The walk returns to the AND until it has at most 4
  inputs or you leave it with `s`; `Esc` while naming ends the sorting and keeps the
  groups already made, and an undo of the sorted arrows ends it too.
- **Gaps.** `:gaps` walks what is missing in scope with the same keys: entry points
  typed as effects first, then UDEs no entry point reaches, then entry points, end
  cards that are not UDEs ("so what?"), predictions with no evidence, unmarked loops,
  cards with one effect, and pairs of cards that share most words but no arrow. A gap
  asks the same test on the same card as the walk, so a question answered once is not
  asked again.
- **Stale.** A verdict stamps what it read (§3); when a card, gate kind, gate input or
  claim it read changes, the reading shows `↻` and is unread again.
- **Coverage.** While walking, and with `:coverage`, arrows draw by state: held thick,
  written normal, unread thin, changed dotted, doubted red. The status island shows
  `t 142 / 347 read`; the changes report gets a Review section with the counts and
  each doubt with its question. Leaving reports `Walk: 31 held, 4 doubted, 3 skipped`.
  The end of the walk counts what is still unread or changed, and `t` there goes back
  to the first of them with the same options; it says "every reading is read" only
  when that is true.
- **Speech.** `T` walks aloud through `speechSynthesis`: each reading is short
  utterances ("If" · cause · "and" · cause · "then" · effect · the question), each
  lighting its card; ids are shown, not spoken. Every key stops speech. In presentation
  `T` narrates without questions. `:voice` lists voices, `:voice N` and
  `:voice rate 1.2` set them in this browser; `:voice listen` takes spoken yes, no,
  skip, next, back, again (dictate a doubt after no, then say done) and says that
  Chrome sends the audio to Google. Silence never counts as an answer.
- **The partner judges second.** `:walk partner` asks it to read ahead for doubts,
  shape faults first. Its doubt on a reading shows only after your own verdict:
  `Enter` keeps it as a reservation, `j` drops it.

## 7. Edge cases the rules must keep

- Fold a gate with two inputs: both inputs hide, the gate and its output stay.
- Fold a card with an upstream cycle: the cycle hides; the target and downstream stay.
- A new link that gives a folded card a path outside the fold makes it visible again.
- Delete a folded target while an outer fold hides it: its id leaves `folded`.
- Delete the isolated card: isolation clears.
- Import replaces document and view with the contents of a `diagram-*.json` file, in
  one undoable step. Import makes no gates, so a card's causes read as OR (any one is
  enough). A hand-edited file is repaired, not refused: string ids become numbers, a
  repeated card id gets a new one, links to missing cards or to themselves are dropped,
  and a file whose cards all sit on one spot gets its first placement (causes left of
  effects). The import toast says what it changed. Cards on the same spot draw arrows
  without NaN paths.
- Two proposals edit the same card: accepting one makes the other stale.
- Undo past an accept, then redo: the item is accepted again with the same ids.
- Ghosts never count in the status bar, folds, exports of the tree or the core-cause
  math; a pending proposal leaves no trace in exported nodes or links.
