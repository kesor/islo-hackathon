# Page audit: causal-graph-html, crt-graph-layout, crt-reservation-round-trip

Audited 7 December 2026 against `index.html` at commit 179c3, after the 21 overnight commits from ee961 on. Tree data came from `/tmp/crt-dump.json`, regenerated from that commit: 66 entities and 123 links, 9 of them loops. The layout checks ran in Chrome through the DevTools MCP. The page was opened in its own isolated context and closed afterwards.

## Summary

I checked 66 entities and 123 links for review-tab reachability and for their entries in the change list. I checked all 123 drawn links for direction, ports and passes over boxes. I also checked the page's data model, panels, filters and Review-tab questions against the three skills. That makes 312 item checks. They produced 11 findings: 5 fix, 5 consider, 1 question.

Since the overnight commits, every entity and link reaches a review session. That includes C24, E24, R9 and R10 and the 8 links on them.

The three most important findings:

1. `TREE_CHANGES` mixes two baselines in one map, and the later entries overwrite the earlier ones. 15 entities that are new since 3 December now show as "reworded", with a "before" wording that a 3 December reviewer never saw. U6, U7, U9, U10 and U13 lost their 3 December wording to later duplicate keys. 16 changes since 3 December are not marked at all.
2. The page never asks the reviewer whether a policy is in their control. That is Layer 2 in the TOC Handbook's list of the layers of resistance, "the problem is out of my control". The code that would add it is below.
3. The layout hint in the page now ranks by row span only. Five rows hold 7 to 9 cards, against the optimiser's limit of 5. The drawing is 5,702 px wide, so the "fit" view opens at 31% zoom, and 2 links run over a box. Running `tools/layout-opt.mjs` from the current hint gives 16 rows and an estimated width of 3,466 px.

## Checks that passed

These are listed once so the counts can be checked. None of them is a finding.

- Data model (causal-graph-html). All 66 entities have `ev` and `falsify`. All 123 links have `ifText`, `because` and all 8 reservation fields. All 32 entities with more than one cause have `join` set: 5 joint, 27 contrib. All 66 `OPEN` entries have `keys`, `weak` and `me`.
- Panels (causal-graph-html). The entity panel for E24 shows its text, type, join, maturity, evidence, falsifier, causes and effects. The link panel for R10 → E24 shows the if/then text, the eight checks in the handbook's order, the open marker and the settling measurement. Focus mode dimmed 54 of 66 boxes on E24. The type filters, the open-reservation filter, the search box with a `<datalist>`, the fit button and the help line are all present. Arrowheads are paths, not one marker per link.
- Direction and ports (crt-graph-layout). 114 of 114 forward links point up and 9 of 9 loop links point down. No link starts or ends off its box border or off its junctor rim. The page uses the hint (`LAYOUT.rows.source = 'dot'`), and the hint's signature matches the links. 29 junctor circles are drawn.
- Row span: 300 row-steps, which equals the LP optimum from `scripts/rank_lp.py` (300 row-steps in 13 rows).
- Crossings, counted by `scripts/crossings.py`: 189 in the drawn paths, 194 in the router's polylines, and 183 in dot's own drawing of the same 123 links.
- Review reachability (crt-reservation-round-trip). Every non-symptom entity is in exactly one session, and every symptom is in the symptoms session. Every link reaches a card through its target's session. The 97 `TREE_CHANGES` keys all exist.

## Findings by item

### PAGE:review-changes (`TREE_CHANGES`, index.html lines 4609–4668)

**F1 (fix).** `Object.assign` merges a 3 December list (parts 0–56) with a list written against the version committed as c16f0/db432, on 7 December between 00:51 and 00:57. Later keys overwrite earlier ones, and repeated keys inside the last object literal do the same. As a result:

- These 15 entities are new since 3 December but carry `k:'reworded'` and a "What it said before" text: C13, C14, C15, C16, C17, C18, C19, E20, E21, E22, C20, U14, C22, C23 and C24. A reviewer of the 3 December version sees a "reworded" badge and a wording they never read.
- For U6, U7, U9, U10 and U13, the 3 December wording at lines 17–23 of the literal is overwritten by the duplicate keys at lines 49–58. U5's only entry also holds the later wording, not the 3 December one.

