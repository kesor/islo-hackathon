# Skill audit: pitch and Story tab

Skills applied: `pitch-claims-table`, `tree-pitch-sync`, `pitch-diagnosis`,
`spin-video-script`, `short-video-hook`. Checked on 7 December 2026 against the current
`pitch.md` and `index.html` (after the overnight commits ee961..179c3, including ea83c,
which corrected the Faros claim) and `/tmp/crt-dump.json` regenerated at 05:32: 66
entities, 123 links, 66 open reservations. Only what is still wrong in those files is
reported. Line numbers are for `pitch.md` and `index.html` as of commit 179c3.

## Summary

Items checked: `pitch.md` in 15 script sections (Version A 4, B 5, C 6), 5 delivery
notes and 12 rows of its numbers table; the Story tab in 14 sections, 3 objective
cards and 3 sidebar cards; 26 numbers and factual claims, listed in the claims table
below; and 15 causal steps named in the delivery notes. 41 findings, all marked
`consider`, as the owner asked, because the story was left until after his review. Five
of them are factual errors, not judgement calls (items 1, 2, 9, 17, 33). The owner
should know that before he decides how much of the rest to take.

The three most important:

1. **Both scripts and the Story still tell the capacity version.** "Their number did not
   triple. So the queue in front of them grew" (pitch.md:125), "the same three people"
   (pitch.md:44, 61, 79, 206), the Story lede "The constraint moved to code review. The
   team can produce changes faster than it can judge them" (index.html:3997), and the
   sidebar's "claim to test first" (index.html:4094). E2 has been scoped to two cases
   since review 2. The scheduling branch (R9 > R2 > E22, E24 > E22, C8 > E22, C22 > U1)
   carries the queue in most teams, and no script sentence uses it. Replacement text
   for each section is below.
2. **Octoverse's "tripled" is over two years, not one.** The source says commits are
   "more than three times where they stood two years ago. Merged pull requests more than
   tripled to 1.3 billion over the same period" (`research/html/octoverse-2026.html`). The
   pitch says "in a year" (pitch.md:28) and "in twelve months" (pitch.md:119). The Story
   says "more than triple the year before" (index.html:4011). The EVIDENCE entry for
   Octoverse makes the same misreading.
3. **The Version A branch in the delivery notes has four steps that are not links**
   (pitch.md:243): U2 > E16, E16 > E9, E12 > U8 and E17 > U12. `spin-video-script`
   SKILL.md has the same branch. A proposed branch made only of existing links is in
   finding 21.

Two more affect what a listener can fact-check. First, the "Low AI use: few symptoms"
table (index.html:4030–4038) contradicts the tree's own maturity rule. The rule says
untagged entities, such as R2, E22, U1, U4 and U5, hold at every level, including before
AI. Second, the spoken lines in A, B and C still use Faros 2025's 98%, 154% and 91%.
Faros's 2026 data gives +16.2% merged PRs per developer, +51.3% PR size and +441% median
time in review. ea83c fixed only the company-level sentence.

On the TOC Handbook proposals (`research/notes-toc-handbook/README.md`): this audit
backs proposal 5 (a communication CRT for the pitch through the fewest entities). The
scheduling branch in finding 21 has 11 entities and reaches U1, U4, U5, U2, U11 and U12.
It also backs the "one measurement settles capacity against scheduling" point (line 32).
Finding 40 proposes that measurement for the Story sidebar.

## Claims table (`pitch-claims-table`)

One row per number or factual claim as spoken now. The Limit column gives what a
skeptic will raise first. Rows marked with a finding number need a change to the line.

| # | Claim as spoken | Where | Source | Limit |
|---|---|---|---|---|
| 1 | Over 40% of PRs on GitHub started as an agent's first draft in September 2026; 17% in March | A:26, B:119, Story 4011 | Octoverse 2026, `research/html/octoverse-2026.html` | All of GitHub. The agent signal is a floor. GitHub sells Copilot. Jellyfish counts autonomous agents at under 0.2% of merged PRs across about 1,000 companies (`notes-primary-sources-2026.md` item 3). Most of the listener's peers are at maturity level 0 or 1. |
| 2 | Merged PRs more than tripled "in a year" / "in twelve months", to 1.3 billion | A:28, B:118, Story 4011 | same | **Wrong period**: the source compares with two years ago. Finding 1. |
| 3 | 98% more merged PRs, 154% larger PRs, 91% more time in review | A:58, B:142, C:215–218, Story 4011, 4043 | Faros 2025, quoted in `text/sources/dora-2025-faros-takeaways.txt:231–233` | Superseded by Faros 2026 (22,000 developers): +16.2%, +51.3%, +441% median. "Time in PR review" is elapsed time, so it includes waiting (`notes-primary-sources-2026.md` item 1b). Finding 2. |
| 4 | Faros 2025 named the AI Productivity Paradox; 2026 measured gains with incidents per PR +242.7% | A:85–91, B:152–154, Story 4056 | `text/sources/faros-2026-report-pdf.txt:82, 767` | Verified. Vendor telemetry from within-team quarter comparisons. Faros sells the fix it recommends. |
| 5 | Agentic PRs wait 5.3x longer for a first review at p75: 17.6 h against 3.4 | B:126–128 | LinearB blog; `text/sources/linearb-review-bottleneck.txt` | The same vendor page says AI PRs wait 4.6x longer "but are reviewed 2x faster once picked up" (`linearb-benchmarks-2026.txt:169`). The data is about pickup, not reading time. Finding 3. |
| 6 | CircleCI main-branch success rate 70.8%, lowest in five years | B:144, Story 4056 | `text/sources/circleci-2026-sod.txt:415–416`, September 2025 data | The pitch's own limit (78.3% by Q3 2026) could not be found in any saved source (`skill-audit/loop-report.md:404`). It measures CI runs, not incidents. Finding 4. |
| 7 | Feature-branch throughput +15%, main-branch −7% | A:90, Story 4056 | CircleCI 2026 | Verified. September 2025 data, customer base only. |
| 8 | 17% lower comprehension with an AI assistant | A:82, Story 4020 | Anthropic, January 2026; not saved in `research/` | EVIDENCE gives "about 50% against 65%": 15 points, or 23% relative, and neither is 17%. The quiz was on the library being learned, not on "the code they had just written". Finding 5. |
| 9 | 22–25-year-old developer employment down nearly 20% from 2022 peak | B:148, Story 4023 | Brynjolfsson, Chandar, Chen 2025; not saved | The authors say it is probably not fully explained by AI. Used for the pipeline: acceptable. |
| 10 | 2013: understanding "why the change was made" was the hardest part of review | A:67, B:130 | Bacchelli and Bird, ICSE 2013; not saved; quoted at index.html:502 | The quoted finding is "understanding the submitted change". "The reason of the change" is one senior developer's quote. Finding 6. |
| 11 | Reviewers went to the author in person in 20–40% of reviews | Story 4046, table row | same | Cannot be re-checked: the paper is not on disk. |
| 12 | Auditors under SOC 2 and PCI DSS ask for that approval | B:160–161 | PCI DSS 4.0.1 6.5.1 (`text/pci-dss-4.0.1.txt:5280`) | The pitch's own table row (pitch.md:271) says "SOC 2 is a vendor claim, not a published rule". The line still says it. Finding 7. |
| 13 | Copilot approvals opt-in since September 2026 | B:161 | GitHub docs | Preview, off by default. Acceptable. |
| 14 | Nudge cut resolution time of overdue PRs by 60% across 8,500 | Story 4046 | `text/maddila-2022-nudge.txt` | Verified: 197 h to 77 h on average, randomized, 147 Microsoft repositories. |
| 15 | Interrupted people work faster and report more stress | Story 4046 | Mark, Gudith, Klocke 2008, `text/mark-2008-interrupted-work.txt` | Verified. Lab task, not review. |
| 16 | METR: 19% slower while believing 20% faster | Story 4020 | `text/sources/metr-2025-07-rct.txt` | 16 developers, early-2025 tools. METR's 2026 update says developers are more sped up now. It measures speed perception, not knowledge of one's own change. Finding 32. |
| 17 | DORA 2025: throughput up with AI adoption, stability down | Story 4055 | `text/sources/dora-2025-full-report.txt` | Verified. It conflicts with the next paragraph's "delivery numbers have not moved". Finding 33. |
| 18 | "Three days", "nine hundred lines", "four agents", "three people" | A, B, C | none | Illustrative. The owner gave "10–20k lines" for unreadable PRs. "Three people" is contested (finding 10). The table should list these as illustrative. |
| 19 | "Two days a week back for design" | A:98 | none | No source. U8's link C5 > U8 has an open reservation. Finding 13. |
| 20 | "Almost every one of those changes still has to be read and approved by a person" | B:124 | R3, R6 > R3 | He et al. (2026): PRs with any human review fell from 89% to 68% at one company. Faros 2026: 31.3% more PRs merged with no review. Duma et al.: 61% of agent PRs in open source have no recorded review (`notes-primary-sources-2026.md` items 1, 12). U6 says approval is not reading. Finding 11. |
| 21 | In GitHub a request on day three looks the same as on day zero | A:41, Story 4046 | C8, owner's review 1 R6 | Not checked against GitHub's own docs. GitHub offers team scheduled reminders to Slack (my knowledge, not in `research/`). A well-read listener may name it. Finding 8. |
| 22 | "The buyer is every engineering organisation that rolled out agents in the last eighteen months" | B:167 | none | Illustrative period. Maturity: most companies are at level 0 or 1, so "rolled out agents" describes a minority. Finding 16. |
| 23 | "A year ago, the slow part of shipping software was writing it" | A:24, Story 4026 | none | LinearB 2022 (MXW4i_0UWes 00:03:13, vendor, pre-AI): 5.5 of an 8-day cycle was waiting for pickup and review. R2's evidence says the problem predates agents. Finding 9. |
| 24 | AI PRs wait 4.6x longer before review, then are reviewed 2x faster (proposed) | — | `linearb-benchmarks-2026.txt:169` | Vendor, 8.1 million PRs, 4,800 organisations. Full report gated. "AI-generated" is the vendor's label. |
| 25 | Waiting is 5.5 of an 8-day cycle, before AI (proposed) | — | LinearB INTERACT 2022, `talks/notes/notes-devinterrupted.md:293–310` | Vendor talk, self-selected customers of a PR-metrics product, average not median. |
| 26 | Size explains "maybe 5 to 10%" of review slowdown at Kraken; time zones, silos and availability "70 to 80%" (proposed, optional) | — | `talks/notes/notes-devinterrupted.md:140–160` | One company, speaker's loose estimate on a vendor's show. Conference talks are frontier cases, though the notes tag Kraken as a typical large company. |

