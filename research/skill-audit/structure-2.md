# Structure audit, round 2: crt-construction, narrowest-point, toc-reasoning, diagnosis-discipline, crt-data-check

Run on 7 December 2026 against `/tmp/crt-dump.json` regenerated from the working copy of `index.html` (commit 2f533 plus the uncommitted core-conflict work). Reach, narrowest-point, loop and maturity numbers come from the round-1 scripts in `/tmp/audit-scripts/` (not in the repo), re-run on the new dump.

## Summary

Checked: all 63 round-1 findings against the current tree; the new and changed items (C8, C25, C26, links C8>C15, C25>E22, C26>U1, C9>U4, the CLOUD and the whole Core conflict tab); everything they touch (E22, U1, U4, C15, E3, E2, R2, the core-cause and narrowest-point section of the Checks tab); reach of all 29 entry points (30 without loop links) over the 13 pertinent UDEs; 1,547 text fields for solution wording (21 more hits than round 1, all read). `crt-data-check`: "68 entities, 126 links (9 loops), 14 UDEs, 29 entry points, 69 open reservations / no problems". No hard-coded tree count found in the prose of `index.html` or `pitch.md`.

Round 1: 63 findings. Fixed 2 (N:C15, N:C17). Still open 61. Obsolete 0.

New findings: 17 JSON entries (7 fix, 8 consider, 2 question). The boundary finding on C25 and C26 is one section in the text and two JSON entries.

The three most important new ones:

1. **E3 is `joint`, so the tree says the queue needs the capacity gap (E2).** The new cloud sits on the scheduling branch (R2, C25, E22), which joins E3 beside E2. With E3 joint, removing the conflict leaves the queue standing as long as E2 holds. That contradicts the owner's position that scheduling matters more than capacity, E2's own falsifier ("Then the wait comes from scheduling (E22), not capacity"), and the link texts E2>E3 and E22>E3, which both say "Sufficient". Set E3 to `contrib`.
2. **The Core conflict tab still runs on the old cloud's links.** The loops section says "each side of the conflict feeds the other" and cites two loops that both pass through E2, which the new symptom table places in neither leg. Four symptom rows (U6, U10, U11, U12) keep the old label "both". "What the review leg costs" names E24, E18, E9 and U6, and no link joins C25 to any of them; the tab says so itself for E9 and U6. The Checks tab note still names E2 as the narrow point and says the Core conflict tab "takes over" at R3.
3. **C25 and R2 both stand in the tree as present-day facts, and C25>E22 fails the removal test.** R2 is want 1, C25 is want 2. The tab rejects the old cloud "because both wants held at once". The new pair conflicts only at a new agent session on the same task, and the tree does not say which rule wins there today. C25's second clause ("nobody is expected to drop work in progress") is want 1 again. Take C25 away and leave R2, and reviews wait longer, not shorter. The "only" in C25>E22's ifText is R2's content.

## Core cause and narrowest point, current numbers

13 pertinent UDEs (U3 is marked indicator in SOWHAT).

| | Entry points | 80% or more | 70% or more |
|---|---|---|---|
| With loop links | 29 | 24 | 24 |
| Without loop links | 30 (E19 added) | 18 | 21 |

C25 and C26 both reach 13 of 13 without loop links. C25 does it through E22, and C26 through U1. Neither changes the conclusion: the 80% rule does not pick one entry point.

| Entity | Entry points upstream (no loop links) | Pertinent UDEs downstream | Entry/UDE pairs lost if removed (of 296) |
|---|---|---|---|
| U1 | 17 | 12 (all others) | 80 (27.0%) |
| E3 | 14 | 13 | 65 (22.0%) |
| E2 | 10 | 13 | 65 (22.0%) |
| E22 | 4 (C8, C25, R9, R10; R2 sits between R9 and E22) | 13 | 28 (9.5%) |

U1 now collects three entry points that bypass E3: C11, C22 and the new C26. E3 is still the narrowest entity below the symptoms. U1 is wider but is itself a symptom. The cloud sits at E22, one branch into E3.

## Round-1 status