The comment above the constant says "'was' is the wording they reviewed", and these entries break it. The rule is the skill's reason for the round trip: "Check the documented reservation with the originator". A returning reviewer can only check what changed if the change note shows what they actually read.

Proposed fix: keep one map per baseline, and let the filter pick one.

```js
const TREE_CHANGES_BY = {
  '3 December 2026': {/* generated: see F2 */},
  '7 December 2026 (review 2 check-back)': {/* move the entries from 'N:E13' to 'N:U14' here, as written now */}
};
let TREE_CHANGES = {since:'3 December 2026', items:TREE_CHANGES_BY['3 December 2026']};
```

Then add one chip per baseline to `FILTERS`. On click, set `TREE_CHANGES = {since:b, items:TREE_CHANGES_BY[b]}` before `renderReview()`. If you want a single map instead, delete the second-round entries for the 15 new entities and the duplicate keys for U5, U6, U7, U9, U10 and U13. Those entries are the ones from `'N:E13'` to `'N:U14'` in the last object.

**F2 (fix).** These changes since the 3 December version (git 8c9c4) are not marked:

- New and unmarked: `N:C12`, `N:R8`, `L:C12>E20`, `L:R8>E20`, `L:E20>E1`. `N:E20` is also new; F1 covers it.
- Reworded and unmarked: 11 links. Add these lines to the 3 December map:

```js
 'L:E2>E3':{k:'reworded', was:'If review demand per day exceeds capacity, then open pull requests awaiting first review accumulate.'},
 'L:U5>U2':{k:'reworded', was:'If authors add work to an open branch, then the typical change set grows past what a reviewer can hold in one pass.'},
 'L:U1>E13':{k:'reworded', was:'If the time to first review is measured in days, then engineers start new work rather than wait, so open branches per engineer rise.'},
 'L:R1>E13':{k:'reworded', was:'If leadership judges the team by adoption and output rather than lead time, then engineers start new work rather than wait.'},
 'L:E13>E14':{k:'reworded', was:'If open branches per engineer rise, then open branches live longer, so rebases and merge conflicts rise.'},
 'L:U1>E14':{k:'reworded', was:'If the time to first review is measured in days, then open branches live longer, so conflicts rise.'},
 'L:C8>U4':{k:'reworded', was:'If a review request in the tool looks the same on day three as on day zero, then review requests move to chat.'},
 'L:E14>U7':{k:'reworded', was:'If branches live longer with more conflicts, then rework rises.'},
 'L:E14>U9':{k:'reworded', was:'If branches live longer with more conflicts, then commit-to-production lead time rises.'},
 'L:E13>E18':{k:'reworded', was:'If engineers start new work rather than wait and run several agent threads, then the author has less attention per change to check their own work.'},
 'L:E13>E2':{k:'reworded', was:'If engineers start new work rather than wait, then review demand per day exceeds capacity.'},
 'N:U5':{k:'reworded', was:'Authors add work to a branch that is already open, so pull requests carry small unrelated fixes alongside the stated change.'},
 'N:U13':{k:'reworded', was:'Time from the first review action to approval is rising: more rounds per pull request, and longer gaps between them.'},
```

The `was` for `L:E3>U1` also does not match the 8c9c4 text. In that version it read: "If open pull requests accumulate, then time from opening to first substantive review is measured in days." The full corrected map, 113 entries, can be generated by diffing `git show 8c9c4:index.html` against the current `NODES` and `EDGES`. The script I used is `/tmp/gen-tc.mjs`, and its output is `/tmp/tc-proposed.json`. Committing a script to `tools/` would make this reproducible.

**F3 (question).** I assumed that the 3 December review read git 8c9c4 (2 December). E2's and U1's existing `was` texts match that version, which supports the assumption. Please confirm it. Please also confirm which version review 2 read: the second-round `was` texts match c16f0 and db432 for 26 of 27 entities, and 79bf3 (5 December) for 25.

