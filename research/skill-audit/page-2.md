# Page audit, round 2: causal-graph-html, crt-graph-layout, crt-reservation-round-trip

Audited 7 December 2026 against `index.html` at commit 2f533 plus the uncommitted work (`git diff 179c3 -- index.html`). Tree data from `/tmp/crt-dump2.json`, regenerated with `research/skill-audit/dump.mjs`: 68 entities, 126 links (117 forward, 9 loops), 69 open reservations. Layout and Core conflict checks ran in Chrome through the DevTools MCP, in an isolated context of its own (stage 992 × 938 px), closed afterwards. The skill files are unchanged since 179c3.

## Summary

Items checked: 232. That is 126 drawn links (direction, ports, passes over boxes), 68 entities for review-session reachability, 6 new `TREE_CHANGES` entries, 3 new `OPEN` entries, 14 rows of the symptom-to-leg table, 5 boxes and 6 arrows of the cloud drawing, and 4 code paths that read the cloud in the Review tab and its export.

Round 1 had 11 findings: 2 fixed (F9 re-layout, F10 links over boxes), 1 obsolete (F5), 8 still open.

New findings: 8. 4 fix, 4 consider, 0 question.

The three most important new findings:

1. A reviewer's stored answers about the core conflict carry over to the new cloud without notice, and the "which need do you protect first" answer changes meaning. Old need 1 was "keep change flowing"; new need 1 is "one task at a time". A stored `side:'need1'` is now exported as protecting the opposite need (N1).
2. The new entities C25 and C26 are in no review session, so no reviewer can see or comment on them in the Review tab, although `TREE_CHANGES` marks both as new (N2).
3. In the Core conflict drawing, three arrowheads end inside the boxes they point at. The arrow into need 1 ends 32 px inside the box, on top of its text (N3).

## Round-1 findings: status

- F1 `PAGE:review-changes` (two baselines in one map). Still open. It has recurred: the new object at index.html:4665 sets `N:C8` with the 179c3 wording, and the last object overwrites it with the 3 December wording, so the new entry never shows. With one baseline of 3 December, the overwrite happens to show the right text; delete the dead entry or split the map as in round 1.
- F2 `PAGE:review-changes` (16 changes since 3 December unmarked). Still open. The 11 reworded links and 5 new items are still missing; `L:E3>U1` `was` still does not match 8c9c4.
- F3 `PAGE:review-changes` (which version each review read). Still open.
- F4 `PAGE:review-export` (reservations on removed links dropped). Still open.
- F5 `PAGE:review-layers` (no Layer 2 question). Obsolete. The conflict session already had the `G:control` question ("Is this out of your team's hands …") at 179c3; it was added in commit 50a22. Round 1 missed it. A per-policy version stays optional.
- F6 `PAGE:review-sessions` (scheduling branch has no session). Still open.
- F7 `PAGE:review-sessions` (sessions over ten minutes). Still open. Current `minutesFor` estimates: demand 13, queue2 14, chat 12, size 13, understand 22, depth 13, defects 17.
- F8 `PAGE:review-glossary` ("R is a rule the team follows"). Still open, index.html:4883.
- F9 `PAGE:tree-layout` (row-span-only hint). Fixed: `DOT_HINT` now comes from `tools/layout-opt.mjs`. The comment above it is not fixed; see N6.
- F10 `PAGE:tree-layout` (2 links over boxes). Fixed: 0 drawn paths and 0 router polylines pass over a box.
- F11 `PAGE:tree-layout` (skill reference figures out of date). Still open. The page is now 68 entities, 126 links, 117 up / 9 down, 5 AND / 24 SUM, 245 drawn crossings.

## Layout measurements (crt-graph-layout checks)

