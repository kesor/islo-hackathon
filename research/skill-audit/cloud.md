# Skill audit: evaporating-cloud

Skill: `.agents/skills/evaporating-cloud/SKILL.md`. Inputs: `CLOUD` in `/tmp/crt-dump.json` (regenerated after commit 179c3), the Core conflict tab (`renderCloud`, `index.html` lines 3871–3975), the cloud card on the Review tab (`index.html` 4755–4760), `research/notes-toc-handbook/part2-thinking-processes.md` (1.5, 1.6, defect 13, proposal 5.3) and `part3-daily-mgmt-personal.md` (section 7, the reviewer's dilemma). Handbook line numbers refer to `research/text/cox-schleier-2010-toc-handbook.txt`. Line numbers in `index.html` are as of commit 179c3.

## Re-check after commits ee961..179c3

The 21 commits did not change `CLOUD` or any of the cloud tab text I cited; only line numbers moved (+40). They added one note on the tab (`index.html:3915–3922`). That note says the cloud fails Scheinkopf's test, offers defect 13's corrected D/D′ pair, leaves the rewrite to the owner, and says a three-cloud check "would derive the same pair". The disclosure answers part of my first finding, but the cloud itself is unchanged, so the finding stays, at the same severity. The note's last two claims are contradicted by this audit and are a new finding. Tree changes I re-checked: C11, C22, E22, U8, U11 and U14 were reworded. None of the links my findings use changed: E22 > U1, C22 > U1, C11 > U1 and C9 > U4 exist, and R1 > U5 is still absent. Reachability is the same: U1 reaches U11 and U14, while U8, U14 and U11 reach no UDE other than U12. No finding was dropped.

## Summary

I checked 25 items: the 5 boxes, the 5 arrows and their assumption text, Scheinkopf's 4 blank-filling and exclusion sentences, whether D and D′ are tree entities, whether the cloud covers the tree's root causes, and 8 areas of the tab text. Findings: 10 fix, 3 consider, 1 question. The three that matter most:

1. `CLOUD` still fails "If D exists, then C cannot". Coding in the gaps (D) does not stop "nothing lands unjudged" (C); it delays it. D and D′ hold together today. The tab now says so but keeps the cloud. The corrected pair the tab proposes (defect 13) fails the same test: its C ("Nothing merges to X unjudged") stays true while the judges code all day.
2. The three-cloud check does not give the pair the tab predicts. The UDE clouds for U1, U11 and U14 give one generic cloud, and so do the clouds for a second set, U8, U11 and U14. In all of them the conflict is over the same person's hour: their own planned work first, or someone else's change first. It applies to every engineer, not only to an area's judges. This is the scheduling branch (R2, E22, C22, C8, R9) that the owner ranks above review capacity. Capacity (C5) becomes an assumption under one arrow.
3. The current D′ ("Every PR waits for one of the few people who can judge it") is an effect, not a practice. Need 1 joins two needs, and D works against one of them. The A–B assumption is not something the system believes; R1 says leadership measures output.

The replacement cloud is under "Replacement CLOUD" below.

## Findings by item

### CLOUD (the five boxes and the conflict test)

**CLOUD, test D vs C, fix.** Rule: "If D exists, then C cannot. If D′ exists, then B cannot. A cloud whose D and D′ hold at the same time today fails the first half and is not a conflict yet." D "Engineers keep coding; review happens in the gaps between tasks" and C "nothing lands unjudged" hold together. R3 blocks every merge until approval, so nothing lands unjudged whatever the engineers do with their day. D and D′ also hold together today, since R2 and R3 are both roots of the tree. Since 179c3 the tab says so in a warning note (`index.html:3915`), but `CLOUD` (`index.html:3871–3877`) is unchanged and is still shown as the core conflict on the tab and the Review tab. Action: replace the cloud (text below). If the owner keeps the current cloud, that is a choice to show a cloud that fails its own test.

**PAGE:cloud warning note, fix.** Same rule, and step 3 of the three-cloud method (handbook 27506). The note added in 179c3 (`index.html:3919–3922`) offers defect 13's pair, D "the people who can judge area X spend their day producing changes" and D′ "... reviewing every change to X before merge". With defect 13's C, "Nothing merges to X unjudged" (`part2-thinking-processes.md:143`), "If D then not C" fails again: the gate keeps C true and changes to X only wait. The note also says "The three-cloud check ... would derive the same pair from three unrelated symptoms." The check below derives a different pair: own work first against review first, for every engineer, with a C that has a time limit. Proposed replacement for the last two sentences of the note: "A three-cloud check from U8, U11 and U14 gives a different pair: D 'engineers work on their own changes first; reviews get the time left over', D′ 'engineers who can judge a change review it as soon as it arrives', with C 'each finished change gets a review decision from someone who can judge it, without waiting days'. Without the time limit in C, no D can exclude it, because the gate already stops unjudged merges. Rewriting the cloud changes what the diagnosis claims, so it is left to the owner." If the owner adopts the replacement CLOUD, delete the note.

**CLOUD.need1, fix.** Rule: "State B and C as requirements, not actions" and "A want presented as a need." "Keep change flowing: no engineer and no change waits" joins two needs that pull in opposite directions. "No engineer waits" is per-person busyness. "No change waits" is flow. D (review in the gaps) serves the first and works against the second: E22 > U1 is the tree's own link from gap-reviewing to waits. "B won't happen without D" is false for the "no change waits" half. Proposed: `need1: 'Each engineer gets their own planned work done'` (`index.html:3873`).

**CLOUD.want2, fix.** Rule: "State D and D′ as the current implementation. They should be observable practices, not attitudes." "Every PR waits for one of the few people who can judge it" describes an effect (waiting: E2, E3, U1) and contains a constraint (C5, "few people"). Mabin and Davies (handbook 22759) give the target as policies: "Policy constraints identified in the CRT can often be viewed as a conflict or dilemma between two opposing actions". Proposed: `want2: 'Engineers who can judge a change review it as soon as it arrives, before their own work'` (`index.html:3876`). C5 moves to the C–D′ assumption.

**CLOUD.objective, fix.** Rule: "State A and get agreement." The Story tab asks the reader to agree to "Ship more value per week without shipping more breakage" (`index.html:3986`), but `CLOUD.objective` is "Ship more value per week" (`index.html:3872`). Without the breakage clause, nothing in A gives a reason for the A–C arrow (keep the gate). Proposed: `objective: 'Ship more value per week without shipping more breakage'`.

### Arrows and their assumptions (table on the Core conflict tab, `index.html` 3906–3910)

**CLOUD arrow A–B, fix.** Rule: "An assumption nobody holds. Ask which assumption the system actually believes." Current (`index.html:3906`): "Effort that has not landed is worth nothing to the customer. A change waiting in review is value not delivered." The tree says the system believes the opposite. R1: leadership "judges that by adoption and the team's output (tickets closed, PRs merged), not by lead time". R9: reviews "appear in no work tracker". Proposed claim: "The team ships more when each engineer finishes more of their own work." Proposed assumption: "It is believed that team output is the sum of each engineer's tickets and PRs: that is what is planned and measured (R1), and reviews appear in no tracker (R9)."

**CLOUD arrow B–D, fix.** Rule: "The assumption is why the arrow holds." Current (`index.html:3908`): "Review is cheap enough to be a gap activity, and the people who produce are the only ones who can judge." The second clause explains why D and D′ collide (the same people), not why B needs D. Proposed: "No one's plan has review time in it (R9), so every hour of review comes out of planned work; and returning to an interrupted task or agent session costs setup time (Cox and Schleier, handbook 38298)."

**CLOUD arrow C–D′, fix.** Rule: "Write the assumption under each of the four necessity arrows." The current text (`index.html:3909`, "Every change needs the same depth of judgement ... nothing else on the PR records what it was meant to do") supports a C of "nothing lands unjudged". For the replacement C, proposed: "A change cannot merge without approval from a qualified person (R3, required by R6 and set up by R7 and C14); only a few people can judge each area (C5); and a request not picked up when it arrives waits for that person's next gap (E22), which can be a day away when they work in another time zone (C22)."

**CLOUD conflict arrow D–D′, consider.** Rule: "Both wants are not really exclusive. Look for overlap. If they can coexist in some regime, the conflict is narrower than drawn." The current text (`index.html:3910`), "The same hours cannot be spent producing changes and judging them", is correct and matches the replacement. Proposed: "Authors and reviewers are the same people (C7) with fixed hours, so 'own work first' and 'review first' cannot both be the rule for the same hour." The two wants can coexist in an area with many qualified reviewers and few requests, where reviewing first costs little planned work. The conflict is sharpest where C5 holds. Say so on the tab.

### Mapping onto the tree

**PAGE:cloud "On the tree" paragraph, fix.** Rule: "D and D′ must be entities in the tree, or the policies that implement them." The paragraph (`index.html:3901`) maps want 1 to R1 + R2. R1 is a measure, not a practice; it belongs under the A–B arrow. It maps want 2 to R3 + C5. C5 is a constraint, not a practice. For the replacement, D is R2 (review is scheduled after project work), with E22 as its effect and R10 and E24 as how it shows on a given day. D′ is the practice the team falls back to under chat pressure: C9 > U4 (a review asked for in a public channel gets done). Proposed text: "On the tree, want 1 is R2, review scheduled after project work, and its effect E22: each hand-off waits for a gap in the other person's own work. Want 2 is what happens when an author asks in chat: C9 and U4. The arrows rest on R1 and R9 (what is planned and measured), R3 with R6 and R7 (the gate), C5 and C14 (who can judge), and C7 (the same people write and review)."

**PAGE:cloud leg cards, fix.** Same rule. The gate-leg card lists R2 ("review is unfunded") under the gate leg (`index.html:3929`), while the paragraph above puts R2 under want 1. The flow-leg card says R1 drives U5 (`index.html:3927`), but the tree has no R1 > U5 link; U5's causes are U1, C1, C17 and U13. Action: rename the legs "own work first" and "review first". List R2, E22, R10 and E24 under the first, and C9, U4, R3, C5 and C14 under the second. If the current cloud stays, delete "R1 ... driving U5".

**PAGE:cloud symptom table, fix.** Same rule. U1 is assigned to the gate leg through E2 > E3 > U1 only (`index.html:3938`). In the tree, U1's causes are E3, C11, E22 and C22, and E22 is the D side of the cloud. Action: U1 row, leg "both", path "E22 > U1 (own work first) and E2 > E3 > U1 (few judges)".

**CLOUD root coverage, consider.** Rule: "The tree is where the conflict came from." Of the six root-typed entities (R1, R2, R3, R4, R8, R10), the current cloud uses R1, R2 and R3. The replacement uses R1, R2, R3 and R10 (D side). R4 (a larger change set costs the reviewer, not the author) fits the B–D arrow as a second reason authors put their own work first, and can be named there. R8 (build vs buy) feeds only E20 > E1, the supply side, and belongs in no review cloud. That agrees with the handbook notes' proposal 4, which moves supply-side conditions out of the convergence count.

### Tab text around the cloud

**PAGE:cloud strong-form note, fix.** Rule: "Test each assumption for strength." The note (`index.html:3913`) ends "All three are listed under what is not established." None of the six cards under "What is not established" (`index.html:3964–3969`) covers review as a gap activity, one depth of judgement for every change, or whether the gate is worth its wait. Proposed note for the replacement cloud: "Two assumptions fail the strong form in some teams. That every hour of review comes out of planned work is false where the plan has review time in it. That only a few people can judge each area is false in areas with many qualified reviewers, and there the conflict does not arise. Both are measurable: the first from the sprint plan, the second from the approvers on each area's merged PRs, without names." If the current cloud stays, delete the last sentence of the current note or add the three cards.

**PAGE:review cloud card, consider.** Rule: "Presenting it: Start from A. Then the two needs, then the two wants, then the conflict." The Review tab card shows both wants under the same label "so the team does" (`index.html:4759`), so the reader cannot tell which want serves which need. The next line (`index.html:4760`) tells the reviewer "The two things the team does contradict each other", while the Core conflict tab now says they do not. Action: label the wants "so the team does (for need 1)" and "(for need 2)". If the current cloud stays, change line 4760 to "The Core conflict tab says why this pair does not yet pass the handbook's test."

**PAGE:cloud "Whether both needs are genuinely held", question.** Rule: "If the reader rejects the objective, stop." With the replacement B ("each engineer gets their own planned work done"), the owner needs to say whether engineers and managers at maturity level 0 to 1 hold B as a need, or whether some teams already plan review time. If they plan it, the B–D assumption fails and the cloud does not apply to them.

## Three-cloud check

Scheinkopf's step 3 (handbook 27506) says to "select UDEs that do not seem to be connected to each other via cause and effect." U1, U11 and U14 fail that guideline in this tree. U1 > U14 is a direct link, and U1 reaches U11 even with loop-closure links removed. I built the three clouds asked for, then swapped U1 for U8. U8, U11 and U14 do not reach each other with loop closures removed: U8 and U14 are sinks, and U11 reaches only U12. Each UDE cloud follows the Cox et al. template. D is the action that produces or puts up with the UDE. D′ is the action that would avoid it.

**U1 cloud (first review takes days).** This is the reviewer's dilemma in `part3-daily-mgmt-personal.md` section 7.
- A: Working changes reach production quickly.
- B: My own planned work gets done on time and with full attention.
- D: Finish my current task or agent session, then review (R2, E22).
- C: Teammates' finished changes get merged without waiting.
- D′: Stop and review the waiting PR now.
- If D then not C holds: the PR waits for my next gap. If D′ then not B holds: my task slips and I pay the setup time again. D and D′ cannot both be the rule for the same hour.

**U11 cloud (change failure rate up).**
- A: Ship more value per week without more breakage.
- B: The reviewer's own work and the author's change both keep moving.
- D: Approve after a skim, trusting CI and the agent reviewer (E9, C13, U6).
- C: Defects are caught before merge.
- D′: Read every changed line and rebuild the intent before approving (E7, E8).
- If D then not C holds (E9 > E11 > U11). If D′ then not B holds: a full read of a large PR takes hours of the reviewer's day (E7). Both wants claim the same reviewer hour, so they exclude each other.

**U14 cloud (delays blamed on people).**
- A: Changes reach production on time.
- B: Someone answers for each delayed change.
- D: Find who is holding the PR and push that person: chat pings, naming them at stand-up or in the retro (U4, U14).
- C: Each engineer keeps control of their own day, so their planned work gets done.
- D′: Leave review pickup to each reviewer's judgement: requests go to a team, with no named reviewer and no turnaround (R2, C11).
- If D then not C holds: pushing a named person interrupts their planned work. If D′ then not B holds: nobody answers for the wait. This is the weakest of the four clouds. Today D and D′ alternate in time: first nobody owns the request, then someone is blamed after the fact. Scheinkopf lists this gap between authority and responsibility as "the main cause for 'firefighting' in organizations" (handbook 26880).

**U8 cloud (seniors spend a growing share of the week reviewing).** Used in place of U1.
- A: Ship more value per week without more breakage.
- B: Changes in hard areas are judged by someone who knows the area.
- D: Route every change in the area to its senior code owners (R3, R7, C14).
- C: Seniors do the design and teaching only they can do (E17).
- D′: Seniors spend most of the week on their own design and production work.
- If D then not C holds (E7 > U8 > E17). If D′ then not B holds. Both wants claim the same senior hours, so they exclude each other.

**Generic cloud.** Themes across the four clouds (Scheinkopf's step 4, 27512):

| Box | U1 | U11 | U14 | U8 | Theme |
|---|---|---|---|---|---|
| A | changes to production quickly | value without breakage | on time | value without breakage | ship more value per week without more breakage |
| own-work need | B: my planned work | B: reviewer's own work moves | C: control of own day | C: seniors' own work | each engineer's own planned work gets done |
| own-work action | D: finish my task first | D: skim | D′: pickup left to judgement | D′: own work first | own work first; review gets the time left |
| change need | C: teammates' changes merge | C: defects caught | B: someone answers for the wait | B: judged by someone who knows | each finished change gets a qualified review without waiting |
| change action | D′: review now | D′: read every line | D: push a named person | D: route all to seniors | the people who can judge review on arrival, at the depth needed |

The set with U1 and the set with U8 give the same generic cloud, so the result does not depend on including U1. It matches the current `CLOUD` on D ("review happens in the gaps") and on the conflict assumption ("the same hours"). It differs on B, C and D′. The current cloud's flow need and gate need become one need, "a qualified review without waiting". The competing need is each person's planned work, which the current cloud does not contain. The summary cloud therefore fails the cross-check that proposal 5.3 asked for (`part2-thinking-processes.md:204`). The generic cloud also differs from defect 13's pair, which the tab's warning note (`index.html:3919–3922`) says a three-cloud check would reproduce. Defect 13 limits D and D′ to the judges of one area. Three of the four UDE clouds (U1, U11, U14) apply to every engineer.

The generic cloud agrees with the owner's standing positions. The conflict is over scheduling, and review capacity (C5) is one assumption under C–D′. Multitasking (E24) is an effect of D, not a box. No person is scored: both wants are rules about whose work comes first.

## Replacement CLOUD

```js
const CLOUD = {
  objective:'Ship more value per week without shipping more breakage',
  need1:'Each engineer gets their own planned work done',
  need2:'Each finished change gets a review decision from someone who can judge it, without waiting days',
  want1:'Engineers work on their own changes and agent sessions first; reviews get the time left over',
  want2:'Engineers who can judge a change review it as soon as it arrives, before their own work'
};
```

Arrow table rows (claim / assumption):

- Ship value > own planned work: "The team ships more when each engineer finishes more of their own work." / "It is believed that team output is the sum of each engineer's tickets and PRs: that is what is planned and measured (R1), and reviews appear in no tracker (R9)."
- Ship value > review without waiting: "A finished change delivers nothing until it merges, and the gate is what keeps breakage out." / "Every change must pass a qualified human approval before merge (R3, required by R6), and a change that waits days at the gate is value not delivered and a branch that drifts (E14)."
- Own planned work > own work first: "Engineers do their own work first and review in what is left." / "No one's plan has review time in it (R9), so every hour of review comes out of planned work; returning to an interrupted task or agent session costs setup time (handbook 38298)."
- Review without waiting > review on arrival: "The people who can judge a change review it when it arrives." / "A change cannot merge without approval from a qualified person (R3, R7, C14); only a few people can judge each area (C5); a request not picked up on arrival waits for that person's next gap (E22), which can be a day away when they work in another time zone (C22)."
- The conflict: "Own work first and review first cannot both be the rule." / "Authors and reviewers are the same people (C7) with fixed hours, so the same hour cannot go to both."

Scheinkopf's checks on the replacement:

- "Each engineer's planned work won't get done without own work first" holds while R9 holds.
- "A qualified review without waiting days won't happen without review on arrival" holds while C5 and E22 hold.
- "If D then not C": own work first leaves reviews for the next gap, so changes wait (E22 > U1).
- "If D′ then not B": review first takes hours from the planned work that R1 measures.
- D is R2 with E22. D′ is C9 > U4.

## JSON

```json
[
{"skill":"evaporating-cloud","key":"CLOUD","severity":"fix","rule":"If D exists, then C cannot. If D' exists, then B cannot. A cloud whose D and D' hold at the same time today fails the first half and is not a conflict yet.","finding":"Coding in the gaps (D) does not prevent 'nothing lands unjudged' (C): R3 blocks merge, so C holds and changes only wait. D (R2) and D' (R3) hold together today. Since 179c3 the tab discloses this in a note, but CLOUD is unchanged and still shown as the core conflict.","proposed":"Replace CLOUD with the replacement in research/skill-audit/cloud.md (section 'Replacement CLOUD').","source":"index.html:3871-3877; index.html:3915; research/notes-toc-handbook/part2-thinking-processes.md:143"},
{"skill":"evaporating-cloud","key":"PAGE:cloud","severity":"fix","rule":"If D exists, then C cannot. / Select three UDEs ... that do not seem to be connected to each other via cause and effect (handbook 27506).","finding":"The warning note added in 179c3 offers defect 13's pair, which fails the same test with C 'Nothing merges to X unjudged', and claims a three-cloud check would derive that pair. The three-cloud check from U8, U11, U14 (and from U1, U11, U14) derives a different pair: own work first vs review first, for every engineer, with a time limit in C.","proposed":"Replace the note's last two sentences with: 'A three-cloud check from U8, U11 and U14 gives a different pair: D \"engineers work on their own changes first; reviews get the time left over\", D′ \"engineers who can judge a change review it as soon as it arrives\", with C \"each finished change gets a review decision from someone who can judge it, without waiting days\". Without the time limit in C, no D can exclude it, because the gate already stops unjudged merges. Rewriting the cloud changes what the diagnosis claims, so it is left to the owner.' Delete the note if the replacement CLOUD is adopted.","source":"index.html:3919-3922"},
{"skill":"evaporating-cloud","key":"CLOUD","severity":"fix","rule":"Read the whole cloud aloud ... From the three Clouds, create the Generic Cloud (three-cloud cross-check, proposal 5.3)","finding":"UDE clouds for U1, U11, U14 and for U8, U11, U14 give one generic cloud: own planned work first vs review first for the same hours. The current CLOUD's B, C and D' do not match it; only D and the conflict assumption match.","proposed":"objective 'Ship more value per week without shipping more breakage'; need1 'Each engineer gets their own planned work done'; need2 'Each finished change gets a review decision from someone who can judge it, without waiting days'; want1 'Engineers work on their own changes and agent sessions first; reviews get the time left over'; want2 'Engineers who can judge a change review it as soon as it arrives, before their own work'","source":"research/notes-toc-handbook/part2-thinking-processes.md:204"},
{"skill":"evaporating-cloud","key":"CLOUD","severity":"fix","rule":"State B and C as requirements, not actions. / A want presented as a need.","finding":"need1 'no engineer and no change waits' joins per-person busyness and flow; D (review in the gaps) works against the 'no change waits' half (E22>U1).","proposed":"need1: 'Each engineer gets their own planned work done'","source":"index.html:3873"},
{"skill":"evaporating-cloud","key":"CLOUD","severity":"fix","rule":"State D and D' as the current implementation. They should be observable practices, not attitudes.","finding":"want2 'Every PR waits for one of the few people who can judge it' is an effect (waiting) plus a constraint (C5), not a practice.","proposed":"want2: 'Engineers who can judge a change review it as soon as it arrives, before their own work'; move C5 into the C-D' assumption.","source":"index.html:3876"},
{"skill":"evaporating-cloud","key":"CLOUD","severity":"fix","rule":"State A and get agreement.","finding":"CLOUD.objective omits 'without shipping more breakage', which the Story tab asks the reader to agree to; without it nothing in A gives a reason for the A-C arrow.","proposed":"objective: 'Ship more value per week without shipping more breakage'","source":"index.html:3872; index.html:3986"},
{"skill":"evaporating-cloud","key":"CLOUD","severity":"fix","rule":"An assumption nobody holds. Ask which assumption the system actually believes.","finding":"A-B assumption 'Effort that has not landed is worth nothing' is the analyst's view; R1 and R9 say the system measures each engineer's output.","proposed":"Assumption: 'It is believed that team output is the sum of each engineer's tickets and PRs: that is what is planned and measured (R1), and reviews appear in no tracker (R9).'","source":"index.html:3906"},
{"skill":"evaporating-cloud","key":"CLOUD","severity":"fix","rule":"The assumption is why the arrow holds.","finding":"B-D assumption includes 'the people who produce are the only ones who can judge', which explains the D-D' collision, not why B needs D.","proposed":"'No one's plan has review time in it (R9), so every hour of review comes out of planned work; returning to an interrupted task or agent session costs setup time (handbook 38298).'","source":"index.html:3908"},
{"skill":"evaporating-cloud","key":"CLOUD","severity":"consider","rule":"Both wants are not really exclusive. Look for overlap. If they can coexist in some regime, the conflict is narrower than drawn.","finding":"In areas with many qualified reviewers and few requests, reviewing first costs little planned work, so the conflict is sharpest where C5 holds.","proposed":"Conflict assumption: 'Authors and reviewers are the same people (C7) with fixed hours, so the same hour cannot go to both.' Add one sentence that the conflict narrows in areas with many qualified reviewers.","source":"index.html:3910"},
{"skill":"evaporating-cloud","key":"PAGE:cloud","severity":"fix","rule":"D and D' must be entities in the tree, or the policies that implement them.","finding":"'On the tree' maps want 1 to R1 (a measure) and want 2 to C5 (a constraint). Leg cards put R2 under the gate leg, contradicting the paragraph, and claim R1 drives U5 (no such link; U5's causes are U1, C1, C17, U13).","proposed":"'On the tree, want 1 is R2, review scheduled after project work, and its effect E22: each hand-off waits for a gap in the other person's own work. Want 2 is what happens when an author asks in chat: C9 and U4. The arrows rest on R1 and R9 (what is planned and measured), R3 with R6 and R7 (the gate), C5 and C14 (who can judge), and C7 (the same people write and review).' Rename legs 'own work first' / 'review first'; delete 'R1 ... driving U5'.","source":"index.html:3901; index.html:3927; index.html:3929"},
{"skill":"evaporating-cloud","key":"PAGE:cloud","severity":"fix","rule":"Map the cloud onto the causal map.","finding":"Symptom table gives U1 only the gate path E2>E3>U1; U1's causes in the tree are E3, C11, E22 and C22, and E22 is the D side.","proposed":"U1 row: leg 'both', path 'E22 > U1 (own work first) and E2 > E3 > U1 (few judges)'.","source":"index.html:3938"},
{"skill":"evaporating-cloud","key":"PAGE:cloud","severity":"fix","rule":"Test each assumption for strength.","finding":"Strong-form note says three weak assumptions 'are listed under what is not established'; none of the six cards covers them.","proposed":"'Two assumptions fail the strong form in some teams. That every hour of review comes out of planned work is false where the plan has review time in it. That only a few people can judge each area is false in areas with many qualified reviewers, and there the conflict does not arise. Both are measurable: the first from the sprint plan, the second from the approvers on each area's merged PRs, without names.' If the current cloud stays, delete the note's last sentence or add the three cards.","source":"index.html:3913; index.html:3964-3969"},
{"skill":"evaporating-cloud","key":"CLOUD","severity":"consider","rule":"The tree is where the conflict came from.","finding":"Root coverage: current cloud uses R1, R2, R3 of six roots; replacement adds R10. R4 fits the B-D arrow; R8 is supply side and belongs in no review cloud (agrees with handbook notes proposal 4).","proposed":"Name R4 in the B-D assumption as a second reason authors put their own work first; leave R8 out of the cloud.","source":""},
{"skill":"evaporating-cloud","key":"PAGE:review","severity":"consider","rule":"Start from A. Then the two needs, then the two wants, then the conflict.","finding":"Review tab labels both wants 'so the team does', so the reader cannot tell which want serves which need; line 4760 says the two contradict each other, while the Core conflict tab now says they do not.","proposed":"Labels 'so the team does (for need 1)' and 'so the team does (for need 2)'. If the current cloud stays, line 4760: 'The Core conflict tab says why this pair does not yet pass the handbook's test.'","source":"index.html:4759-4760"},
{"skill":"evaporating-cloud","key":"PAGE:cloud","severity":"question","rule":"If the reader rejects the objective, stop.","finding":"With the replacement B, the cloud applies only to teams whose plans have no review time. Do teams at maturity 0 to 1 hold 'own planned work first' as a need, or do some already plan review time?","proposed":"Owner to answer; if some teams plan review time, say on the tab that the cloud does not apply to them.","source":""}
]
```