## Findings by item

### Numbers (`pitch-claims-table`)

**1. PITCH:A-situation, PITCH:B-situation, PAGE:story-what-changed.** The tripling is
over two years. Rule: "Use the source's number with its precision"; "If the limit makes
the line misleading as spoken, change the line, not the limit." Proposed:
A:28 "Merged pull requests on GitHub more than tripled in two years." B:118 "On GitHub,
merged pull requests more than tripled in two years, to 1.3 billion in the last twelve
months." index.html:4011 "1.3 billion merged pull requests in the 12 months to October
2026, more than triple the number two years earlier". Apply the same change to the
Octoverse EVIDENCE entry and the pitch table row (pitch.md:262).

**2. PITCH:A-implication, PITCH:B-implication, PITCH:C-proof, PAGE:story-what-changed,
PAGE:story-batching.** The spoken lines use Faros 2025 (98%, 154%, 91%). Faros 2026,
which the pitch already cites two paragraphs later, gives +16.2%, +51.3% and +441%.
Rule: "Is there newer data that cuts against it?" Proposed: A:58–59 "Faros's 2026 data
from 22,000 developers: on high-adoption teams, PRs were 51.3% larger." B:142 "PRs got
51.3% larger on high-adoption teams." index.html:4043 "PR size rose 154% on the teams
Faros measured in 2025, and 51.3% in its 2026 data". For index.html:4011, keep 98% and
91% only with the year attached, and add "time in review counts the wait". C: see
finding 30.

**3. PITCH:B-problem.** The 5.3x line is used as evidence that reviewers lack capacity.
The same vendor page says AI PRs "are reviewed 2x faster once picked up". Rule: "Is the
claim about the tail or the median?" and "change the line". Proposed: "LinearB's 2026
benchmarks: AI-generated pull requests wait 4.6 times longer before anyone picks them
up, and once picked up they are reviewed twice as fast." Source:
`research/text/sources/linearb-benchmarks-2026.txt:169`.

**4. PITCH:B-implication, PAGE:story-cost.** "Main-branch success rate fell to 70.8%,
the lowest in five years" is said as if current. The recovery figure in the table
(78.3%) is not in any saved source (`research/skill-audit/loop-report.md:404`), and CI
success is not incidents. Proposed: delete the sentence from B:144–145. In
index.html:4056, change it to "fell to 70.8% in September 2025, its lowest in over five
years". In the table row, either find the quarterly source or replace the limit with
"Data from September 2025; later quarters not found".

**5. PITCH:A-implication, PAGE:story-review-first-reading.** "17% lower" does not match
EVIDENCE's "about 50% against 65%". "Understanding the code they had just written" is
not what the quiz tested. Proposed: check the Anthropic post. If the gap is percentage
points, say "17 percentage points lower". A:82–83 "...scored 17% lower on a quiz about
the library they had just used." index.html:4020 "about the library they had used
minutes earlier".

**6. PITCH:A-implication, PITCH:B-problem.** The 2013 finding is "understanding the
submitted change"; "the reason" comes from one developer's quote (index.html:502).
Rule: "Use the source's number with its precision." Proposed: A:67–68 "Nothing came up
as clearly as understanding the change. One senior developer put it as understanding
the reason for it." B:130–131 "the hardest part was understanding the change".

**7. PITCH:B-obvious-answers.** "Auditors under SOC 2 and PCI DSS ask for that
approval". The pitch's own table says SOC 2 is not a published rule. Rule: "If the limit
makes the line misleading as spoken, change the line." Proposed: "...and PCI DSS
requirement 6.5.1 asks for approval by authorized parties." Source:
`research/text/pci-dss-4.0.1.txt:5280–5285`. ISO/IEC 27001 A 8.32 is also cited on R6.

