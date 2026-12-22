# Skill audit, round 2: pitch and Story tab

Skills applied: `pitch-claims-table`, `tree-pitch-sync`, `pitch-diagnosis`,
`spin-video-script`, `short-video-hook`. Checked on 7 December 2026 against `pitch.md` at
2f533, `index.html` with the uncommitted cloud change, and `/tmp/crt-dump.json`
regenerated for this round: 68 entities, 126 links, 69 open reservations. Story line
numbers moved by +44 since 179c3 (the lede was 3997, now 4041); new findings use current
line numbers.

## Summary

Items checked: the 8 tree items changed since 179c3 that a pitch or the Story retells
(CLOUD, C8, C25, C26, C9 > U4, C8 > C15, C25 > E22, C26 > U1), searched by idea through
all 15 pitch sections, 5 delivery notes, 12 table rows, 14 Story sections, 3 sidebar
cards, and the Core conflict tab's symptom table (14 rows) and loop cards (2), which
`tree-pitch-sync` step 5 names ("the core-conflict table").

Round-1 findings: 1 fixed (Octoverse period), 40 still open, 0 obsolete. Two of the open
ones now have better replacement text from the new entities (10 and 18, via C26 and
C8 > C15); four more have an update below (5, 21, 38, 40).

New findings: 15. 4 `fix`, 10 `consider`, 1 `question`. Round 1 marked every story
finding `consider` at the owner's request. The four marked `fix` here are text that
contradicts the tree as it was changed today; the wording is still the owner's choice.

The three most important new ones:

1. **The Story's "The conflict underneath" (index.html:4104) still tells the replaced
   cloud.** "Change has to keep flowing, and nothing should land unjudged. The team meets
   both by asking the same few people to produce the changes and to judge them." The
   cloud now sets one task with full attention against a review decision within days,
   with "stay on the task" against "review before new work" (C25). Its link still opens
   E2 (round-1 finding 35), which the new cloud does not use.
2. **The chat explanation in Version A (pitch.md:40–44) and the Story (index.html:4090)
   contradicts reworded C8 and new C26.** Both say a request in GitHub is "one more
   notification" and that a channel gets an answer "the whole team saw". C8 now says the
   code host does list owed reviews but in noise, C8 > C15 says people stop opening those
   views, C9 > U4 holds only where requests are public, and C26 says many requests go by
   direct message to one person, often the team leader. C26 also gives a tree-backed
   replacement for the contested "same three people" (A:44).
3. **The closing asymmetry no longer matches what the cloud says must be answered.**
   "Writing a change is cheap now. Understanding one is as expensive as it was ... one
   senior person, reading every line" (pitch.md:106–108, delivery note 252, Story 4054,
   C:204) points the solution at reading cost. The owner's cloud points it at when
   reviews get done. Round-1 finding 17 option b fits the cloud; a version worded on the
   cloud is in new finding 5.

On the TOC Handbook proposals (`research/notes-toc-handbook/README.md`): the new cloud
confirms proposal 5 (a short communication tree for the pitch). The branch in new finding
9 runs from the cloud's want 2 (C25) to U12 using only existing links.

## Round-1 status

Proposed text for each still-open finding is in `pitch.md` (round 1), unchanged unless
noted.

1. PITCH:A-situation, Octoverse period: **fixed** (pitch.md:28, 119, 262; Story 4055;
   C2; EVIDENCE).
2. PITCH:A-implication, Faros 2025 figures spoken: still open (A:58, B:142, C:215,
   Story 4055, 4087).
3. PITCH:B-problem, LinearB 5.3x as capacity evidence: still open (B:126).
4. PITCH:B-implication, CircleCI 70.8% and unsourced 78.3%: still open (B:144, Story
   4100, table 265).
5. PITCH:A-implication, Anthropic "17% lower": still open. Update: MERGED.md "Applied"
   and E16's evidence now give about 50% against 67%, so the gap is 17 percentage points
   (25% relative). Proposed A:82–83 "scored 17 percentage points lower, about 50% against
   67%, on a quiz about the library they had just used." Same for Story 4064 and table
   row 266.
6. PITCH:B-problem, Bacchelli and Bird "why": still open (A:68, B:131, table 268).
7. PITCH:B-obvious-answers, SOC 2: still open (B:161).
8. PITCH:A-problem, "day three looks like day zero": still open. C8 now says the views
   exist and show no wait time, which matches the "day three" part; the GitHub scheduled
   reminders question remains. Replacement text is in new finding 4.