Fixed:
- N:C15: link C8>C15 added.
- N:C17: text no longer claims a separate fix PR waits for review. The evidence now gives the reason it stays an entry point: a separate lint PR "would dangle forever" because its author does not care about it.

Still open (round-1 proposed text stands unless a note says otherwise):
- PAGE:checks-core-cause (denominator). Partly done. The lede at index.html:3781 now says the denominator is `udes.length - 1`. The table at 3722-3724 still prints "of 14", and "Reading it" (3783) says "all 14 symptoms". See the new finding below.
- PAGE:checks-core-cause (badge "cause" for root entry points, index.html:3721).
- PAGE:checks-narrow-point. Superseded by the new finding with current numbers.
- PAGE:checks-base. The replacement text is updated below to include C25 and C26.
- PAGE:checks-loops. Depends on L:U2>E19.
- PAGE:story-scope.
- SKILL:narrowest-point. The skill still says "12 of 13 UDEs are downstream of E2". The tree has 14, and E2 reaches 13.
- L:U2>E19 (still marked loop, still closes nothing).
- L:E13>E18.
- N:R3 (typed root, has causes R6 and R7).
- N:R2 (typed root, has cause R9).
- N:C5.
- N:C7, N:C11, N:C13, N:C16, N:C23 (team choices typed condition).
- N:R9. The evidence now explains why reviews stay out of the tracker. The text still does not say which half is imposed.
- N:C6, N:C18, N:C19.
- N:R1 (question: does R1 cause R10 or R2?).
- N:R2 text, N:R2 falsify, N:R2 ev. The cloud tab now builds on R2's wording ("Nobody owns the review queue (R2)"). See PAGE:cloud-assumptions.
- N:C8 text. Reworded, but "nothing in those views shows how long a request has waited or escalates it" still lists the features of a fix. Proposed: "GitHub and GitLab do list the reviews a person owes, but among CI results, bot comments, dependency-update pull requests, other teams' pull requests and mentions, and a request three days old is listed the same way as one made today."
- N:C16 falsify, N:R7.
- N:C8 ev, N:C14 ev, N:C21 ev, N:C23 ev, N:E14 ev (reports of fixes others built).
- L:R2>E3, L:R2>E22, L:R2>U14, O:R2>U14, L:U1>U4, L:C5>U8, L:R3>U8, L:E22>U1, L:U1>U14, L:R9>R2, L:C8>U4, L:C8>E22, L:C16>U2, L:R10>E24, L:E18>E15, L:E8>E7, L:E15>E8, L:R4>E15, L:E22>U13.
- N:E8 (joint across levels 0 to 3), N:E12, N:E10, N:E19, N:E13, N:E23 (maturity tags).
- N:U2, N:U5, N:U4 (so-what verdicts).

## New findings

### N:E3

- **fix.** `crt-construction`: "joint (conceptual AND): every cause is required". `narrowest-point`: "The narrowest point is where the conflict sits." E3 (index.html:495) is `joint` over E2, R2 and E22. The new cloud is drawn on R2, C25 and E22, and the owner holds that scheduling matters more than capacity for most teams. With E3 joint, the scheduling branch cannot produce the queue without E2, so resolving the cloud would leave E3 in place wherever E2 holds. E2's own falsifier says the opposite ("Then the wait comes from scheduling (E22), not capacity"), and so do E2>E3 su ("Sufficient when the excess persists") and E22>E3 su ("Sufficient with steady arrivals"). MERGED.md decision 3 records the text conflict. The new cloud makes the choice decisive. Action: set E3 `join:'contrib'`.

### N:E2

- **consider.** `toc-reasoning`: "A constraint is the step whose capacity is at or below demand. If you cannot name the step, you have not found it." E2 ("what the people who can judge those changes can review") does not say whether capacity means headcount or the review hours actually offered. E22>U1 ca defines load against "the review time actually offered, not by working hours", and that time is set by R2 and C25. Action: add to E2's `cl` field on E2>E3, or to its evidence: "Capacity here is the review hours the people who can judge actually have, counted by headcount and expertise. Hours lost to scheduling are E22." This keeps E2 and E22 as two separate causes of E3.

### N:C25 and L:C25>E22