**8. PITCH:A-problem, PAGE:story-escalation.** "In GitHub, a request on day three looks
exactly like it did on day zero." GitHub has team scheduled reminders that post waiting
PRs to Slack. This is from my own knowledge and is not saved in `research/`. Proposed:
check the docs and save the page. If confirmed, A:41 becomes "Because in GitHub's own
inbox, a request on day three looks like it did on day zero, unless someone set up
scheduled reminders." The C8 entity has the same exposure.

**9. PITCH:A-situation, PAGE:story-constraint-moved.** "A year ago, the slow part of
shipping software was writing it" (A:24). "A year ago the limit on delivery was how fast
the team could write code" (index.html:4026). Both conflict with pre-AI waiting data: R2
evidence, LinearB 2022 (5.5 of 8 days waiting), and the Story's own "The pattern
predates AI" (4046). They also conflict with the owner's standing position that waiting
dominates touch time. Proposed A:24 "Two years ago, a pull request already spent most of
its life waiting. LinearB's 2022 data across 26,000 developers put five and a half days
of an eight-day cycle in waiting for pickup and review." Proposed index.html:4026 first
sentence "A year ago, writing took long enough that the wait for review was a smaller
share of lead time, though already most of it at many teams."

### Capacity version against the tree (`tree-pitch-sync`)

**10. PITCH:A-problem, PITCH:A-implication, PITCH:C-implication, PAGE:story-pool,
PAGE:story-same-person.** "The same three people" (A:44, 61, 79; C:206). The owner
contests it: review 1 R9 (load may spread; open reservation on C5 > U8) and review 2 R5
(C5 > E2 holds only where one or two people face many authors). Rule: "Rewrite each
sentence to a claim that still holds." Proposed: A:44 "In some parts of the code, every
one of those pings lands on the same one or two people." A:79–80 "In some parts of the
code, one or two people can judge a change and many engineers change it. There, they
read diffs all week instead of designing and teaching." C:206 is rewritten in finding
30. index.html:4023 "In areas with one or two qualified reviewers, the seniors who could
teach are the ones absorbing the review queue (U8, still open)".

**11. PITCH:B-problem.** B:124–128 is the capacity chain E1 > E2 > E3, which review 2
limits to two cases. Proposed replacement for B:124–128: "In most companies, every one
of those changes still needs a person's approval before it ships. That approval rarely
waits for reading time. LinearB's 2026 benchmarks: AI-generated pull requests wait 4.6
times longer before anyone picks them up, and once picked up they are reviewed twice as
fast. The reviewers are on their own changes and their own agents. Reviews are on no
sprint board, and nothing in the code host tells a reviewer that a request has waited
three days. In the parts of the code where one or two people can judge a change, there
also are not enough of them." Links: R9 > R2, R2 > E22, E24 > E22, C8 > E22, E22 > E3,
C5 > E2.

**12. PITCH:B-problem (same people).** B:135–137 "so output rises and reading time falls
in the same week" is C7 > E2, the capacity reading. Proposed: "The same people are on
both sides. An engineer running four agents is also a reviewer, and a review request
waits behind those four sessions." (E24 > E22)

**13. PITCH:A-need-payoff.** A:98 "two days a week back" is our number, not the
listener's, and has no source. Rule (`spin-video-script`): "Don't state the value for
them." Proposed: "If the people who know the code had their design time back?"
*(pause)*

**14. PITCH:A-implication (count the hats).** "Their own output is what they get credit
for. The reviews they owe are not." (A:65). This rests on R1 > R2, which was removed on 7
December ("a team takes credit as a team"). Rule: "Rewrite each sentence to a claim that
still holds." Proposed replacement for A:61–65: "Count the hats. The engineer running
four agents is also a reviewer someone is waiting on. Four threads means four things to
switch between, and a review request waits behind whichever one finishes next. Their own
tickets are on the sprint board and come up at stand-up. The reviews they owe are only
in GitHub, and come up at neither. Nobody set a limit on how many threads anyone keeps
open, so nobody chose this. The setup produces it." Links: R9 > R2, R10 > E24,
E24 > E22. Keep the sentence about skipping their own read (E24 > E18) as a level-2
point.

**15. PITCH:A-implication (missing scheduling step).** A has no sentence for E22, the
main road to the queue. Proposed insertion after A:51 "Here is what the wait does.":
"Nobody is idle in those three days. Your reviewer has their own changes, two agent
sessions and a meeting. Your request is one more notification, so it waits for their
next free moment. On a team spread over time zones, that is tomorrow." Then, after A:54:
"And now the author is the busy reviewer for someone else's request." Links: E24 > E22,
E22 > U1, C22 > U1, U1 > E13 > E24 > E22. All of them carry open reservations. Say so in
the delivery notes.

**16. PITCH:A-situation, PITCH:B-need-payoff, PAGE:story-what-we-see,
PAGE:story-review-first-reading.** Maturity. A assumes "then agents" (level 2). Most of
its branch is tagged level 2: E13, E16, E18, E9, E11, U2, U8, E17. The owner's position
is that most companies are at level 0 or 1. Rule (`tree-pitch-sync`): every causal
sentence must match a link that holds for the listener. Proposed: lead A with the waits
that hold at every level (U1, U4, U5, E22, R2, R9), and introduce the agent material
with "On teams where agents write most of the code…". B:167 "every engineering
organisation that rolled out agents" becomes "every engineering organisation that pays
for AI coding tools". Prepend to index.html:4019: "On teams where agents write most of
the code (maturity level 2 and up), ". In "What we see", mark U2 and U3 with the same
condition (finding 24).

**17. PITCH:A-close, PITCH:C-implication, PAGE:story-what-changed.** The closing
asymmetry "Understanding one is as expensive as it was, and it is still done the same
way: one senior person, reading every line, after the fact" (A:106–108) contradicts U6
and C13: approvals without a human reading the lines, and agents doing the reading. The
owner's review 2 says the reading is not what runs out. The asymmetry decides what the
solution must answer, so this is the owner's call. Option a, keep understanding (holds
at level 2 and up): "...and it is still done the same way: by one person, after the fact,
when they get to it." Option b, scheduling (holds at every level): "Writing a change takes
minutes now. Getting a person to look at it still takes days, because a review is nobody's
planned work and nothing tells the reviewer it is waiting." Option b points the product at
scheduling. Update the delivery note at pitch.md:252 to match. Same choice for C:204 and
index.html:4010.

