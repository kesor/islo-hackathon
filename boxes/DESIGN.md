# Boxes and Arrows — design choices

This file records how the editor looks and feels, and why: purpose (§1), feel (§2), visual
rules (§6) and the decision log (§8). How it behaves is in [`BEHAVIOUR.md`](BEHAVIOUR.md).
The two files share one set of section numbers, so each number exists in one of them only.

Both describe the current build, not a plan: when the editor changes, change the rule in the
same commit. A choice between real alternatives also gets a row in §8, with what was
rejected and why. Architecture, modules and data flow are in [`README.md`](README.md); how
to work on the code is in [`AGENTS.md`](AGENTS.md).

## 1. Purpose and boundaries

The editor is a working surface for the current reality tree (CRT). The owner uses it to
read the tree, explain one branch at a time, reword cards, add or remove causes and links,
and export a JSON copy or a Markdown changes report.

- The editor reads and writes `diagram-*.json` only; it never reads or writes
  `index.html`. Converting the CRT page to a diagram file happens outside the editor,
  and downloads are the only output.
- The editor itself does not check CRT logic. An optional AI partner
  (`BEHAVIOUR.md` §5.10) scrutinizes the tree and proposes changes; it never writes the
  tree, and only your accept does.
- View changes (fold, isolate, kind filter, presentation) never edit the tree and are
  always one step to undo by their own control.
- Card positions belong to the user. Nothing moves cards in bulk; the only automatic
  placement is the first layout of an imported diagram, whose cards arrive without positions,
  and the small push that keeps a resized or dropped card from overlapping its neighbours.

## 2. How the interface must feel

These rules decide disputes between "shiny" and "usable".

- **Keyboard first, vim style.** Every action has a key or a `:` command entry. Mouse
  paths exist and must match the keyboard path, never replace it. A focused control
  hands keys back to the canvas on Esc.