9. PITCH:A-situation, "a year ago the slow part was writing": still open (A:24, Story
   4070).
10. PITCH:A-problem, "the same three people": still open (A:44, 61, 79; C:206; Story
    4067). New finding 4 replaces A:44 with C26.
11. PITCH:B-problem, capacity chain as general case: still open (B:124–128).
12. PITCH:B-problem, "output rises and reading time falls": still open (B:135–137).
13. PITCH:A-need-payoff, "two days a week": still open (A:98).
14. PITCH:A-implication, "credit" sentence on removed R1 > R2: still open (A:65).
15. PITCH:A-implication, no sentence for E22: still open. New finding 6 gives a
    C25 > E22 version.
16. PITCH:A-situation, maturity: still open.
17. PITCH:A-close, asymmetry: still open. New finding 5.
18. PITCH:A-problem, C15 missing: still open. New findings 2 and 4 cover it via C8 > C15.
19. PITCH:A-problem, "first real review": still open (A:34).
20. PITCH:B-obvious-answers, hiring and reminders: still open (B:158–159).
21. PITCH:delivery-notes, four non-links in the branch: still open (pitch.md:243 and
    `spin-video-script` SKILL.md). Updated branch in new finding 9.
22. PAGE:story-problem, capacity lede: still open (4041).
23. PAGE:story-what-changed, capacity as general case: still open (4056–4057).
24. PAGE:story-what-we-see, bullet wording and order: still open (4045–4051).
25. PAGE:story-what-we-see, "none of them is a separate problem": still open (4051).
26. PAGE:story-objective, U3, U12, U13, U14 in no card: still open (4033–4037).
27. PAGE:story-why-some-teams, "low AI use: few symptoms": still open (4074–4082). C25
    and C26 are untagged, so they also hold before AI, which adds to the finding.
28. PAGE:story-why-system-responded, "four adaptations", five listed: still open (4086).
29. PAGE:story-triage, triage sentence with no link: still open (4088).
30. PITCH:C-implication, capacity loop and two numbers: still open. New finding 8
    updates the loop.
31. PAGE:story-same-person, loops through E2: still open (4089, 4091, 4094).
32. PAGE:story-review-first-reading, METR: still open (4064).
33. PAGE:story-cost, "delivery numbers have not moved": still open (4100).
34. PAGE:story-not-settled, social loop and removed E19 > U5: still open (4095).
35. PAGE:story-conflict, link opens E2: still open (4105). More visible now that the
    cloud does not involve E2; see new finding 1.
36. PAGE:story-does-not-claim, scheduling missing from root-cause list: still open
    (4109).
37. PAGE:story-sidebar, "U2 PR size doubled": still open (4130).
38. PAGE:story-sidebar, capacity as the claim to test first: still open. New finding 12.
39. PITCH:header, "Draft 1" and "every number checked": still open (pitch.md:3, 8).
40. PITCH:live-meeting, no question sequence: still open. New finding 11 adds the cloud.
41. PITCH:B-implication, seniors' week on contested U8: still open (B:147, 170).

## New findings by item

### 1. PAGE:story-conflict (`tree-pitch-sync`), fix

index.html:4104 retells the cloud replaced on 7 December: "Two needs are legitimate.
Change has to keep flowing, and nothing should land unjudged. The team meets both by
asking the same few people to produce the changes and to judge them, in the same week,
from the same calendar." Rule: "Search every text that retells the tree for that claim
... Rewrite each sentence to a claim that still holds." Proposed:

"Two needs are legitimate. Each engineer needs to give one task full attention from start
to finish, across as many agent sessions as it takes. Each change a teammate finishes
needs a review decision without waiting days. Teams meet the first by staying on the
current task until it is done, so reviews wait. They meet the second with a rule that is
rarely written down: nobody drops work in progress for a review that just arrived, but
before starting new work or a new agent session, an engineer does the pending reviews
(C25). With agents a task runs across several sessions and days, so a request that
arrives just after someone starts waits for their next start (C25 > E22). The two rules
meet at the start of a new session on the same task: one says continue, the other says
review first. Both rules decide whose work comes first. Neither is a person."

Also apply round-1 finding 35 to the link at 4105 (`data-tabto="cloud"`), and change
"the assumption behind each of the four arrows" to match the tab, which has four arrows
plus the conflict arrow.

