# Entity audit: entity-formulation and split-symptom-by-cause

Audit of 7 December 2026, run again against the tree at commit 179c3 (`/tmp/crt-dump.json`
regenerated after the 21 commits ee961..179c3; 66 entities, 123 links). Skills:
`.agents/skills/entity-formulation/SKILL.md` and
`.agents/skills/split-symptom-by-cause/SKILL.md`.

## Summary

All 66 entities were checked for text, type, join, falsifier and maturity tag. All 14 UDEs
and the 21 effects with two or more inbound links were checked for a split by cause.
38 entities have findings: 16 `fix`, 19 `consider`, 3 `question`. The first pass, before
179c3, had 40. The new wording fixed two of them outright: E14 (age and conflicts are now
apart) and C15 (the causal clause is gone). It also narrowed 10 others: U5, U6, U7, U11,
U13, E13, E17, E21, C23 and the handbook list at the end.

The three most important:

1. **N:U13 should split** into rounds per PR and the wait per round. Its 11 inbound links
   fall into two groups: links that send the PR back for another round, and links that
   lengthen each round. Its falsifier counts any rise in T2 (first review decision to
   approval) as "understanding". Under the owner's scheduling position, that is the
   wrong way round.
2. **N:U1 holds a level ("measured in days") and a trend ("rose against last year").**
   Rule 6 of the skill says to keep the trend. But U1 has no maturity tag, so it claims to
   hold at level 0. Level 0 has flat PR volume, so nothing there would make the wait rise.
   Keeping the level matches the owner's position that the wait predates AI. U13 and E3
   have the same problem.
3. **N:E11 has the same falsifier as N:U11** (change failure rate and incidents flat).
   E1 > E11 also raises the count of defects, while E11 names a rate.

## Findings by entity

### UDEs

**N:U13** `fix`. Split-symptom test: "For each inbound link, ask which part of the
measured interval or quantity it acts on. If the answers fall into two groups, split the
entity." T2 is the number of rounds times the time per round.
- E8, E16, E15, U5, C20 and E21 add rounds: each sends the PR back or produces another
  comment round.
- E22, C22, C23, E14 and E7 lengthen each round.

