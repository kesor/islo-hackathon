# Handoff: deep dive into the Cox & Schleier TOC Handbook (2010)

You are a new agent taking over a research task. Read this file first, then the
handbook, then the tree. The job is to improve the tree in `index.html` using the
handbook, with evidence and reservations, not to rewrite the tree.

## The project in one paragraph

`/home/evgeny/src/att-pitch` holds a current reality tree about code review on
software teams that adopted AI coding agents. Symptoms: pull requests doubled in
number and size, first review slowed to days, review requests moved to chat,
authors bundle unrelated fixes. The tree is a single HTML page with seven tabs:
Story, Tree, CLR audit, Tree checks, Core conflict, Evidence, Review. Every link
carries the eight reservation checks. The owner is mid-review and uses the Review
tab to send reservations in rounds.

## Current state (7 December 2026)

| Thing | Value |
|---|---|
| Entities | 63 |
| Links | 117 |
| Reinforcing loops | 8 |
| Undesirable effects | 14 |
| Entry points | 27 |
| Links with an open reservation | 62 of 117 |
| Data check | passes |
| Tabs | story, tree, clr, checks, cloud, evidence, review |

Files that matter:

- `index.html` — the whole page. Data arrays `NODES`, `EDGES`, `OPEN`, plus
  `MATURITY`, `NODE_LEVEL`, `SESSIONS`, `TREE_CHANGES`.
- `research/` — extracted texts, talk notes, `branches.md`, `notes-*.md`, the
  primary-source check. Read `research/README.md` for the manifest.
- `reviews/` — the owner's review rounds. `2026-12-06-evgeny-partial.md` has a
  check-back section that says which items were applied.
- `.agents/skills/` — load `clr-audit`, `crt-construction`, `entity-formulation`,
  `evidence-grading`, `source-extraction`, `toc-reasoning`,
  `diagnosis-discipline` before editing.
- `tools/dot-layout.py` — recomputes the Graphviz row order after data changes.
- `tools/layout-opt.mjs` — the newer layout optimiser; read its header.

Pending and not yours to apply: review 2 left `R1` (the R2 wording), `R4`
(`E1 > E2` sufficiency) and `R5` (C5 wording) unconfirmed. The tree currently
has the reviewed wording for `E2` and `R1`, and `R1 > R2` removed. Do not change
those three without the owner.

## The book

`research/text/cox-schleier-2010-toc-handbook.txt`, 3.27 MB, 56,712 lines,
extracted from the 2010 McGraw-Hill handbook edited by James F. Cox III and
John G. Schleier, Jr. It is an edited volume: each chapter has its own author and
its own conventions. Attribute a claim to the chapter and author, never to "the
handbook" as a whole.

Line numbers below are from the current extraction. The extraction repeats parts of
the book: a second copy of the contents and the chapter openers starts around line
56,000, so use the **first** occurrence of a section. The main text ends near line
38,500, followed by notes, references and index. If the file is re-extracted, search
for the chapter title instead.

| Where | What | Why it matters |
|---|---|---|
| ch 1, ~2163, section "The Thinking Processes" ~2354 | Goldratt's own introduction | His statement of what the TP are for, and what the CRT is for |
| ch 20, ~20705 | Efrat Goldratt-Ashlag, "The Layers of Resistance — The Buy-In Process According to TOC" | Buy-in sequence; compare with `pitch-diagnosis` |
| ch 23, ~22647 | Victoria J. Mabin and John Davies, "The TOC Thinking Processes: Their Nature and Use — Reflections and Consolidation" | The most direct second opinion on the method |
| ch 25, ~26467, Appendix B ~28407 | Lisa J. Scheinkopf, "Thinking Processes Including S&T Trees" | CRT, EC, and the reservation list in her later edited form |
| ch 29, ~29959 | John Arthur Ricketts, TOC in professional, scientific and technical services | Knowledge work, queueing, the closest setting to software |
| ch 30 | Klarman and Klapholz, customer support services | Service queues and review-like work |
| ch 31, ch 32 | Health care systems | Worked CRT and root-cause examples |
| ch 33 | Holt and Boyd, complex organizations | CRT in messy organizations |
| ch 38, ~37645; EC review ~37842 | Cox and Schleier, personal productivity and dilemmas | "A Review of Constructing the Evaporating Clouds" and EC tests |