### 2. PAGE:story-escalation (`tree-pitch-sync`), fix

index.html:4090 opens "A review request in the tool is one notification among CI results,
bot comments and mentions ... The requester cannot raise its urgency inside the tool, so
they go where the reviewer can be seen to be there and where an answer is given in front
of the team." That is C8's old wording (TREE_CHANGES, index.html:4678) and C9 without
its new limit. C8 > C15 and C26 are not in the Story. Rule as in finding 1. Proposed
replacement for the first three sentences, keeping the Bacchelli and Bird, Nudge and
Mark sentences after it:

"GitHub and GitLab do list the reviews a person owes, but in the same views as CI
results, bot comments, dependency updates and other teams' pull requests, and nothing
there shows how long a request has waited (C8). So people stop opening those views and
check chat between tasks instead (C8 > C15), and requests and reminders go where the
reader looks (C15 > U4). Where requests go to a team channel, an answer given in front
of the team works as a commitment: Cialdini finds commitments bind hardest when they are
active, public, effortful and freely chosen (C9). In many organisations they go instead
by direct message to one person, often the team leader, because team leaders find the
team channel too noisy to read (C26). Then nobody else on the team sees the request, and
if that person is busy, it waits for them alone (C26 > U1)."

C8 > C15, C15 > U4 and C26 > U1 carry open reservations. Not mine to fix but found by the
same search: L:C8 > E22's `su` field (index.html:2059) still says "On day three the
request looks the same as on day zero", C8's old wording.

### 3. PAGE:story-what-changed (`tree-pitch-sync`), fix

index.html:4057: "Nothing tells the reviewer that a change waits, and the review starts
when they happen to look, between their own work (E22)." C8 now says the code host does
list owed reviews. Proposed: "The code host lists the review among so much else that
nobody opens that view (C8), and the review starts at the reviewer's next break between
their own tasks, which with agents can be days away (E22, C25)."

### 4. PITCH:A-problem (`tree-pitch-sync`, `spin-video-script`), fix

pitch.md:40–44: "Because in GitHub, a request on day three looks exactly like it did on
day zero: one more notification between CI results and bot comments. In a channel you
can name a person, see that they're there, and get a 'looking now' that the whole team
saw. And every one of those pings lands on the same three people." The first sentence
is C8's old wording, the second is C9 without its limit, the third is contested (round-1
finding 10). Rule: "Every causal sentence matches a link that is still in the tree."
Proposed, as problem questions per `spin-video-script` step 3:

"Now the odd part. The pull requests live in GitHub. So why does the asking happen in
Slack? *(pause)* GitHub does list the reviews you owe, in the same place as CI results,
bot comments and dependency updates, and nothing there says this one has waited three
days. So nobody opens that list. They check Slack between tasks. *(pause)* And where in
Slack? A team channel, or a direct message to your team lead? *(pause)* If it's a direct
message, one busy person is the only one who knows the request exists."

Links: C8 > C15, C15 > U4, C26 > U1, all with open reservations; say so in the delivery
notes. This covers round-1 findings 8, 10 (for A:44) and 18.

### 5. PITCH:A-close, PITCH:C-implication, PAGE:story-what-changed (`spin-video-script`), consider