The falsifier says "T2 and rounds per PR are flat against last year while T1 (U1) rose.
Then the whole rise is queue, and the understanding branch does not reach the wait". A
rise in T2 with flat rounds would come from the scheduling branch, and this falsifier
cannot tell that case apart. The current text also states the trend twice ("is rising
... and it rose against last year").

Proposed:
- U13: "Change-request rounds per pull request rose against last year." Falsifier:
  "Change-request rounds per PR before first approval are flat at p50 and p85 against
  last year." Inbound: E8, E16, E15, U5, C20, E21.
- New U15: "The wait from a fix push or re-review request to the next review decision
  rose against last year." Falsifier: "The gap from re-review request to the next review
  decision is flat at p50 and p85 against last year." Inbound: E22, C22, C23, E14, E7.
- Outbound: U9 and U6 from both; U4 from U15; U5 from U13.
- Diagnostic: if U15 rose and U13 is flat, the rise is scheduling. If U13 rose, part of
  the rise is understanding the change. The open reservation on C23 > U13 already asks
  for this per-round split.
- This adds one UDE, from 14 to 15 (see `crt-data-check`). Handbook proposal 2 offsets it
  by retyping U2, U4 and U5.

**N:U1** `question`. Rule 6: "A threshold and a trend are two measurements of the same
state. Choose the one the reader needs. If both matter, keep the trend as the symptom
and the threshold inside its definition." U1 has both "measured in days" and "rose
against last year". U1 is untagged. By the comment above NODE_LEVEL in `index.html`,
that means it holds "at every level, including before AI". At level 0 ("PRs per engineer
and PR size are about where they were a year ago"), nothing makes the wait rise, so only
the level clause holds. The skill's default (keep the trend) goes against the owner's
position that waiting predates AI and that most companies are at level 0 or 1.
- Option A, keep the level and leave U1 untagged: "Time from a review request to the
  first review decision (an approval or a change request by someone other than the
  author) is over one working day at p50." Falsifier: "p50 and p85 are under one working
  day." Move the year-on-year comparison into the evidence. The one-day threshold is a
  proposal for the owner, not from a source.
- Option B, keep the trend: keep the text and tag U1 at level 1.

The same choice applies to U13 (and U15 if it is added) and to E3.

**N:U2** `consider`. Split-symptom test. U2's own evidence says "Agent output feeds the
tail; a rising middle points to batching (U5)". By that, C2, C16 and R4 act on the tail,
and U5 and C23 act on the median.
Proposed: U2: "The share of pull requests over 400 changed lines or 10 files rose against
last year." Inbound: C2, C16, R4. New E: "Median pull request size rose against last
year." Inbound: U5, C23. If the two stay one entity, add the tail-against-median reading
to the falsifier.

**N:U3** `fix`. So-what test: "Example: 'merged pull requests per engineer doubled' fails
... it is labelled as an indicator." U3 is the skill's own failing example. Commit 179c3
gave it a measure, but its type is still `ude`.
Proposed: retype U3 as an indicator and remove it from the UDE count. This confirms
handbook defect 1.

**N:U4** `consider`. Split-symptom test. Two parts of U4 have different causes:
- the first request posted in chat (C8, C9, C15: where people look, and what commits
  them);
- reminders on day 1, 2 and 3 (U1, U13, C14: waits).

The chat request fails the so-what test, because by C9 it works better than the tool.
Proposed: U4: "Authors post day-1, day-2 and day-3 reminders for open pull requests in
chat on most working days." Inbound: U1, U13 (or U15), C14, C8. Add an indicator:
"Review requests are posted in chat as well as in the review tool." Inbound: C8, C9,
C15. This partly confirms handbook defect 3.

**N:U5** `consider`. Split-symptom test. The new text drops the causal clause. Its causes
still add two kinds of commit that can be counted apart. C17 adds fixes for lint,
formatting or broken tests that the PR's checks force. U1 and U13 add functional fixes
that the author attaches to avoid another wait. The evidence line "Ask three authors why
they did it; the answer names the wait" assumes its answer.
Proposed: in the evidence, count "lint, format or test-only commits" (C17) apart from
"other unrelated commits" (U1, U13). Replace that sentence with "Ask three authors why
they did it."

**N:U6** `fix`. Rule 2, "Measurable by two readers". The text still says "without a human
having read the changed lines". That cannot be observed, because GitHub has no read
receipts (`metric-design`). The falsifier ("approvals with no comment flat, comments per
PR flat") cannot detect the part C13 causes. In that part, comments under a human's name
rise while reading falls.
Proposed: "A rising share of merged pull requests over 100 changed lines is approved with
no human review comment, or within ten minutes of the review request, per quarter against
the year before." On link C13 > U6, state that C13's survey is the only measure of the
agent-under-a-human-name part. The 100-line and ten-minute thresholds are proposals.

**N:U7** `consider`. Split-symptom test. The text names two routes: post-merge fix-ups
(E12) and conflict resolutions on open branches (E14). Its measure, "merged lines
rewritten within 21 days", counts only lines that have already merged. Conflict work on
an unmerged branch does not appear in it. After 179c3, E14 says only that a branch stays
open longer. No entity now holds the conflict state, so E14 > U7 has nothing to carry.
Proposed: "Rework is rising: the share of merged lines rewritten within 21 days grows."
Remove E14 > U7, or add a conflicts entity and count conflict commits in U7's evidence as
a separate measure.

**N:U8** `fix`. Owner's standing position: "no diagnostic may score individual people.
Measurements count PRs or requests, from code-host data, reported without names." The
new measure, "calendar hours in the review tool" for senior engineers, is still
per-person data about a named group. The falsifier also uses their design and mentoring
hours. Rule 1: "reviewing and repairing" are two activities, and no link or measure
covers "repairing".
Proposed: "Review events per week from the three people who give the most approvals in
each area rose against last year, reported per area without names." Falsifier: "That
count is flat against last year." Drop "and repairing".

**N:U9** `fix`. Rule 1. The text holds four claims: lead time is up, writing got faster,
the rise is before merge, and gates after merge are unchanged. "Even though writing the
code got faster" restates E1. C23 > U9 acts on the approval-to-merge segment, and U9 does
not measure that segment.
Proposed: "Median time from first commit to production deploy rose against last year,
and the rise lies between pull request open and merge." Add to the evidence: "Report
three segments: request to first decision (U1), first decision to approval (U13),
approval to merge (C23)."

**N:U10** `fix`. Rule 1 and the split-symptom test. "Less rewarding than it was" covers
the whole job and comes from E23. "Name waiting and review among the worst parts" comes
from U1, E10 and U4. The new measure (the lowest rating on one survey question) cannot
cover both claims.
Proposed: "Engineers name waiting for review, or review work, among the parts of the job
that drain them most, more often than last year." Remove E23 > U10, or keep the job-wide
claim as a separate entity outside the review argument.

**N:U11** `consider`. Split-symptom test. U11 now measures incidents per 100 merged PRs,
which is a rate. Two of its inputs do not act on a rate per PR:
- C18 raises externally reported vulnerabilities, whatever the PR volume;
- the CEO quote in U11's evidence describes a flat rate with more defects shipped
  because "the volume has gone up". That is a count.

Proposed: keep U11 as rates, fed by E11. Move C18 to a count entity ("Externally reported
security issues per month") outside the review argument, as handbook defect 10 proposes.
Move the CEO quote to E1 or drop it from U11.

**N:U12** `question`. Split-symptom test and maturity tag. U12 names lead time, stability
and main-branch throughput. C19 > U12 acts on value per delivered item, and none of the
three measures captures it. U12 is untagged, so it claims to hold at level 0. Its tree
causes U9 and U11 are tagged level 2. At level 0 ("paid for, mostly unused") the gain is
missing because nobody uses the tools, and no entity in the tree states that cause.
Question: tag U12 at level 2, or add the level-0 cause? This confirms handbook defect 2.

### Effects

**N:E2** `consider`. Split-symptom test. This confirms handbook defect 6 and adds the link
assignment and maturity levels.
- Ratio case, untagged: "In some areas, the authors who change the code outnumber the
  people who can approve it by more than five to one." Inbound: C5, C14, R3.
- Reading-volume case, level 2: "Changed lines per day that reviewers read in full exceed
  their free review hours." Inbound: E1, E7, E13, C24.
- C7 links to both.

The five-to-one threshold is a proposal. This waits on the owner's answers on E1 > E2
and C5 > E2.

**N:E3** `consider`. Rule 6 and the owner's scheduling position. "The queue grows faster
than reviewers drain it" claims growth without limit. A stable but long queue fails this
falsifier while U1 is still measured in days. The evidence measure "median age of that
set" is U1's measure.
Proposed: "The number of open pull requests with no review decision rose against last
year at the same headcount." Falsifier: "That count is flat against last year." Drop the
median-age measure.

**N:E7** `fix`. Rule 2. The evidence measures time from first review event to approval,
rounds and comments per PR. Those are elapsed time (U13), not reviewer minutes.
Proposed evidence: "A two-week reviewer self-log of minutes per PR, reported as team
totals. Or the span from first to last review comment within one sitting (comments less
than 30 minutes apart). Time from first review to approval is U13, not this entity."

**N:E8** `consider`. Rule 2: "what threshold applies". The falsifier uses "most" and
"rarely".
Proposed falsifier: "In a sample of 50 recent PRs, questions about what a change is for
or why this approach was taken are under 10% of human review comments." The 10% is a
proposal.

**N:E9** `fix`. Rule 2. "Below the level needed to catch defects" names no level. The
skill's rewrite table gives the form: "review comments per 100 lines fell".
Proposed: "Human review comments per 100 changed lines fell against last year."

**N:E10** `consider`. Rule 2. E10 has no threshold.
Proposed falsifier: "In a sample of 50 PRs, under 20% of human review comments are ones a
formatter or linter could have produced." The 20% is a proposal.

**N:E11** `fix`. Rule 6. E11's falsifier ("change failure rate and incident count are
flat or falling") is U11's measure. E1 > E11 raises the count of defects ("more defects
reach"), while E11 claims a rate.
Proposed: "Bugs traced to a merged pull request, per 100 merged pull requests, rose
against last year." Falsifier: "Bugs per 100 merged PRs are flat against last year."
Reword E1 > E11 to a count, or remove it.

**N:E12** `consider`. Rule 7. As written ("enter the same review queue"), E12 is true on
any team. Its falsifier ("follow-up fix PRs are rare") does not negate it.
Proposed: "Fix-up and hotfix pull requests are a rising share of the pull requests
waiting for review." Falsifier: "That share is flat against last year."

**N:E13** `consider`. Maturity tag. The new text ("While a pull request waits for review,
new work starts on another branch or agent thread") holds at level 0 through "another
branch". It is still tagged level 2. At levels 0 and 1, this cuts the loop
U1 > E13 > E24 > E22 > U1, which carries the owner's main branch.
Proposed: untag E13 (level 0), and keep "or agent thread" as the level-2 case in the
evidence.

**N:E15** `fix`. Rule 1 and rule 8. The text holds an effect (what PR descriptions say)
and a policy (the definition of done). The skill names that policy as a cause: "the
definition of done stops at it builds".
Proposed: new policy "The definition of done for a pull request is that it builds and its
tests pass." E15: "Fewer than half of ten recent pull request descriptions state what the
change should do and how the author checked it." The "half" threshold is a proposal.

**N:E16** `consider`. Rule 2 and rule 6. "Often" has no count. C2's clause "with no human
having read the diff" states the same fact.
Proposed: "On agent-assisted pull requests, the reviewer is the first person to read the
whole diff." Drop the clause from C2.

**N:E17** `fix`. Rule 6. The new text ("The number of engineers who have built context to
judge changes in an area falls") is the same stock as C5 ("that set did not grow"). The
falsifier ("distinct approvers per area is rising") measures it the same way as C5's
falsifier.
Proposed: "Fewer engineers each quarter give their first approval in an area where they
had not approved before." This counts the flow into C5's set, not the set itself. It
confirms handbook defect 11.

**N:E18** `fix`. Rule 6. "Several agent threads run at once" is E13 and E24. "Less of the
diff was written by hand" is E23.
Proposed: "Authors spend fewer minutes checking their own change before opening the pull
request than a year ago."

**N:E19** `consider`. Split-symptom test. The text holds two norms: a large PR looks
normal (from U2), and a quiet approval looks normal (from U6). The only outbound link,
E19 > U6, uses the second.
Proposed: "Reviewers treat a quick approval with no comment as normal." Or add E19 > U2
for the size norm.

**N:E20** `consider`. Rule 2. "Where they used to buy, or to do without" still compares
against what would have happened otherwise, which nobody can count.
Proposed: "Internal-tool repositories created per quarter rose after the agent rollout."

**N:E21** `consider`. Rule 1. "Rounds do not converge: an agent reviewer finds something
in every round" is a state with its cause attached after the colon. "Do not converge"
has no measure in the text. E21 > U13 still names "the author's agent can add defects
while fixing", which is level 2. E21 is tagged level 1.
Proposed: "On pull requests reviewed by an agent, change-request rounds per PR are higher
than on pull requests reviewed by humans alone." This matches the falsifier. Drop the
author-agent clause from E21 > U13, or tag E21 at level 2.

**N:E23** `fix`. Rule 1 and rule 2. E23 makes three claims. "Many" has no count, and fear
is an attitude.
Proposed: "Engineers spend a smaller share of the week writing code themselves than last
year."

### Conditions, roots, constraint

**N:C1** `consider`. Rule 2. The text says "nearly every engineer" and the falsifier tests
"under half".
Proposed: "More than half of the engineers on the team use an AI assistant or agent in a
normal week."

**N:C6** `fix`. Rule 1 and rule 6. "But the gate and the auditor still want a named human
approval" restates R3, R6 and R7. C6 > E10 uses only the first clause.
Proposed: "An AI review tool posts comments on every pull request." Move the approval part
to R7's evidence.

**N:C7** `consider`. Rule 8: "a policy is chosen, a condition is given". Whether engineers
both author and review is a team design choice.
Proposed: retype C7 as a policy, or say in its evidence why it is treated as given.

**N:C12** `consider`. Rules 1 and 4. "Needs no procurement step" is a second claim, and it
is worded as an absence.
Proposed: "An engineer with an agent builds a working first version of a small internal
tool in hours." Move the procurement comparison to R8.

**N:C23** `fix`. Rules 3 and 7. The new text drops the merge queue and flaky tests. The
falsifier still tests both ("the merge queue adds under 10 minutes at p95, and flaky
re-runs are under 5% of runs"). C23 > U9 still says "landings queue behind CI and the
merge queue". "Can take an hour or more" is a tentative. The falsifier's threshold is 10
minutes.
Proposed: C23: "Each push and rebase waits for a CI run of more than 10 minutes at p50."
Falsifier: "p50 CI time per run is under 10 minutes." Outbound: U2, U13. Add a condition
for the merge queue: "Approved pull requests wait in the merge queue for more than 10
minutes at p95." Outbound: U9 (re-point C23 > U9).

**N:R2** `question`. Rule 4: "No absence of a solution." The first clause, "Review is
scheduled after project work", matches the skill's own stronger form ("Review happens in
the hours left after project work"). "Its queue has no owner and no stated turnaround" is
an absence, and it restates C11. The owner's rewording of R2 (review 2, item R1) is still
pending.
Proposed: keep the first clause, or the owner's rewording, and drop the second clause.
This confirms handbook defects 7 and 8.

**N:R3** `fix`. Rule 8: "If a policy is caused by an external requirement, it is not a
root; say so." R3 is still typed root, with inbound links from R6 and R7.
Proposed: retype R3 as an effect: a policy that follows from R6 and R7. This confirms
handbook defect 12.

**N:R7** `consider`. Rule 7. The falsifier ends with "This is starting to move ... is not
settled". That is evidence, not an observation that would falsify R7.
Proposed: move those two sentences to the evidence.

## Already covered by the TOC Handbook notes

Source: `research/notes-toc-handbook/part2-thinking-processes.md`, section 2. Commit 179c3
removed the causal clauses from C11, C16, C17, C20, C22, C24 and E22 (defects 5 and 9),
rewrote C16 without naming solutions (defect 7), and gave U14 a measure (defect 15).
The remaining handbook defects are confirmed by this audit with nothing new to add:

- C8, C19: absence wording (rule 4, defect 7): "shows no wait time and no escalation";
  "link ... is not recorded".
- R1, C9, R8: attitudes, each needing an observable predicted effect (rule 2, defect 15).
- C5: typed as a constraint but has an inbound link (rule 8, defect 11). The owner's
  rewording (review 2, item R5) is pending.
- C18, C19: outside the review argument (defect 10). See U11 and U12 above.

No finding here contradicts a handbook proposal. The handbook's rewording of U12
("Delivered features per quarter did not rise") would still need a maturity tag or a
level-0 cause.

```json
[
{"skill":"split-symptom-by-cause","key":"N:U13","severity":"fix","rule":"For each inbound link, ask which part of the measured interval or quantity it acts on. If the answers fall into two groups, split the entity.","finding":"T2 = rounds x time per round. E8, E16, E15, U5, C20, E21 add rounds; E22, C22, C23, E14, E7 lengthen each round. Falsifier attributes any T2 rise to understanding, though a rise with flat rounds is scheduling. Text states the trend twice.","proposed":"U13: 'Change-request rounds per pull request rose against last year.' Falsifier: 'Change-request rounds per PR before first approval are flat at p50 and p85 against last year.' New U15: 'The wait from a fix push or re-review request to the next review decision rose against last year.' Falsifier: 'The gap from re-review request to the next review decision is flat at p50 and p85 against last year.' Re-point E22, C22, C23, E14, E7 to U15; U9 and U6 from both; U4 from U15; U5 from U13.","source":""},
{"skill":"entity-formulation","key":"N:U1","severity":"question","rule":"A threshold and a trend are two measurements of the same state. Choose the one the reader needs.","finding":"U1 is untagged (holds at level 0 per the NODE_LEVEL comment in index.html) but its trend clause cannot hold at level 0, where volume is flat. Skill default (keep trend) contradicts owner's position that waiting predates AI. Same for U13 and E3.","proposed":"Option A: 'Time from a review request to the first review decision (an approval or a change request by someone other than the author) is over one working day at p50.' Falsifier: 'p50 and p85 are under one working day.' Trend moves to evidence. Option B: keep text, tag U1 level 1.","source":"index.html (comment above NODE_LEVEL)"},
{"skill":"split-symptom-by-cause","key":"N:U2","severity":"consider","rule":"If the answers fall into two groups, split the entity.","finding":"U2's evidence says agent output feeds the tail and batching raises the middle.","proposed":"U2: 'The share of pull requests over 400 changed lines or 10 files rose against last year.' (C2, C16, R4). New E: 'Median pull request size rose against last year.' (U5, C23).","source":""},
{"skill":"entity-formulation","key":"N:U3","severity":"fix","rule":"Example: 'merged pull requests per engineer doubled' fails ... it is labelled as an indicator.","finding":"U3 is the skill's own failing example; still typed ude.","proposed":"Retype U3 as indicator; remove from UDE count.","source":".agents/skills/entity-formulation/SKILL.md"},
{"skill":"split-symptom-by-cause","key":"N:U4","severity":"consider","rule":"If the answers fall into two groups, split the entity.","finding":"First request in chat (C8, C9, C15) and day-1..3 reminders (U1, U13, C14) have different causes; a chat request fails the so-what test.","proposed":"U4: 'Authors post day-1, day-2 and day-3 reminders for open pull requests in chat on most working days.' (U1, U13/U15, C14, C8). Indicator: 'Review requests are posted in chat as well as in the review tool.' (C8, C9, C15).","source":""},
{"skill":"split-symptom-by-cause","key":"N:U5","severity":"consider","rule":"If the answers fall into two groups, split the entity.","finding":"C17 adds check-forced fixes, U1/U13 add wait-avoidance fixes; separable by commit type. Evidence presumes the answer.","proposed":"Evidence: count lint/format/test-only commits (C17) apart from other unrelated commits (U1, U13). Replace 'Ask three authors why they did it; the answer names the wait.' with 'Ask three authors why they did it.'","source":""},
{"skill":"entity-formulation","key":"N:U6","severity":"fix","rule":"Measurable by two readers.","finding":"'Without a human having read the changed lines' is unobservable (no read receipts); falsifier cannot detect the C13 part.","proposed":"'A rising share of merged pull requests over 100 changed lines is approved with no human review comment, or within ten minutes of the review request, per quarter against the year before.' On C13>U6, state that C13's survey is the only measure of the agent-under-a-human-name part.","source":""},
{"skill":"split-symptom-by-cause","key":"N:U7","severity":"consider","rule":"If the answers fall into two groups, split the entity.","finding":"Measure counts merged lines only; conflict work on open branches is not in it, and since 179c3 no entity holds the conflict state, so E14>U7 carries nothing.","proposed":"'Rework is rising: the share of merged lines rewritten within 21 days grows.' Remove E14>U7, or add a conflicts entity and count conflict commits separately.","source":""},
{"skill":"entity-formulation","key":"N:U8","severity":"fix","rule":"One state per entity; owner: no diagnostic may score individual people.","finding":"'Calendar hours in the review tool' for senior engineers is per-person data on a named group; falsifier uses their design and mentoring hours; 'repairing' has no cause or measure.","proposed":"'Review events per week from the three people who give the most approvals in each area rose against last year, reported per area without names.' Falsifier: 'That count is flat against last year.' Drop 'and repairing'.","source":""},
{"skill":"entity-formulation","key":"N:U9","severity":"fix","rule":"One state per entity.","finding":"Four claims; 'writing got faster' restates E1; approval-to-merge segment (C23>U9) has no measure.","proposed":"'Median time from first commit to production deploy rose against last year, and the rise lies between pull request open and merge.' Evidence: report U1, U13 and approval-to-merge separately.","source":""},
{"skill":"split-symptom-by-cause","key":"N:U10","severity":"fix","rule":"One state per entity; split when causes act on different parts.","finding":"Job-wide reward (E23) and review/waiting complaints (U1, E10, U4) are two claims; one survey question cannot measure both.","proposed":"'Engineers name waiting for review, or review work, among the parts of the job that drain them most, more often than last year.' Remove E23>U10 or keep the job-wide claim as a separate entity.","source":""},
{"skill":"split-symptom-by-cause","key":"N:U11","severity":"consider","rule":"If the answers fall into two groups, split the entity.","finding":"U11 is now two rates per PR; C18 raises an absolute count of outside reports, and the CEO quote in its evidence describes a count rising at a flat rate.","proposed":"Keep U11 as rates fed by E11. Move C18 to a count entity 'Externally reported security issues per month' outside the review argument. Move the CEO quote to E1 or drop it from U11.","source":""},
{"skill":"split-symptom-by-cause","key":"N:U12","severity":"question","rule":"Split when causes act on different parts; Type it.","finding":"C19 acts on value per item, which none of U12's three measures capture. U12 untagged (level 0) but its causes U9, U11 are level 2; level-0 cause (tools unused) is not in the tree.","proposed":"Tag U12 level 2, or add the level-0 cause. Wording per handbook defect 2.","source":"research/notes-toc-handbook/part2-thinking-processes.md"},
{"skill":"split-symptom-by-cause","key":"N:E2","severity":"consider","rule":"If the answers fall into two groups, split the entity.","finding":"Confirms handbook defect 6; adds link assignment and levels. Pending owner on E1>E2, C5>E2.","proposed":"Ratio case, untagged: 'In some areas, the authors who change the code outnumber the people who can approve it by more than five to one.' (C5, C14, R3). Volume case, level 2: 'Changed lines per day that reviewers read in full exceed their free review hours.' (E1, E7, E13, C24). C7 to both.","source":"reviews/2026-12-06-evgeny-partial.md"},
{"skill":"entity-formulation","key":"N:E3","severity":"consider","rule":"Do not duplicate one fact.","finding":"'Grows faster than drained' fails for a stable long queue while U1 still holds; median age duplicates U1.","proposed":"'The number of open pull requests with no review decision rose against last year at the same headcount.' Falsifier: 'That count is flat against last year.' Remove median-age measure.","source":""},
{"skill":"entity-formulation","key":"N:E7","severity":"fix","rule":"Measurable by two readers.","finding":"Evidence measures T2 elapsed time and rounds, not reviewer minutes.","proposed":"Evidence: 'A two-week reviewer self-log of minutes per PR, reported as team totals, or the span from first to last review comment within one sitting (comments less than 30 minutes apart). Time from first review to approval is U13, not this entity.'","source":""},
{"skill":"entity-formulation","key":"N:E8","severity":"consider","rule":"what threshold applies","finding":"Falsifier uses 'most' and 'rarely'.","proposed":"Falsifier: 'In a sample of 50 recent PRs, questions about what a change is for or why this approach was taken are under 10% of human review comments.'","source":""},
{"skill":"entity-formulation","key":"N:E9","severity":"fix","rule":"(rewrite table) review comments per 100 lines fell","finding":"'Level needed to catch defects' is undefined.","proposed":"'Human review comments per 100 changed lines fell against last year.'","source":""},
{"skill":"entity-formulation","key":"N:E10","severity":"consider","rule":"what threshold applies","finding":"No threshold.","proposed":"Falsifier: 'In a sample of 50 PRs, under 20% of human review comments are ones a formatter or linter could have produced.'","source":""},
{"skill":"entity-formulation","key":"N:E11","severity":"fix","rule":"Do not duplicate one fact.","finding":"Falsifier equals U11's measure; E1>E11 raises count, E11 claims a rate.","proposed":"'Bugs traced to a merged pull request, per 100 merged pull requests, rose against last year.' Falsifier: 'Bugs per 100 merged PRs are flat against last year.' Reword E1>E11 to a count or remove it.","source":""},
{"skill":"entity-formulation","key":"N:E12","severity":"consider","rule":"Evidence and falsifier.","finding":"Text is true on any team, so the falsifier does not negate it.","proposed":"'Fix-up and hotfix pull requests are a rising share of the pull requests waiting for review.' Falsifier: 'That share is flat against last year.'","source":""},
{"skill":"entity-formulation","key":"N:E13","severity":"consider","rule":"Type it (maturity tag).","finding":"New text holds at level 0 via 'another branch' but is tagged level 2, cutting the loop U1>E13>E24>E22>U1 at levels 0-1.","proposed":"Untag E13 (level 0); keep 'or agent thread' as the level-2 case in evidence.","source":"index.html (NODE_LEVEL)"},
{"skill":"entity-formulation","key":"N:E15","severity":"fix","rule":"One state per entity; Type it.","finding":"Holds an effect (PR description content) and a policy (definition of done).","proposed":"New policy: 'The definition of done for a pull request is that it builds and its tests pass.' E15: 'Fewer than half of ten recent pull request descriptions state what the change should do and how the author checked it.'","source":""},
{"skill":"entity-formulation","key":"N:E16","severity":"consider","rule":"Measurable by two readers; Do not duplicate one fact.","finding":"'Often' has no count; C2's 'no human having read the diff' is the same fact.","proposed":"'On agent-assisted pull requests, the reviewer is the first person to read the whole diff.' Drop the clause from C2.","source":""},
{"skill":"entity-formulation","key":"N:E17","severity":"fix","rule":"Do not duplicate one fact.","finding":"New text and falsifier measure the same stock as C5.","proposed":"'Fewer engineers each quarter give their first approval in an area where they had not approved before.'","source":""},
{"skill":"entity-formulation","key":"N:E18","severity":"fix","rule":"Do not duplicate one fact.","finding":"'Several agent threads' is E13/E24; 'less written by hand' is E23.","proposed":"'Authors spend fewer minutes checking their own change before opening the pull request than a year ago.'","source":""},
{"skill":"split-symptom-by-cause","key":"N:E19","severity":"consider","rule":"If the answers fall into two groups, split the entity.","finding":"Size norm (from U2) and quiet-approval norm (from U6); only the second is used by E19>U6.","proposed":"'Reviewers treat a quick approval with no comment as normal.' Or add E19>U2.","source":""},
{"skill":"entity-formulation","key":"N:E20","severity":"consider","rule":"Measurable by two readers.","finding":"'Where they used to buy, or to do without' is still a counterfactual.","proposed":"'Internal-tool repositories created per quarter rose after the agent rollout.'","source":""},
{"skill":"entity-formulation","key":"N:E21","severity":"consider","rule":"One state per entity.","finding":"State plus cause after a colon; 'do not converge' has no measure; E21>U13 still names the author's agent (level 2) while E21 is level 1.","proposed":"'On pull requests reviewed by an agent, change-request rounds per PR are higher than on pull requests reviewed by humans alone.' Drop the author-agent clause from E21>U13 or tag E21 level 2.","source":""},
{"skill":"entity-formulation","key":"N:E23","severity":"fix","rule":"One state per entity.","finding":"Three claims; 'many' uncounted; fear is an attitude.","proposed":"'Engineers spend a smaller share of the week writing code themselves than last year.'","source":""},
{"skill":"entity-formulation","key":"N:C1","severity":"consider","rule":"Measurable by two readers.","finding":"Text 'nearly every' against falsifier 'under half'.","proposed":"'More than half of the engineers on the team use an AI assistant or agent in a normal week.'","source":""},
{"skill":"entity-formulation","key":"N:C6","severity":"fix","rule":"One state per entity.","finding":"Approval clause restates R3, R6, R7 and is not used by C6>E10.","proposed":"'An AI review tool posts comments on every pull request.' Move the approval part to R7 evidence.","source":""},
{"skill":"entity-formulation","key":"N:C7","severity":"consider","rule":"a policy is chosen, a condition is given","finding":"Author-and-reviewer roles are a team design choice.","proposed":"Retype C7 as policy, or state in evidence why it is given.","source":""},
{"skill":"entity-formulation","key":"N:C12","severity":"consider","rule":"No absence of a solution.","finding":"'Needs no procurement step' is a second claim worded as an absence.","proposed":"'An engineer with an agent builds a working first version of a small internal tool in hours.' Procurement comparison goes to R8.","source":""},
{"skill":"entity-formulation","key":"N:C23","severity":"fix","rule":"Present tense, no tentatives; Evidence and falsifier.","finding":"Text dropped merge queue and flaky tests; falsifier and C23>U9 still use them. 'Can take an hour or more' is tentative and disagrees with the 10-minute falsifier.","proposed":"C23: 'Each push and rebase waits for a CI run of more than 10 minutes at p50.' Falsifier: 'p50 CI time per run is under 10 minutes.' New C: 'Approved pull requests wait in the merge queue for more than 10 minutes at p95.' Re-point C23>U9 to it.","source":""},
{"skill":"entity-formulation","key":"N:R2","severity":"question","rule":"No absence of a solution.","finding":"First clause passes; 'no owner and no stated turnaround' is an absence and restates C11. Owner rewording pending.","proposed":"Keep the first clause or the owner's rewording; drop the second clause.","source":"reviews/2026-12-06-evgeny-partial.md"},
{"skill":"entity-formulation","key":"N:R3","severity":"fix","rule":"If a policy is caused by an external requirement, it is not a root; say so.","finding":"Typed root with inbound R6, R7.","proposed":"Retype R3 as effect (policy following from R6 and R7).","source":""},
{"skill":"entity-formulation","key":"N:R7","severity":"consider","rule":"falsifier: the observation that would show it is absent","finding":"Falsifier carries evidence narrative about Copilot approvals.","proposed":"Move 'This is starting to move ... is not settled.' to R7 evidence.","source":""}
]
```