**F4 (consider).** Two links were removed since 3 December: R1 → R2 and E19 → U5. The changed filter cannot show a removal. `buildReviewText` loops over `NODES` and `EDGES`, so a stored reservation on a removed key is dropped from the export without a word. That breaks the skill's step 4: "Where they said 'close' or 'no', rewrite the reservation from their comment and check it again". The owner cannot do that for a reservation they never receive. Proposed: add this to `buildReviewText` before `if (!sec.length)`:

```js
const known = new Set([...NODES.map(n => 'N:' + n.id), ...EDGES.map(linkKey)]);
const orphan = Object.keys(I).filter(k => /^[NL]:/.test(k) && !known.has(k) && hasReservation(I[k]));
if (orphan.length) sec.push('## Reservations on items removed from the tree since the reviewer wrote them\n\n' +
  orphan.map(k => ['### [' + k + ']', quoteMd(I[k].text || ''), ...resLines(k, I[k], k.startsWith('L:') ? RES_KINDS_LINK : RES_KINDS_NODE)].join('\n')).join('\n\n'));
```

Under the changed filter, the home screen could also show one line: "Removed since 3 December: R1 → R2, E19 → U5."

### PAGE:review-layers (Review tab questions)

**F5 (consider).** The skill names the first layer of resistance, agreement on the problem. `research/notes-toc-handbook/part4-measures-buyin.md` lines 62–91 split that layer into Layers 0–2 of ch 20. "We have this / Not on my team" tests Layer 0. No question tests Layer 2, "the problem is out of my control" (handbook line 20835). The policies invite that answer. R1 is set by leadership, and R6, R7 and R9 are set outside the team. This confirms `research/notes-toc-handbook/README.md` item 6 and gives the code for it. Ask it on every policy card and on the three conditions with an R prefix, and record the answer as a marker, not as a reservation.

```js
// with OPTS:
ctrl: [['team', 'My team could change this alone', ''], ['above', 'Only someone above us could', ''], ['outside', 'Nobody in the company could', '']],

// in cardFor, the non-symptom branch, before rvText(k, 'note', ...):
(n.type === 'root' || n.id[0] === 'R'
  ? '<div class="rv-q">Who could change this?</div>' + rvPills(k, 'ctrl', OPTS.ctrl, it.ctrl) +
    rvText(k, 'who', '', 'If not your team, who could (a role, not a name)', 0, it.who)
  : '') +

// hasInput: add  || it.ctrl || filled(it.who)

// buildReviewText, before the cloud section:
const ctrl = NODES.filter(n => I['N:' + n.id] && I['N:' + n.id].ctrl).map(n => '- ' + n.id + ' [N:' + n.id + ']: ' +
  optLabel(OPTS.ctrl, I['N:' + n.id].ctrl) + (filled(I['N:' + n.id].who) ? '; who could: ' + I['N:' + n.id].who.trim() : ''));
if (ctrl.length) sec.push('## Who could change each policy (TOC Handbook ch 20, Layer 2: "the problem is out of my control")\n\n' + ctrl.join('\n'));
```

This adds 9 questions, at about 10 s each, so about 1.5 min across sessions. Without the question, a reviewer can agree with every link and still say "nothing I can do", and the page cannot see it. Ch 20 calls Layer 2 rare. It gives no data; the claim rests on the author's experience. The handbook's Layer 1 question ("name the one problem behind these") is README item 2 of part 4. I confirm it and do not repeat it here.

### PAGE:review-sessions (`SESSIONS`, line 4584)

**F6 (consider).** E24 and R10 sit in the session "More change arrives", whose claim is "AI tools and agents raise how many changes arrive". E24 is several items open per engineer, and R10 is each engineer deciding alone how much to keep open. Neither adds changes. E24's effects, E22 and E18, are reviewed in other sessions. Under the owner's position, the scheduling branch is the one that matters most for most teams, and it has no session of its own. Proposed: replace the `queue2` entry with these two entries.