- **consider.** `crt-construction`: "Write each link as an 'if ... then ...' sentence and record the assumption underneath. If you cannot state the assumption, you do not have a link." `crt-construction` also says: "No two entities state the same fact." C25's second clause, "nobody is expected to drop work in progress for a review that just arrived", is want 1, which the tab maps to R2. Removal test: take C25 away and leave R2, and reviews happen only after project work, so the wait gets longer. The wait in C25>E22 therefore comes from the "only" in its ifText, and that "only" is R2's content. Proposed C25 text: "Engineers are expected to do pending reviews before they start new work or a new agent session." Proposed C25>E22 ifText: "If pending reviews are done at the start of new work or of a new agent session and not in between (C25 with R2), then a request waits for the next such start by someone who can judge it." Proposed su: "Sufficient with R2. C25 sets when reviews happen; R2 rules out the time in between. When starts are hours apart the wait is hours; with C8 a request can also be missed at a start."

### CLOUD (C25 and R2 as current reality)

- **question.** `narrowest-point`: "The narrowest point is where the conflict sits." The tab (index.html:3963-3965) rejects the old cloud because "both wants held at once". R2 (want 1) and C25 (want 2) are both drawn as present-day entities, each with a link into E22. They give the same answer at a task boundary and opposite answers at a new agent session within a task. The tree does not say which one people follow at that moment today. Question for the owner: at a new session on the same task, do engineers today continue (R2) or review first (C25)? If they continue, say in C25's evidence: "At a new session on the same task, the task usually wins; the check happens at new tasks." The cloud then describes the compromise in place, which is how a cloud normally reads. It is not two rules that both hold in full.

### N:C25, N:C26 (boundary)

- **consider.** `diagnosis-discipline`: "State the boundary. Separate: what the team chooses ...; what is imposed ...; what is physical." C25 is a team norm ("not a written rule, and nothing checks it"). C26 is a habit of authors and team leaders. Both are typed `condition`, the "given" side. Action: retype both as policy (`root`), or keep the type and list them as team choices. Updated replacement for the base lede (index.html:3791), replacing the round-1 text: "' + base.length + ' entities have no cause inside the tree. The team chooses R4, R9, R10, C7, C11, C13, C15, C16, C17, C23, C25, C26 and the tool setup in C6. The organisation above the team sets R1, R8, C1, C14, C19 and C24. R6, R7, C2, C3, C8, C12, C18, C20 and C21 are imposed from outside: an audit, a vendor, the market, model behaviour. C9 and C22 are facts about people and time zones. The list is shown so a reader can argue with each entry."

### N:C26 and L:C26>U1

- **question.** `crt-construction`: "Place symptoms where their causes put them. A symptom that causes another symptom sits below it." `crt-construction` also says: "Label every join ... either (exclusive OR): any one cause is enough, in a different regime." C26 covers "requests and reminders". If the direct message is the first request, C26 is an entry point beside C11 (request addressed to a team). The two are different regimes for the same request, and U1's `contrib` join does not say so. If the direct message is a reminder sent after the code-host request has waited, C26 is how U4 happens in those organisations. It then sits above U1, and its own rv ("because requests to the team wait (C11), authors message one person directly") describes a loop U1>U4>C26>U1. C26>U1 ad names two more causes, C8 and channel noise. Question for the owner: is the direct message the first request or the reminder? If it is the reminder, redraw C26 as caused by U1 (or as part of U4) and mark the C26>U1 link as the loop closure.

### L:C8>C15

- **fix.** `crt-construction`: "No two entities state the same fact", read here as: the tree must not state contradictory facts either. su says "Sufficient with C9: a request in chat also gets a public answer". C9>U4 was narrowed to organisations where requests are public, and C26 says that in many organisations they go by direct message. Proposed su: "Sufficient: chat carries requests addressed to the person, in a channel or by direct message. Where requests go to a channel, C9 adds a second reason."
- **consider.** `diagnosis-discipline`: "would a fix change how the reader reads the map? If yes, the fix is doing work the diagnosis should do." pe and rv test the link through engineers "who set up a filtered view", which is a configuration fix. Proposed pe: "If this holds, pull requests that also get a chat message are picked up sooner than those left only in the code host, at the same size and the same requested reviewer." Proposed rv ending: "Plausible for teams that adopted chat first; test by whether the code-host views were used for review before the team's chat tool was."

