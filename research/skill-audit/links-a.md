# CLR audit of links 1 to 62 (EDGES index 0 to 61)

Skill: `clr-audit` (.agents/skills/clr-audit/SKILL.md), with research/notes-toc-handbook/part2-thinking-processes.md section 1.8. Data: /tmp/crt-dump.json regenerated from index.html as of 7 December 2026 (HEAD 179c3); the findings were re-checked against that text after the overnight commits.

Checked: 62 links, 10 fields each (620 fields: ifText, because and the eight CLR fields), the join of the 30 distinct target entities, the 2 loop flags in range (U8>E17, E13>E18; both close a real cycle, and the forward graph without loop links has no cycle), and the 22 OPEN entries on these links, plus the 40 links without one. Findings: 55, of which 38 fix, 14 consider, 3 question.

The three that matter most:

1. Two OPEN measurements state the wrong conclusion. C3>E11 says an equal defect rate per line makes "this arrow" carry the weight, and E1>E11 says a flat rate drops "this link"; both invert which arrow a flat rate supports.
2. Joins contradict the sufficiency fields and the review-2 check-back. E3 is "joint" although E22 was made the main route to the queue; E8 is "joint" over four causes, two of whose links say "sufficient", and one of which (C24) is maturity level 3.
3. Rewordings applied to entities were not followed through their links: E2 (E1>E2, C5>E2, R3>E2 ifText), R2 (R2>E3 "no cap"), E14 (four links still argue through merge conflicts), U2 (U5>U2 "typical"), E13 (U1>E13 "open branches per engineer"), E17 (E17>C5 is now one count twice).

Other recurring defects: measurements on named people's calendars or comprehension (E7>U8, U8>E17, C2>E16), against the owner's standing position; solutions inside the tree (C5>U8 rv, U1>U4 su); rv texts that say "both run" or cite loops (L1, L2, a loop through E12) that are not drawn; additional causes that are drawn but not named (C15, C16, C23, C13, E22, E23).

Confirms from the handbook notes: defect 11 (C5 typed constraint with an inbound link) and defect 12 (R3 typed root with inbound links) still hold; this audit adds nothing to them. Contradicts none.

## Findings by item

### N:E3 (fix)

Rule: "Insufficiency: what else must be present for the effect. This is where joint causes are discovered, and the handbook ties it to the conceptual "and"."

E3 has join "joint" (E2, R2, E22 all required). Review 2 check-back (7 December 2026) made E22 the main route to the queue and E2 a branch for two cases, so E2 is not required where scheduling alone produces the queue. E2>E3 su says "Sufficient when the excess persists", which also contradicts "joint". su also says "nothing caps arrivals (R2)", but R2 no longer mentions a cap.

Proposed: Set E3 join to "contrib". E2>E3 su: "Sufficient where the excess persists in an area: arrivals to that area's few qualified reviewers stay above what they can review." E2>E3 ad, add: "E22 is the main other cause: reviewers with spare hours start a review only in a gap in their own work (review 2, 6 December 2026). Drawn as E22>E3."

Source: index.html:495, index.html:785; reviews/2026-12-06-evgeny-partial.md:16

### N:E8 (fix)

Rule: "Insufficiency: what else must be present for the effect. This is where joint causes are discovered, and the handbook ties it to the conceptual "and"."

E8 has join "joint" over four causes (E15, C3, E16, C24). E15>E8 su ("Sufficient for the reconstruction to be necessary") and C3>E8 su ("Sufficient to force the deep read") each say one cause is enough. C24 is tagged maturity level 3, so a joint E8 would be absent at levels 0 to 2, where most companies are.

Proposed: Set E8 join to "contrib". If E15 and E16 are meant to act together (E16>E8 su: "Sufficient when the description is also thin (E15)"), say so in E16>E8 su only.

Source: index.html:501

### PAGE:EDGES (fix)

Rule: "Keep them visible on the claim."

Nine edge literals still carry their own `open` and `me` fields (E3>U1, U1>U5, U5>U2, E9>E10, E1>E11, E11>E12, E7>U8, E1>U3, E10>U10). index.html:2362-2365 overwrites both from OPEN at load, so they are dead data. Three differ from OPEN (E3>U1, E1>E11, E1>U3), so a reader of the source sees an older settling measurement than the page shows.

Proposed: Delete `open:` and `me:` from those nine EDGES entries; OPEN is the only place reservations live.

Source: index.html:810, index.html:2362

### PAGE:loop names (fix)

Rule: "if both directions run, the link is a loop and is drawn as one."

Link texts name loops "L1" and "L2" (E3>U1 ad and rv, U2>E7 rv, U1>E13 rv, U1>E14 ad and rv). The page gives links the IDs L01, L02 ... (index.html:2359), and L01 is R6>R3, L02 is R7>R3. No place in the page defines loop L1 or L2.

Proposed: Name each loop by its path: "the size loop (U2>E7>E2>E3>U1>U5>U2)" for L1 and "the parallel-work loop (E13>E2>E3>U1>E13)" for L2, in all six fields.

Source: index.html:817, 818, 889, 1029, 1064, 1065, 2359

### L:E3>E9 (consider)

Rule: "if both directions run, the link is a loop and is drawn as one."

Five rv texts cite a reinforcing loop through E12 (E3>E9, E9>E11, C3>E11, E1>E11, E11>E12; E11>E12 rv calls it "the third reinforcing loop, noted on the tree but not drawn"). E12 says fix PRs "enter the same review queue", but E12 has no link to E2 or E3, so the loop does not exist in the data.

Proposed: Either add E12>E3 flagged loop:true (closes E3>E9>E11>E12>E3), or change the five rv texts to say the loop is not drawn and why.

Source: index.html:513, 942, 968, 980, 992, 1006

### L:E9>E10 (consider)

Rule: "if both directions run, the link is a loop and is drawn as one."

rv says "both directions run" or "a small loop", but no reverse arrow is drawn, on E9>E10, E9>U6, E13>E14, E14>U7, E14>U9, E12>U9, E10>U10 and C12>E20.

Proposed: For each: draw the reverse arrow flagged loop:true, or replace "Both run" with the time-order test that picks one direction (for example E9>E10: "Check whether the share of formatter-producible comments rose before or after depth per line fell").

Source: index.html:954, 1173, 1045, 1197, 1221, 1233, 1257, 725

### L:R6>R3 (consider)

Rule: "Predicted effect existence: a second consequence the cause must produce, and the place to look."

pe ("the approval record exists for every production change ... the audit sample shows no unapproved changes") restates R3 instead of a second consequence of R6. The open causality objection in OPEN (an auditor may accept one approval per release) appears only in OPEN.me, not in ca.

Proposed: pe: "If R6 is what holds the gate, the approval rule's history or the policy that sets it names the audit control, and repositories outside the audit scope (prototypes, internal tools) have a weaker approval rule or none." ca, add: "Open: an auditor may accept one recorded approval per release with risk indicators per pull request (CodeRabbit, 4Cjb7691GJ8 00:27:44); then the audit does not require an approval per pull request."

Source: index.html:672, index.html:2332

### L:R7>R3 (consider)

Rule: "Predicted effect existence: a second consequence the cause must produce, and the place to look."

pe predicts "the configuration contains no rule that varies by file or change type". Any repository with CODEOWNERS has such a rule, and the tree itself relies on CODEOWNERS (R3>E2 en, C14). The prediction fails for a reason unrelated to R7.

Proposed: pe: "If R7 holds, the required approval count is the same for every path on the branch. CODEOWNERS changes who must approve a path, not whether or how many."

Source: index.html:684

### L:C1>E1 (fix)

Rule: "Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not."

ad names headcount growth as a third cause of E1, but E1 is output per engineer "from the same headcount"; more engineers do not raise it. rv rejects the reverse with a team fact the tree does not have ("licences were issued org-wide on one date"). su describes a joint cause (needs R1 or C2) while E1 is "contrib".

Proposed: ad: "A change in what is counted also raises E1: squash policy, bot or agent commits attributed to engineers, or work split into smaller PRs. Check the counting rules before blaming the tool." rv: "Test by time order: if licences went org-wide on one date, the reverse is rejected; if high-output teams got them first, it holds for those teams." su: "Sufficient for some rise wherever a backlog exists: saved minutes go to the next change. R1 raises how much of the saved time goes to new changes; C2 adds output without typing."

Source: index.html:700

### L:C2>E1 (fix)

Rule: "Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not."

Same two defects as C1>E1: ad says "look for headcount growth" for a per-engineer measure, and rv rejects the reverse with an unsourced team fact ("agent access was rolled out org-wide").

Proposed: ad: "C1 raises output in the same direction. If output per engineer doubled with neither present, check what is counted (squash policy, bot commits)." rv: "Test by time order: if agent access went org-wide on one date, the reverse is rejected; if it was granted to high-output teams first, it holds for them."

Source: index.html:712

### L:R1>E1 (fix)

Rule: "Entity existence: a data source and a query, not "we all know"."