Search pattern:

```sh
grep -n "^CHAPTER 23" research/text/cox-schleier-2010-toc-handbook.txt
grep -n -i "house on fire\|magnitudinal and\|conceptual and" research/text/cox-schleier-2010-toc-handbook.txt
```

## Existing work on this book

`research/notes-toc-handbook/part5-services.md` already covers chapters 28 to 30
(lines 29989 to 32278) and maps them to the tree: Ronen and Pass on garbage time
and the complete kit, strategic and tactical gating, "right first time";
Ricketts on the constraint that moves and the client as co-producer. Read it
before reopening those chapters. It is in progress, not a final note.

That file does not cover chapters 23, 25 or Appendix B, so the reservation
question below is still open.

## The first question: how many reservation categories?

This is the most important thing in the book for this page, and it may force a
change across all 117 links.

The page currently presents **six from Scheinkopf 1999 plus two later additions**
(Dettmer 2007): entity existence, causality existence, clarity, additional cause,
cause insufficiency, predicted effect, cause-effect reversal, tautology. The edge
records have eight fields: `en ca cl ad su pe rv ta`.

The handbook disagrees in two places:

- Chapter 23 (~line 22736) refers to "the seven Categories of Legitimate
  Reservation (CLR)".
- Appendix B of chapter 25, by Scheinkopf, gives **seven categories in three
  levels**:
  - Level 1: Clarity. "It is always the first reservation used."
  - Level 2: Entity existence, Causality existence.
  - Level 3: Additional cause, Cause insufficiency, **House on Fire** (the
    cause-effect reversal), Predicted effect existence.
  - There is no tautology category.

That is a different order (clarity first), a different count (seven), and a
different name for reversal. It also conflicts with Dettmer's eight.

Your job is to settle this from the text: quote Appendix B, quote chapter 23,
compare with the 1999 book in `research/text/scheinkopf-1999-thinking-for-a-change.txt`
and with `research/text/dettmer-2007-logical-thinking-process.txt`, and decide
what the page should say. Options, in order of preference:

1. Keep the eight fields and re-group them under the handbook's three levels:
   level 1 clarity; level 2 entity and causality; level 3 additional cause,
   insufficiency, house on fire (reversal), predicted effect; tautology shown
   as an extra check that is not in the handbook's list. Rename the display of
   `rv` to "House on fire (cause-effect reversal)".
2. Migrate to seven and fold tautology into causality existence, keeping the
   `ta` field as an internal check that is not displayed as a separate category.

Do not delete the per-edge text. The keys stay; only the labels, order and
grouping change. If you migrate, update every place that says "six plus two":

- the `CLR` array and `openEdge` panel,
- the CLR audit table and its docs,
- the Review tab cards (they render the eight checks),
- `.agents/skills/clr-audit/SKILL.md`,
- `.agents/skills/crt-construction/SKILL.md`,
- the "Method sources" bibliography on the Evidence tab,
- any prose that says "all six categories plus the two later additions".

## Other questions for the book

Answer these with chapter, line and a verdict. Add tree changes only where the
text and the evidence support them.

1. **CRT construction.** Does chapter 23 or 25 add rules the tree does not
   follow: entity form, 5 to 10 pertinent entities, V and linear connections,
   conceptual versus magnitudinal AND, the ban on OR, the "so what" test,
   trimming, the core driver? Compare with the tree's `crt-construction` skill.