```js
{id:'queue2', title:'The queue forms', claim:'When review demand exceeds capacity, open pull requests accumulate.',
  ids:['E2','E3']},
{id:'gaps', title:'Review waits for a gap', claim:'Review is nobody’s scheduled work and everyone has several items open, so each hand-off waits for the other person’s next gap.',
  ids:['R9','R2','R10','E24','E22']},
```

Remove `'R10','E24'` from `demand`. With the page's own `minutesFor`, the estimates become: demand 11 min, queue2 9 min, gaps 7 min. Today they are 13 and 14 min, and gaps does not exist.

**F7 (consider).** The home screen says "do one when you have ten minutes". By the page's `minutesFor`, 7 of the 10 topic sessions are longer than that: demand 13, queue2 14, chat 11, size 13, understand 22, depth 13 and defects 17 min. The skill relies on short sittings ("One reviewer per copy", and the comment above `SESSIONS` cites the 200–400 lines a reviewer can take per sitting). F6 fixes two of the seven. For the longest session, split `understand` into two:

```js
{id:'author', title:'The author did not read it', claim:'Agents write more than the author reads, so the author cannot explain the change.', ids:['C3','E18','E15','E16']},
{id:'rounds', title:'Approval takes more rounds', claim:'The reviewer rebuilds the intent, and approval takes more rounds.', ids:['E8','E7','U13']},
```

That gives 8 min and 13 min; U13 alone brings many links. The other option is to change the lede to "most sessions take 10 to 20 minutes".

### PAGE:review-glossary (line 4838)

**F8 (fix).** The glossary says "R is a rule the team follows". R6, R7 and R9 have type `condition`, and C5 has type `constraint`. The card badge then contradicts the letter in front of the reader, and R9 is one of the entities added on 7 December. The skill says nodes take their "Colour and label" from the type, so the type is what the reader sees. Renaming the IDs would orphan stored review answers, which are keyed by ID. Fix the text instead:

```
'<div><b>U1, E3, C5, R2.</b> The letters roughly group the entities: U is a symptom, E is a step in the mechanism, C is a fact about the environment, R is a rule. The badge on each card gives the exact kind: R6, R7 and R9 are rules set outside the team, so they are marked as conditions, and C5 is a limit on capacity. The number is just a label.</div>'
```

### PAGE:tree-layout (`DOT_HINT`, line 2458; comment at lines 2456–2457)

**F9 (fix).** The skill says: "Ranking by row span alone (what Graphviz does) leaves cards with no effects stranded in the middle of a crowded row ... The crowding and travel terms are what fix that." The current hint reaches exactly the LP optimum of 300 row-steps in 13 rows, which is the sign of a row-span-only ranking. Its rows hold 7, 7, 9, 9 and 8 cards against `CROWD_MAX` 5. The measured width is 5,702 px and "fit" opens at 30.8% zoom. The comment above the hint also says "regenerate with tools/dot-layout.py", while the skill says `tools/layout-opt.mjs` writes the hint.

I ran `node tools/layout-opt.mjs --out=/tmp/opt-hint.json` from the current hint; it took 75.8 s and did not touch the page. It ended at 16 rows, an estimated width of 3,466 px, 299 waypoint crossings and a crowding charge of 24,000. The page was not measured with that hint.

Proposed:

1. Run `node tools/layout-opt.mjs --write`.
2. Change the comment to: "Rows and in-row order from tools/layout-opt.mjs (it can start from tools/dot-layout.py). Regenerate after editing NODES or EDGES."
3. Re-run `scripts/browser-checks.js` and `crossings.py`.

**F10 (fix).** Two links run over a box that is not one of their ends, where the skill expects 0. In the router's polyline (`LAYOUT.routes`), C14 → U4 runs over E3. In the drawn path, E13 → E22 runs over C22. E13 → E22 is a loop from row 6 to row 9, and C22 sits in row 8. The D3 Catmull-Rom smoothing makes the second one: the router's own polyline for that link clears the box. Proposed: re-check after F9, because both depend on the rows. If E13 → E22 still crosses, sample the smoothed path in the router's final pass, or use `d3.curveMonotoneY` on loop links, which keeps the curve inside each segment's vertical extent.