- Hint used (`LAYOUT.rows.source = 'dot'`); signature matches the 126 links.
- Forward links pointing up 117 of 117; loop links pointing down 9 of 9.
- Link starts and tips off their box border or junctor rim: 0. Junctor circles: 29.
- Links over a box that is not one of their ends: 0 drawn, 0 in the router polylines.
- Row span: 375 row-steps in 17 rows. LP optimum from `rank_lp.py`: 309 row-steps in 13 rows.
- Cards per row, top to bottom: 1, 5, 1, 5, 1, 5, 6, 4, 6, 5, 5, 3, 7, 6, 5, 2, 1. Round 1 had rows of 7, 7, 9, 9 and 8.
- Width 3,574 px (round 1: 5,702 px). Height 3,448 px. Fit zoom 19.4% on a 992 × 938 px stage.
- Crossings by `crossings.py`: 245 drawn, 224 in router polylines. Round 1, with 123 links: 189 and 194.
- Total drawn length 95,683 px.

## New findings by item

### PAGE:review-conflict (Review tab cloud card and its stored answers)

**N1 (fix).** The cloud was replaced, but the stored answers keep the key `C:cloud`. `claimText('C:cloud')` returns `''` (index.html:4578), so no text snapshot is saved, `rvCard` never shows "The tree changed after you wrote this", and `TREE_CHANGES` has no `C:cloud` entry. The option values did not change either. At 179c3 `OPTS.side` was `need1` = "keep change flowing", `need2` = "keep the gate trustworthy". Now `need1` = "one task at a time, start to finish", `need2` = "no change waits days for review". Old need 1 is close to new need 2. A reviewer who answered before 7 December gets their answer exported under the new cloud text, with the need swapped. The skill's step 3 depends on the reviewer checking what was written from what they said ("Check the documented reservation with the originator"); that fails if the export attaches their answer to a cloud they never read.

Proposed, in `loadReview()` after the `REVIEW.ui` line:

```js
const oldCloud = REVIEW.items['C:cloud'];
if (oldCloud && !oldCloud.text) { REVIEW.items['C:cloud-before-7dec'] = oldCloud; delete REVIEW.items['C:cloud']; }
```

Change `claimText` so later changes are caught by the existing check:

```js
: k === 'C:cloud' ? [CLOUD.objective, CLOUD.need1, CLOUD.need2, CLOUD.want1, CLOUD.want2].join(' / ') : '';
```

In `buildReviewText`, after the cloud section:

```js
const oc = g('C:cloud-before-7dec');
if (hasInput(oc)) sec.push('## Answers about the conflict drawn before 7 December 2026 [C:cloud-before-7dec]\n\n' +
  quoteMd('Need 1: keep change flowing. Need 2: keep the merge gate trustworthy.') + '\n' +
  [oc.v && 'Lived with it: ' + optLabel(OPTS.cloud, oc.v), oc.side && 'Protected first: ' + {need1:'keep change flowing', need2:'keep the gate trustworthy', both:'both equally'}[oc.side],
   filled(oc.note) && 'Reservation as written: ' + oc.note.trim()].filter(Boolean).join('\n'));
```

Add `'C:cloud':{k:'reworded', was:'Objective: ship more value per week. Need 1: keep change flowing, no engineer and no change waits. Need 2: keep the merge gate trustworthy, nothing lands unjudged. Want 1: engineers keep coding; review happens in the gaps between tasks. Want 2: every PR waits for one of the few people who can judge it.'}` to `TREE_CHANGES`, and call `changeBadge('C:cloud') + changeNote('C:cloud')` at the top of the cloud card in `specialBody` (index.html:4801).

### PAGE:review-export (cloud section)

**N4 (fix).** The Review card labels want 2 "for need 2, the team expects" (index.html:4804), but the export writes "so the team does" for both wants (index.html:5203–5204), and the card text says "The two things the team does contradict each other". C25 says want 2 is a norm that nothing checks. Proposed:

- index.html:5204: `'\nNeed 2: ' + CLOUD.need2 + ' / so the team expects: ' + CLOUD.want2`
- index.html:4805: `'<p class="eff">What the team does for need 1 and what it expects for need 2 contradict each other. …'`