en cites "DORA 2025: 90% of respondents use AI at work", which is evidence for C1, not for a leadership expectation. cl says output is "opened PRs"; E1 says merged PRs.

Proposed: en: "Team-specific: an AI usage target, a seat-activation report, or a productivity goal tied to the rollout, in planning documents or the engineering dashboard." cl: "Output means changed lines, commits and merged PRs per engineer, as in E1."

Source: index.html:1284

### L:E20>E1 (consider)

Rule: "if both directions run, the link is a loop and is drawn as one."

rv: "Real as a loop through E13". No path from E1 to E20 exists in the tree, through E13 or otherwise.

Proposed: rv: "Reverse: more output leads to more tooling. Not drawn: no path from E1 to E20 exists, and it does not explain the first tool."

Source: index.html:747

### L:C12>E20 (question)

Rule: "Clarity: the sentence a second reader would measure the same way."

E20 says tools are built "in the same repositories", but C12>E20 pe and OPEN.me count new repositories per quarter, and E20>E1 OPEN.me separates "tool repositories". Two readers would measure E20 differently.

Proposed: Owner to choose. If tools land in existing repositories: measure "new top-level directories for internal tools in existing repositories per quarter". If they get their own repositories: reword E20 to "Teams build small internal tools in new repositories ...".

Source: index.html:725, index.html:2316

### L:R8>E20 (fix)

Rule: "Predicted effect existence: a second consequence the cause must produce, and the place to look."

pe ("the same team buys for needs it cannot maintain and builds for needs it can") predicts that the team does cost ownership, which is the opposite of R8. OPEN is keyed "su" but its measurement (ask whether anyone costed ownership) tests whether R8 exists.

Proposed: pe: "If R8 holds, tools get built whether or not the team can maintain them: tool repositories with no named owner, or no commits after the first month, are common." OPEN keys: ["en","su"].

Source: index.html:736, index.html:2316

### L:E1>E2 (fix)

Rule: "Clarity: the sentence a second reader would measure the same way."

ifText still says "review demand per day exceeds the team daily review capacity". E2 was reworded on 7 December to "in some areas ... the people who can judge those changes", and the ifText was not followed through. pe (queue grows on weekdays) is also produced by E22, the scheduling cause the owner says dominates, so it cannot separate the two. The sufficiency reservation proposed in review 2 (R4) still awaits the owner; this finding only aligns the text with E2 as applied.

Proposed: ifText: "If code output per engineer per day rises, then in areas with one or a few qualified reviewers, or where reviewers read every changed line, review demand per day exceeds what those reviewers can review." pe: "If E2 holds in an area, its qualified reviewers submit reviews on most working days while PRs wait; if they review in bursts with idle days while PRs wait, the wait is scheduling (E22), not capacity."

Source: index.html:760; reviews/2026-12-06-evgeny-partial.md:86

### L:C5>E2 (fix)

Rule: "Insufficiency: what else must be present for the effect. This is where joint causes are discovered, and the handbook ties it to the conceptual "and"."

ifText says "then review demand exceeds capacity", not E2's area wording. su says C5 is "necessary for the queue", but E3 also arises through E22 without C5, and E2 is "contrib". Review 2 R5 (reword C5 to the ratio, open a sufficiency reservation) still awaits the owner.

Proposed: ifText: "If the engineers who can judge a change are bounded by who has worked in that area, then in areas with one or a few of them and many authors, review demand exceeds what they can review." su: "Contributing: where one or two people can judge an area that many engineers change, demand exceeds their hours. Where the area has enough qualified reviewers, C5 adds nothing."

Source: index.html:772; reviews/2026-12-06-evgeny-partial.md:100

### L:R3>E2 (fix)

Rule: "Clarity: the sentence a second reader would measure the same way."

ifText "then review demand per day exceeds capacity" does not match E2 as reworded.

Proposed: ifText: "If every change passes the same human approval, then in areas with few qualified reviewers, low-risk changes take review cycles those reviewers do not have."

Source: index.html:1296

### L:R2>E3 (fix)

Rule: "Clarity: the sentence a second reader would measure the same way."

ifText ("unfunded work with no cap on open PRs"), cl ("No cap means no limit on open PRs per engineer") and ca ("Without a cap ...") describe a cap that R2 does not state; a limit on open work per engineer is R10. rv rejects the reverse with team facts the tree does not have ("No review target has ever existed in the tracker"). The R2 rewording (review 2 R1) awaits the owner; this text should follow whatever R2 ends as.

Proposed: ifText: "If review is scheduled after project work and its queue has no owner and no stated turnaround, then open pull requests accumulate." cl: "Scheduled after project work: no calendar block or rota for review. No owner: nobody answers for the queue length. No stated turnaround: no target time to first review decision." ca: drop the cap sentence. rv: "Test by time order: if a review target or review block existed and was dropped after the queue grew, the reverse holds."

Source: index.html:797

### L:E3>U1 (consider)

Rule: "Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not."

ad names only E7 ("a slower service rate also doubles the wait with no queue growth"), but the E7 route runs through E2 and E3, which is queue growth. The drawn direct causes of U1 (E22, C22, C11) are not named, and E22 carries most of the wait on the owner's reading. pe uses the weekly median and a one-week lag with no source, while cl requires p50, p85 and p95.

Proposed: ad: "Other causes of the wait, all drawn: E22 (each hand-off waits for the other person's next gap), C22 (different hours), C11 (requests addressed to a team). Review 2 (6 December 2026) puts most of the wait on E22." pe: "If this link holds, weekly p50, p85 and p95 time to first review decision move with the open-PR count after a lag."

Source: index.html:810

### L:U1>U5 (fix)

Rule: "Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not."

ad keeps Cialdini's social-proof norm as "a second-order amplifier" of U5. The owner rejected that cause and E19>U5 was removed (review 1 R24: "the reasons for adding changes to open branches is not this"). C17 (a fix needed to pass checks), drawn as C17>U5, is not named.

Proposed: ad: "Batching also happens because the extra change is cheap to produce (C1): the marginal cost of including it fell, while the marginal cost of a separate PR stayed at days. A fix the PR needs to pass its checks is a separate cause, drawn as C17."

Source: index.html:826; reviews/2026-12-03-evgeny-partial.md:218

### L:U5>U2 (fix)

Rule: "Clarity: the sentence a second reader would measure the same way."

ifText says "the typical change set grows", but U2 was reworded to the tail (review 1 R4, "careful using averages, medians"). ad omits C16 and C23, both drawn into U2.

Proposed: ifText: "If a pull request carries small unrelated fixes, then more pull requests fall in the large tail, past what one reviewer can hold in one pass." ad, add: "C16 (a feature lands as one PR) and C23 (each push waits for CI) also enlarge PRs; both are drawn."

Source: index.html:842

### L:R4>U2 (fix)

Rule: "Insufficiency: what else must be present for the effect. This is where joint causes are discovered, and the handbook ties it to the conceptual "and"."

cl says "the author sees no delay ... from a large diff", but the tree says large PRs wait longer (E3>U1 su; the loop U2>E7>E2>E3>U1). su says R4 is necessary and needs U5, which contradicts the "contrib" join and C2>U2 ("Sufficient to fatten the tail"). ca does not state the open objection (with agents on both sides, humans do not care about size).

Proposed: cl: "Cost means time, delay and attention. Paid by the reviewer means no check or rejection reaches the author at submit time; the extra wait a large diff causes is spread over the queue and not attributed to its author." su: "Contributing: removes push-back at submit time, so whatever else enlarges a PR (U5, C2, C16) goes unchecked. On its own it does not enlarge a PR." ca, add: "Open: where author and reviewer both use agents, size may cost no human time (reviewer, 3 December 2026)."

Source: index.html:856

### L:C2>U2 (consider)

Rule: "Clarity: the sentence a second reader would measure the same way."

ad says none of the causes "alone explains the whole 2x"; U2 states no 2x and the cited figure is a 154% rise in average size (Faros 2025). ad omits C16 and C23. en ("touch more than one file") does not measure cl's "more than one module or ownership boundary".

Proposed: ad: "Bundling (U5), the uncharged cost (R4), features landing as one PR (C16) and CI cost per push (C23) also raise size; all are drawn and none alone explains the rise." en: add a module-level count, or change cl to "more than one file".

Source: index.html:868

### L:U2>E7 (question)

Rule: "Record it: the category, the objection in one sentence, the measurement that would close it."

Review 1 R23 says reviewer minutes per PR fell where agents review; that objection is open on E7>U13 but not on U2>E7, whose claim it contradicts directly. cl ("excluding idle time") cannot be measured from code-host data.

Proposed: Open a sufficiency reservation on U2>E7: "Holds only where a human reads the lines." me: "Compare reviewer minutes per PR by size band for PRs reviewed with and without an agent reviewer (C13). If minutes do not rise with size where an agent reviews, the link holds only for human-read reviews." cl: "Reviewer minutes: time from the reviewer's first to last event in one review session, from code-host events."

Source: index.html:881; reviews/2026-12-03-evgeny-partial.md:217

### L:E15>E8 (fix)