### N:C8 falsify

- **fix.** `diagnosis-discipline` rule 5: "Keep the open reservations visible ... Hiding them makes it look stronger and makes it fail faster." The falsifier "nobody on the team re-asks in a channel" is met wherever re-asks go by direct message (C26), so in those organisations it can never refute C8. Proposed: "Requests left in the code host are picked up as fast as requests also sent in chat, and nobody re-asks in chat, in a channel or by direct message."

### N:U4

- **fix.** `diagnosis-discipline`: "No injections, no recommendations". The falsifier "Review requests are rare in chat because the PR tool and the rota handle them" names a rota, a fix the tree does not contain. The evidence ("Channel export") cannot see direct messages (C26), and reading private messages would break the owner's rule against per-person diagnostics. Proposed falsify: "Most pull requests get their first review decision with no chat message about them, in a channel or by direct message." Proposed ev: "Count, per week, pull requests whose link appears in a team channel and the median delay before a second message about the same PR. Direct messages are not exported; ask one anonymous survey question: how many review requests or reminders did you send or receive by direct message last week?"

### PAGE:checks-core-cause

- **fix.** `narrowest-point`: "an entity your own so-what table marks as an indicator is not in the denominator." The lede (index.html:3781) now says the denominator is 13, while the table beside it prints "of 14" (3722-3724) and "Reading it" (3783) says "reaching all ' + udes.length + ' symptoms" and "C13 falls to ... of ' + udes.length". The section contradicts itself. Action: compute `const pert = udes.filter(u => (SOWHAT[u.id]||['pass'])[0] === 'pass')` and use `pert.length` in the table cells, both percentages and "Reading it". Current result: 18 of 30 entry points at 80% or more without loop links, 21 at 70% or more; 24 of 29 with loops.

### PAGE:checks-narrow-point

- **fix.** `narrowest-point`: "Report the entity most UDEs depend on. Name it, give the count, and name the exceptions." The note at index.html:3784 says "one narrow point, E2", and ends "What sits below them [R3] ... The Core conflict tab takes over at that point." The new cloud starts from R2, C25 and E22, not R3. Proposed note: "Goldratt's rule of thumb is that a finished tree lands on one or two core problems. This one lands on ' + bases.length + ' entry points. The narrowest point is E3, open pull requests accumulating: without loop links, 14 of the 30 entry points reach it and all 13 pertinent symptoms lie downstream. It is where the capacity branch (E2, 10 entry points) meets the scheduling branch (R2, R9, R10, C8, C25 through E22). C11, C22 and C26 join one step later, at U1, which 17 entry points reach. A narrow point is not a core problem in Scheinkopf's sense, because it has causes. The Core conflict tab takes the scheduling branch, at E22, and draws the conflict there. R3 rests on the audit requirement and the tooling (R6, R7), which are outside the boundary of this analysis."

### PAGE:cloud-loops

- **fix.** `crt-construction`: "Loops drawn but not explained. A loop is a claim about why the system persists, so say what feeds it and what closes it." index.html:3998-4001 says "each side of the conflict feeds the other". Loop 1 (U1>U5>E7>E2) and loop 2 (E13>E2) both close through E2. The new symptom table places E2 in neither leg ("with few judges, E2 → E3 → U1"). The tree already has two loops that run through the focus leg: E13>E22 (U1>E13>E22>U1) and E13>E24 (U1>E13>E24>E22>U1). Proposed lead sentence: "A conflict with two legitimate needs would normally be settled by someone noticing and changing the rule. Reinforcing loops stop that from happening: the wait that want 1 produces leads to more work in progress, and more work in progress lengthens the wait." Proposed loop 2: "Loop 2: waiting pays for starting more. A request waits for the reviewer's next gap (E22), so the first decision takes days (U1). The waiting author starts the next task (E13), holds more items open (E24), and has fewer gaps for others' reviews (E22). Each turn lengthens the next wait." Keep loop 1 and add: "It acts through capacity (E2), outside the two legs."

### PAGE:cloud-legs