**F11 (consider).** The skill's reference numbers describe an older tree: "62 entities, 116 links, 8 of them reinforcing loops", "72 / 6 here", "5 nodes are AND, 20 are SUM", and 64–66 drawn crossings. The page now has 66 entities and 123 links: 114 forward and 9 loops, 5 AND and 27 SUM, with 189 drawn crossings. This is out of scope for an edit here, but whoever maintains `crt-graph-layout` should mark those figures as from 5 December, or remove them.

```json
[
{"skill":"crt-reservation-round-trip","key":"PAGE:review-changes","severity":"fix","rule":"Check the documented reservation with the originator (GSP 5, 4379–4414); page comment: 'was' is the wording they reviewed","finding":"TREE_CHANGES merges a 3 December list with a list against c16f0/db432 via Object.assign and duplicate keys; 15 entities new since 3 December (C13 C14 C15 C16 C17 C18 C19 E20 E21 E22 C20 U14 C22 C23 C24) now show as reworded, and the 3 December wording of U6 U7 U9 U10 U13 is overwritten; U5 holds the later wording","proposed":"Split into TREE_CHANGES_BY with one map per baseline ('3 December 2026', '7 December 2026 (review 2 check-back)') and one filter chip per baseline; or delete the second-round entries for the 15 new entities and the duplicate keys for U5 U6 U7 U9 U10 U13","source":"index.html:4609-4668"},
{"skill":"crt-reservation-round-trip","key":"PAGE:review-changes","severity":"fix","rule":"Check the documented reservation with the originator","finding":"16 changes since the 3 December version (git 8c9c4) are unmarked: new N:C12 N:R8 L:C12>E20 L:R8>E20 L:E20>E1; reworded links E2>E3 U5>U2 U1>E13 R1>E13 E13>E14 U1>E14 C8>U4 E14>U7 E14>U9 E13>E18 E13>E2; L:E3>U1 'was' does not match 8c9c4","proposed":"Add the 'new' entries and the 11 reworded entries with the 8c9c4 ifText as 'was' (listed in page.md F2); regenerate the whole map by diffing git show 8c9c4:index.html against NODES/EDGES","source":"index.html:4611"},
{"skill":"crt-reservation-round-trip","key":"PAGE:review-changes","severity":"question","rule":"","finding":"Baseline versions assumed: review 1 read 8c9c4 (E2 and U1 'was' match it); the second-round 'was' texts match c16f0/db432 for 26 of 27 entities","proposed":"Owner to confirm which file versions reviews 1 and 2 read","source":"reviews/2026-12-03-evgeny-partial.md, reviews/2026-12-06-evgeny-partial.md"},
{"skill":"crt-reservation-round-trip","key":"PAGE:review-export","severity":"consider","rule":"Where they said 'close' or 'no', rewrite the reservation from their comment and check it again.","finding":"Links R1>R2 and E19>U5 were removed since 3 December; buildReviewText loops over NODES/EDGES, so stored reservations on removed keys are dropped from the export without notice","proposed":"Add an 'items removed from the tree' section built from REVIEW.items keys not in NODES/EDGES (code in page.md F4), and a 'Removed since 3 December: R1 → R2, E19 → U5' line under the changed filter","source":"index.html buildReviewText"},
{"skill":"crt-reservation-round-trip","key":"PAGE:review-layers","severity":"consider","rule":"Agreement on the problem is the first layer of resistance (GSP 6, 559–652); handbook ch 20 Layer 2 'The problem is out of my control'","finding":"No Review-tab question tests Layer 2; policies R1 (leadership), R6, R7, R9 (set outside the team) invite it. Confirms notes-toc-handbook README item 6","proposed":"Add OPTS.ctrl pills 'Who could change this?' plus a 'who could' text field on cards where n.type==='root' || n.id[0]==='R'; include in hasInput and export as its own section (code in page.md F5)","source":"research/notes-toc-handbook/part4-measures-buyin.md:68,91"},
{"skill":"crt-reservation-round-trip","key":"PAGE:review-sessions","severity":"consider","rule":"Present the generic tree and listen to how they modify it (GSP 6, 7545–7563); owner position: scheduling branch matters more than review capacity","finding":"E24 and R10 sit in session 'More change arrives', whose claim they do not support; the scheduling branch (R9 R2 R10 E24 E22) has no session of its own","proposed":"queue2 ids ['E2','E3']; new session {id:'gaps', title:'Review waits for a gap', claim:'Review is nobody’s scheduled work and everyone has several items open, so each hand-off waits for the other person’s next gap.', ids:['R9','R2','R10','E24','E22']}; remove R10, E24 from demand","source":"index.html:4584-4592"},
{"skill":"crt-reservation-round-trip","key":"PAGE:review-sessions","severity":"consider","rule":"One reviewer per copy; page lede: do one when you have ten minutes","finding":"7 of 10 topic sessions estimate over 10 min by the page's minutesFor: demand 13, queue2 14, chat 11, size 13, understand 22, depth 13, defects 17","proposed":"Split understand into author ['C3','E18','E15','E16'] (8 min) and rounds ['E8','E7','U13'] (13 min); or change the lede to 'most sessions take 10 to 20 minutes'","source":"index.html:4829"},
{"skill":"causal-graph-html","key":"PAGE:review-glossary","severity":"fix","rule":"type: ude, effect, root, condition, constraint. Colour and label come from it.","finding":"Glossary says 'R is a rule the team follows' but R6, R7, R9 are type condition and C5 is constraint; the badge contradicts the letter","proposed":"Replace the glossary line with: 'U1, E3, C5, R2. The letters roughly group the entities: U is a symptom, E is a step in the mechanism, C is a fact about the environment, R is a rule. The badge on each card gives the exact kind: R6, R7 and R9 are rules set outside the team, so they are marked as conditions, and C5 is a limit on capacity. The number is just a label.'","source":"index.html:4838"},
{"skill":"crt-graph-layout","key":"PAGE:tree-layout","severity":"fix","rule":"Ranking by row span alone (what Graphviz does) leaves cards with no effects stranded in the middle of a crowded row ... The crowding and travel terms are what fix that.","finding":"DOT_HINT is a row-span-only ranking: 300 row-steps = LP optimum, 13 rows, rows of 7, 7, 9, 9, 8 cards against CROWD_MAX 5, width 5,702 px, fit zoom 30.8%; comment says regenerate with tools/dot-layout.py","proposed":"Run node tools/layout-opt.mjs --write (a dry run from the current hint ended at 16 rows, estimated width 3,466 px, 75.8 s); change the comment to 'Rows and in-row order from tools/layout-opt.mjs (it can start from tools/dot-layout.py). Regenerate after editing NODES or EDGES.'; re-run browser-checks.js and crossings.py","source":"index.html:2456-2458"},
{"skill":"crt-graph-layout","key":"PAGE:tree-layout","severity":"fix","rule":"Links passing over a box that is not one of their ends: ... should be 0.","finding":"Router polyline C14>U4 runs over E3; the drawn (Catmull-Rom smoothed) path of loop E13>E22 runs over C22 although its router polyline clears it","proposed":"Re-check after the re-layout; if E13>E22 persists, sample the smoothed path in the router's final pass or draw loop links with d3.curveMonotoneY","source":"index.html layout:start..layout:end"},
{"skill":"crt-graph-layout","key":"PAGE:tree-layout","severity":"consider","rule":"Forward links pointing up / loop links pointing down: should be 72 / 6 here.","finding":"The skill's reference figures (62 entities, 116 links, 8 loops, 72/6, 5 AND / 20 SUM, 64-66 crossings) are from an older tree; now 66 / 123 / 9 loops, 114/9, 5 AND / 27 SUM, 189 drawn crossings","proposed":"Skill maintainer: date those figures as of 5 December or remove them (not edited here)","source":".agents/skills/crt-graph-layout/SKILL.md"}
]
```