Rule: "Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not."

ad says agents "make this worse without causing it", but C2>E15 in the same tree says an agent causes E15 ("Sufficient for agent-started PRs"). ad also lists no other cause of E8.

Proposed: ad: "Other causes of E8, all drawn: C3 (plausible code must be read for intent), E16 (the author has not read the change either), C24 (nobody planned the change). Agent-written descriptions cause E15 itself, drawn as C2>E15."

Source: index.html:905

### L:C3>E8 (consider)

Rule: "Do not use a predicted effect as proof of the cause when the prediction is also explained by a rival cause."

OPEN.me says "If trust is the driver, the gap survives the controls". A gap that survives controls for size and description is also what C3 predicts (plausible code needs a deeper read), so the test cannot tell trust from plausibility.

Proposed: me: "Compare review time on AI-authored PRs that reviewers could not identify as AI-authored (no agent label, human-pushed commits) with labelled ones of the same size. Longer for labelled ones means trust drives it; equal means the code does."

Source: index.html:2352

### L:U2>E9 (consider)

Rule: "if both directions run, the link is a loop and is drawn as one."

rv: "it is the loop with R4 and U5". R4 is a root, so no loop through it exists. cl measures depth as comments per 100 lines; agent comments posted under a human name (C13) raise that count with no human reading.

Proposed: rv: "Reverse: shallow review let PRs grow. Not drawn; R4 carries the missing push-back." cl, add: "Count only comments not produced by an agent; where that cannot be told apart, the measure is not usable."

Source: index.html:930

### L:E9>E10 (consider)

Rule: "Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not."

ad names tool noise as a second cause without saying it is drawn as C6>E10.

Proposed: ad: "Tool noise is a second cause, drawn as C6>E10: linters and AI reviewers post many low-value comments."

Source: index.html:954

### L:C3>E11 (fix)

Rule: "Record it: the category, the objection in one sentence, the measurement that would close it."

OPEN.me: "If the rate per line is equal, the rise is volume and this arrow should carry the whole weight." An equal rate means volume (E1>E11) carries the rise and C3>E11 does not hold; the sentence names the wrong arrow.

Proposed: me ending: "If the rate per line is equal, the rise is volume: E1>E11 carries it and this link drops."

Source: index.html:2348

### L:E1>E11 (fix)

Rule: "Record it: the category, the objection in one sentence, the measurement that would close it."

OPEN.me ends "If the rate per line is flat, volume is the whole story and this link drops." A flat rate confirms this link (volume) and drops E9>E11 and C3>E11. cl says the link claims the count rises at a flat rate, but E11 says defects reach main "at a higher rate" without saying per week or per line. ca says "the tests and the reviewers are the same as last year", which contradicts E9 in the same tree.

Proposed: me ending: "If the rate per line is flat, volume is the whole story and this link carries it; if the rate rose, E9 and C3 carry the rest." cl: "In E11, rate means defects reaching main per week. This link claims that count rises while defects per 100,000 merged lines stay flat." ca: "This link covers the part of the rise volume explains at an unchanged rate per line; E9 and C3 cover any rise in the rate."

Source: index.html:992, index.html:2350

### L:U1>E13 (fix)

Rule: "BRIEF standing position: multitasking (E24) is an effect of policies, not a UDE."

su: "It does not require a policy; it is what a person does when a task cannot progress." This contradicts the owner's position, the handbook notes, and the drawn links R1>E13 and R10>E13. cl and pe still count "open branches per engineer", which E13 no longer says (E13 is now "new work starts on another branch or agent thread").

Proposed: su: "Contributing. Whether waiting time goes to a new branch depends on policy: R1 rewards started work and R10 leaves the number of open items to each engineer." cl: "New work: a branch or agent task the author starts while their PR waits for its first review decision, from code-host events." pe: "The share of PRs whose author starts another branch while it waits rises with time to first review decision, per team, per week."

Source: index.html:1021; research/notes-toc-handbook/README.md:25

### L:R1>E13 (consider)

Rule: "Insufficiency: what else must be present for the effect. This is where joint causes are discovered, and the handbook ties it to the conceptual "and"."

su says R1 is "not sufficient: without a wait (U1) there is nothing to fill", and U1>E13 says U1 is sufficient alone; E13 is "contrib". The owner's position (multitasking is an effect of policy) matches a joint reading: a wait AND a policy that rewards filling it. ca reasons per person ("the reward is per completed item") while the review 2 check-back says output is credited per team.

Proposed: Either set E13 join to "joint" (U1 with R1 or R10) and align both su fields, or change this su to "Contributing: raises how much waiting time goes to new work." ca: "Team output counts merged items; waiting adds none, so starting another item is the move the measure rewards."

Source: index.html:1033; reviews/2026-12-06-evgeny-partial.md:19

### L:E13>E14 (fix)

Rule: "Clarity: the sentence a second reader would measure the same way."

E14 was reworded to "An open branch stays open for longer before it merges", but because ("more branches on the same files means more overlap"), cl ("Conflict means ..."), ca, su and pe (conflict rate) still argue about conflicts.

Proposed: because: "the author's attention is on the new work, so each change request on the waiting PR is answered at the author's next gap." cl: "Stays open longer: time from PR opened to merge, p50 and p85, from code-host events." pe: "PRs whose author started another branch while they waited take longer from the last change request to the next push than PRs whose author did not."

Source: index.html:1045, index.html:556

### L:U1>E14 (fix)

Rule: "Clarity: the sentence a second reader would measure the same way."

cl still defines "Conflict", which E14 no longer contains; su ("will conflict if it touches active files") argues the same.

Proposed: cl: "Lifetime: first commit to merge, p50 and p85, from code-host events." su: "Sufficient: a branch cannot merge before its review decision, so its lifetime is at least that wait."

Source: index.html:1057

### L:E14>U7 (fix)

Rule: "Insufficiency: what else must be present for the effect. This is where joint causes are discovered, and the handbook ties it to the conceptual "and"."

With E14 now branch age only, a longer-lived branch causes rework only if main changes the same files meanwhile. su says "Sufficient" and the overlap condition is not named. U7 now names both of its causes inside its own text ("through fix-up pull requests ... and through conflict resolutions"), which makes E12>U7 and E14>U7 partly definitional.

Proposed: su: "Not sufficient: a longer-lived branch causes rework only when main changes the same files meanwhile. Measure the share of PRs with a conflict-resolution commit or a force-push after review." N:U7: drop the "through ..." clause: "Rework is rising: the share of merged lines rewritten within 21 days grows."

Source: index.html:1197, index.html:650

### L:E14>U9 (fix)

Rule: "Clarity: the sentence a second reader would measure the same way."

because, cl and pe argue through conflict resolution, which E14 no longer states.

Proposed: because: "every extra day a branch stays open is a day added to commit-to-production time." pe: "Lead time per PR rises with time from PR opened to merge, while time from merge to production stays flat."

Source: index.html:1221

### L:E12>U7 (fix)

Rule: "Tautology: two different measurements from two different systems."

ca: "That is the definition of churn." rv: "Same fact, stated from the other end." cl adds "plus fix PR counts" to a ratio, while U7 is now a share of lines. The link is partly one fact twice.

Proposed: cl: "Rework: share of merged lines rewritten within 21 days, from git history. Fix PRs: PRs labelled fix or hotfix, from code-host labels." ta: "Two queries from two sources: line churn from git history, fix PRs from labels. A fix PR raises churn only by the lines it rewrites." Apply the U7 rewording above.

Source: index.html:1185

### L:E7>U8 (fix)

Rule: "BRIEF standing position: no diagnostic may score individual people. Measurements count PRs or requests, from code-host data, reported without names."

OPEN.me "Log senior hours from the calendar" and U8>E17 (OPEN.me, en, cl: "read from calendars") measure named people's calendars. U8 itself was reworded to "calendar hours in the review tool"; that is an entity matter for the entity audit, but the link measurements can use code-host data. ad names incident repair via E12 and U8 says "repairing", but no E12>U8 link exists.

Proposed: E7>U8 me: "Share of review events (reviews submitted and review comments) given by the top three approvers per area, this year against last, from code-host data, reported per area without names." ad: add "not drawn" after the E12 sentence, or add E12>U8.

Source: index.html:1070, index.html:2340

### L:U8>E17 (fix)

Rule: "BRIEF standing position: no diagnostic may score individual people. Measurements count PRs or requests, from code-host data, reported without names."

OPEN.me, en and cl use calendar hours of the top three approvers. pe (top-three share of approvals rises) is also produced by R3 and C5 without this loop, so it does not test the link.

Proposed: me: "Time from a new engineer's first merged PR in an area to their first approval given there, by joining cohort, from code-host data. If it did not lengthen while the top approvers' share of review events rose, drop this link." en and cl: replace calendar data with the same query.

Source: index.html:1393, index.html:2326

### L:R3>U8 (fix)

Rule: "Clarity: the sentence a second reader would measure the same way."

ifText adds "with a small set of approvers", which is C5, not R3. cl repeats C5's concentration threshold.