- **Supply formula.** For each frequent action, name the goal X, the blocker Y, and the
  smallest help Z that removes Y. Messages state the cause and the next step
  ("Nothing to fold: no upstream cards lead only here. Shift+C isolates the branch
  instead"), not a bare refusal. Offer the small thing first; extra detail sits one
  keypress or one disclosure away.
- **Nothing jumps.** Folding, selecting, hovering and typing do not move titles, other
  cards or the viewport. Controls appear where the user already looks.
- **Show how to reverse.** Every hidden state is visible (view strip, badge, status
  counts) and has a one-step way back. Undo covers content only
  (`BEHAVIOUR.md` §4.6).
- **Alike things look alike.** Controls that do the same kind of job share size, icon
  style and placement: the card tools, the panel actions and the toolbar buttons use the
  same icon set (Lucide) and show the same key labels.
- **Nothing overlaps for no reason.** Floating chrome stays inside the usable canvas, out
  of the panel reserve, and clear of the other corners at 1024×700 and up.
- **Lean code.** One table or one function per rule (commands, kinds, visibility,
  placement). A second copy of a rule is a bug waiting to happen.

## 6. Visual rules

### 6.1 Direction

Causes left, effects right, the way arrows point. A new effect (`o`) goes on the side
where the card's other effects sit, or right when it has none; a new cause (`Shift+O`)
likewise, or left. Both take the nearest free spot.

### 6.2 Cards, gates and zoom

Card width comes from wrapped text (inside padding and the 1 px border) or a width
override; height fits every line. Connection points are where the line to the other end
crosses the card edge. Gates are circles with the same graph rules. At zoom ≥ 0.55 a card
shows header and body; below it shows a large title. Fold state never changes card HTML.

A card face carries only what changes how you read it now: header, text, the fold badge
and a `?` while the card has an open reservation (its tooltip names the doubt), and a
`predicted` tag at the right end of the header while the card is predicted. Evidence,
the `False if` test, threads and closed reservations live in the panel, and compact
zoom shows the title alone.

### 6.3 Theme

Dark mode switches UI colours by CSS tokens (`:root` and `html.dark`). Cards are drawn
dark: card surfaces, ghost cards and every swatch that stands for a card get
`invert(1) hue-rotate(180deg)`, which flips lightness and keeps hue. Coloured headers and
the `?` badge are flipped back, so they keep their colour and text contrast. Stored card
colours do not change; nothing outside cards is filtered. An arrow in the
default grey is drawn in `--text-muted` on the dark canvas; an arrow colour the user chose
stays. The editor starts light; the
choice made with the theme toggle is kept in this browser, and the system setting is not
read.

### 6.4 Kinds and colours

Every node has a working `kind`; the stored source type stays as reference data.

| Kind | Label | Header | Body | Border |
| --- | --- | --- | --- | --- |
| `ude` | UDE | `#dc2626` | `#fef2f2` | `#f87171` |
| `effect` | Effect | `#d97706` | `#fffbeb` | `#fbbf24` |
| `condition` | Condition | `#475569` | `#f8fafc` | `#94a3b8` |
| `root` | Policy / root cause | `#2563eb` | `#eff6ff` | `#60a5fa` |
| `constraint` | Constraint / limit | `#7c3aed` | `#faf5ff` | `#c084fc` |
| `default` | Other card | `#64748b` | `#ffffff` | `#cbd5e1` |

The editor reads these values only from `KIND_STYLE` in `kinds.js`; a test keeps this
table equal to it. Without an explicit choice the
kind is inferred, in order, from: the stored source type; a header parenthetical
(`(condition)`, `(policy)`/`(cause)` → root, `(limit)`/`(constraint)` → constraint); the
header prefix (`U`, `E`, `C`, `R`); else `default`. So `R6 (condition)` is a condition,
`R16 (policy)` a root, `C5 (limit)` a constraint.

`styleMode` is `auto` or `manual`. In auto, the header or kind choice sets the colours
(typing `E50` gives effect colours). A kind swatch sets the kind and auto mode; a palette
colour or colour picker sets manual mode; `Use kind colour` returns to auto. Loading a
file never recolours cards; several cards can be normalised in one undo step.

### 6.5 Gates

`gateKind` is `AND`, `SUM` or `OR` (new gates: `AND`); the visible label follows it.
Every gate kind uses the amber gate style; differing colours stay manual until
normalised.

### 6.6 Ghosts

Pending partner items share one accent, `--partner` (teal, light `#0d9488`, dark
`#2dd4bf`), which no kind uses, and each change adds a shape cue so ghosts read without
colour:

| Item | Drawing |
| --- | --- |
| Add card or gate | Dashed teal outline, faint kind colours, `+` before the header |
| Join causes through a gate or card | Dashed `+ AND` (or `+ SUM`) circle, or a dashed `+` card, beside the card on its causes' side, dashed arrows from each cause into it and from it to the card; the real arrows stay until you accept |
| Edit text or header | The real card shows a word diff: removed words struck, added words underlined; the card grows to fit |
| Delete card | The real card faded and desaturated, with `−` |
| Add link | Dashed teal arrow |
| Delete, reverse or edit link | `−`, `⇄` or `~` at the middle of the real arrow; a claim shows as a caption |
| Add reference, raise or answer reservation | Dashed `+ source`, `+?` or `✓?` chip just outside the card, `?` chips at the corner where the card's own `?` sits |
| Stale | Grey dashes with `↻` |

- Ghosts never move real cards. A ghost card without a position sits beside the real
  card it links to, on the side where that card's other causes or effects are, at the
  nearest free spot. Accepting it pushes neighbours the way a new card does.
- **At most five at once.** While more than 5 items are pending, and always while
  walking, only the focused ghost is drawn; `]` steps through the rest and the strip
  counts them. Proposal joins arrive one at a time.
- Ghosts draw behind real cards. A ghost under a fold or outside isolation is not drawn:
  the fold badge gets a teal dot and the view strip counts hidden partner items.
- Below compact zoom, ghosts keep the outline and glyph and drop diff, caption text and
  chips.
- `\` hides every partner mark (ghosts, chips, cursor, toast) and the strip shows
  `Partner marks hidden ×` until it is pressed again.

### 6.7 Colour tokens

The interface stays neutral so that colour on the canvas means something: a card's kind, a
partner mark or a state. Interface colours come only from the tokens at the top of
`style.css`, which holds the values. Choose a token by its job:

| Token | Job |
| --- | --- |
| `--bg` | The canvas |
| `--surface`, `--surface-2` | Floating chrome and fields; hover, secondary buttons and group heads |
| `--text`, `--text-muted`, `--text-faint` | Content; labels, hints and counts; empty states and stale ghosts |
| `--border`, `--border-strong` | Edges and dividers; the edge of something that floats alone on the canvas |
| `--accent`, `--accent-soft`, `--accent-border` | Focus, selection, the active row, view chips |
| `--danger`, `--danger-text`, `--danger-soft`, `--on-danger` | Delete, errors, a doubted reading; `--on-danger` is the text on a red fill |
| `--warn-bg`, `--warn-text`, `--warn-border` | Something to look at: open reservations, isolation, a duplicate id |
| `--success`, `--success-soft`, `--success-text` | A verdict that holds, a valid link target |
| `--backdrop` | The dimmed page behind a modal |
| `--partner` | Anything the partner made or is doing, and nothing else (§6.6) |

- `style.css` has no colour literal outside the two token blocks. Tints of the partner
  colour are mixed from `--partner` with `color-mix`.
- Each theme block holds at most 30 tokens, and the light one is full: reuse a token, or
  replace one, before adding another.
- In both themes text on a surface has a contrast of at least 7:1, and muted text and the
  focus ring at least 4.5:1. `--text-faint` has no such check, so it never carries
  something the user must read to go on.
- Colour never works alone. Ghosts add a shape or glyph, verdicts a `✓` or `?`, coverage
  a line weight or dash, kinds a header id.
- Card colours are document data (§6.4), not tokens. Where the interface names a kind
  (legend, Find, panel) it shows the kind's swatch, never the accent.

`tests/theme.test.mjs` checks the literals, the token limit and the contrast;
`tests/design-doc.test.mjs` checks that this table names every colour token.

### 6.8 Type

The interface uses the system font, and `kbd` the system monospace; no web font is loaded.
The interface is small because the tree is the content:

| Size | Used for |
| --- | --- |
| 10–11 px | Key labels, counts, hints, chips, small headings |
| 12 px | Default for controls, menus, lists and messages |
| 13–15 px | Text you read closely or write: card body (13), the walk's sentence and question (13, 14), panel fields (15) |
| 16–17 px | Panel titles |

- Hierarchy comes from weight and `--text-muted` before size. Headings of small groups
  are 11 px uppercase.
- Card text is 13 px at line height 1.4, with a 12 px header. `geometry.js` measures cards
  from these numbers, so a change there and in `render-nodes.js` is one change.
- A count that changes in place uses tabular figures.

### 6.9 Surfaces and controls

- **Radius:** `--radius-1` (6 px) for controls, fields and bars, `--radius-2` (10 px) for
  panels, menus and dialogs, 8 px for cards, full round for chips and badges. A round
  shape is a state or a count, or a gate on the canvas.
- **Shadow:** `--shadow-1` for chrome that is always there, `--shadow-2` for what opens
  over the canvas.
- **Bars** float 12 px from the window edge and are 28 px tall (`BEHAVIOUR.md` §5.1).
  Card tools are 28×32 px with a 6 px gap.
- **Buttons** share one base (`.btn` and its group in `style.css`): bordered, with icon,
  label and key in that order. Secondary buttons have a grey fill. Red fill is for
  removing something, and there is no filled accent button: the key is the main path, so
  no button competes for attention.
- **Icons** are Lucide at 16 px through `iconSvg`, in the colour of the text beside them.
- **Keys** always show in a `kbd`, after the label they belong to.
- **States:** hover changes the fill; the active or selected item takes `--accent-soft` or
  an accent ring; keyboard focus is a 2 px accent outline, 2 px out. A disabled control
  fades to `--disabled-opacity` and says why (`BEHAVIOUR.md` §5.8). On the floating bars
  only its content fades, so cards never show through.
- **Partner surfaces** (toast, ghost card, talk line, edit panel) are ordinary surfaces
  with a `--partner` border, so their source shows before you read them.

### 6.10 Layers and motion

From back to front: canvas; bars, view strip, card tools; the right-hand panels; partner
cursor, legend, ghost card and partner toast; what you called up (Find, walk, talk line,
review list, toolbar menus); toasts and the drop overlay; help; partner setup. A new
surface joins the group that does its job.

- Only help and partner setup dim the page, because only they are modal. Everything else
  leaves the canvas readable.
- Motion is short and explains a change: a toast fades in, the view travels to its
  target. Nothing moves for decoration, and `prefers-reduced-motion` cuts CSS motion to
  nothing.

## 8. Decision log

| ID | Decision | Rejected | Why |
| --- | --- | --- | --- |
| D1 | Folds are target ids in `view.folded`; visibility is derived | Hidden flags on nodes | Nested folds survive expand; edits cannot leave stale flags |
| D2 | Isolation is its own view field | Isolation as mass hiding | Folds and isolation combine predictably; `Show all` has one meaning |
| D3 | Fold traversal stops at the target | Plain descendants | Matches "only lead to this card"; handles targets with effects and cycles |
| D4 | View actions are not undo steps | One snapshot stack | Undo always means content; the strip recovers view |
| D5 | One pointer state machine; d3 only zooms and pans | d3.drag with filters | One modifier table; click survives a DOM raise |
| D6 | Card tools are a screen-space HTML overlay | SVG controls in the zoom group | Readable at every zoom; real buttons |
| D7 | Tools left-aligned under the card, clamped | Centred under the card | Keeps the bottom-centre arrow entry clear |
| D8 | Fixed 44 px header gutter for the badge | Reserve only while folded | Titles never re-wrap on fold |
| D9 | Find reveals before selecting | Select hidden cards | The selection is always on screen |
| D10 | Working `kind` with inference and override | `crtType` only | Works for hand-made and renamed cards |
| D11 | Auto colours with a manual override; no recolour on load | Force kind colours | Typing an id colours the card; personal colours survive |
| D12 | Gate kind is a select, same circle | Free-text gate label | No typos; geometry and routing unchanged |
| D14 | No layout command | Layered auto-layout of visible cards | Bulk rearranging destroys hand placement and was never needed |
| D15 | One command registry drives keys, toolbars, `:`, footer and help | Separate tables | A key, label or hint cannot drift between surfaces |
| D16 | Panel actions behind a closed Actions menu | Always-visible action buttons | Delete stays out of the tab order; keys are the main path |
| D17 | Icons from Lucide on cdnjs (with SRI) | Hand-drawn SVG paths | One consistent icon set; buttons fall back to text offline |
| D18 | Node tests for rules; scripted Chrome checks for DOM and pointer | Manual checks only; Playwright | No build or new runtime; real input in a real browser |
| D19 | Partner proposals stored in the document snapshot, with `applyItem` as the only writer | Direct model edits to the tree | Undo restores ghosts; every accepted change is attributable and reviewable |
| D20 | Browser agent loop calling an OpenAI-compatible endpoint directly | Local server and socket | Works from a static page; provider URL, model and token stay in this browser |
| D21 | Ghosts drawn in their own SVG layer; text/delete edits overlay the real card | Rewrite cards into ghosts | The tree stays visible under the proposal and marks hide in one class |
| D22 | One review key per decision (`]`, `[`, `Enter`, `x`, `i`, `Space`, `A`, `X`, `r`, `Esc`) | Dialogs or per-proposal modals | Review runs like a quickfix list without leaving the canvas |
| D23 | Teal `--partner` accent for every ghost | The `--accent` blue | Blue already means root cause; a ghost must never read as a kind |
| D24 | `Space` opens the talk line | `!` | Talking is the most frequent partner action and `Space` was unbound |
| D25 | Default initiative `quiet`; watch checks run locally without a model | Watch by default; a model call per field | The partner acts only when asked, and watch costs nothing |
| D27 | A per-run budget of model calls, with the last call made without tools | Unbounded tool loops | A slow model still ends every run with a report instead of running for minutes |
| D28 | Dark mode flips card colours with `invert(1) hue-rotate(180deg)` on cards and swatches only | Light cards on a dark canvas; a page-wide invert filter | Dark cards match the dark canvas, stored colours stay one set, and UI tokens keep their checked contrast |
| D29 | Review as a walk of readings on a stage of their own | A per-link checklist in the panel; laying out the whole tree for reading | A reading fits in a head; no layout of 214 crossing arrows does, and a layout would move every card (D14) |
| D30 | Un-gated arrows read as OR; SUM gates carry the magnitudinal "and" | The handbook's default of reading them as SUM | Every arrow stays a sufficiency claim, and a SUM states where the effect adds up |
| D31 | Grouping causes by pairwise "same mechanism?" | Asking for groups over all nine at once | Two causes and a group name are all a reader holds at a time |
| D32 | The partner's doubt shows after your verdict | Showing it first | Your judgment stays your own, and the disagreements show |
| D33 | "Anything missing?" right after an effect's readings | Once at the end of a walk | With the causes on screen the question has something to push against |
| D34 | Spoken answers only after `:voice listen`; silence never answers | Listening by default; a timer that advances | Chrome sends audio to Google; a pause is not a verdict |
| D35 | A card face shows only marks you can act on: the fold badge, `?` and `predicted` | A glyph per check, reference count, thread and watch dots | The marks were not explained where they appeared; the panel holds the detail |
| D36 | Counts sit in their own island, as chips that show their key | A status line after the key hints | A count alone did not say how to act on it |
| D37 | The inspector panel steps aside during the walk | Panel beside the walk's box | It opened with the arrow's colour picker next to a question about causality |
| D38 | With the panel open, the key hints come first: view buttons drop their words, plain counts hide, the status island leaves the centre | Status island always centred | At 1280 px a selected card showed none of its keys, and keys are the main path |
| D39 | Only the default arrow grey changes in dark mode | Flipping every arrow like the cards; storing a second colour | The default had a contrast of 2.4:1 on the dark canvas; a colour the user chose is theirs |
| D40 | An empty canvas shows one line naming `o` and dropping a file | A blank canvas; a welcome panel with buttons | A blank page gave no next step; one line is the smallest help and leaves with the first card |
| D41 | The partner's box leaves out a change the canvas already shows in full | Always repeating the change in words | The same text stood twice and the box covered neighbouring cards |