- **consider.** `crt-construction`: "If you cannot state the assumption, you do not have a link." "What the review leg costs" (index.html:3975) names E24, E18, E9 and U6. C25's only link goes to E22. The card itself says "the tree has no link for that yet". The symptom table (3987, 3991-3993) keeps U6, U10, U11 and U12 at "both", the label from the old flow/gate cloud. Action: either add links C25>E24 ("If engineers review before each new agent session, then each holds a review and their own task open at once") and C25>E9 ("If reviews are squeezed in before a session starts, then they get the minutes left before the session, not the minutes the diff needs"), each with an open reservation. Or relabel U6, U10, U11 and U12 as "focus" with the paths through U1 and U2, and delete the sentence about a skim.

### PAGE:cloud-not-established

- **consider.** `crt-construction`: "Read it back, bottom up." The card at index.html:4010, "Whether the cost of the gate is size or missing intent ... changes what the conflict is really about: batching, or unstated purpose", argues about the old gate cloud. Proposed: "Whether review time per PR is driven by size or by missing intent. Both are in the tree (U2 and E8). Which one dominates sets how long a review takes once it starts. The conflict covers when it starts."

### PAGE:cloud-assumptions

- **consider.** `diagnosis-discipline`: "No injections, no recommendations, no 'what a solution would have to do'." The note at index.html:3961 tests an assumption against a fix: "false where a named person owns the queue each day; whether such an owner would fix the wait ...". The card "Whether both needs are genuinely held" does the same with "If a team already plans review time". Proposed for the note: "That every engineer has to check for reviews is false on teams where most of an area's first reviews come from one person on a given day. That is measurable from who gives first reviews, without names." Proposed for the card: "If review time is already on the team's calendar, or tasks finish within a day, the conflict is weaker there, and the tree should say which teams it applies to." The assumption rows also quote R2's fix wording ("Nobody owns the review queue (R2)"). If R2 is reworded as round 1 proposes, change them to "A request addressed to the team is nobody's assigned work (R2, C11)".

## Findings as JSON