Proposed: ifText: "If every change passes the same human approval, then the people who can approve spend a growing share of the week reviewing." cl: "Approvers: people whose approval satisfies the branch rule, from code-host data."

Source: index.html:1084

### L:C5>U8 (fix)

Rule: "BRIEF standing position: the tree is a diagnosis: no solutions inside it."

rv ends "That is why a review rotation is one possible injection, but this tab does not choose one", which puts a solution in the tree. su does not carry the open objection (with agents reading, review spreads across the team).

Proposed: Delete the rotation sentence. su, add: "Open: where agents do the reading, load may spread beyond the pool (reviewer, 3 December 2026)."

Source: index.html:1096

### L:U1>U4 (fix)

Rule: "BRIEF standing position: the tree is a diagnosis: no solutions inside it."

su: "A published turnaround would remove most reminders without changing the queue." That is a solution inside the tree.

Proposed: su: "Sufficient: each day a PR waits adds a reminder."

Source: index.html:1133

### L:C9>U4 (fix)

Rule: "Insufficiency: what else must be present for the effect. This is where joint causes are discovered, and the handbook ties it to the conceptual "and"."

su says C9 "needs a tool that cannot do the same (C8)", a joint reading, while U4 is "contrib" since review 1 R19 changed it to a sum. ad names a chat-first team habit as an undrawn cause; it is C15, drawn as C15>U4. C8>U4 ad has the same omission.

Proposed: C9>U4 su: "Contributing: a request answered in a channel is acted on sooner than one in the tool; C8, C15 and U1 add to the move independently." C9>U4 and C8>U4 ad: "Engineers read chat between tasks and rarely open the tool's list: drawn as C15>U4."

Source: index.html:1109, index.html:1121

### L:E1>U3 (fix)

Rule: "Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not."

su, rv and ta refer to "the R1 arrow" and "both arrows into U3", but E1>U3 is the only link into U3.

Proposed: Owner to choose: add R1>U3 ("If the team is judged by PRs merged, work is split into more, smaller PRs"), or rewrite rv "Reverse: more PRs made output look bigger. That is a counting effect, not drawn." and ta "E1 is volume, U3 is count; they diverge when work is split into more PRs."

Source: index.html:1146, index.html:638

### L:U2>U6 (consider)

Rule: "Clarity: the sentence a second reader would measure the same way."

cl measures U6 as "no substantive comment". U6 is "approved without a human having read the changed lines"; an agent comment posted under a human name (C13) is substantive and unread, so the proxy misses the case the owner raised (review 1 R7). ad on U2>U6 and E9>U6 names the norm and trust but not C13 or E19, both drawn into U6.

Proposed: cl, add: "An approval counts as unread when it has no comment, or only comments produced by an agent." ad, add: "C13 (agent review under the reviewer's name) and E19 (the team norm) are drawn into U6."

Source: index.html:1161; reviews/2026-12-03-evgeny-partial.md:201

### L:E9>U6 (fix)

Rule: "Tautology: two different measurements from two different systems."

ta says "U6 has two causes in the tree"; five are drawn (U2, E9, C13, U13, E19). rv keeps the direction "because size rose before approvals got quieter", which is a reason about U2, not E9.

Proposed: ta: "E9 is attention per line. U6 is a share of approvals. Distinct; U6 has five drawn causes." rv: "Reverse: an approval habit that needs no read lowers depth on later PRs. Check whether a reviewer's comment density fell before or after their comment-free share rose."

Source: index.html:1173

### L:U1>U10 (fix)

Rule: "Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not."

ad omits E23 (engineers write less of the code themselves), the cause the owner gave for U10 (review 1 R11: "Engineers have lost the rewarding parts once they outsourced their work to the agents"), drawn as E23>U10.

Proposed: ad, add: "E23 is a second cause, drawn: the day becomes passing requirements to agents."

Source: index.html:1245; reviews/2026-12-03-evgeny-partial.md:205

### L:E11>U11 (fix)

Rule: "Tautology: two different measurements from two different systems."

en uses CircleCI's 70.8% main-branch success rate, the same figure E9>E11 uses for E11 and U11>U12 uses for U11, so one number is the evidence for both cause and effect. rv says the reverse is "drawn as the second-order path"; no path from U11 back to review is drawn.

Proposed: en: "Deployment records: rollbacks and hotfix deployments per 100 merged PRs, and incident tickets, against last year." Keep the CircleCI figure on E11 only. rv: "Reverse: a high failure rate leads to more careful review. Not drawn."

Source: index.html:1271

### L:U9>U12 (consider)

Rule: "Clarity: the sentence a second reader would measure the same way."

cl defines gain as "lead time, deployment frequency, main-branch throughput"; U12 and U11>U12 cl use lead time, change failure rate and main-branch throughput. rv cites a loop through R1, which is a root.

Proposed: cl: "Gain in delivery: lead time, change failure rate or main-branch throughput, on the same definition and period as before the rollout." rv: "Reverse: no visible gain makes leadership push harder (R1). Not drawn: R1 is a root, and the target usually predates the rollout result."

Source: index.html:1417

### L:U11>U12 (fix)

Rule: "Clarity: the sentence a second reader would measure the same way."

rv: "A spend with no visible gain can make managers ask for more features, which is C19 to U12." C19>U12 runs from requirements without a traced outcome to U12; it is not U12 causing feature requests.

Proposed: rv: "Reverse: a budget line does not raise a defect rate. Rejected."

Source: index.html:1429

### L:E17>C5 (fix)

Rule: "Tautology: two different measurements from two different systems."

E17 was reworded to "The number of engineers who have built context to judge changes in an area falls", and cl defines "can judge" by the same query as C5 (authored or approved in twelve months). ta still says "E17 is the inflow. C5 is the stock", but E17 is now the stock falling. Cause and effect are one count.

Proposed: N:E17: reword to the inflow, "Fewer engineers per quarter make their first approved or authored change in an area." ta: "E17 counts engineers whose first change in the area falls in the quarter (inflow); C5 counts all with a change in twelve months (stock)."

Source: index.html:1381, index.html:525

### L:C2>E17 (consider)

Rule: "Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not."

ca still argues through junior hiring, which E17 no longer contains. ad says junior hiring fell "for reasons beyond AI" but neither adds that cause nor says why it stays out.

Proposed: ca: drop the hiring clause. ad: "Junior hiring fell for reasons beyond AI (Stanford 2025). Not drawn because hiring is decided outside the team; it shrinks the inflow regardless of agents."

Source: index.html:1369

### L:C2>E16 (fix)

Rule: "BRIEF standing position: no diagnostic may score individual people. Measurements count PRs or requests, from code-host data, reported without names."

OPEN.me asks five authors to explain each changed file without the diff open, which tests named people's comprehension.

Proposed: me: "Count agent-started PRs where the author pushed no commit of their own and posted no comment on the diff before requesting review, from code-host events. If most agent-started PRs show author edits or comments first, the entity is absent on this team."

Source: index.html:2324

### L:R4>E15 (question)

Rule: "Clarity: the sentence a second reader would measure the same way."

ifText rewrites R4 as "the cost of reviewing is paid by the reviewer"; R4 says "the cost of a larger change set". The link uses R4 for missing intent, which R4's text does not cover.

Proposed: Owner to choose: widen R4 to "The cost of what an author leaves out of a change (size control, stated intent) is paid by the reviewer", or change this ifText to name a separate cause.

Source: index.html:1332

### L:E13>E18 (fix)

Rule: "if both directions run, the link is a loop and is drawn as one."

rv calls the direct reverse ("authors who check less start more threads") "the loop". The loop this flag closes is E13>E18>E15>E8>E7>E2>E3>U1>E13; the direct reverse is not drawn. ad omits E24>E18, drawn.

Proposed: rv: "The flag closes the loop E13>E18>E15>E8>E7>E2>E3>U1>E13: less checking gives thinner descriptions, longer reviews, a longer queue and more waiting, which starts more new work. The direct reverse is not drawn." ad, add: "E24 (several items open at once) is drawn into E18."

Source: index.html:1442

## JSON