### PAGE:review-sessions (`SESSIONS`, index.html:4629)

**N2 (fix).** C25 and C26 are in no session. `sessionKeys` only lists entities named in a session's `ids`, so their entity cards never appear, under any filter, although `TREE_CHANGES` marks both `new`. Their links do appear: `L:C25>E22` in queue2 (through E22) and `L:C26>U1` in wait (through U1). Round 1 confirmed every entity reached a session; these two are the only ones that do not now. Proposed: add `'C25'` to the `queue2` ids after `'E22'`, and `'C26'` to the `chat` ids after `'C15'`. This adds 20 s to each session.

### PAGE:cloud-drawing (`renderCloud`, index.html:3926–3946)

**N3 (fix).** The cloud boxes are absolutely placed and their heights come from the text, but the arrow coordinates are fixed. Measured in Chrome with the current wording: objective bottom at y = 80, both arrows into it end at y = 72; need 1 bottom at y = 232 and need 2 bottom at y = 212, the arrows from the wants end at y = 200. The arrowhead into need 1 sits on its text. The skill's trap applies: "Node text in a fixed-width box. Long text changes height … Measure, do not assume." Proposed, as the smallest change, new path ends matching today's text:

```js
'<path d="M235,130 C300,110 400,98 452,82" …/>' +
'<path d="M690,130 C620,110 520,98 498,82" …/>' +
'<path d="M215,318 L215,236" …/>' +
'<path d="M705,318 L705,216" …/>' +
```