"End on the asymmetry the solution must answer (writing a change got cheap, understanding
one did not)." The owner's cloud now says what the solution must answer: a review
decision within days without breaking one-task attention. The current close (A:105–108),
the delivery note (pitch.md:252–254), C:204 "Writing code got cheap. Reading it didn't."
and Story 4054 "Writing a change got cheap. Reading one did not." point at reading cost,
which the owner ranked below scheduling and which the cloud does not contain. Proposed
A:105–108: "Your engineers are doing the rational thing at every step. Writing a change
takes minutes now. Getting a decision on it still takes days, because a teammate reviews
only between their own tasks, and with agents a task can run for days." Delivery note
252: "Version A ends on the asymmetry: writing a change got fast, getting a decision on
it did not, because review happens only between tasks. That is what the solution has to
answer." C:204 "Writing code got fast. Getting someone to look at it didn't." Story 4054
"Writing a change got fast. Getting a decision on it did not." The skill's own example
in `spin-video-script` SKILL.md step 6 and the `short-video-hook` loop ("The same three
people read everything") carry the old version; not edited, per the brief.

### 6. PITCH:A-implication (`spin-video-script`, `tree-pitch-sync`), consider

Version A has no sentence for want 2, which is the cloud's mechanism and holds at every
maturity level (C25 is untagged). Proposed insertion after A:51 "Here is what the wait
does.", replacing round-1 finding 15's first insertion:

"Ask your engineers when they do reviews. Most will say: not in the middle of a task,
before I start the next one. That is a sensible rule. *(pause)* With agents, one task
runs across several sessions and often several days. A request that lands just after
someone starts waits for their next start. And when they reach a new session, the rule
says review first and the task says keep going."

Link: C25 > E22, open reservation (owner's observation, no data yet). "With agents" marks
the level-2 part.

### 7. PITCH:B-problem (`tree-pitch-sync`), consider

B has no sentence for the cloud. Proposed, in round-1 finding 11's text, replace "The
reviewers are on their own changes and their own agents." with: "Engineers review
between their own tasks, and with agents one task can run for days, so a request waits
for the reviewer's next start." Link C25 > E22. For "Why the obvious answers don't
close it" (B:158), the same mechanism answers hiring: "Hiring more reviewers adds people
who also review only between their own tasks."

### 8. PITCH:C-implication (`short-video-hook`), consider

Update to round-1 finding 30's loop. "Give the loop in short sentences, one link per
sentence." Proposed lines 2–4 of that loop: "Your reviewer won't drop their task for your
PR. They'll look before they start the next one. / With agents, their task takes two
days. / Or you DM'd your team lead, and they're in meetings." (C25 > E22, C26 > U1.)
Keep the total near 190 words by dropping "Your request is one notification among CI
runs and bot comments." For "Other openings to test" (pitch.md:230–235), add a direct
message version, since C26 says many requests are not channel posts: "[Screen: a direct
message to the team lead. 'hey, could you look at my PR when you get a sec 🙏' Sent 2
days ago.]"

### 9. PITCH:delivery-notes (`tree-pitch-sync`), consider

Update to round-1 finding 21. Rule: "Each step must still be a link in the tree." Every
step below was checked against EDGES in the dump. Proposed note for pitch.md:243:
"Version A follows the core conflict's review leg: C25 > E22 and R9 > R2 > E22 > U1; the
wait loop U1 > E13 > E24 > E22; the chat branch C8 > C15 > U4 and C26 > U1; then
U1 > U5 > U2 > E9 > E11 > E12, E11 > U11 > U12 and U1 > U9 > U12. C5 > E2 only for areas
with one or two qualified reviewers. Eleven of these links carry open reservations
(R9 > R2, R2 > E22, E22 > U1, E24 > E22, C25 > E22, C8 > C15, C15 > U4, C26 > U1,
U1 > U5, U5 > U2, E11 > E12): say so if asked."

### 10. PITCH:claims-table (`pitch-claims-table`), consider

Findings 4, 6 and 8 add two factual claims with no row. Rule: "Every number in a pitch
gets one row." Proposed rows:

| Claim in the script | Source | Limit |
|---|---|---|
| Engineers do pending reviews before starting new work, not mid-task | Owner's observation of the teams they work with, 7 December 2026 (C25) | No data set. A norm, not a written rule. Settled from code-host timestamps: first reviews cluster after reviewers open or merge their own PRs (O:C25 > E22). |
| Many review requests go by direct message to one person, often the team leader | Owner's observation, 7 December 2026 (C26) | No data set; in some organisations requests are channel posts. Markey (2000) measured requests everyone could see, not private ones. Settled by comparing first-review time for PRs with one named reviewer against team requests (O:C26 > U1). |

### 11. PITCH:live-meeting (`pitch-diagnosis`), consider

Update to round-1 finding 40. "Open with the shared objective. One sentence." Use the
cloud's objective: "Ship more value per week without shipping more breakage." Add
implication questions for the new links, one per arrow: C25 > E22 "When do your engineers
do reviews: when a request arrives, or when they finish what they're on?"; C8 > C15
"Where do they look for reviews they owe: GitHub, or Slack?"; C26 > U1 "Where do review
requests go: a team channel, or a direct message to one person?" Both wants are norms
inside the leader's own team, so I think layer 2 ("out of my control") has less to stand
on than with the capacity story, where headcount is a budget held elsewhere. The gate
(R3, R6) is still a layer-2 point.

### 12. PAGE:story-sidebar (`tree-pitch-sync`), consider

Update to round-1 finding 38. With C25, the first claim to test can come from the cloud.
Proposed for index.html:4138: "That reviews happen at task boundaries, not when requests
arrive. From code-host timestamps, reported without names: if first reviews cluster just
after reviewers open or merge their own pull requests (C25 > E22), and the time to the
first decision is long on quiet days too (E22 > U1), the wait is scheduling, not
capacity (E2). Six numbers from your own pull request events settle the rest: ..." Link
to C25 or E22 instead of E2.

### 13. PAGE:story-constraint-moved (`tree-pitch-sync`), consider

index.html:4070 lists "let review fill the gaps between tasks" among the old policies.
That is close to the replaced cloud's want ("review happens in the gaps", quoted at
index.html:3965). Proposed: "do pending reviews when you finish a task, before you start
the next one (C25)".