```json
[{"skill":"clr-audit","key":"N:E3","severity":"fix","rule":"Insufficiency: what else must be present for the effect. This is where joint causes are discovered, and the handbook ties it to the conceptual \"and\".","finding":"E3 has join \"joint\" (E2, R2, E22 all required). Review 2 check-back (7 December 2026) made E22 the main route to the queue and E2 a branch for two cases, so E2 is not required where scheduling alone produces the queue. E2>E3 su says \"Sufficient when the excess persists\", which also contradicts \"joint\". su also says \"nothing caps arrivals (R2)\", but R2 no longer mentions a cap.","proposed":"Set E3 join to \"contrib\". E2>E3 su: \"Sufficient where the excess persists in an area: arrivals to that area's few qualified reviewers stay above what they can review.\" E2>E3 ad, add: \"E22 is the main other cause: reviewers with spare hours start a review only in a gap in their own work (review 2, 6 December 2026). Drawn as E22>E3.\"","source":"index.html:495, index.html:785; reviews/2026-12-06-evgeny-partial.md:16"},
{"skill":"clr-audit","key":"N:E8","severity":"fix","rule":"Insufficiency: what else must be present for the effect. This is where joint causes are discovered, and the handbook ties it to the conceptual \"and\".","finding":"E8 has join \"joint\" over four causes (E15, C3, E16, C24). E15>E8 su (\"Sufficient for the reconstruction to be necessary\") and C3>E8 su (\"Sufficient to force the deep read\") each say one cause is enough. C24 is tagged maturity level 3, so a joint E8 would be absent at levels 0 to 2, where most companies are.","proposed":"Set E8 join to \"contrib\". If E15 and E16 are meant to act together (E16>E8 su: \"Sufficient when the description is also thin (E15)\"), say so in E16>E8 su only.","source":"index.html:501"},
{"skill":"clr-audit","key":"PAGE:EDGES","severity":"fix","rule":"Keep them visible on the claim.","finding":"Nine edge literals still carry their own `open` and `me` fields (E3>U1, U1>U5, U5>U2, E9>E10, E1>E11, E11>E12, E7>U8, E1>U3, E10>U10). index.html:2362-2365 overwrites both from OPEN at load, so they are dead data. Three differ from OPEN (E3>U1, E1>E11, E1>U3), so a reader of the source sees an older settling measurement than the page shows.","proposed":"Delete `open:` and `me:` from those nine EDGES entries; OPEN is the only place reservations live.","source":"index.html:810, index.html:2362"},
{"skill":"clr-audit","key":"PAGE:loop names","severity":"fix","rule":"if both directions run, the link is a loop and is drawn as one.","finding":"Link texts name loops \"L1\" and \"L2\" (E3>U1 ad and rv, U2>E7 rv, U1>E13 rv, U1>E14 ad and rv). The page gives links the IDs L01, L02 ... (index.html:2359), and L01 is R6>R3, L02 is R7>R3. No place in the page defines loop L1 or L2.","proposed":"Name each loop by its path: \"the size loop (U2>E7>E2>E3>U1>U5>U2)\" for L1 and \"the parallel-work loop (E13>E2>E3>U1>E13)\" for L2, in all six fields.","source":"index.html:817, 818, 889, 1029, 1064, 1065, 2359"},
{"skill":"clr-audit","key":"L:E3>E9","severity":"consider","rule":"if both directions run, the link is a loop and is drawn as one.","finding":"Five rv texts cite a reinforcing loop through E12 (E3>E9, E9>E11, C3>E11, E1>E11, E11>E12; E11>E12 rv calls it \"the third reinforcing loop, noted on the tree but not drawn\"). E12 says fix PRs \"enter the same review queue\", but E12 has no link to E2 or E3, so the loop does not exist in the data.","proposed":"Either add E12>E3 flagged loop:true (closes E3>E9>E11>E12>E3), or change the five rv texts to say the loop is not drawn and why.","source":"index.html:513, 942, 968, 980, 992, 1006"},
{"skill":"clr-audit","key":"L:E9>E10","severity":"consider","rule":"if both directions run, the link is a loop and is drawn as one.","finding":"rv says \"both directions run\" or \"a small loop\", but no reverse arrow is drawn, on E9>E10, E9>U6, E13>E14, E14>U7, E14>U9, E12>U9, E10>U10 and C12>E20.","proposed":"For each: draw the reverse arrow flagged loop:true, or replace \"Both run\" with the time-order test that picks one direction (for example E9>E10: \"Check whether the share of formatter-producible comments rose before or after depth per line fell\").","source":"index.html:954, 1173, 1045, 1197, 1221, 1233, 1257, 725"},
{"skill":"clr-audit","key":"L:R6>R3","severity":"consider","rule":"Predicted effect existence: a second consequence the cause must produce, and the place to look.","finding":"pe (\"the approval record exists for every production change ... the audit sample shows no unapproved changes\") restates R3 instead of a second consequence of R6. The open causality objection in OPEN (an auditor may accept one approval per release) appears only in OPEN.me, not in ca.","proposed":"pe: \"If R6 is what holds the gate, the approval rule's history or the policy that sets it names the audit control, and repositories outside the audit scope (prototypes, internal tools) have a weaker approval rule or none.\" ca, add: \"Open: an auditor may accept one recorded approval per release with risk indicators per pull request (CodeRabbit, 4Cjb7691GJ8 00:27:44); then the audit does not require an approval per pull request.\"","source":"index.html:672, index.html:2332"},
{"skill":"clr-audit","key":"L:R7>R3","severity":"consider","rule":"Predicted effect existence: a second consequence the cause must produce, and the place to look.","finding":"pe predicts \"the configuration contains no rule that varies by file or change type\". Any repository with CODEOWNERS has such a rule, and the tree itself relies on CODEOWNERS (R3>E2 en, C14). The prediction fails for a reason unrelated to R7.","proposed":"pe: \"If R7 holds, the required approval count is the same for every path on the branch. CODEOWNERS changes who must approve a path, not whether or how many.\"","source":"index.html:684"},
{"skill":"clr-audit","key":"L:C1>E1","severity":"fix","rule":"Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not.","finding":"ad names headcount growth as a third cause of E1, but E1 is output per engineer \"from the same headcount\"; more engineers do not raise it. rv rejects the reverse with a team fact the tree does not have (\"licences were issued org-wide on one date\"). su describes a joint cause (needs R1 or C2) while E1 is \"contrib\".","proposed":"ad: \"A change in what is counted also raises E1: squash policy, bot or agent commits attributed to engineers, or work split into smaller PRs. Check the counting rules before blaming the tool.\" rv: \"Test by time order: if licences went org-wide on one date, the reverse is rejected; if high-output teams got them first, it holds for those teams.\" su: \"Sufficient for some rise wherever a backlog exists: saved minutes go to the next change. R1 raises how much of the saved time goes to new changes; C2 adds output without typing.\"","source":"index.html:700"},
{"skill":"clr-audit","key":"L:C2>E1","severity":"fix","rule":"Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not.","finding":"Same two defects as C1>E1: ad says \"look for headcount growth\" for a per-engineer measure, and rv rejects the reverse with an unsourced team fact (\"agent access was rolled out org-wide\").","proposed":"ad: \"C1 raises output in the same direction. If output per engineer doubled with neither present, check what is counted (squash policy, bot commits).\" rv: \"Test by time order: if agent access went org-wide on one date, the reverse is rejected; if it was granted to high-output teams first, it holds for them.\"","source":"index.html:712"},
{"skill":"clr-audit","key":"L:R1>E1","severity":"fix","rule":"Entity existence: a data source and a query, not \"we all know\".","finding":"en cites \"DORA 2025: 90% of respondents use AI at work\", which is evidence for C1, not for a leadership expectation. cl says output is \"opened PRs\"; E1 says merged PRs.","proposed":"en: \"Team-specific: an AI usage target, a seat-activation report, or a productivity goal tied to the rollout, in planning documents or the engineering dashboard.\" cl: \"Output means changed lines, commits and merged PRs per engineer, as in E1.\"","source":"index.html:1284"},
{"skill":"clr-audit","key":"L:E20>E1","severity":"consider","rule":"if both directions run, the link is a loop and is drawn as one.","finding":"rv: \"Real as a loop through E13\". No path from E1 to E20 exists in the tree, through E13 or otherwise.","proposed":"rv: \"Reverse: more output leads to more tooling. Not drawn: no path from E1 to E20 exists, and it does not explain the first tool.\"","source":"index.html:747"},
{"skill":"clr-audit","key":"L:C12>E20","severity":"question","rule":"Clarity: the sentence a second reader would measure the same way.","finding":"E20 says tools are built \"in the same repositories\", but C12>E20 pe and OPEN.me count new repositories per quarter, and E20>E1 OPEN.me separates \"tool repositories\". Two readers would measure E20 differently.","proposed":"Owner to choose. If tools land in existing repositories: measure \"new top-level directories for internal tools in existing repositories per quarter\". If they get their own repositories: reword E20 to \"Teams build small internal tools in new repositories ...\".","source":"index.html:725, index.html:2316"},
{"skill":"clr-audit","key":"L:R8>E20","severity":"fix","rule":"Predicted effect existence: a second consequence the cause must produce, and the place to look.","finding":"pe (\"the same team buys for needs it cannot maintain and builds for needs it can\") predicts that the team does cost ownership, which is the opposite of R8. OPEN is keyed \"su\" but its measurement (ask whether anyone costed ownership) tests whether R8 exists.","proposed":"pe: \"If R8 holds, tools get built whether or not the team can maintain them: tool repositories with no named owner, or no commits after the first month, are common.\" OPEN keys: [\"en\",\"su\"].","source":"index.html:736, index.html:2316"},
{"skill":"clr-audit","key":"L:E1>E2","severity":"fix","rule":"Clarity: the sentence a second reader would measure the same way.","finding":"ifText still says \"review demand per day exceeds the team daily review capacity\". E2 was reworded on 7 December to \"in some areas ... the people who can judge those changes\", and the ifText was not followed through. pe (queue grows on weekdays) is also produced by E22, the scheduling cause the owner says dominates, so it cannot separate the two. The sufficiency reservation proposed in review 2 (R4) still awaits the owner; this finding only aligns the text with E2 as applied.","proposed":"ifText: \"If code output per engineer per day rises, then in areas with one or a few qualified reviewers, or where reviewers read every changed line, review demand per day exceeds what those reviewers can review.\" pe: \"If E2 holds in an area, its qualified reviewers submit reviews on most working days while PRs wait; if they review in bursts with idle days while PRs wait, the wait is scheduling (E22), not capacity.\"","source":"index.html:760; reviews/2026-12-06-evgeny-partial.md:86"},
{"skill":"clr-audit","key":"L:C5>E2","severity":"fix","rule":"Insufficiency: what else must be present for the effect. This is where joint causes are discovered, and the handbook ties it to the conceptual \"and\".","finding":"ifText says \"then review demand exceeds capacity\", not E2's area wording. su says C5 is \"necessary for the queue\", but E3 also arises through E22 without C5, and E2 is \"contrib\". Review 2 R5 (reword C5 to the ratio, open a sufficiency reservation) still awaits the owner.","proposed":"ifText: \"If the engineers who can judge a change are bounded by who has worked in that area, then in areas with one or a few of them and many authors, review demand exceeds what they can review.\" su: \"Contributing: where one or two people can judge an area that many engineers change, demand exceeds their hours. Where the area has enough qualified reviewers, C5 adds nothing.\"","source":"index.html:772; reviews/2026-12-06-evgeny-partial.md:100"},
{"skill":"clr-audit","key":"L:R3>E2","severity":"fix","rule":"Clarity: the sentence a second reader would measure the same way.","finding":"ifText \"then review demand per day exceeds capacity\" does not match E2 as reworded.","proposed":"ifText: \"If every change passes the same human approval, then in areas with few qualified reviewers, low-risk changes take review cycles those reviewers do not have.\"","source":"index.html:1296"},
{"skill":"clr-audit","key":"L:R2>E3","severity":"fix","rule":"Clarity: the sentence a second reader would measure the same way.","finding":"ifText (\"unfunded work with no cap on open PRs\"), cl (\"No cap means no limit on open PRs per engineer\") and ca (\"Without a cap ...\") describe a cap that R2 does not state; a limit on open work per engineer is R10. rv rejects the reverse with team facts the tree does not have (\"No review target has ever existed in the tracker\"). The R2 rewording (review 2 R1) awaits the owner; this text should follow whatever R2 ends as.","proposed":"ifText: \"If review is scheduled after project work and its queue has no owner and no stated turnaround, then open pull requests accumulate.\" cl: \"Scheduled after project work: no calendar block or rota for review. No owner: nobody answers for the queue length. No stated turnaround: no target time to first review decision.\" ca: drop the cap sentence. rv: \"Test by time order: if a review target or review block existed and was dropped after the queue grew, the reverse holds.\"","source":"index.html:797"},
{"skill":"clr-audit","key":"L:E3>U1","severity":"consider","rule":"Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not.","finding":"ad names only E7 (\"a slower service rate also doubles the wait with no queue growth\"), but the E7 route runs through E2 and E3, which is queue growth. The drawn direct causes of U1 (E22, C22, C11) are not named, and E22 carries most of the wait on the owner's reading. pe uses the weekly median and a one-week lag with no source, while cl requires p50, p85 and p95.","proposed":"ad: \"Other causes of the wait, all drawn: E22 (each hand-off waits for the other person's next gap), C22 (different hours), C11 (requests addressed to a team). Review 2 (6 December 2026) puts most of the wait on E22.\" pe: \"If this link holds, weekly p50, p85 and p95 time to first review decision move with the open-PR count after a lag.\"","source":"index.html:810"},
{"skill":"clr-audit","key":"L:U1>U5","severity":"fix","rule":"Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not.","finding":"ad keeps Cialdini's social-proof norm as \"a second-order amplifier\" of U5. The owner rejected that cause and E19>U5 was removed (review 1 R24: \"the reasons for adding changes to open branches is not this\"). C17 (a fix needed to pass checks), drawn as C17>U5, is not named.","proposed":"ad: \"Batching also happens because the extra change is cheap to produce (C1): the marginal cost of including it fell, while the marginal cost of a separate PR stayed at days. A fix the PR needs to pass its checks is a separate cause, drawn as C17.\"","source":"index.html:826; reviews/2026-12-03-evgeny-partial.md:218"},
{"skill":"clr-audit","key":"L:U5>U2","severity":"fix","rule":"Clarity: the sentence a second reader would measure the same way.","finding":"ifText says \"the typical change set grows\", but U2 was reworded to the tail (review 1 R4, \"careful using averages, medians\"). ad omits C16 and C23, both drawn into U2.","proposed":"ifText: \"If a pull request carries small unrelated fixes, then more pull requests fall in the large tail, past what one reviewer can hold in one pass.\" ad, add: \"C16 (a feature lands as one PR) and C23 (each push waits for CI) also enlarge PRs; both are drawn.\"","source":"index.html:842"},
{"skill":"clr-audit","key":"L:R4>U2","severity":"fix","rule":"Insufficiency: what else must be present for the effect. This is where joint causes are discovered, and the handbook ties it to the conceptual \"and\".","finding":"cl says \"the author sees no delay ... from a large diff\", but the tree says large PRs wait longer (E3>U1 su; the loop U2>E7>E2>E3>U1). su says R4 is necessary and needs U5, which contradicts the \"contrib\" join and C2>U2 (\"Sufficient to fatten the tail\"). ca does not state the open objection (with agents on both sides, humans do not care about size).","proposed":"cl: \"Cost means time, delay and attention. Paid by the reviewer means no check or rejection reaches the author at submit time; the extra wait a large diff causes is spread over the queue and not attributed to its author.\" su: \"Contributing: removes push-back at submit time, so whatever else enlarges a PR (U5, C2, C16) goes unchecked. On its own it does not enlarge a PR.\" ca, add: \"Open: where author and reviewer both use agents, size may cost no human time (reviewer, 3 December 2026).\"","source":"index.html:856"},
{"skill":"clr-audit","key":"L:C2>U2","severity":"consider","rule":"Clarity: the sentence a second reader would measure the same way.","finding":"ad says none of the causes \"alone explains the whole 2x\"; U2 states no 2x and the cited figure is a 154% rise in average size (Faros 2025). ad omits C16 and C23. en (\"touch more than one file\") does not measure cl's \"more than one module or ownership boundary\".","proposed":"ad: \"Bundling (U5), the uncharged cost (R4), features landing as one PR (C16) and CI cost per push (C23) also raise size; all are drawn and none alone explains the rise.\" en: add a module-level count, or change cl to \"more than one file\".","source":"index.html:868"},
{"skill":"clr-audit","key":"L:U2>E7","severity":"question","rule":"Record it: the category, the objection in one sentence, the measurement that would close it.","finding":"Review 1 R23 says reviewer minutes per PR fell where agents review; that objection is open on E7>U13 but not on U2>E7, whose claim it contradicts directly. cl (\"excluding idle time\") cannot be measured from code-host data.","proposed":"Open a sufficiency reservation on U2>E7: \"Holds only where a human reads the lines.\" me: \"Compare reviewer minutes per PR by size band for PRs reviewed with and without an agent reviewer (C13). If minutes do not rise with size where an agent reviews, the link holds only for human-read reviews.\" cl: \"Reviewer minutes: time from the reviewer's first to last event in one review session, from code-host events.\"","source":"index.html:881; reviews/2026-12-03-evgeny-partial.md:217"},
{"skill":"clr-audit","key":"L:E15>E8","severity":"fix","rule":"Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not.","finding":"ad says agents \"make this worse without causing it\", but C2>E15 in the same tree says an agent causes E15 (\"Sufficient for agent-started PRs\"). ad also lists no other cause of E8.","proposed":"ad: \"Other causes of E8, all drawn: C3 (plausible code must be read for intent), E16 (the author has not read the change either), C24 (nobody planned the change). Agent-written descriptions cause E15 itself, drawn as C2>E15.\"","source":"index.html:905"},
{"skill":"clr-audit","key":"L:C3>E8","severity":"consider","rule":"Do not use a predicted effect as proof of the cause when the prediction is also explained by a rival cause.","finding":"OPEN.me says \"If trust is the driver, the gap survives the controls\". A gap that survives controls for size and description is also what C3 predicts (plausible code needs a deeper read), so the test cannot tell trust from plausibility.","proposed":"me: \"Compare review time on AI-authored PRs that reviewers could not identify as AI-authored (no agent label, human-pushed commits) with labelled ones of the same size. Longer for labelled ones means trust drives it; equal means the code does.\"","source":"index.html:2352"},
{"skill":"clr-audit","key":"L:U2>E9","severity":"consider","rule":"if both directions run, the link is a loop and is drawn as one.","finding":"rv: \"it is the loop with R4 and U5\". R4 is a root, so no loop through it exists. cl measures depth as comments per 100 lines; agent comments posted under a human name (C13) raise that count with no human reading.","proposed":"rv: \"Reverse: shallow review let PRs grow. Not drawn; R4 carries the missing push-back.\" cl, add: \"Count only comments not produced by an agent; where that cannot be told apart, the measure is not usable.\"","source":"index.html:930"},
{"skill":"clr-audit","key":"L:E9>E10","severity":"consider","rule":"Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not.","finding":"ad names tool noise as a second cause without saying it is drawn as C6>E10.","proposed":"ad: \"Tool noise is a second cause, drawn as C6>E10: linters and AI reviewers post many low-value comments.\"","source":"index.html:954"},
{"skill":"clr-audit","key":"L:C3>E11","severity":"fix","rule":"Record it: the category, the objection in one sentence, the measurement that would close it.","finding":"OPEN.me: \"If the rate per line is equal, the rise is volume and this arrow should carry the whole weight.\" An equal rate means volume (E1>E11) carries the rise and C3>E11 does not hold; the sentence names the wrong arrow.","proposed":"me ending: \"If the rate per line is equal, the rise is volume: E1>E11 carries it and this link drops.\"","source":"index.html:2348"},
{"skill":"clr-audit","key":"L:E1>E11","severity":"fix","rule":"Record it: the category, the objection in one sentence, the measurement that would close it.","finding":"OPEN.me ends \"If the rate per line is flat, volume is the whole story and this link drops.\" A flat rate confirms this link (volume) and drops E9>E11 and C3>E11. cl says the link claims the count rises at a flat rate, but E11 says defects reach main \"at a higher rate\" without saying per week or per line. ca says \"the tests and the reviewers are the same as last year\", which contradicts E9 in the same tree.","proposed":"me ending: \"If the rate per line is flat, volume is the whole story and this link carries it; if the rate rose, E9 and C3 carry the rest.\" cl: \"In E11, rate means defects reaching main per week. This link claims that count rises while defects per 100,000 merged lines stay flat.\" ca: \"This link covers the part of the rise volume explains at an unchanged rate per line; E9 and C3 cover any rise in the rate.\"","source":"index.html:992, index.html:2350"},
{"skill":"clr-audit","key":"L:U1>E13","severity":"fix","rule":"BRIEF standing position: multitasking (E24) is an effect of policies, not a UDE.","finding":"su: \"It does not require a policy; it is what a person does when a task cannot progress.\" This contradicts the owner's position, the handbook notes, and the drawn links R1>E13 and R10>E13. cl and pe still count \"open branches per engineer\", which E13 no longer says (E13 is now \"new work starts on another branch or agent thread\").","proposed":"su: \"Contributing. Whether waiting time goes to a new branch depends on policy: R1 rewards started work and R10 leaves the number of open items to each engineer.\" cl: \"New work: a branch or agent task the author starts while their PR waits for its first review decision, from code-host events.\" pe: \"The share of PRs whose author starts another branch while it waits rises with time to first review decision, per team, per week.\"","source":"index.html:1021; research/notes-toc-handbook/README.md:25"},
{"skill":"clr-audit","key":"L:R1>E13","severity":"consider","rule":"Insufficiency: what else must be present for the effect. This is where joint causes are discovered, and the handbook ties it to the conceptual \"and\".","finding":"su says R1 is \"not sufficient: without a wait (U1) there is nothing to fill\", and U1>E13 says U1 is sufficient alone; E13 is \"contrib\". The owner's position (multitasking is an effect of policy) matches a joint reading: a wait AND a policy that rewards filling it. ca reasons per person (\"the reward is per completed item\") while the review 2 check-back says output is credited per team.","proposed":"Either set E13 join to \"joint\" (U1 with R1 or R10) and align both su fields, or change this su to \"Contributing: raises how much waiting time goes to new work.\" ca: \"Team output counts merged items; waiting adds none, so starting another item is the move the measure rewards.\"","source":"index.html:1033; reviews/2026-12-06-evgeny-partial.md:19"},
{"skill":"clr-audit","key":"L:E13>E14","severity":"fix","rule":"Clarity: the sentence a second reader would measure the same way.","finding":"E14 was reworded to \"An open branch stays open for longer before it merges\", but because (\"more branches on the same files means more overlap\"), cl (\"Conflict means ...\"), ca, su and pe (conflict rate) still argue about conflicts.","proposed":"because: \"the author's attention is on the new work, so each change request on the waiting PR is answered at the author's next gap.\" cl: \"Stays open longer: time from PR opened to merge, p50 and p85, from code-host events.\" pe: \"PRs whose author started another branch while they waited take longer from the last change request to the next push than PRs whose author did not.\"","source":"index.html:1045, index.html:556"},
{"skill":"clr-audit","key":"L:U1>E14","severity":"fix","rule":"Clarity: the sentence a second reader would measure the same way.","finding":"cl still defines \"Conflict\", which E14 no longer contains; su (\"will conflict if it touches active files\") argues the same.","proposed":"cl: \"Lifetime: first commit to merge, p50 and p85, from code-host events.\" su: \"Sufficient: a branch cannot merge before its review decision, so its lifetime is at least that wait.\"","source":"index.html:1057"},
{"skill":"clr-audit","key":"L:E14>U7","severity":"fix","rule":"Insufficiency: what else must be present for the effect. This is where joint causes are discovered, and the handbook ties it to the conceptual \"and\".","finding":"With E14 now branch age only, a longer-lived branch causes rework only if main changes the same files meanwhile. su says \"Sufficient\" and the overlap condition is not named. U7 now names both of its causes inside its own text (\"through fix-up pull requests ... and through conflict resolutions\"), which makes E12>U7 and E14>U7 partly definitional.","proposed":"su: \"Not sufficient: a longer-lived branch causes rework only when main changes the same files meanwhile. Measure the share of PRs with a conflict-resolution commit or a force-push after review.\" N:U7: drop the \"through ...\" clause: \"Rework is rising: the share of merged lines rewritten within 21 days grows.\"","source":"index.html:1197, index.html:650"},
{"skill":"clr-audit","key":"L:E14>U9","severity":"fix","rule":"Clarity: the sentence a second reader would measure the same way.","finding":"because, cl and pe argue through conflict resolution, which E14 no longer states.","proposed":"because: \"every extra day a branch stays open is a day added to commit-to-production time.\" pe: \"Lead time per PR rises with time from PR opened to merge, while time from merge to production stays flat.\"","source":"index.html:1221"},
{"skill":"clr-audit","key":"L:E12>U7","severity":"fix","rule":"Tautology: two different measurements from two different systems.","finding":"ca: \"That is the definition of churn.\" rv: \"Same fact, stated from the other end.\" cl adds \"plus fix PR counts\" to a ratio, while U7 is now a share of lines. The link is partly one fact twice.","proposed":"cl: \"Rework: share of merged lines rewritten within 21 days, from git history. Fix PRs: PRs labelled fix or hotfix, from code-host labels.\" ta: \"Two queries from two sources: line churn from git history, fix PRs from labels. A fix PR raises churn only by the lines it rewrites.\" Apply the U7 rewording above.","source":"index.html:1185"},
{"skill":"clr-audit","key":"L:E7>U8","severity":"fix","rule":"BRIEF standing position: no diagnostic may score individual people. Measurements count PRs or requests, from code-host data, reported without names.","finding":"OPEN.me \"Log senior hours from the calendar\" and U8>E17 (OPEN.me, en, cl: \"read from calendars\") measure named people's calendars. U8 itself was reworded to \"calendar hours in the review tool\"; that is an entity matter for the entity audit, but the link measurements can use code-host data. ad names incident repair via E12 and U8 says \"repairing\", but no E12>U8 link exists.","proposed":"E7>U8 me: \"Share of review events (reviews submitted and review comments) given by the top three approvers per area, this year against last, from code-host data, reported per area without names.\" ad: add \"not drawn\" after the E12 sentence, or add E12>U8.","source":"index.html:1070, index.html:2340"},
{"skill":"clr-audit","key":"L:U8>E17","severity":"fix","rule":"BRIEF standing position: no diagnostic may score individual people. Measurements count PRs or requests, from code-host data, reported without names.","finding":"OPEN.me, en and cl use calendar hours of the top three approvers. pe (top-three share of approvals rises) is also produced by R3 and C5 without this loop, so it does not test the link.","proposed":"me: \"Time from a new engineer's first merged PR in an area to their first approval given there, by joining cohort, from code-host data. If it did not lengthen while the top approvers' share of review events rose, drop this link.\" en and cl: replace calendar data with the same query.","source":"index.html:1393, index.html:2326"},
{"skill":"clr-audit","key":"L:R3>U8","severity":"fix","rule":"Clarity: the sentence a second reader would measure the same way.","finding":"ifText adds \"with a small set of approvers\", which is C5, not R3. cl repeats C5's concentration threshold.","proposed":"ifText: \"If every change passes the same human approval, then the people who can approve spend a growing share of the week reviewing.\" cl: \"Approvers: people whose approval satisfies the branch rule, from code-host data.\"","source":"index.html:1084"},
{"skill":"clr-audit","key":"L:C5>U8","severity":"fix","rule":"BRIEF standing position: the tree is a diagnosis: no solutions inside it.","finding":"rv ends \"That is why a review rotation is one possible injection, but this tab does not choose one\", which puts a solution in the tree. su does not carry the open objection (with agents reading, review spreads across the team).","proposed":"Delete the rotation sentence. su, add: \"Open: where agents do the reading, load may spread beyond the pool (reviewer, 3 December 2026).\"","source":"index.html:1096"},
{"skill":"clr-audit","key":"L:U1>U4","severity":"fix","rule":"BRIEF standing position: the tree is a diagnosis: no solutions inside it.","finding":"su: \"A published turnaround would remove most reminders without changing the queue.\" That is a solution inside the tree.","proposed":"su: \"Sufficient: each day a PR waits adds a reminder.\"","source":"index.html:1133"},
{"skill":"clr-audit","key":"L:C9>U4","severity":"fix","rule":"Insufficiency: what else must be present for the effect. This is where joint causes are discovered, and the handbook ties it to the conceptual \"and\".","finding":"su says C9 \"needs a tool that cannot do the same (C8)\", a joint reading, while U4 is \"contrib\" since review 1 R19 changed it to a sum. ad names a chat-first team habit as an undrawn cause; it is C15, drawn as C15>U4. C8>U4 ad has the same omission.","proposed":"C9>U4 su: \"Contributing: a request answered in a channel is acted on sooner than one in the tool; C8, C15 and U1 add to the move independently.\" C9>U4 and C8>U4 ad: \"Engineers read chat between tasks and rarely open the tool's list: drawn as C15>U4.\"","source":"index.html:1109, index.html:1121"},
{"skill":"clr-audit","key":"L:E1>U3","severity":"fix","rule":"Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not.","finding":"su, rv and ta refer to \"the R1 arrow\" and \"both arrows into U3\", but E1>U3 is the only link into U3.","proposed":"Owner to choose: add R1>U3 (\"If the team is judged by PRs merged, work is split into more, smaller PRs\"), or rewrite rv \"Reverse: more PRs made output look bigger. That is a counting effect, not drawn.\" and ta \"E1 is volume, U3 is count; they diverge when work is split into more PRs.\"","source":"index.html:1146, index.html:638"},
{"skill":"clr-audit","key":"L:U2>U6","severity":"consider","rule":"Clarity: the sentence a second reader would measure the same way.","finding":"cl measures U6 as \"no substantive comment\". U6 is \"approved without a human having read the changed lines\"; an agent comment posted under a human name (C13) is substantive and unread, so the proxy misses the case the owner raised (review 1 R7). ad on U2>U6 and E9>U6 names the norm and trust but not C13 or E19, both drawn into U6.","proposed":"cl, add: \"An approval counts as unread when it has no comment, or only comments produced by an agent.\" ad, add: \"C13 (agent review under the reviewer's name) and E19 (the team norm) are drawn into U6.\"","source":"index.html:1161; reviews/2026-12-03-evgeny-partial.md:201"},
{"skill":"clr-audit","key":"L:E9>U6","severity":"fix","rule":"Tautology: two different measurements from two different systems.","finding":"ta says \"U6 has two causes in the tree\"; five are drawn (U2, E9, C13, U13, E19). rv keeps the direction \"because size rose before approvals got quieter\", which is a reason about U2, not E9.","proposed":"ta: \"E9 is attention per line. U6 is a share of approvals. Distinct; U6 has five drawn causes.\" rv: \"Reverse: an approval habit that needs no read lowers depth on later PRs. Check whether a reviewer's comment density fell before or after their comment-free share rose.\"","source":"index.html:1173"},
{"skill":"clr-audit","key":"L:U1>U10","severity":"fix","rule":"Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not.","finding":"ad omits E23 (engineers write less of the code themselves), the cause the owner gave for U10 (review 1 R11: \"Engineers have lost the rewarding parts once they outsourced their work to the agents\"), drawn as E23>U10.","proposed":"ad, add: \"E23 is a second cause, drawn: the day becomes passing requirements to agents.\"","source":"index.html:1245; reviews/2026-12-03-evgeny-partial.md:205"},
{"skill":"clr-audit","key":"L:E11>U11","severity":"fix","rule":"Tautology: two different measurements from two different systems.","finding":"en uses CircleCI's 70.8% main-branch success rate, the same figure E9>E11 uses for E11 and U11>U12 uses for U11, so one number is the evidence for both cause and effect. rv says the reverse is \"drawn as the second-order path\"; no path from U11 back to review is drawn.","proposed":"en: \"Deployment records: rollbacks and hotfix deployments per 100 merged PRs, and incident tickets, against last year.\" Keep the CircleCI figure on E11 only. rv: \"Reverse: a high failure rate leads to more careful review. Not drawn.\"","source":"index.html:1271"},
{"skill":"clr-audit","key":"L:U9>U12","severity":"consider","rule":"Clarity: the sentence a second reader would measure the same way.","finding":"cl defines gain as \"lead time, deployment frequency, main-branch throughput\"; U12 and U11>U12 cl use lead time, change failure rate and main-branch throughput. rv cites a loop through R1, which is a root.","proposed":"cl: \"Gain in delivery: lead time, change failure rate or main-branch throughput, on the same definition and period as before the rollout.\" rv: \"Reverse: no visible gain makes leadership push harder (R1). Not drawn: R1 is a root, and the target usually predates the rollout result.\"","source":"index.html:1417"},
{"skill":"clr-audit","key":"L:U11>U12","severity":"fix","rule":"Clarity: the sentence a second reader would measure the same way.","finding":"rv: \"A spend with no visible gain can make managers ask for more features, which is C19 to U12.\" C19>U12 runs from requirements without a traced outcome to U12; it is not U12 causing feature requests.","proposed":"rv: \"Reverse: a budget line does not raise a defect rate. Rejected.\"","source":"index.html:1429"},
{"skill":"clr-audit","key":"L:E17>C5","severity":"fix","rule":"Tautology: two different measurements from two different systems.","finding":"E17 was reworded to \"The number of engineers who have built context to judge changes in an area falls\", and cl defines \"can judge\" by the same query as C5 (authored or approved in twelve months). ta still says \"E17 is the inflow. C5 is the stock\", but E17 is now the stock falling. Cause and effect are one count.","proposed":"N:E17: reword to the inflow, \"Fewer engineers per quarter make their first approved or authored change in an area.\" ta: \"E17 counts engineers whose first change in the area falls in the quarter (inflow); C5 counts all with a change in twelve months (stock).\"","source":"index.html:1381, index.html:525"},
{"skill":"clr-audit","key":"L:C2>E17","severity":"consider","rule":"Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not.","finding":"ca still argues through junior hiring, which E17 no longer contains. ad says junior hiring fell \"for reasons beyond AI\" but neither adds that cause nor says why it stays out.","proposed":"ca: drop the hiring clause. ad: \"Junior hiring fell for reasons beyond AI (Stanford 2025). Not drawn because hiring is decided outside the team; it shrinks the inflow regardless of agents.\"","source":"index.html:1369"},
{"skill":"clr-audit","key":"L:C2>E16","severity":"fix","rule":"BRIEF standing position: no diagnostic may score individual people. Measurements count PRs or requests, from code-host data, reported without names.","finding":"OPEN.me asks five authors to explain each changed file without the diff open, which tests named people's comprehension.","proposed":"me: \"Count agent-started PRs where the author pushed no commit of their own and posted no comment on the diff before requesting review, from code-host events. If most agent-started PRs show author edits or comments first, the entity is absent on this team.\"","source":"index.html:2324"},
{"skill":"clr-audit","key":"L:R4>E15","severity":"question","rule":"Clarity: the sentence a second reader would measure the same way.","finding":"ifText rewrites R4 as \"the cost of reviewing is paid by the reviewer\"; R4 says \"the cost of a larger change set\". The link uses R4 for missing intent, which R4's text does not cover.","proposed":"Owner to choose: widen R4 to \"The cost of what an author leaves out of a change (size control, stated intent) is paid by the reviewer\", or change this ifText to name a separate cause.","source":"index.html:1332"},
{"skill":"clr-audit","key":"L:E13>E18","severity":"fix","rule":"if both directions run, the link is a loop and is drawn as one.","finding":"rv calls the direct reverse (\"authors who check less start more threads\") \"the loop\". The loop this flag closes is E13>E18>E15>E8>E7>E2>E3>U1>E13; the direct reverse is not drawn. ad omits E24>E18, drawn.","proposed":"rv: \"The flag closes the loop E13>E18>E15>E8>E7>E2>E3>U1>E13: less checking gives thinner descriptions, longer reviews, a longer queue and more waiting, which starts more new work. The direct reverse is not drawn.\" ad, add: \"E24 (several items open at once) is drawn into E18.\"","source":"index.html:1442"}]
```