To survive later rewording, set the four `d` attributes from `offsetTop + offsetHeight` of the `.cbox` elements when the Core conflict tab is shown, not in `renderCloud` while the tab is hidden (the skill's first trap: hidden boxes measure 0).

### PAGE:cloud-legs (symptom table, index.html:3981–3996)

**N5 (consider).** The leg column does not follow the tree. Every path in the "Path in the tree" column exists (36 links checked). But C25 (want 2), E24 (review-leg cost), R2 (want 1), C26 and C8 each reach the same 13 symptoms (all but U3), so reachability cannot assign a leg. Two rows contradict the tab's own text:

- U1 is marked "focus" with path "E22 → U1", but C25 → E22 → U1 and C26 → U1 are review-leg paths drawn in the tree.
- U6, U10 and U11 are marked "both" through E9, while the card "What the review leg costs" says a review squeezed before a session leading to E9 "has no link yet". The review leg's drawn path to U11 is E24 → E18 → E11 → U11.

Proposed: U1 row "both", path "R2 → E22 → U1; C25 → E22 → U1 when the check is missed; C26 → U1". U11 path "E9 → E11 → U11; E24 → E18 → E11 → U11". For U6 and U10, mark "focus" until the tree has the review-leg link to E9, or add that link (owner's call).

### PAGE:tree-layout (`DOT_HINT`, index.html:2503–2506)

**N6 (fix).** The comment above the hint still reads "Rows and in-row order computed by Graphviz dot; regenerate with tools/dot-layout.py after editing NODES or EDGES." The hint now comes from `tools/layout-opt.mjs` (17 rows; dot's ranking would be the 13-row LP optimum). Skill: "Rows and in-row order come from `tools/layout-opt.mjs`, which … writes the result into `DOT_HINT`." Proposed comment: "Rows and in-row order from tools/layout-opt.mjs (it can start from tools/dot-layout.py). Regenerate after editing NODES or EDGES."

**N7 (consider).** The re-layout cut width by 37% (5,702 to 3,574 px) and the largest row from 9 cards to 7, as the skill predicts. It raised drawn crossings by 30% (189 to 245) and row span to 375 row-steps, 21% over the LP optimum of 309. The skill says "on this tree 500 keeps the drawn crossing count near the row-span layout's while cutting drawn length by about a sixth and width by about a third". The width half holds; the crossing half does not on this tree. 3 of the 126 links are new, so not all of the 56 extra crossings come from the re-layout; I did not separate the two. Row 12 holds 7 cards (E1 E24 C25 C24 C5 R3 C14) against `CROWD_MAX` 5. Options, for the owner to pick: (a) keep this hint; (b) run `PRICE_CROSS=900 node tools/layout-opt.mjs --out=/tmp/h900.json` and keep it if drawn crossings fall without the width returning past ~4,000 px; (c) update the skill sentence to the measured numbers.

### PAGE:review-layers (skill text)

**N8 (consider).** The skill says "The Review tab tests only the basic three." The page also asks `G:control`, which is layer 2 of Goldratt-Ashlag's finer list ("the problem is out of my control"), and exports it under "Overall". For the skill maintainer: "The Review tab tests the basic three, plus one question for layer 2 of the finer list (`G:control`, in the conflict session)." No page change.

```json
[
{"skill":"crt-reservation-round-trip","key":"PAGE:review-conflict","severity":"fix","rule":"Check the documented reservation with the originator (GSP 5, 4379–4414)","finding":"Cloud replaced on 7 December but stored answers keep key C:cloud with no text snapshot (claimText returns ''), no change note and no TREE_CHANGES entry; OPTS.side values kept their keys while need 1 and need 2 swapped meaning (old need1 'keep change flowing' is close to new need2), so a pre-7-December answer is exported against the new cloud with the need inverted","proposed":"In loadReview move a C:cloud item without text to 'C:cloud-before-7dec'; claimText returns the five cloud fields joined for C:cloud; export old answers in their own section with the old need labels; add a 'C:cloud' reworded entry with the old cloud text to TREE_CHANGES and show changeBadge/changeNote on the cloud card (code in page-2.md N1)","source":"index.html:4578, 4545-4551, 4799-4808, 5198-5204"},
{"skill":"crt-reservation-round-trip","key":"PAGE:review-sessions","severity":"fix","rule":"Present the generic tree and listen to how they modify it: every entity and link has a free-text reservation box (GSP 6, 7545–7563)","finding":"C25 and C26 are in no SESSIONS entry, so their entity cards never appear in the Review tab, though TREE_CHANGES marks both new; their links appear through E22 and U1","proposed":"Add 'C25' to queue2 ids after 'E22' and 'C26' to chat ids after 'C15'","source":"index.html:4629-4652"},
{"skill":"causal-graph-html","key":"PAGE:cloud-drawing","severity":"fix","rule":"Node text in a fixed-width box. Long text changes height and can push a layer into the next. Measure, do not assume.","finding":"Arrow ends are fixed coordinates; with the new wording the objective box ends at y=80 (arrows end at 72), need 1 at 232 and need 2 at 212 (arrows end at 200); the arrowhead into need 1 sits on its text","proposed":"Paths: 'M235,130 C300,110 400,98 452,82', 'M690,130 C620,110 520,98 498,82', 'M215,318 L215,236', 'M705,318 L705,216'; or set them from measured .cbox offsetTop+offsetHeight when the Core conflict tab is shown","source":"index.html:3931-3946"},
{"skill":"crt-reservation-round-trip","key":"PAGE:review-export","severity":"fix","rule":"The export carries its own instructions … the model writes it as cause and effect tied to entity and link IDs","finding":"Card labels want 2 'for need 2, the team expects'; export writes 'so the team does' for both wants, and the card says 'The two things the team does contradict each other'; C25 says want 2 is an unchecked norm","proposed":"index.html:5204 '/ so the team expects: ' + CLOUD.want2; index.html:4805 'What the team does for need 1 and what it expects for need 2 contradict each other.'","source":"index.html:4804-4805, 5203-5204"},
{"skill":"causal-graph-html","key":"PAGE:cloud-legs","severity":"consider","rule":"Click a node: panel with text, evidence, falsifier, causes, effects (the page's claims must match the drawn links)","finding":"Symptom-to-leg table: U1 marked focus only, but C25>E22>U1 and C26>U1 are review-leg paths in the tree; U6, U10, U11 marked both through E9, while the review-leg card says that link does not exist yet. C25, E24, R2, C26 and C8 each reach the same 13 symptoms","proposed":"U1 row 'both', path 'R2 → E22 → U1; C25 → E22 → U1 when the check is missed; C26 → U1'; U11 path add 'E24 → E18 → E11 → U11'; U6 and U10 'focus' until the tree has a review-leg link to E9, or add that link","source":"index.html:3981-3996, 3975-3976"},
{"skill":"crt-graph-layout","key":"PAGE:tree-layout","severity":"fix","rule":"Rows and in-row order come from tools/layout-opt.mjs, which reads that section, climbs over rank and order, and writes the result into DOT_HINT.","finding":"Comment above DOT_HINT still says rows come from Graphviz dot and to regenerate with tools/dot-layout.py","proposed":"Replace with: 'Rows and in-row order from tools/layout-opt.mjs (it can start from tools/dot-layout.py). Regenerate after editing NODES or EDGES.'","source":"index.html:2503-2504"},
{"skill":"crt-graph-layout","key":"PAGE:tree-layout","severity":"consider","rule":"on this tree 500 keeps the drawn crossing count near the row-span layout's while cutting drawn length by about a sixth and width by about a third","finding":"Re-layout: width 5,702 to 3,574 px, largest row 9 to 7 cards, but drawn crossings 189 to 245 (+30%; 3 links also added), router crossings 194 to 224, 375 row-steps in 17 rows against LP optimum 309 in 13; row 12 has 7 cards","proposed":"Owner to pick: keep the hint; or run PRICE_CROSS=900 node tools/layout-opt.mjs --out=/tmp/h900.json and adopt if drawn crossings fall and width stays under ~4,000 px; or update the skill sentence to the measured numbers","source":"index.html:2505-2506"},
{"skill":"crt-reservation-round-trip","key":"PAGE:review-layers","severity":"consider","rule":"The Review tab tests only the basic three.","finding":"The page also asks G:control, layer 2 of the finer list ('the problem is out of my control'), and exports it","proposed":"Skill maintainer: 'The Review tab tests the basic three, plus one question for layer 2 of the finer list (G:control, in the conflict session).'","source":"index.html:4811-4813"},
{"key":"PAGE:review-changes","status":"still open","round1":true,"note":"F1; recurred: new N:C8 entry at index.html:4665 is overwritten by the last object"},
{"key":"PAGE:review-changes","status":"still open","round1":true,"note":"F2"},
{"key":"PAGE:review-changes","status":"still open","round1":true,"note":"F3 question"},
{"key":"PAGE:review-export","status":"still open","round1":true,"note":"F4"},
{"key":"PAGE:review-layers","status":"obsolete","round1":true,"note":"F5; G:control already existed at 179c3 (commit 50a22)"},
{"key":"PAGE:review-sessions","status":"still open","round1":true,"note":"F6"},
{"key":"PAGE:review-sessions","status":"still open","round1":true,"note":"F7; now demand 13, queue2 14, chat 12, size 13, understand 22, depth 13, defects 17 min"},
{"key":"PAGE:review-glossary","status":"still open","round1":true,"note":"F8, index.html:4883"},
{"key":"PAGE:tree-layout","status":"fixed","round1":true,"note":"F9 re-layout done; comment part moved to N6"},
{"key":"PAGE:tree-layout","status":"fixed","round1":true,"note":"F10; 0 links over boxes, drawn and router"},
{"key":"PAGE:tree-layout","status":"still open","round1":true,"note":"F11; now 68/126, 117 up/9 down, 5 AND/24 SUM, 245 drawn crossings"}
]
```