### 14. PAGE:cloud-symptom-table, PAGE:cloud-loops (`tree-pitch-sync`), consider

"Update counts and lists that name entities: ... the core-conflict table." In
renderCloud: rows "U2 PR size doubled", "U3 PR count doubled" and "U6 approvals with no
comment" use wording U2, U3 and U6 dropped. The U1 path "E22 → U1" omits C25 > E22 and
C26 > U1; the U4 path "U1 → U4" omits C8 > C15 > U4, which the tab's own lede cites. Both
loop cards end in E2 ("fills the queue (E2)", "adds arrivals at the gate (E2)"), the
capacity link, as in round-1 finding 31 for the Story. Proposed: rows "U2 PR size, tail
grew most", "U3 PR count up", "U6 approvals no human read"; U1 path "C25, R2 → E22 → U1;
C26 → U1; with few judges, E2 → E3 → U1"; U4 path "C8 → C15 → U4; U1 → U4"; loop 2
"Idle engineers start the next task (E13) and hold more items at once (E24), so the next
request to them waits longer (E22)."

### 15. CLOUD, N:C11 against N:C26 (`tree-pitch-sync`), question

The Cloud tab's arrow "No wait → review before new work" rests on "requests go to a team
(C11), so every engineer who can judge has to check". C11 reads "Review requests are
addressed to a team or a channel, not to a named person." C26 reads "Review requests and
reminders in chat often go by direct message to one person". A pitch can tell one of
these per audience, and finding 4 uses C26. Question for the owner: is C11 about the
code host's review-request field and C26 about chat? If so, say "in the code host" in
C11 and "in chat" in the arrow's assumption, so a listener does not hear a
contradiction.