**18. PITCH:A-problem, PAGE:story-escalation.** The chat explanation uses C8 and C9 and
leaves out C15. The owner called C15 the main reason (review 1 R19: "The main reason is
simpler"). Proposed, before A:41: "Because chat is where your engineers already look
between tasks, and GitHub's notification list is where nobody looks." Add to
index.html:4046 after the Cialdini sentence: "The simpler reason, from the reviewer
interviews: chat is where engineers look between tasks, and the review tool's
notification list is not (C15)."

**19. PITCH:A-problem.** A:34 "its first real review": U1 now defines the event.
Proposed: "its first approval or change request".

**20. PITCH:B-obvious-answers.** The hiring argument (B:158–159) is the capacity
argument. The scheduling story invites a different obvious answer, reminders, and the
section does not address it. Proposed replacement for B:158–159 and an added sentence:
"Hiring more reviewers adds review hours that most teams already have; the requests are
waiting for attention, not for hours. Reminders help. In Microsoft's Nudge trial, a
notification cut the resolution time of overdue pull requests by 60%, and the nudged
ones still took 77 hours on average." Source: `research/text/maddila-2022-nudge.txt`.
Keep it to the measured numbers. "Why reminders do not close it" would ride on
E24 > E22, which is open.

**21. PITCH:delivery-notes (branch).** U1 > E13 > E18 / U5 > U2 > E16 > E9 > E11 > E12 >
U8 > E17 > U12 has four steps that are not links: U2 > E16, E16 > E9, E12 > U8 and
E17 > U12. Rule: "Check the branch written in the delivery notes. Each step must still
be a link in the tree." Proposed note, with every step an existing link: "Version A
follows R9 > R2 > E22 > U1 > E13 > E24 > E22 (the loop); then U1 > U5 > U2 > E9 >
E11 > E12, E11 > U11 > U12 and U1 > U9 > U12; and U1 > U4 with C8 > E22 and C15 > U4.
C5 > E2 only for areas with one or two qualified reviewers. E22 > U1, E24 > E22,
R9 > R2, R10 > E24 and C15 > U4 carry open reservations: say so if asked." The same
broken branch is in `.agents/skills/spin-video-script/SKILL.md` ("Version A here
follows…"). Not edited, per the brief.

**22. PAGE:story-problem.** The lede (index.html:3997) says "The constraint moved to code
review. The team can produce changes faster than it can judge them". That is the
capacity version. Proposed: "Pull requests now wait most of their life for a person to
look at them. In most teams the review hours exist. The review waits because it is
nobody's planned work, the reviewer has several other things open, and nothing tells
them it is waiting. Where one or two people can judge an area, it also waits because they
cannot keep up. Every part of the system has adapted to the wait in a way that lengthens
it."

**23. PAGE:story-what-changed.** Paragraph 4012 ("Review capacity is not headcount ...
That is arithmetic") states capacity as the general case. Paragraph 4013 then says it is
not the main one. Proposed order: 4012 becomes "The queue is older than AI. LinearB's
2022 data, across 26,000 developers and before AI coding tools, put five and a half days
of an eight-day cycle in waiting for pickup and review. In most teams the review hours
exist. The review starts when the reviewer happens to look, between their own work
(E22). It is not on the sprint board (R9), the reviewer holds several items at once
(E24), and nothing tells them the request is waiting (C8). AI raised the number of pull
requests and the number of things each engineer has open, so each request waits
longer." 4013 becomes "Capacity is the second road, and it is narrower. Where one or two
people can judge changes in an area that many engineers change (C5), or where reviewers
read every line of a much larger volume of code (E1), demand does exceed what they can
review (E2). The Evidence tab has the maturity levels where each applies."

**24. PAGE:story-what-we-see.** Three bullets lag behind reworded symptoms, and the
level-2 symptoms lead. Proposed list, in this order:
"Time to the first review decision, an approval or a change request, is measured in
days, and it rose across the distribution, not only at the median." (U1; the current
"tail rose more than the median" is U2's wording.)
"Chat requests to review, and day-1, day-2, day-3 reminders, became a normal daily
pattern." (unchanged)
"Small unrelated fixes travel inside pull requests that are about something else."
(unchanged)
"Where agents write most of the code: merged pull requests per engineer per week roughly
doubled, or more, and change sets grew, the large tail most." (U3, U2; level 2)
In 4007, "comment-free approvals" becomes "approvals no human read" (U6 reworded).

**25. PAGE:story-what-we-see.** "None of them is a separate problem. They are the same
problem seen from different chairs" (4007). C18 (outside researchers) and C19
(requirements with no traced outcome) are separate causes of U11 and U12. Proposed:
"Most of them trace back to the same few causes. Two also have causes outside review:
outside researchers finding more issues (C18), and requirements with no traced outcome
(C19)."

**26. PAGE:story-objective.** "Every symptom on this page damages at least one of them"
(3995), but U3, U12, U13 and U14 are in no card. Proposed: Change flows "U1, U2, U4, U5,
U9, U13"; The people keep the capacity "U7, U8, U10, U14". Add a sentence: "U3 (PR count)
and U12 (no visible return) measure the whole system rather than one factor." The card
title "keep the capacity" could become "keep their time" to avoid the capacity frame.

**27. PAGE:story-why-some-teams.** The table (4030–4038) says low-AI teams show "few
symptoms" because "the supply did not rise, so the queue did not form". The tree says
the opposite: `NODE_LEVEL` in index.html says "Entities not listed hold at every level,
including before AI: they are scheduling, ownership and policy". That covers R2, E22,
U1, U4, U5 and U13. The "re-cut" group has no data set in `research/`. Proposed text for
4030: "Teams that use AI little still wait for review: the scheduling causes hold at
every maturity level. They show fewer of the size, depth and rework symptoms, because
the supply did not rise." Table: Low AI and unchanged policies: "The wait for review, as
before. PR count and size flat." Low AI, re-cut: "Shorter waits. Lower output." High AI,
unchanged: "This tree: the same wait, longer, plus larger PRs, shallower review and more
fixes." High AI, re-cut: "Shorter waits. Higher output. Predicted; no data set in
research/ counts these teams." 4038: "...the tree predicts waits wherever review is
unplanned work, and the size, depth and rework symptoms only where a supply rise meets
unchanged policy. The high-adoption, re-cut group would be the control; no study in
research/ measures it yet."

**28. PAGE:story-why-system-responded.** "Four adaptations appeared" (4042), but five
are listed: Batching, Triage, Parallelism, Escalation to chat, The same person on both
sides. Proposed: "Five adaptations appeared". Add to Batching (4043) the mechanism the
owner gave: "most often a PR that has been through several rounds and is nearly approved
(U13 > U5), or a lint fix the PR needs to pass its checks (C17)."

**29. PAGE:story-triage.** "Faced with a queue, reviewers take the short, low-risk pull
requests and leave the large ones to age" (4044) matches no link. Rule (`tree-pitch-sync`,
other way): "add the link to the tree with its reservations first, or drop the
sentence." Proposed: drop it, or add a link with a reservation. "Comments thin out and
approvals get quieter" becomes "more approvals are given without anyone reading the
changed lines" (U6 reworded).

**30. PITCH:C-implication, PITCH:C-proof (`short-video-hook`).** C:206 "The same three
people still have to read all of it. So the queue grows." is the capacity link. The
"one number" section shows two numbers (98% and 91%), both from 2025. Rules: "Give the
loop in short sentences, one link per sentence"; "Use one number". Proposed C:204–211:
"Writing code got fast. Getting someone to look at it didn't. / Your reviewer has their
own PR open, two agents running, and a meeting. / Your request is one notification among
CI runs and bot comments. / So it waits for their next free moment. That's tomorrow. /
While you wait, you start something else. / You add 'one more small fix' to the open PR.
It gets bigger. / The reviewer skims it. Something breaks. The fix goes into the same
queue. / And now you're the one with four things open, and someone else's PR is waiting
on you." Proof: `[Screen: "AI pull requests wait 4.6x longer before anyone picks them
up." LinearB 2026, 8.1 million PRs]`, spoken "Pull requests written with AI wait 4.6
times longer before anyone even picks them up." Links: E24 > E22, C8 > E22, E22 > U1,
U1 > E13, U1 > U5, U5 > U2, U2 > E9, E9 > E11, E11 > E12, E13 > E24. The spoken text
comes to about 185 words, about 74 seconds. The current version is 181 spoken words, 72
seconds.

**31. PAGE:story-parallelism, PAGE:story-same-person, PAGE:story-not-settled.** The
loops run through the capacity links E13 > E2 and E7 > E2. 4045 says "The queue grows
from the arrival side". 4047 says "That is the loop with the queue at its centre". 4050
says "A full queue idles engineers, and idling engineers start more work, which fills
the queue." The multitasking branch added on 7 December (R10, E24) does not appear in
the Story. Proposed for the end of 4045: "Each of them now holds several items at once,
so the next review request to them waits behind whatever they picked up meanwhile
(E24 > E22). Nobody decided this: each engineer decides alone how much to keep open, and
there is no limit (R10)." This is written as an effect of policy, per the owner. For the
last two sentences of 4047: "That is one loop through the queue: a request waits, the
author starts something else, now holds more items, and the next request to them waits
longer (U1 > E13 > E24 > E22 > U1). Where agents write most of the code, a second effect
rides on it: less checking by the author hands the reviewer a change nobody has read
(E24 > E18 > E16)." For 4050: "Waiting engineers start more work, which leaves each of
them more items to switch between, so the next request to them waits longer."

**32. PAGE:story-review-first-reading.** "Authors are not a reliable judge of how well
they know their own change" (4020) is drawn from METR, which measured speed perception.
Proposed: "Developers are not reliable judges of their own speed with AI, and the trial
above suggests the same holds for their understanding." Also add the owner's review 1
R23: "Where reviewers use agents, the agent rebuilds the context quickly, and these
links hold only where humans read the code (open reservations on E8 > U13, E16 > U13)."

**33. PAGE:story-cost.** 4056 ends "Organisations are paying for AI and the delivery
numbers have not moved". After ea83c, the same paragraph says Faros 2026 "measured the
gain", and 4055 says DORA's throughput rose. U12 now says "pays more per engineer ... flat
or worse than before the rollout". Proposed: "Organisations pay more for AI each year.
Output went up, and lead time and stability are flat or worse (U12)." In 4055, "The
people who can judge a change spend their week judging and repairing" becomes "In areas
with one or two qualified reviewers, the people who can judge a change spend their week
judging and repairing".

**34. PAGE:story-not-settled.** "One more loop is social ... which licenses more of the
same" (4051) still implies that the norm produces large PRs. E19 > U5 was removed, and
E19's only output is U6. Proposed: "when most approvals come quickly and quietly, a quick
quiet approval becomes what normal looks like, and the next one is quicker and quieter
(E19 > U6)." Rule: "Search every text that retells the tree for that claim ... Search
for the idea, not the ID." The E19 entity text still names "a large pull request". That
belongs to the entity audit, not this file.

**35. PAGE:story-conflict.** The link text "The core conflict tab" (4061) uses
`data-goto="E2"`, which opens E2 in the tree. Elsewhere the page uses
`class="tablink" data-tabto="cloud"` (index.html:4760). Proposed:
`<a href="#" class="tablink" data-tabto="cloud">The core conflict tab</a>`.

**36. PAGE:story-does-not-claim.** "The root causes are in how the gate is funded,
staffed, policed and measured" (4065) leaves out scheduling (R2, R9, R10). Proposed:
"in how the gate is scheduled, funded, staffed, policed and measured".

**37. PAGE:story-sidebar.** "U2 PR size doubled" (4086): U2 no longer says doubled
(review 1 R4). Proposed: "U2 PR size, tail grew most". The card title "The five
symptoms" is fine.

**38. PAGE:story-sidebar (claim to test).** "That review demand exceeds what the people
who can judge the changes can review" (4094) makes the capacity claim the first test.
The settling measurement on E22 > U1 already exists in OPEN. Proposed: "That pull
requests wait for the reviewer's next free moment, not for review hours. Compare the
time to the first decision on quiet days with busy days: if it is long on quiet days
too, the wait is scheduling (E22), not capacity (E2). Six numbers from your own pull
request events settle the rest: ..." Change the link to E22. This backs TOC Handbook
README line 32 (one measurement settles capacity against scheduling).

### Script structure (`spin-video-script`, `pitch-diagnosis`)

**39. PITCH:header.** "Draft 1, 2 December 2026" and "Every number below is checked
against its source" (pitch.md:3, 8). The draft predates reviews 1 and 2, and finding 1
falsifies the second sentence. The word counts also differ: A is 746 spoken words
(about 5.0 minutes; header says ~770), B is 480 (3.2 minutes; ~490), C is 181 spoken
(72 seconds). Proposed: "Draft 1, 2 December 2026; not yet updated for review 2
(capacity is usually ample) or the scheduling branch." Change the second sentence once
findings 1–8 are settled.

**40. PITCH:live-meeting (`pitch-diagnosis`).** The file has only read-aloud scripts.
The skill says "Do not script a live meeting word for word" and "One branch per
meeting". For a meeting with an engineering leader, the scheduling branch gives one
question per link. R9 > R2: "Where do the reviews your engineers owe show up: board,
stand-up, or only GitHub?" E24 > E22: "How many things does a reviewer have open when a
request lands?" E22 > U1: "Is the first decision faster on a quiet day than on a busy
one?" U1 > E13: "What do authors do while they wait?" U1 > U5: "What goes into a PR that
is nearly approved?" Need-payoff: "If a first decision came the same day, what would
change in your week?" Proposed: add this as a short section after Version B. The
delivery notes already cover layers 0 and 2 from the updated skill.

**41. PITCH:B-implication.** "The senior engineers spend their week reading other
people's diffs instead of designing" (B:147) and "senior engineers designing again"
(B:170) rest on U8, which has an open reservation and is contested in review 1 R9.
Proposed B:147: "Where one or two people can judge a part of the code, they spend their
week reading other people's diffs instead of designing." Proposed B:170: "shorter lead
time and fewer incidents."

```json
[
{"skill":"pitch-claims-table","key":"PITCH:A-situation","severity":"consider","rule":"Use the source's number with its precision","finding":"Octoverse tripling is over two years, not one; also B:118 and Story 4011 and the EVIDENCE entry","proposed":"A:28 'Merged pull requests on GitHub more than tripled in two years.' B:118 'merged pull requests more than tripled in two years, to 1.3 billion in the last twelve months.' index.html:4011 'more than triple the number two years earlier'","source":"research/html/octoverse-2026.html ('more than three times where they stood two years ago. Merged pull requests more than tripled to 1.3 billion over the same period'); pitch.md:28,119; index.html:4011"},
{"skill":"pitch-claims-table","key":"PITCH:A-implication","severity":"consider","rule":"Is there newer data that cuts against it?","finding":"Spoken lines use Faros 2025 98%/154%/91%; Faros 2026 gives +16.2%/+51.3%/+441%; 91% is elapsed time including wait; also B:142, C:215, Story 4011, 4043","proposed":"A:58 'Faros's 2026 data from 22,000 developers: on high-adoption teams, PRs were 51.3% larger.' B:142 '51.3% larger'. Story 4043 'rose 154% on the teams Faros measured in 2025, and 51.3% in its 2026 data'","source":"research/text/sources/dora-2025-faros-takeaways.txt:231-233; pitch.md:58,142,215"},
{"skill":"pitch-claims-table","key":"PITCH:B-problem","severity":"consider","rule":"Is the claim about the tail or the median?","finding":"5.3x used as capacity evidence; same vendor says AI PRs are reviewed 2x faster once picked up","proposed":"'LinearB's 2026 benchmarks: AI-generated pull requests wait 4.6 times longer before anyone picks them up, and once picked up they are reviewed twice as fast.'","source":"research/text/sources/linearb-benchmarks-2026.txt:169; pitch.md:126"},
{"skill":"pitch-claims-table","key":"PITCH:B-implication","severity":"consider","rule":"If the limit makes the line misleading as spoken, change the line, not the limit","finding":"70.8% spoken as current; 78.3% recovery in the table is not in any saved source; CI success is not incidents","proposed":"Delete B:144-145 CircleCI sentence; index.html:4056 'fell to 70.8% in September 2025'; table limit 'Data from September 2025; later quarters not found'","source":"research/text/sources/circleci-2026-sod.txt:415; research/skill-audit/loop-report.md:404"},
{"skill":"pitch-claims-table","key":"PITCH:A-implication","severity":"consider","rule":"Use the source's number with its precision","finding":"Anthropic 17% does not match EVIDENCE '50% against 65%'; quiz was on the library, not 'the code they had just written'","proposed":"Check the source; if points, '17 percentage points lower'; A:83 'on a quiz about the library they had just used'; Story 4020 'about the library they had used minutes earlier'","source":"pitch.md:82; index.html:4020"},
{"skill":"pitch-claims-table","key":"PITCH:B-problem","severity":"consider","rule":"Use the source's number with its precision","finding":"Bacchelli and Bird found 'understanding the submitted change'; 'the reason' is one developer's quote","proposed":"A:67 'Nothing came up as clearly as understanding the change. One senior developer put it as understanding the reason for it.' B:131 'the hardest part was understanding the change'","source":"index.html:502; pitch.md:67,130"},
{"skill":"pitch-claims-table","key":"PITCH:B-obvious-answers","severity":"consider","rule":"If the limit makes the line misleading as spoken, change the line, not the limit","finding":"Line says SOC 2 auditors ask for approval; the pitch's own table says SOC 2 is not a published rule","proposed":"'...and PCI DSS requirement 6.5.1 asks for approval by authorized parties.'","source":"pitch.md:161,271; research/text/pci-dss-4.0.1.txt:5280"},
{"skill":"pitch-claims-table","key":"PITCH:A-problem","severity":"consider","rule":"The limit is the answer to the first objection a skeptic will raise","finding":"'A request on day three looks exactly like day zero' ignores GitHub team scheduled reminders (not in research/; from my knowledge)","proposed":"Verify in GitHub docs; if confirmed: 'in GitHub's own inbox, a request on day three looks like it did on day zero, unless someone set up scheduled reminders.'","source":"pitch.md:41; index.html:4046"},
{"skill":"pitch-claims-table","key":"PITCH:A-situation","severity":"consider","rule":"Is there newer data that cuts against it?","finding":"'A year ago the slow part was writing' conflicts with pre-AI waiting data and the Story's 'pattern predates AI'","proposed":"A:24 'Two years ago, a pull request already spent most of its life waiting. LinearB's 2022 data across 26,000 developers put five and a half days of an eight-day cycle in waiting for pickup and review.' Story 4026 first sentence 'A year ago, writing took long enough that the wait for review was a smaller share of lead time, though already most of it at many teams.'","source":"research/talks/notes/notes-devinterrupted.md:293-310; index.html:4026"},
{"skill":"tree-pitch-sync","key":"PITCH:A-problem","severity":"consider","rule":"Rewrite each sentence to a claim that still holds, or delete it","finding":"'The same three people' (A:44,61,79; C:206; Story 4023) contradicts review 1 R9 and review 2 R5","proposed":"A:44 'In some parts of the code, every one of those pings lands on the same one or two people.' A:79-80 'In some parts of the code, one or two people can judge a change and many engineers change it. There, they read diffs all week instead of designing and teaching.' Story 4023 'In areas with one or two qualified reviewers, the seniors who could teach...'","source":"reviews/2026-12-03-evgeny-partial.md:79; reviews/2026-12-06-evgeny-partial.md:100"},
{"skill":"tree-pitch-sync","key":"PITCH:B-problem","severity":"consider","rule":"Rewrite each sentence to a claim that still holds","finding":"B:124-128 tells capacity (E1>E2>E3) as the general case; review 2 limits E2 to two cases","proposed":"'In most companies, every one of those changes still needs a person's approval before it ships. That approval rarely waits for reading time. LinearB's 2026 benchmarks: AI-generated pull requests wait 4.6 times longer before anyone picks them up, and once picked up they are reviewed twice as fast. The reviewers are on their own changes and their own agents. Reviews are on no sprint board, and nothing in the code host tells a reviewer that a request has waited three days. In the parts of the code where one or two people can judge a change, there also are not enough of them.'","source":"pitch.md:124-128"},
{"skill":"tree-pitch-sync","key":"PITCH:B-problem","severity":"consider","rule":"Rewrite each sentence to a claim that still holds","finding":"'output rises and reading time falls' is the capacity reading of C7>E2","proposed":"'The same people are on both sides. An engineer running four agents is also a reviewer, and a review request waits behind those four sessions.'","source":"pitch.md:135-137"},
{"skill":"spin-video-script","key":"PITCH:A-need-payoff","severity":"consider","rule":"Don't state the value for them","finding":"'two days a week back' is our unsourced number","proposed":"'If the people who know the code had their design time back?' (pause)","source":"pitch.md:98"},
{"skill":"tree-pitch-sync","key":"PITCH:A-implication","severity":"consider","rule":"Rewrite each sentence to a claim that still holds","finding":"'Their own output is what they get credit for' rests on removed R1>R2","proposed":"'Count the hats. The engineer running four agents is also a reviewer someone is waiting on. Four threads means four things to switch between, and a review request waits behind whichever one finishes next. Their own tickets are on the sprint board and come up at stand-up. The reviews they owe are only in GitHub, and come up at neither. Nobody set a limit on how many threads anyone keeps open, so nobody chose this. The setup produces it.'","source":"pitch.md:61-65; reviews/2026-12-06-evgeny-partial.md:19"},
{"skill":"tree-pitch-sync","key":"PITCH:A-implication","severity":"consider","rule":"Every causal sentence matches a link that is still in the tree","finding":"No sentence for E22, the main road to the queue","proposed":"After A:51: 'Nobody is idle in those three days. Your reviewer has their own changes, two agent sessions and a meeting. Your request is one more notification, so it waits for their next free moment. On a team spread over time zones, that is tomorrow.' After A:54: 'And now the author is the busy reviewer for someone else's request.'","source":"pitch.md:51-54"},
{"skill":"tree-pitch-sync","key":"PITCH:A-situation","severity":"consider","rule":"Every causal sentence matches a link that is still in the tree","finding":"Version A's branch is mostly level 2; most listeners are at level 0-1","proposed":"Lead with level-0 waits (U1,U4,U5,E22,R2,R9); introduce agent material with 'On teams where agents write most of the code'; B:167 'every engineering organisation that pays for AI coding tools'; Story 4019 prepend 'On teams where agents write most of the code (maturity level 2 and up), '","source":"pitch.md:26,167; index.html:4019"},
{"skill":"spin-video-script","key":"PITCH:A-close","severity":"consider","rule":"End on the asymmetry the solution must answer","finding":"'one senior person, reading every line' contradicts U6 and C13; review 2 says reading is not what runs out","proposed":"Owner chooses: (a) '...and it is still done the same way: by one person, after the fact, when they get to it.' (b) 'Writing a change takes minutes now. Getting a person to look at it still takes days, because a review is nobody's planned work and nothing tells the reviewer it is waiting.' Same for C:204 and index.html:4010","source":"pitch.md:106-108,252"},
{"skill":"tree-pitch-sync","key":"PITCH:A-problem","severity":"consider","rule":"Search every text that retells the tree for that claim","finding":"Chat explanation omits C15, which the owner called the main reason","proposed":"Before A:41 'Because chat is where your engineers already look between tasks, and GitHub's notification list is where nobody looks.' Story 4046 add 'The simpler reason, from the reviewer interviews: chat is where engineers look between tasks, and the review tool's notification list is not (C15).'","source":"reviews/2026-12-03-evgeny-partial.md:140"},
{"skill":"tree-pitch-sync","key":"PITCH:A-problem","severity":"consider","rule":"Update counts and lists that name entities","finding":"'first real review' predates U1's definition","proposed":"'its first approval or change request'","source":"pitch.md:34"},
{"skill":"spin-video-script","key":"PITCH:B-obvious-answers","severity":"consider","rule":"a section on why the obvious fixes don't close the gap","finding":"Hiring argument is capacity-based; reminders, the obvious fix under scheduling, are not addressed","proposed":"'Hiring more reviewers adds review hours that most teams already have; the requests are waiting for attention, not for hours. Reminders help. In Microsoft's Nudge trial, a notification cut the resolution time of overdue pull requests by 60%, and the nudged ones still took 77 hours on average.'","source":"research/text/maddila-2022-nudge.txt; pitch.md:158"},
{"skill":"tree-pitch-sync","key":"PITCH:delivery-notes","severity":"consider","rule":"Check the branch written in the delivery notes. Each step must still be a link in the tree.","finding":"U2>E16, E16>E9, E12>U8, E17>U12 are not links; same branch in spin-video-script SKILL.md","proposed":"'Version A follows R9 > R2 > E22 > U1 > E13 > E24 > E22 (the loop); then U1 > U5 > U2 > E9 > E11 > E12, E11 > U11 > U12 and U1 > U9 > U12; and U1 > U4 with C8 > E22 and C15 > U4. C5 > E2 only for areas with one or two qualified reviewers. E22 > U1, E24 > E22, R9 > R2, R10 > E24 and C15 > U4 carry open reservations.'","source":"pitch.md:243; .agents/skills/spin-video-script/SKILL.md"},
{"skill":"tree-pitch-sync","key":"PAGE:story-problem","severity":"consider","rule":"Rewrite each sentence to a claim that still holds","finding":"Lede states capacity as the problem","proposed":"'Pull requests now wait most of their life for a person to look at them. In most teams the review hours exist. The review waits because it is nobody's planned work, the reviewer has several other things open, and nothing tells them it is waiting. Where one or two people can judge an area, it also waits because they cannot keep up. Every part of the system has adapted to the wait in a way that lengthens it.'","source":"index.html:3997"},
{"skill":"tree-pitch-sync","key":"PAGE:story-what-changed","severity":"consider","rule":"Rewrite each sentence to a claim that still holds","finding":"4012 states capacity as general; 4013 corrects it","proposed":"4012: 'The queue is older than AI. LinearB's 2022 data, across 26,000 developers and before AI coding tools, put five and a half days of an eight-day cycle in waiting for pickup and review. In most teams the review hours exist. The review starts when the reviewer happens to look, between their own work (E22). It is not on the sprint board (R9), the reviewer holds several items at once (E24), and nothing tells them the request is waiting (C8). AI raised the number of pull requests and the number of things each engineer has open, so each request waits longer.' 4013: 'Capacity is the second road, and it is narrower. Where one or two people can judge changes in an area that many engineers change (C5), or where reviewers read every line of a much larger volume of code (E1), demand does exceed what they can review (E2). The Evidence tab has the maturity levels where each applies.'","source":"index.html:4012-4013"},
{"skill":"tree-pitch-sync","key":"PAGE:story-what-we-see","severity":"consider","rule":"Update counts and lists that name entities","finding":"U1 bullet uses U2's tail wording; U3 bullet drops 'per engineer per week, or more'; 'comment-free approvals' is U6's old wording; level-2 symptoms lead","proposed":"Order U1, U4, U5, then 'Where agents write most of the code: merged pull requests per engineer per week roughly doubled, or more, and change sets grew, the large tail most.' U1 bullet: 'is measured in days, and it rose across the distribution, not only at the median.' 4007 'approvals no human read'","source":"index.html:4001-4007"},
{"skill":"tree-pitch-sync","key":"PAGE:story-what-we-see","severity":"consider","rule":"Rewrite each sentence to a claim that still holds","finding":"'None of them is a separate problem' ignores C18 and C19","proposed":"'Most of them trace back to the same few causes. Two also have causes outside review: outside researchers finding more issues (C18), and requirements with no traced outcome (C19).'","source":"index.html:4007"},
{"skill":"tree-pitch-sync","key":"PAGE:story-objective","severity":"consider","rule":"Update counts and lists that name entities","finding":"U3, U12, U13, U14 in no card although 'every symptom' is claimed","proposed":"Change flows: U1, U2, U4, U5, U9, U13; people: U7, U8, U10, U14; add 'U3 (PR count) and U12 (no visible return) measure the whole system rather than one factor.'","source":"index.html:3990-3995"},
{"skill":"tree-pitch-sync","key":"PAGE:story-why-some-teams","severity":"consider","rule":"Rewrite each sentence to a claim that still holds","finding":"'Low AI use: few symptoms' contradicts NODE_LEVEL (untagged entities hold before AI); re-cut group has no data","proposed":"4030 'Teams that use AI little still wait for review: the scheduling causes hold at every maturity level. They show fewer of the size, depth and rework symptoms, because the supply did not rise.' Table: low/unchanged 'The wait for review, as before. PR count and size flat.'; low/re-cut 'Shorter waits. Lower output.'; high/unchanged 'This tree: the same wait, longer, plus larger PRs, shallower review and more fixes.'; high/re-cut 'Shorter waits. Higher output. Predicted; no data set in research/ counts these teams.' 4038 as in finding 27","source":"index.html:4030-4038, 2213-2214"},
{"skill":"tree-pitch-sync","key":"PAGE:story-why-system-responded","severity":"consider","rule":"Update counts and lists that name entities","finding":"'Four adaptations' with five listed; batching omits owner's mechanism","proposed":"'Five adaptations appeared'; add to 4043 'most often a PR that has been through several rounds and is nearly approved (U13 > U5), or a lint fix the PR needs to pass its checks (C17).'","source":"index.html:4042-4043"},
{"skill":"tree-pitch-sync","key":"PAGE:story-triage","severity":"consider","rule":"add the link to the tree with its reservations first, or drop the sentence","finding":"Triage sentence matches no link; 'approvals get quieter' is old U6 wording","proposed":"Drop 'Faced with a queue, reviewers take the short, low-risk pull requests and leave the large ones to age.'; 'more approvals are given without anyone reading the changed lines'","source":"index.html:4044"},
{"skill":"short-video-hook","key":"PITCH:C-implication","severity":"consider","rule":"Give the loop in short sentences, one link per sentence; Use one number","finding":"Loop uses the capacity link ('same three people'); proof shows two 2025 numbers","proposed":"'Writing code got fast. Getting someone to look at it didn't. / Your reviewer has their own PR open, two agents running, and a meeting. / Your request is one notification among CI runs and bot comments. / So it waits for their next free moment. That's tomorrow. / While you wait, you start something else. / You add one more small fix to the open PR. It gets bigger. / The reviewer skims it. Something breaks. The fix goes into the same queue. / And now you're the one with four things open, and someone else's PR is waiting on you.' Proof: [Screen: 'AI pull requests wait 4.6x longer before anyone picks them up.' LinearB 2026, 8.1 million PRs]","source":"pitch.md:204-218"},
{"skill":"tree-pitch-sync","key":"PAGE:story-same-person","severity":"consider","rule":"Rewrite each sentence to a claim that still holds","finding":"Loops run through capacity links E13>E2, E7>E2; R10/E24 branch absent from the Story","proposed":"End of 4045: 'Each of them now holds several items at once, so the next review request to them waits behind whatever they picked up meanwhile (E24 > E22). Nobody decided this: each engineer decides alone how much to keep open, and there is no limit (R10).' 4047 last two sentences: 'That is one loop through the queue: a request waits, the author starts something else, now holds more items, and the next request to them waits longer (U1 > E13 > E24 > E22 > U1). Where agents write most of the code, a second effect rides on it: less checking by the author hands the reviewer a change nobody has read (E24 > E18 > E16).' 4050: 'Waiting engineers start more work, which leaves each of them more items to switch between, so the next request to them waits longer.'","source":"index.html:4045,4047,4050"},
{"skill":"pitch-claims-table","key":"PAGE:story-review-first-reading","severity":"consider","rule":"Do the authors themselves warn against a reading?","finding":"METR measured speed perception, not knowledge of one's change; R23 caveat missing","proposed":"'Developers are not reliable judges of their own speed with AI, and the trial above suggests the same holds for their understanding.' Add: 'Where reviewers use agents, the agent rebuilds the context quickly, and these links hold only where humans read the code (open reservations on E8 > U13, E16 > U13).'","source":"index.html:4020"},
{"skill":"pitch-claims-table","key":"PAGE:story-cost","severity":"consider","rule":"If the limit makes the line misleading as spoken, change the line","finding":"'delivery numbers have not moved' contradicts Faros 2026 and DORA throughput in the same section","proposed":"'Organisations pay more for AI each year. Output went up, and lead time and stability are flat or worse (U12).' 4055: 'In areas with one or two qualified reviewers, the people who can judge a change spend their week judging and repairing'","source":"index.html:4055-4056"},
{"skill":"tree-pitch-sync","key":"PAGE:story-not-settled","severity":"consider","rule":"Search for the idea, not the ID","finding":"Social loop implies norm drives large PRs; E19>U5 removed, only E19>U6 remains","proposed":"'when most approvals come quickly and quietly, a quick quiet approval becomes what normal looks like, and the next one is quicker and quieter (E19 > U6).'","source":"index.html:4051"},
{"skill":"tree-pitch-sync","key":"PAGE:story-conflict","severity":"consider","rule":"Search every text that retells the tree","finding":"'The core conflict tab' link opens E2 in the tree, not the cloud tab","proposed":"<a href=\"#\" class=\"tablink\" data-tabto=\"cloud\">The core conflict tab</a>","source":"index.html:4061, 4760"},
{"skill":"tree-pitch-sync","key":"PAGE:story-does-not-claim","severity":"consider","rule":"Update counts and lists that name entities","finding":"Root-cause list omits scheduling (R2, R9, R10)","proposed":"'in how the gate is scheduled, funded, staffed, policed and measured'","source":"index.html:4065"},
{"skill":"tree-pitch-sync","key":"PAGE:story-sidebar","severity":"consider","rule":"Update counts and lists that name entities","finding":"'U2 PR size doubled'; U2 no longer says doubled","proposed":"'U2 PR size, tail grew most'","source":"index.html:4086"},
{"skill":"tree-pitch-sync","key":"PAGE:story-sidebar","severity":"consider","rule":"Rewrite each sentence to a claim that still holds","finding":"Claim to test first is the capacity claim","proposed":"'That pull requests wait for the reviewer's next free moment, not for review hours. Compare the time to the first decision on quiet days with busy days: if it is long on quiet days too, the wait is scheduling (E22), not capacity (E2). Six numbers from your own pull request events settle the rest: ...' and link to E22","source":"index.html:4094; OPEN E22>U1"},
{"skill":"spin-video-script","key":"PITCH:header","severity":"consider","rule":"At 150 words a minute, give the word count and duration for each version","finding":"Header predates reviews; 'every number checked' is false after finding 1; counts are A 746, B 480, C 181 spoken","proposed":"'Draft 1, 2 December 2026; not yet updated for review 2 (capacity is usually ample) or the scheduling branch.' Fix counts: A ~746 words, 5.0 min; B ~480, 3.2 min; C ~181 spoken, 72 s","source":"pitch.md:3,8,20,114,178"},
{"skill":"pitch-diagnosis","key":"PITCH:live-meeting","severity":"consider","rule":"Do not script a live meeting word for word; One branch per meeting","finding":"No live-meeting question sequence; only read-aloud scripts","proposed":"Add a section: R9>R2 'Where do the reviews your engineers owe show up: board, stand-up, or only GitHub?'; E24>E22 'How many things does a reviewer have open when a request lands?'; E22>U1 'Is the first decision faster on a quiet day than on a busy one?'; U1>E13 'What do authors do while they wait?'; U1>U5 'What goes into a PR that is nearly approved?'; need-payoff 'If a first decision came the same day, what would change in your week?'","source":"pitch.md"},
{"skill":"tree-pitch-sync","key":"PITCH:B-implication","severity":"consider","rule":"Rewrite each sentence to a claim that still holds","finding":"Seniors 'spend their week reading diffs' and 'designing again' rest on contested U8; 'almost every change read and approved' contradicts U6 and published review shares","proposed":"B:147 'Where one or two people can judge a part of the code, they spend their week reading other people's diffs instead of designing.' B:170 'shorter lead time and fewer incidents.' B:124 see the PITCH:B-problem replacement","source":"pitch.md:124,147,170"}
]
```