```json
[
{"skill":"crt-construction","key":"N:E3","severity":"fix","rule":"joint (conceptual AND): every cause is required; The narrowest point is where the conflict sits.","finding":"E3 is joint over E2, R2 and E22, so the scheduling branch, where the new cloud sits, cannot produce the queue without the capacity gap E2. This contradicts E2's falsifier, E2>E3 su and E22>E3 su (both 'Sufficient'), and the owner's position that scheduling dominates.","proposed":"Set E3 join:'contrib'.","source":"index.html:495"},
{"skill":"toc-reasoning","key":"N:E2","severity":"consider","rule":"A constraint is the step whose capacity is at or below demand. If you cannot name the step, you have not found it.","finding":"E2 does not say whether capacity is headcount or review hours offered; E22>U1 ca defines load against hours offered, which R2 and C25 set.","proposed":"Add to E2>E3 cl: 'Capacity here is the review hours the people who can judge actually have, counted by headcount and expertise. Hours lost to scheduling are E22.'","source":"index.html:492"},
{"skill":"crt-construction","key":"L:C25>E22","severity":"consider","rule":"If you cannot state the assumption, you do not have a link. / No two entities state the same fact.","finding":"C25's second clause is want 1 (R2). Removing C25 while R2 stays lengthens the wait; the 'only' in the ifText is R2's content.","proposed":"C25 text: 'Engineers are expected to do pending reviews before they start new work or a new agent session.' ifText: 'If pending reviews are done at the start of new work or of a new agent session and not in between (C25 with R2), then a request waits for the next such start by someone who can judge it.' su: 'Sufficient with R2. C25 sets when reviews happen; R2 rules out the time in between. When starts are hours apart the wait is hours; with C8 a request can also be missed at a start.'","source":"index.html:630, index.html:2089"},
{"skill":"narrowest-point","key":"CLOUD","severity":"question","rule":"The narrowest point is where the conflict sits.","finding":"R2 (want 1) and C25 (want 2) are both drawn as present-day facts; the tab rejects the old cloud because both wants held at once. The tree does not say which rule wins today at a new session on the same task.","proposed":"Owner to answer. If the task wins, add to C25 ev: 'At a new session on the same task, the task usually wins; the check happens at new tasks.'","source":"index.html:3963-3965"},
{"skill":"diagnosis-discipline","key":"N:C25","severity":"consider","rule":"State the boundary. Separate: what the team chooses; what is imposed; what is physical.","finding":"Team norm typed condition.","proposed":"Retype as policy (root), or list as a team choice in the base lede (text under N:C26).","source":"index.html:630"},
{"skill":"diagnosis-discipline","key":"N:C26","severity":"consider","rule":"State the boundary. Separate: what the team chooses; what is imposed; what is physical.","finding":"Habit of authors and team leaders typed condition. Round-1 base-lede text lacks C25 and C26.","proposed":"Base lede: \"' + base.length + ' entities have no cause inside the tree. The team chooses R4, R9, R10, C7, C11, C13, C15, C16, C17, C23, C25, C26 and the tool setup in C6. The organisation above the team sets R1, R8, C1, C14, C19 and C24. R6, R7, C2, C3, C8, C12, C18, C20 and C21 are imposed from outside: an audit, a vendor, the market, model behaviour. C9 and C22 are facts about people and time zones. The list is shown so a reader can argue with each entry.\"","source":"index.html:627, index.html:3791"},
{"skill":"crt-construction","key":"L:C26>U1","severity":"question","rule":"Place symptoms where their causes put them. / either (exclusive OR): any one cause is enough, in a different regime.","finding":"If the direct message is the first request, C26 and C11 are alternative regimes into U1 and the join does not say so. If it is a reminder, C26 sits above U1 (part of U4) and its own rv describes a loop U1>U4>C26>U1. C26>U1 ad names C8 and channel noise as causes.","proposed":"Owner to answer: first request or reminder? If reminder, draw C26 as caused by U1 (or fold into U4) and mark C26>U1 as the loop closure.","source":"index.html:627, index.html:2077"},
{"skill":"crt-construction","key":"L:C8>C15","severity":"fix","rule":"No two entities state the same fact.","finding":"su 'a request in chat also gets a public answer' contradicts C26 and the narrowed C9>U4.","proposed":"su: 'Sufficient: chat carries requests addressed to the person, in a channel or by direct message. Where requests go to a channel, C9 adds a second reason.'","source":"index.html:2065"},
{"skill":"diagnosis-discipline","key":"L:C8>C15","severity":"consider","rule":"would a fix change how the reader reads the map? If yes, the fix is doing work the diagnosis should do.","finding":"pe and rv test the link through engineers who set up a filtered view, a configuration fix.","proposed":"pe: 'If this holds, pull requests that also get a chat message are picked up sooner than those left only in the code host, at the same size and the same requested reviewer.' rv ending: 'test by whether the code-host views were used for review before the team's chat tool was.'","source":"index.html:2065"},
{"skill":"diagnosis-discipline","key":"N:C8","severity":"fix","rule":"Keep the open reservations visible ... Hiding them makes it look stronger and makes it fail faster.","finding":"Falsifier 'nobody on the team re-asks in a channel' is met trivially where re-asks go by direct message (C26).","proposed":"falsify: 'Requests left in the code host are picked up as fast as requests also sent in chat, and nobody re-asks in chat, in a channel or by direct message.'","source":"index.html:534"},
{"skill":"diagnosis-discipline","key":"N:U4","severity":"fix","rule":"No injections, no recommendations, no 'what a solution would have to do'.","finding":"Falsifier names a rota. Evidence counts a channel export, which misses direct messages (C26); reading them would be a per-person diagnostic.","proposed":"falsify: 'Most pull requests get their first review decision with no chat message about them, in a channel or by direct message.' ev: 'Count, per week, pull requests whose link appears in a team channel and the median delay before a second message about the same PR. Direct messages are not exported; ask one anonymous survey question: how many review requests or reminders did you send or receive by direct message last week?'","source":"index.html:647"},
{"skill":"narrowest-point","key":"PAGE:checks-core-cause","severity":"fix","rule":"an entity your own so-what table marks as an indicator is not in the denominator.","finding":"Lede now says the denominator is 13; table cells and 'Reading it' still divide by and print udes.length (14).","proposed":"Use pert = udes.filter(u => (SOWHAT[u.id]||['pass'])[0] === 'pass') and pert.length in the table, both percentages and 'Reading it'. Result: 18 of 30 entry points at 80% or more without loop links, 21 at 70%; 24 of 29 with loops.","source":"index.html:3722-3724, index.html:3781, index.html:3783"},
{"skill":"narrowest-point","key":"PAGE:checks-narrow-point","severity":"fix","rule":"Report the entity most UDEs depend on. Name it, give the count, and name the exceptions.","finding":"Note names E2 as the narrow point and hands over to the Core conflict tab at R3; the new cloud starts at R2, C25 and E22.","proposed":"Goldratt's rule of thumb is that a finished tree lands on one or two core problems. This one lands on ' + bases.length + ' entry points. The narrowest point is E3, open pull requests accumulating: without loop links, 14 of the 30 entry points reach it and all 13 pertinent symptoms lie downstream. It is where the capacity branch (E2, 10 entry points) meets the scheduling branch (R2, R9, R10, C8, C25 through E22). C11, C22 and C26 join one step later, at U1, which 17 entry points reach. A narrow point is not a core problem in Scheinkopf's sense, because it has causes. The Core conflict tab takes the scheduling branch, at E22, and draws the conflict there. R3 rests on the audit requirement and the tooling (R6, R7), which are outside the boundary of this analysis.","source":"index.html:3784"},
{"skill":"crt-construction","key":"PAGE:cloud-loops","severity":"fix","rule":"Loops drawn but not explained. A loop is a claim about why the system persists, so say what feeds it and what closes it.","finding":"'each side of the conflict feeds the other' is supported by two loops that both close through E2, which the new symptom table places in neither leg. The focus-leg loops E13>E22 and E13>E24 are not named.","proposed":"Lead: 'A conflict with two legitimate needs would normally be settled by someone noticing and changing the rule. Reinforcing loops stop that from happening: the wait that want 1 produces leads to more work in progress, and more work in progress lengthens the wait.' Loop 2: 'Loop 2: waiting pays for starting more. A request waits for the reviewer's next gap (E22), so the first decision takes days (U1). The waiting author starts the next task (E13), holds more items open (E24), and has fewer gaps for others' reviews (E22). Each turn lengthens the next wait.' Loop 1: add 'It acts through capacity (E2), outside the two legs.'","source":"index.html:3998-4001"},
{"skill":"crt-construction","key":"PAGE:cloud-legs","severity":"consider","rule":"If you cannot state the assumption, you do not have a link.","finding":"Review-leg costs name E24, E18, E9, U6 with no link from C25; symptom rows U6, U10, U11, U12 keep the old label 'both'.","proposed":"Add C25>E24 ('If engineers review before each new agent session, then each holds a review and their own task open at once') and C25>E9 ('If reviews are squeezed in before a session starts, then they get the minutes left before the session, not the minutes the diff needs') with open reservations; or relabel U6, U10, U11, U12 'focus' with paths through U1 and U2 and delete the skim sentence.","source":"index.html:3975, index.html:3987-3993"},
{"skill":"crt-construction","key":"PAGE:cloud-not-established","severity":"consider","rule":"Read it back, bottom up.","finding":"Card 'Whether the cost of the gate is size or missing intent' argues about the old gate cloud.","proposed":"Whether review time per PR is driven by size or by missing intent. Both are in the tree (U2 and E8). Which one dominates sets how long a review takes once it starts. The conflict covers when it starts.","source":"index.html:4010"},
{"skill":"diagnosis-discipline","key":"PAGE:cloud-assumptions","severity":"consider","rule":"No injections, no recommendations, no 'what a solution would have to do'.","finding":"Assumption tests are phrased against fixes: 'where a named person owns the queue each day', 'If a team already plans review time'. Assumption rows quote R2's fix wording 'Nobody owns the review queue'.","proposed":"Note: 'That every engineer has to check for reviews is false on teams where most of an area's first reviews come from one person on a given day. That is measurable from who gives first reviews, without names.' Card: 'If review time is already on the team's calendar, or tasks finish within a day, the conflict is weaker there, and the tree should say which teams it applies to.' If R2 is reworded, assumption rows: 'A request addressed to the team is nobody's assigned work (R2, C11)'.","source":"index.html:3961, index.html:4012-4013"},
{"key":"PAGE:checks-core-cause","status":"still open","round1":true},
{"key":"PAGE:checks-core-cause (badge)","status":"still open","round1":true},
{"key":"PAGE:checks-narrow-point","status":"still open","round1":true},
{"key":"PAGE:checks-base","status":"still open","round1":true},
{"key":"PAGE:checks-loops","status":"still open","round1":true},
{"key":"PAGE:story-scope","status":"still open","round1":true},
{"key":"SKILL:narrowest-point","status":"still open","round1":true},
{"key":"L:U2>E19","status":"still open","round1":true},
{"key":"L:E13>E18","status":"still open","round1":true},
{"key":"N:R3","status":"still open","round1":true},
{"key":"N:R2 (type)","status":"still open","round1":true},
{"key":"N:C5","status":"still open","round1":true},
{"key":"N:C7","status":"still open","round1":true},
{"key":"N:C11","status":"still open","round1":true},
{"key":"N:C13","status":"still open","round1":true},
{"key":"N:C16 (type)","status":"still open","round1":true},
{"key":"N:C23 (type)","status":"still open","round1":true},
{"key":"N:R9","status":"still open","round1":true},
{"key":"N:C6","status":"still open","round1":true},
{"key":"N:C15","status":"fixed","round1":true},
{"key":"N:C17","status":"fixed","round1":true},
{"key":"N:C18","status":"still open","round1":true},
{"key":"N:C19","status":"still open","round1":true},
{"key":"N:R1","status":"still open","round1":true},
{"key":"N:R2 (text)","status":"still open","round1":true},
{"key":"N:R2 (falsify)","status":"still open","round1":true},
{"key":"N:R2 (ev)","status":"still open","round1":true},
{"key":"N:C8 (text)","status":"still open","round1":true},
{"key":"N:C16 (falsify)","status":"still open","round1":true},
{"key":"N:R7","status":"still open","round1":true},
{"key":"N:C8 (ev)","status":"still open","round1":true},
{"key":"N:C14 (ev)","status":"still open","round1":true},
{"key":"N:C21 (ev)","status":"still open","round1":true},
{"key":"N:C23 (ev)","status":"still open","round1":true},
{"key":"N:E14 (ev)","status":"still open","round1":true},
{"key":"L:R2>E3","status":"still open","round1":true},
{"key":"L:R2>E22","status":"still open","round1":true},
{"key":"L:R2>U14","status":"still open","round1":true},
{"key":"O:R2>U14","status":"still open","round1":true},
{"key":"L:U1>U4","status":"still open","round1":true},
{"key":"L:C5>U8","status":"still open","round1":true},
{"key":"L:R3>U8","status":"still open","round1":true},
{"key":"L:E22>U1","status":"still open","round1":true},
{"key":"L:U1>U14","status":"still open","round1":true},
{"key":"L:R9>R2","status":"still open","round1":true},
{"key":"L:C8>U4","status":"still open","round1":true},
{"key":"L:C8>E22","status":"still open","round1":true},
{"key":"L:C16>U2","status":"still open","round1":true},
{"key":"L:R10>E24","status":"still open","round1":true},
{"key":"L:E18>E15","status":"still open","round1":true},
{"key":"L:E8>E7","status":"still open","round1":true},
{"key":"L:E15>E8","status":"still open","round1":true},
{"key":"L:R4>E15","status":"still open","round1":true},
{"key":"L:E22>U13","status":"still open","round1":true},
{"key":"N:E8","status":"still open","round1":true},
{"key":"N:E12","status":"still open","round1":true},
{"key":"N:E10","status":"still open","round1":true},
{"key":"N:E19","status":"still open","round1":true},
{"key":"N:E13","status":"still open","round1":true},
{"key":"N:E23","status":"still open","round1":true},
{"key":"N:U2","status":"still open","round1":true},
{"key":"N:U5","status":"still open","round1":true},
{"key":"N:U4","status":"still open","round1":true}
]
```