```json
[
{"skill":"tree-pitch-sync","key":"PAGE:story-conflict","severity":"fix","rule":"Search every text that retells the tree for that claim ... Rewrite each sentence to a claim that still holds","finding":"'The conflict underneath' (index.html:4104) retells the cloud replaced on 7 December: 'Change has to keep flowing, and nothing should land unjudged ... the same few people produce the changes and judge them'","proposed":"'Two needs are legitimate. Each engineer needs to give one task full attention from start to finish, across as many agent sessions as it takes. Each change a teammate finishes needs a review decision without waiting days. Teams meet the first by staying on the current task until it is done, so reviews wait. They meet the second with a rule that is rarely written down: nobody drops work in progress for a review that just arrived, but before starting new work or a new agent session, an engineer does the pending reviews (C25). With agents a task runs across several sessions and days, so a request that arrives just after someone starts waits for their next start (C25 > E22). The two rules meet at the start of a new session on the same task: one says continue, the other says review first. Both rules decide whose work comes first. Neither is a person.' Also data-tabto=\"cloud\" on the link (round-1 35)","source":"index.html:4104-4105; CLOUD"},
{"skill":"tree-pitch-sync","key":"PAGE:story-escalation","severity":"fix","rule":"Search every text that retells the tree for that claim ... Rewrite each sentence to a claim that still holds","finding":"Uses C8's old wording ('one notification', 'day three looks the same as day zero'), C9 without its new limit, and omits C8>C15 and C26","proposed":"'GitHub and GitLab do list the reviews a person owes, but in the same views as CI results, bot comments, dependency updates and other teams' pull requests, and nothing there shows how long a request has waited (C8). So people stop opening those views and check chat between tasks instead (C8 > C15), and requests and reminders go where the reader looks (C15 > U4). Where requests go to a team channel, an answer given in front of the team works as a commitment: Cialdini finds commitments bind hardest when they are active, public, effortful and freely chosen (C9). In many organisations they go instead by direct message to one person, often the team leader, because team leaders find the team channel too noisy to read (C26). Then nobody else on the team sees the request, and if that person is busy, it waits for them alone (C26 > U1).' Keep the Bacchelli and Bird, Nudge and Mark sentences","source":"index.html:4090, 4678; L:C8>E22 su at index.html:2059 has the same old wording"},
{"skill":"tree-pitch-sync","key":"PAGE:story-what-changed","severity":"fix","rule":"Rewrite each sentence to a claim that still holds","finding":"'Nothing tells the reviewer that a change waits' contradicts reworded C8 (the code host does list owed reviews)","proposed":"'The code host lists the review among so much else that nobody opens that view (C8), and the review starts at the reviewer's next break between their own tasks, which with agents can be days away (E22, C25).'","source":"index.html:4057"},
{"skill":"tree-pitch-sync","key":"PITCH:A-problem","severity":"fix","rule":"Every causal sentence matches a link that is still in the tree","finding":"A:40-44 uses C8's old wording, C9 without its limit, and the contested 'same three people'","proposed":"'Now the odd part. The pull requests live in GitHub. So why does the asking happen in Slack? (pause) GitHub does list the reviews you owe, in the same place as CI results, bot comments and dependency updates, and nothing there says this one has waited three days. So nobody opens that list. They check Slack between tasks. (pause) And where in Slack? A team channel, or a direct message to your team lead? (pause) If it's a direct message, one busy person is the only one who knows the request exists.' Links C8>C15, C15>U4, C26>U1 (open)","source":"pitch.md:40-44"},
{"skill":"spin-video-script","key":"PITCH:A-close","severity":"consider","rule":"End on the asymmetry the solution must answer","finding":"Close, delivery note 252, C:204 and Story 4054 end on reading cost; the owner's cloud says the solution must answer when reviews get done","proposed":"A:105-108 'Your engineers are doing the rational thing at every step. Writing a change takes minutes now. Getting a decision on it still takes days, because a teammate reviews only between their own tasks, and with agents a task can run for days.' Note 252 'Version A ends on the asymmetry: writing a change got fast, getting a decision on it did not, because review happens only between tasks. That is what the solution has to answer.' C:204 'Writing code got fast. Getting someone to look at it didn't.' Story 4054 'Writing a change got fast. Getting a decision on it did not.' spin-video-script and short-video-hook SKILL.md carry the old example; not edited","source":"pitch.md:105-108, 204, 252-254; index.html:4054"},
{"skill":"spin-video-script","key":"PITCH:A-implication","severity":"consider","rule":"Walk the causal chain ... Each step is one sentence","finding":"No sentence for want 2 (C25 > E22), which holds at every maturity level","proposed":"After A:51: 'Ask your engineers when they do reviews. Most will say: not in the middle of a task, before I start the next one. That is a sensible rule. (pause) With agents, one task runs across several sessions and often several days. A request that lands just after someone starts waits for their next start. And when they reach a new session, the rule says review first and the task says keep going.' Replaces round-1 15's first insertion","source":"pitch.md:51; O:C25>E22"},
{"skill":"tree-pitch-sync","key":"PITCH:B-problem","severity":"consider","rule":"Every causal sentence matches a link that is still in the tree","finding":"B has no sentence for the cloud","proposed":"In round-1 11's text replace 'The reviewers are on their own changes and their own agents.' with 'Engineers review between their own tasks, and with agents one task can run for days, so a request waits for the reviewer's next start.' B:158 add 'Hiring more reviewers adds people who also review only between their own tasks.'","source":"pitch.md:124-128, 158"},
{"skill":"short-video-hook","key":"PITCH:C-implication","severity":"consider","rule":"Give the loop in short sentences, one link per sentence","finding":"Round-1 30's loop lacks the cloud's mechanism and C26; openings assume a channel post","proposed":"Loop lines 2-4: 'Your reviewer won't drop their task for your PR. They'll look before they start the next one. / With agents, their task takes two days. / Or you DM'd your team lead, and they're in meetings.' Drop 'Your request is one notification among CI runs and bot comments.' Add opening: '[Screen: a direct message to the team lead. \"hey, could you look at my PR when you get a sec 🙏\" Sent 2 days ago.]'","source":"pitch.md:204-211, 230-235"},
{"skill":"tree-pitch-sync","key":"PITCH:delivery-notes","severity":"consider","rule":"Check the branch written in the delivery notes. Each step must still be a link in the tree.","finding":"Update to round-1 21 with the new links; every step checked against EDGES","proposed":"'Version A follows the core conflict's review leg: C25 > E22 and R9 > R2 > E22 > U1; the wait loop U1 > E13 > E24 > E22; the chat branch C8 > C15 > U4 and C26 > U1; then U1 > U5 > U2 > E9 > E11 > E12, E11 > U11 > U12 and U1 > U9 > U12. C5 > E2 only for areas with one or two qualified reviewers. Eleven of these links carry open reservations (R9 > R2, R2 > E22, E22 > U1, E24 > E22, C25 > E22, C8 > C15, C15 > U4, C26 > U1, U1 > U5, U5 > U2, E11 > E12): say so if asked.'","source":"pitch.md:243"},
{"skill":"pitch-claims-table","key":"PITCH:claims-table","severity":"consider","rule":"Every number in a pitch gets one row","finding":"Proposed lines from C25 and C26 have no row","proposed":"Row: 'Engineers do pending reviews before starting new work, not mid-task | Owner's observation, 7 December 2026 (C25) | No data set. A norm, not a written rule. Settled from code-host timestamps (O:C25 > E22).' Row: 'Many review requests go by direct message to one person, often the team leader | Owner's observation, 7 December 2026 (C26) | No data set; some organisations post in channels. Markey (2000) measured requests everyone could see. Settled by O:C26 > U1.'","source":"pitch.md:258-273"},
{"skill":"pitch-diagnosis","key":"PITCH:live-meeting","severity":"consider","rule":"Open with the shared objective. One sentence. ... Each arrow is one question.","finding":"Update to round-1 40 for the new cloud and links","proposed":"Objective: 'Ship more value per week without shipping more breakage.' C25>E22 'When do your engineers do reviews: when a request arrives, or when they finish what they're on?' C8>C15 'Where do they look for reviews they owe: GitHub, or Slack?' C26>U1 'Where do review requests go: a team channel, or a direct message to one person?'","source":"CLOUD; pitch.md"},
{"skill":"tree-pitch-sync","key":"PAGE:story-sidebar","severity":"consider","rule":"Rewrite each sentence to a claim that still holds","finding":"Update to round-1 38: C25 gives a first test from the cloud","proposed":"'That reviews happen at task boundaries, not when requests arrive. From code-host timestamps, reported without names: if first reviews cluster just after reviewers open or merge their own pull requests (C25 > E22), and the time to the first decision is long on quiet days too (E22 > U1), the wait is scheduling, not capacity (E2). Six numbers from your own pull request events settle the rest: ...' Link to C25 or E22","source":"index.html:4137-4139; O:C25>E22; O:E22>U1"},
{"skill":"tree-pitch-sync","key":"PAGE:story-constraint-moved","severity":"consider","rule":"Search for the idea, not the ID","finding":"'let review fill the gaps between tasks' echoes the replaced cloud's want","proposed":"'do pending reviews when you finish a task, before you start the next one (C25)'","source":"index.html:4070, 3965"},
{"skill":"tree-pitch-sync","key":"PAGE:cloud-symptom-table","severity":"consider","rule":"Update counts and lists that name entities: symptom counts, the so-what list, the core-conflict table","finding":"U2, U3, U6 rows use dropped wording; U1 and U4 paths omit C25>E22, C26>U1, C8>C15; both loop cards end in E2","proposed":"Rows 'U2 PR size, tail grew most', 'U3 PR count up', 'U6 approvals no human read'; U1 path 'C25, R2 → E22 → U1; C26 → U1; with few judges, E2 → E3 → U1'; U4 path 'C8 → C15 → U4; U1 → U4'; loop 2 'Idle engineers start the next task (E13) and hold more items at once (E24), so the next request to them waits longer (E22).'","source":"index.html renderCloud (3926-4017)"},
{"skill":"tree-pitch-sync","key":"CLOUD","severity":"question","rule":"Rewrite each sentence to a claim that still holds","finding":"The arrow 'No wait → review before new work' rests on C11 ('addressed to a team or a channel, not to a named person'); C26 says chat requests often go by direct message to one person","proposed":"Owner: if C11 is about the code host and C26 about chat, say 'in the code host' in C11 and 'in chat' in the arrow's assumption","source":"index.html renderCloud; N:C11; N:C26"},
{"key":"PITCH:A-situation","status":"fixed","round1":true,"note":"1 Octoverse period"},
{"key":"PITCH:A-implication","status":"still open","round1":true,"note":"2 Faros 2025 figures"},
{"key":"PITCH:B-problem","status":"still open","round1":true,"note":"3 LinearB 5.3x"},
{"key":"PITCH:B-implication","status":"still open","round1":true,"note":"4 CircleCI 70.8%, 78.3%"},
{"key":"PITCH:A-implication","status":"still open","round1":true,"note":"5 Anthropic: now 17 points, about 50% against 67%"},
{"key":"PITCH:B-problem","status":"still open","round1":true,"note":"6 Bacchelli and Bird 'why'"},
{"key":"PITCH:B-obvious-answers","status":"still open","round1":true,"note":"7 SOC 2"},
{"key":"PITCH:A-problem","status":"still open","round1":true,"note":"8 day three; replaced by new PITCH:A-problem"},
{"key":"PITCH:A-situation","status":"still open","round1":true,"note":"9 a year ago writing was slow"},
{"key":"PITCH:A-problem","status":"still open","round1":true,"note":"10 same three people; A:44 replaced via C26"},
{"key":"PITCH:B-problem","status":"still open","round1":true,"note":"11 capacity chain"},
{"key":"PITCH:B-problem","status":"still open","round1":true,"note":"12 output rises reading falls"},
{"key":"PITCH:A-need-payoff","status":"still open","round1":true,"note":"13 two days a week"},
{"key":"PITCH:A-implication","status":"still open","round1":true,"note":"14 credit on removed R1>R2"},
{"key":"PITCH:A-implication","status":"still open","round1":true,"note":"15 no E22 sentence"},
{"key":"PITCH:A-situation","status":"still open","round1":true,"note":"16 maturity"},
{"key":"PITCH:A-close","status":"still open","round1":true,"note":"17 asymmetry"},
{"key":"PITCH:A-problem","status":"still open","round1":true,"note":"18 C15 missing"},
{"key":"PITCH:A-problem","status":"still open","round1":true,"note":"19 first real review"},
{"key":"PITCH:B-obvious-answers","status":"still open","round1":true,"note":"20 hiring and reminders"},
{"key":"PITCH:delivery-notes","status":"still open","round1":true,"note":"21 non-link steps"},
{"key":"PAGE:story-problem","status":"still open","round1":true,"note":"22 capacity lede"},
{"key":"PAGE:story-what-changed","status":"still open","round1":true,"note":"23 capacity as general case"},
{"key":"PAGE:story-what-we-see","status":"still open","round1":true,"note":"24 bullets"},
{"key":"PAGE:story-what-we-see","status":"still open","round1":true,"note":"25 none separate"},
{"key":"PAGE:story-objective","status":"still open","round1":true,"note":"26 cards"},
{"key":"PAGE:story-why-some-teams","status":"still open","round1":true,"note":"27 low AI table"},
{"key":"PAGE:story-why-system-responded","status":"still open","round1":true,"note":"28 four adaptations"},
{"key":"PAGE:story-triage","status":"still open","round1":true,"note":"29 triage sentence"},
{"key":"PITCH:C-implication","status":"still open","round1":true,"note":"30 short video loop"},
{"key":"PAGE:story-same-person","status":"still open","round1":true,"note":"31 loops via E2"},
{"key":"PAGE:story-review-first-reading","status":"still open","round1":true,"note":"32 METR"},
{"key":"PAGE:story-cost","status":"still open","round1":true,"note":"33 delivery numbers"},
{"key":"PAGE:story-not-settled","status":"still open","round1":true,"note":"34 social loop"},
{"key":"PAGE:story-conflict","status":"still open","round1":true,"note":"35 link opens E2"},
{"key":"PAGE:story-does-not-claim","status":"still open","round1":true,"note":"36 scheduling missing"},
{"key":"PAGE:story-sidebar","status":"still open","round1":true,"note":"37 U2 doubled"},
{"key":"PAGE:story-sidebar","status":"still open","round1":true,"note":"38 claim to test"},
{"key":"PITCH:header","status":"still open","round1":true,"note":"39 header"},
{"key":"PITCH:live-meeting","status":"still open","round1":true,"note":"40 live meeting"},
{"key":"PITCH:B-implication","status":"still open","round1":true,"note":"41 seniors on U8"}
]
```