2. **UDEs as causes.** The tree lets one UDE cause another (U1 to U5, U1 to
   U13). Does the handbook allow it, forbid it, or say nothing? If it forbids it,
   say what the alternative is and what it would cost this tree.
3. **Core cause.** The tree's check uses Scheinkopf's 80% rule and finds that 27
   entry points all pass, so it reports a narrow point (E2) instead. Does the
   handbook define the core driver differently, and does it resolve the
   non-discriminating case?
4. **The cloud.** Does chapter 25 or 38 change the five-arrow structure, the
   assumption test, or the "house on fire" reading used in the CLR? Chapter 38
   has a review of constructing clouds; check whether it adds tests.
5. **Buy-in and the pitch.** Chapter 20's layers of resistance is a different
   sequence from SPIN. Does it contradict `pitch-diagnosis`, or add a step the
   skill lacks? This is a skill edit, not a tree edit.
6. **Knowledge work and queues.** Chapters 29 and 30 may give numbers on
   knowledge-work queues. Line ~30527 says the "garbage time" of IT software
   development is 40 to 70 percent of labour cost. Verify it in context before
   using it; it could support the cost-of-delay argument on the Evidence tab.
7. **Contradictions.** Anything that contradicts the tree's capacity versus
   scheduling split (E2 versus E22), the AI maturity levels, or C24 (work that
   starts from tickets and alerts) is worth more than a confirmation. Write it
   down even if it changes nothing.

## Rules of engagement

- **Read before citing.** Every claim gets a chapter and a line or a short
  quotation. No invented numbers, no "studies show". If you only read a summary,
  say so.
- **Audit every new link.** Run the full reservation list over it, record open
  reservations with the measurement that would close them.
- **Keep the data model.** Do not rename fields or ids. Edits to `index.html`
  go through a Python script that asserts each exact match once, then run the
  checks below.
- **Do not apply review 2's unconfirmed items** (R1, R4, R5). The check-back is
  in `reviews/2026-12-06-evgeny-partial.md`.
- **Do not rewrite the Story thesis.** The tree is mid-review; the owner decides
  what the diagnosis claims. You may add a paragraph that the book supports.
- **Another agent may be editing.** Check the file's mtime twice, ten seconds
  apart, before writing. If it is moving, wait.
- **Commit in focused commits.** No attribution trailers.

## Checks to run

```sh
node .agents/skills/crt-data-check/scripts/check.mjs index.html
nix shell --no-write-lock-file nixpkgs#graphviz nixpkgs#python3 -c python3 tools/dot-layout.py
```

For the JavaScript syntax check, the page has two script blocks: d3 is inlined
first, then the app. Extract the **last** block, not the first:

```sh
python3 - <<'PY'
s=open('index.html').read()
i=s.index('<script>', s.index('/* d3'))
j=s.rindex('</script>')
open('/tmp/check.js','w').write(s[i+8:j])
PY
node --check /tmp/check.js
```

Then load the page in the browser, open the Tree tab, and read the console. The
Tree tab is blank if the forward links contain a cycle that is not marked
`loop:true`; the data check now catches that.

## Deliverables

1. `research/notes-cox-schleier.md`, chapter by chapter: what it says, the
   quotation with a line number, whether it supports, contradicts or is silent
   on each part of this tree, and a verdict.
2. A change table: claim | chapter | change to the tree or skill | verdict
   (applied, proposed, rejected). Put it at the end of the notes.
3. Applied changes only where the handbook and the evidence agree. Everything
   else stays as an open reservation or a proposal.
4. If the reservation list changes, a migration note listing every file and
   string that changed, plus the updated skills.
5. A short handoff-back at the top of the notes: what changed, what you rejected
   and why, what is still open.

## What success looks like

- The reservation question is settled with the book's own text, and the page is
  consistent about the answer.
- At least three concrete improvements, or documented rejections with reasons.
- No claim without a chapter and a line.
- The tree still renders, the Review tab still loads, and both checks pass.
