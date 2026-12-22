# Research gaps, round 2: research-fold-in and source-extraction

Skills: `research-fold-in`, `source-extraction`. Checked 7 December 2026 against the
uncommitted tree on top of 2f533 (dump regenerated: 68 entities, 126 links).

## Summary

Items checked: 9 entities (C8, C9, C11, C15, C25, C26, E22, U1, U4), the core conflict
(CLOUD), 26 links into or out of those entities, 18 open reservations on those links, and
`research/frt-candidates.md`. Material searched for round 2: all transcripts in
`research/text/talks/` (grep for direct messages, pings, Slack, notifications, team leads,
reviewer concentration, review timing), the talk notes, `branches.md` sections 1, 3 and 4,
TOC Handbook notes parts 1, 3, 5 and 6 and their README, and the local texts of Nudge
(Maddila 2022), Markey 2000, Faros 2026, He et al. (arXiv 2607.01904) and the LeadDev 2026
report. Every quotation below was read in the transcript or source text, not only in the
notes.

Round-1 findings (48 JSON rows): 0 fixed, 48 still open, 0 obsolete. Commit 2f533 applied
none of them. Finding 26 is partly taken up: C25 and C25 > E22 now exist, in the owner's
wording, not the handbook notes' wording.

New findings: 15. 6 fix, 8 consider, 1 question.

The three most important new ones:

1. **O:C26>U1 tests C11's variable, not C26's.** Its measurement compares code-host
   requests to one named person against requests to a team. O:C11>U1 runs the same
   comparison with the opposite prediction. Whatever the result, one of the two links
   drops. Neither test sees whether the chat message was private, which is what C26
   claims. Proposed replacement measurement below (finding 1).
2. **C25, the norm behind want 2, has only the owner's word, and three sources in
   `research/` describe it.** DevCycle (pHmgr2dCQak 00:13:34, 2023): "if you're between
   tickets go check out some PRs". A LeadDev tech lead (bgGpPWBy3pc 00:09:32) reviews at
   the start of each day before writing code. The TOC Handbook (Cox, ch. 38, line 38080)
   gives "Try to finish what you are doing before starting the new activity". Two sources
   show teams where C25 is not the norm. A Credit Karma tech lead says "drop what you're
   doing" within a reasonable time (hrglWdu9HiA 00:31:26). bgGpPWBy3pc 00:08:43 describes
   teams that expect a response "within a few minutes" and others "within the week".
3. **Nudge sent its reminders through the code host's ordinary notifications, and they
   still cut PR lifetime by 60.62%.** That runs against C8 > C15, which says noise makes
   people stop opening those views. In Nudge section 9.2, reminders are PR comments that
   produce email notifications, "no different from other notifications". The tree cites
   Nudge only in support of C8.

## Round-1 status

All still open. Keys and one line each; the proposed text is in `research-gaps.md`.

| # | Key | Status |
|---|---|---|
| 1 | N:R6 | still open: no Intercom, Chainguard or Thoughtworks case on R6 or O:R6>R3 |
| 2 | L:R6>R3 | still open (question) |
| 3 | PITCH:Why the obvious answers don't close it | still open: `pitch.md:159-160` unchanged |
| 4 | L:U2>E7, L:E7>U13, L:E7>E2, L:C7>E2, L:E3>U1 | still open: all five still cite Faros 2025 "91%" |
| 5 | N:E7 | still open: no LinearB 194/252 figure |
| 6 | N:U13 | still open: He et al. rounds result absent |
| 7 | L:E21>U13 | still open |
| 8, 9 | L:E9>E11 | still open: no "against" evidence, no OPEN entry |
| 10 | N:U11 | still open |
| 11 | N:U6 | still open: first measure is still "approvals with zero human comments" |
| 12 | N:E16 | still open |
| 13 | N:E18 | still open |
| 14 | N:C5 | still open |
| 15 | N:U8 | still open |
| 16 | N:U7 | still open |
| 17 | L:U13>U6 | still open |
| 18 | N:E21 | still open: Uber blog cited, Uber talk and OpenAI not |
| 19 | N:E19 | still open |
| 20 | N:R2 | still open |
| 21 | N:R9 | still open |
| 22 | O:C24>E2 | still open: still says "Only one vendor reports this path" |
| 23 | N:U10 | still open |
| 24 | O:E15>U13 | still open |
| 25 | PAGE:Evidence (GitClear, Mark 2005 rows) | still open |
| 26 | N:E24 (handbook part-file proposals) | still open; C25 and C25 > E22 added in the owner's wording; C25 > C15, C8+C15 > E13 and the rest not taken up |
| 27 | N:U1 (DORA 2024) | still open |
| 28 | L:R1>E1 | still open |
| 29 | L:C13>U6 | still open |
| 30 | L:U5>U2 | still open |
| 31 | L:C3>E8 | still open |
| 32 | N:U1 (unowned agent PRs) | still open (question); finding 12 below adds a third source |
| 33 | N:C23 (QA) | still open (question) |
| 34 | source extraction, 10 rows | still open: no new file in `text/` or `text/sources/`; `MERGED.md:33` confirms the Anthropic page is still not saved |
| 35 | PAGE:Evidence (README rows for partial files) | still open |

## New findings by item

### N:C26, L:C26>U1, O:C26>U1, O:C11>U1

**1 (fix).** Rule: "Supports a new cause measured in another setting: add the entity with
an open reservation; see `settling-measurement`." The reservation must test the new cause.
O:C26>U1 compares time to first review for PRs "whose only requested reviewer is one named
person with those requested from a team". O:C11>U1 compares the same two groups and
predicts the opposite. Every result therefore drops or reverses one of the two links.
C26's claim is that the chat message is private, so no teammate sees it, and
`review_requested` events do not record that. A team request can come with a private
message, and a named request can come with a channel post. The `rv` field on C26 > U1 says
"both can hold, and they push in the same direction". Under the two drop rules as written,
both links cannot survive.

Proposed `me` for O:C26>U1: "For two weeks, match each pull request's `review_requested`
event against the team channel export: did a message naming the pull request appear in the
channel within an hour? Compare time to first review for pull requests with a channel post
and those without one, at the same size, reported for the team without names. Pull
requests with no channel post were asked for privately or not at all. If those without a
channel post are picked up as fast or faster, drop this link." Use the same comparison in
C26's `falsify` and C26 > U1's `pe` in place of "only requested reviewer is the team
leader". Code-host data cannot tell who leads the team without naming a person.

### N:U4

**2 (fix).** Rule: "Confirms a link: add the source to that link's evidence". U4's `ev`
holds only a measurement recipe ("Channel export. Count …"). Sources in `research/` show
review requests and reminders in chat at companies at maturity level 0 or 1:

- Capital One (rT2Del5pwg4 00:12:04): "Slack message to a team channel and say, 'Hey,
  could one of the 10 of you review my PR?'". Also 00:12:54: "What I rely on mostly is
  people telling me in Slack, I'm ready for you to review my PR again, which is a terrible
  and inefficient system."
- DevCycle (pHmgr2dCQak 00:14:22, 2023): "within their team slack channels whenever a PR
  is ready they will post it to the channel".
- ThePrimeagen (UfzrF6Vwcy8 00:06:18, pre-AI opinion): "if I ping you on slack and you're
  like yeah I'll get to it and then days later you still haven't got to it".
- Pluralsight Flow panel (hrglWdu9HiA 00:22:05, about 2021–2022): in remote work you
  cannot "turn around and say hey what's going on with this one". This is a reason
  requests move to chat. Bacchelli and Bird's in-person visits, cited on C8 > U4, are the
  office form of the same thing.

Add to U4 `ev`: "Capital One (rT2Del5pwg4 00:12:04, 00:12:54): requests posted to a team
channel, and re-review requests by Slack message. DevCycle (pHmgr2dCQak 00:14:22, 2023):
ready PRs posted to the team channel. ThePrimeagen (UfzrF6Vwcy8 00:06:18, opinion):
Slack pings answered 'I'll get to it', then nothing for days." Add the remote-work point
to L:C8>U4 `ad`.

### N:C25, L:C25>E22, O:C25>E22

**3 (fix).** Rule: "Confirms a link: add the source to that link's evidence". C25 and
C25 > E22 cite only "Owner (7 December 2026)". Sources in `research/`:

- DevCycle (pHmgr2dCQak 00:13:34, 2023, small company): "there's always the process of
  like if if you're between tickets go check out some PRS". This is C25's norm at another
  company, before agents.
- Ren, a tech lead on a LeadDev webinar (bgGpPWBy3pc 00:08:43–00:09:32, about 2024): "I
  like to set aside time in the morning every day to kind of go through my GitHub hub
  notifications and start my day by kind of reviewing the PRs that have come in … before
  I start writing code myself". This is a review at a task boundary, the start of the day.
- Cox, TOC Handbook ch. 38 (`text/cox-schleier-2010-toc-handbook.txt:38080`): "Try to
  finish what you are doing before starting the new activity". Line 38260: "The key is
  always to have the next highest priority activities available". The handbook notes
  (`notes-toc-handbook/part3-daily-mgmt-personal.md:138`) proposed a C25 from these lines.

Counter-evidence. C25 is not every team's norm:

- Victor, Credit Karma tech lead (hrglWdu9HiA 00:31:26, about 2021–2022): "if someone
  needs a code review … drop what you're doing and go and help them and unblock them",
  "within a reasonable amount of time".
- bgGpPWBy3pc 00:08:43: "I've worked on teams where the expectation was like everyone is
  kind of looking at their … GitHub notifications live … within a few minutes. I've worked
  on teams where as long as it was within the week".

Add to C25 `ev`: "DevCycle (pHmgr2dCQak 00:13:34, 2023): 'if you're between tickets go
check out some PRs'. A LeadDev tech lead (bgGpPWBy3pc 00:09:32) reviews each morning
before writing code. Cox, TOC Handbook ch. 38 (38080): 'Try to finish what you are doing
before starting the new activity'. Against: other teams expect a review within minutes
(bgGpPWBy3pc 00:08:43) or ask people to drop what they are doing within a reasonable time
(hrglWdu9HiA 00:31:26)." Add the DevCycle line to L:C25>E22 `en`.

### CLOUD

**4 (consider).** Rule: "Confirms a link: add the source". The owner's cloud matches the
reviewer's dilemma in `notes-toc-handbook/part3-daily-mgmt-personal.md:165-184`
(proposal 7). There, D′ is "Finish my current task or agent session, then review". Its
injection is "when an agent session starts, the next item is the oldest waiting review",
which is want 2. It also confirms README proposal 1 (`notes-toc-handbook/README.md:52-57`):
both sides of the conflict concern the same people's hours. Sources the Core conflict tab
could cite:

- Conflict at a typical team (bgGpPWBy3pc 00:16:48, about 2024): "engineers who expect
  immediate PR reviews and obviously this causes friction between team members".
- Want 1: Cox ch. 38, 38080 (quoted in finding 3).
- Need 1: Cox ch. 38, 38076: "Unless wait time is involved in an activity, focusing on one
  activity at a time usually reduces the time involved". The handbook's single-task rule
  exempts waiting, and an agent run is waiting for the engineer. The relay-runner rule
  (36731, already on E24 > E22) says the same: switch only while blocked. Need 1 says "full
  attention … across as many agent sessions as it takes". Whether that need allows a review
  while an agent runs is the owner's reading. If it does, that belongs in
  `frt-candidates.md`, not in the tree.

The part 3 cloud also lists its assumptions; the B–D, C–D′ and D–D′ arrows name C11, R1,
C22 and C8. Check them against the tab's arrow table.

### N:C8, L:C8>C15, O:C8>C15

**5 (consider).** Rule: "Contradicts a link: remove the link, re-point what is still
supported". Nudge (`text/maddila-2022-nudge.txt`, section 9.2): "Nudge uses the existing
functionality in Azure DevOps to remind the actors by adding comments to the pull request.
These comments would result in email notifications … This lightweight workflow is no
different from other notifications which are sent when a reviewer is added". The reminder
went one time to the identified blocker. It cut average lifetime of overdue PRs from 197 to
77 hours (`branches.md:31-35`). Reminders that carry the PR's age, sent to a named person
through the code host's ordinary notifications, were acted on at Microsoft (pre-AI, 147
repositories). This supports C8's second clause, that nothing shows the wait or escalates
it. It runs against C8 > C15: noise did not stop people reading a notification that
carried the PR's age. It does not settle the link, because Nudge reports no comparison of
code host against chat.

Add to L:C8>C15 `en`: "Against: Nudge (Maddila et al., section 9.2) sent its age-based
reminder as an ordinary PR comment and email, and overdue PRs closed in 77 hours against
197. A notification that shows the wait was read through the same noise." Add to
O:C8>C15: "If a once-a-day digest of owed reviews, sent by the code host, cuts first-review
time as much as a chat message does, the noise is not what sends people to chat. Drop this
link."

**6 (fix).** Rule: "Confirms a link: add the source to that link's evidence; quote the
number". C8 says dependency-update PRs add to the noise, and only the reviewer report
supports that. Two sources:

- LinearB customer (lWCOUkFN0VE 00:16:01–00:16:49, vendor host, one unnamed customer,
  2024): "20% of all their PRS were actually coming from a bot … these PRS were just
  sitting there and now your cycle time is increasing".
- DevCycle (pHmgr2dCQak 00:10:24, 2023): "a lot of our Dora lead time metrics are being
  affected by [Dependabot] PR is just sitting around and not being looked at".

Add both to C8 `ev`, after the reviewer report's Dependabot sentence.

### N:U1, O:C8>E22, O:E22>U1

**7 (consider).** Rule: "Check the citations before you give a verdict." U1 cites Faros
2026's 156.6% rise in the wait before pickup. The report adds this at
`text/sources/faros-2026-report-pdf.txt:721`: "many organizations in this dataset use
automated workflow nudges to surface stalled work. These findings reflect environments
where teams are already intervening. Without that automation, the numbers are likely
higher." Append to U1's Faros sentence: "(many organisations in the dataset already sent
automated reminders on stalled work, per the report)". Add to O:C8>E22: "Faros 2026: the
pickup wait rose 156.6% in a dataset where many organisations already used automated
reminders. Reminders alone did not stop the rise there; the report gives no split."

**8 (consider).** Rule: "Contradicts a link … say so where readers will see it". He et
al. (`text/sources/arxiv-2607.01904-msft-2x.txt:976-983`, Table VI, post-mandate, one
company, maturity level 2): AI authorship raised pickup by +0.139 log points (about 15%)
and review lead by +0.181. Lines 963-965 add that "the pickup delay is small by comparison
with the review-lead phase". Their pickup ends at the first human review or comment, so it
starts earlier than U1's first decision. Their Figure 12 (lines 984-987) shows the 90th
percentile cycle time rising through 2025 "as volume exceeds review capacity". It then
falls in 2026 "as coverage falls and PRs increasingly bypass human review". This is a
capacity account at one level-2 company. The owner's position is that scheduling matters
more for most teams, and this does not contradict that, but U1 does not mention it. Add to
U1 `ev`: "He et al. (one company, 196,212 PRs): after a 2x AI mandate, AI-authored PRs
waited about 15% longer to first human review or comment, and spent about 20% longer from
first review to merge; the tail fell again only when PRs bypassed human review."

### N:C15, L:C15>U4

**9 (fix).** Rule: "Confirms a link: add the source to that link's evidence". C15 rests on
the reviewer report alone. DevCycle (pHmgr2dCQak 00:13:34): "generally we would use the
GitHub slack extension … graphite has a really good uh like GitHub integration for slack …
it's really good at informing you of PRs that require your attention". The team pipes
code-host notifications into chat because chat is where they look. Counter-case:
bgGpPWBy3pc 00:09:32. That tech lead reads GitHub notifications every morning, which is
what C15's `falsify` describes. Add both to C15 `ev`: "DevCycle (pHmgr2dCQak 00:13:34,
2023): review notifications are routed into Slack through the GitHub and Graphite Slack
integrations. Against: a LeadDev tech lead (bgGpPWBy3pc 00:09:32) starts each day in
GitHub's notifications."

### N:C26 (team leaders and one-person routing)

**10 (consider).** Rule: "Supports a new cause measured in another setting: add the entity
with an open reservation". No source in `research/` measures direct messages or team
leaders as default reviewers. Four sources show the same mechanism in other forms:

- TOC Handbook ch. 30 (`text/cox-schleier-2010-toc-handbook.txt:32188`): customers bypass
  the response center and call a field engineer directly when "the customer has a good,
  friendly relationship with one of the FSEs". "The smaller it is, the more it hints to a
  system that is not managed by its managers, but rather by the whims of its clients." The
  handbook notes made the review mapping already (`notes-toc-handbook/part5-services.md:62`,
  proposed E25; README proposal 7). C26 is the tree's closest entity. Cite 32188 on C26 as
  the same pattern in field service.
- Pluralsight Flow panel (hrglWdu9HiA 00:44:58–00:45:45): with the move to remote work,
  "we just kind of have those reliable go-to's", and "if they're the ones approving every
  single pr … you end up doing is actually putting all of your code through that filter".
- Capital One (rT2Del5pwg4 00:12:04). When requests go to a team channel, "one person does
  all those reviews": one reviewer has about 50, the others "three, two, five, seven".
- He et al. appendix C (`arxiv-2607.01904-msft-2x.txt:946-948`): per-reviewer means "are
  driven by a small number of very high-volume reviewers".

Capital One bears on C26 > U1 `ca`. It says the wait for a request the team can see is the
"time until anyone who can judge it is free, which is shorter when more than one person
can". At Capital One, team-channel requests went to one responsive person, so a public
request did not spread the load. Add to O:C26>U1: "Capital One (rT2Del5pwg4 00:12:04): on
teams that post requests to a channel, one person does most reviews (about 50 against 2 to
7 for the others). A public request does not by itself spread the reviews."

### N:C9

**11 (consider).** Rule: "Confirms a link". C9 says a channel "shows a status that an email
notification cannot". DevCycle (pHmgr2dCQak 00:14:22) shows such a status in use: "if
someone is going to take a look at it they drop the I emoji on it and now everyone knows
that this is being looked at and then if it's approved then they will drop like a green
check mark … there's no automations". No numbers. Add it to C9 `ev` as one team's
practice. It does not support C9 > U4's commitment mechanism, which `branches.md:149-178`
found unmeasured.

### N:C11 (unowned PRs)

**12 (question).** This adds to round-1 finding 32. The LinearB customer
(lWCOUkFN0VE 00:16:49): "who's going to do this review I have a lot of work on my plate
it's not coming from a human and these PRS were just sitting there". That makes three
sources for PRs that no human owns and that reviewers avoid: bot PRs here, agent PRs in
finding 32. Extend C11 to PRs with no human author, or add a condition?

### N:C8 (source-extraction)

**13 (fix).** Rule: "Do not leave the only copy in /tmp. A claim that cannot be re-checked
is a claim you will have to withdraw later." C8's new text rests on two product
statements: "GitHub and GitLab do list the reviews a person owes", and "GitHub delivers
review requests through the same notification inbox". No GitHub or GitLab documentation is
saved in `research/`. Save GitHub's "About notifications" page and the review-requested
filter documentation, and GitLab's "To-Do List" page. Put them in `text/sources/` with
`URL:` headers and the fetch date, and add a README row.

### PAGE:frt-candidates

**14 (consider).** This finding is not about the tree; I may not edit the file. Sources
for `research/frt-candidates.md`, "A public channel per team":

- An instance: DevCycle (pHmgr2dCQak 00:14:22, 2023). Ready PRs are posted to the team
  channel with emoji status and no automation, and the practice "bled from one team to
  another". No numbers.
- The documented risk: Capital One (rT2Del5pwg4 00:12:04), where one person does most of
  the team-channel reviews.
- A reminder candidate that works without a chat channel: Nudge (Maddila et al.), one
  age-based reminder to the identified blocker.
- A tech lead (bgGpPWBy3pc 00:20:26) moves questions sent by direct message into the
  public channel. That is about questions, not reviews.

### PAGE:research-notes

**15 (consider).** Rule: "Keep a change log in the page". `notes-toc-handbook/README.md:79-80`
says defect 13, the cloud, "is still the owner's call". The owner decided it on 7 December
(`MERGED.md:62-68`). Add a line under "Applied later": "7 December 2026: core conflict
replaced by the owner (want 2: pending reviews before new work or a new agent session); C25
and C25 > E22 added in the owner's wording. Part 3's C25 > C15 (screening notifications
sends people to chat) and C8+C15 > E13 not taken up."

## JSON

```json
[
{"skill":"research-fold-in","key":"O:C26>U1","severity":"fix","rule":"Supports a new cause measured in another setting: add the entity with an open reservation; see settling-measurement","finding":"The measurement compares single-named against team review_requested events, the same comparison as O:C11>U1 with the opposite prediction, so every result drops or reverses one of the two links; and it cannot see whether the chat message was private, which is C26's claim. C26 falsify and C26>U1 pe have the same problem.","proposed":"me: 'For two weeks, match each pull request's review_requested event against the team channel export: did a message naming the pull request appear in the channel within an hour? Compare time to first review for pull requests with a channel post and those without one, at the same size, reported for the team without names. Pull requests with no channel post were asked for privately or not at all. If those without a channel post are picked up as fast or faster, drop this link.' Use the same comparison in C26 falsify and C26>U1 pe.","source":"/tmp/crt-dump.json OPEN C26>U1, C11>U1; research/branches.md:117-145"},
{"skill":"research-fold-in","key":"N:U4","severity":"fix","rule":"Confirms a link: add the source to that link's evidence","finding":"U4 ev holds only a measurement recipe; four transcripts show review requests and reminders in chat at level 0-1 companies.","proposed":"Add to U4 ev: 'Capital One (rT2Del5pwg4 00:12:04, 00:12:54): requests posted to a team channel, and re-review requests by Slack message. DevCycle (pHmgr2dCQak 00:14:22, 2023): ready PRs posted to the team channel. ThePrimeagen (UfzrF6Vwcy8 00:06:18, opinion): Slack pings answered \"I'll get to it\", then nothing for days.' Add to L:C8>U4 ad: 'Remote work removes asking in person (hrglWdu9HiA 00:22:05).'","source":"research/text/talks/aie/rT2Del5pwg4.clean.txt:35,37; research/text/talks/devinterrupted/pHmgr2dCQak.clean.txt:37; research/text/talks/other/UfzrF6Vwcy8.clean.txt:17; research/text/talks/leaddev/hrglWdu9HiA.clean.txt:57"},
{"skill":"research-fold-in","key":"N:C25","severity":"fix","rule":"Confirms a link: add the source to that link's evidence","finding":"C25 and C25>E22 cite only the owner; DevCycle, a LeadDev tech lead and Cox ch. 38 describe the norm; two sources show teams where it is not the norm.","proposed":"Add to C25 ev: 'DevCycle (pHmgr2dCQak 00:13:34, 2023): \"if you're between tickets go check out some PRs\". A LeadDev tech lead (bgGpPWBy3pc 00:09:32) reviews each morning before writing code. Cox, TOC Handbook ch. 38 (38080): \"Try to finish what you are doing before starting the new activity\". Against: other teams expect a review within minutes (bgGpPWBy3pc 00:08:43) or ask people to drop what they are doing within a reasonable time (hrglWdu9HiA 00:31:26).' Add the DevCycle line to L:C25>E22 en.","source":"research/text/talks/devinterrupted/pHmgr2dCQak.clean.txt:35; research/text/talks/leaddev/bgGpPWBy3pc.clean.txt:23,25; research/text/talks/leaddev/hrglWdu9HiA.clean.txt:81; research/text/cox-schleier-2010-toc-handbook.txt:38080"},
{"skill":"research-fold-in","key":"CLOUD","severity":"consider","rule":"Confirms a link: add the source","finding":"The owner's cloud matches the reviewer's dilemma in handbook notes part 3 proposal 7, whose injection is want 2; it confirms TOC README proposal 1. No source is cited for the conflict or the wants. Cox 38076 exempts wait time from the single-task rule, which bears on need 1 'across agent sessions'.","proposed":"Cite on the Core conflict tab: bgGpPWBy3pc 00:16:48 (engineers who expect immediate reviews cause friction); Cox ch. 38 38080 for want 1; Cox 38076 and the relay-runner rule 36731 on need 1, stating the wait-time exemption. Check part 3 proposal 7's assumption list (C11, R1, C22, C8) against the tab's arrow table. If need 1 allows reviews during agent runs, record that in frt-candidates.md.","source":"research/notes-toc-handbook/part3-daily-mgmt-personal.md:165-184; research/text/cox-schleier-2010-toc-handbook.txt:38076; research/text/talks/leaddev/bgGpPWBy3pc.clean.txt:43"},
{"skill":"research-fold-in","key":"L:C8>C15","severity":"consider","rule":"Contradicts a link: remove the link, re-point what is still supported","finding":"Nudge's reminders went through Azure DevOps' ordinary PR comments and email, 'no different from other notifications', and overdue PRs closed in 77 hours against 197. A notification that shows the wait was read through the code host's noise. Supports C8's 'no age, no escalation' clause; runs against C8>C15.","proposed":"Add to en: 'Against: Nudge (Maddila et al., section 9.2) sent its age-based reminder as an ordinary PR comment and email, and overdue PRs closed in 77 hours against 197.' Add to O:C8>C15: 'If a once-a-day digest of owed reviews, sent by the code host, cuts first-review time as much as a chat message does, the noise is not what sends people to chat. Drop this link.'","source":"research/text/maddila-2022-nudge.txt section 9.2; research/branches.md:31-35"},
{"skill":"research-fold-in","key":"N:C8","severity":"fix","rule":"Confirms a link: add the source to that link's evidence; quote the number","finding":"The dependency-update noise rests on the reviewer report alone; two transcripts support it, one with a share.","proposed":"Add to C8 ev: 'A LinearB customer (lWCOUkFN0VE 00:16:01, vendor host, 2024): \"20% of all their PRs were actually coming from a bot\" and \"these PRs were just sitting there\". DevCycle (pHmgr2dCQak 00:10:24, 2023): Dependabot PRs \"just sitting around and not being looked at\".'","source":"research/text/talks/devinterrupted/lWCOUkFN0VE.clean.txt:41,43; research/text/talks/devinterrupted/pHmgr2dCQak.clean.txt:27"},
{"skill":"research-fold-in","key":"N:U1","severity":"consider","rule":"Check the citations before you give a verdict.","finding":"Faros 2026's 156.6% pickup rise was measured where many organisations already sent automated reminders on stalled work; U1 and O:C8>E22 do not say so.","proposed":"Append to U1's Faros sentence: '(many organisations in the dataset already sent automated reminders on stalled work, per the report)'. Add to O:C8>E22: 'Faros 2026: the pickup wait rose 156.6% in a dataset where many organisations already used automated reminders; reminders alone did not stop the rise there; the report gives no split.'","source":"research/text/sources/faros-2026-report-pdf.txt:721-723"},
{"skill":"research-fold-in","key":"N:U1","severity":"consider","rule":"Contradicts a link ... say so where readers will see it","finding":"He et al.: post-mandate pickup +0.139 log points, review lead +0.181; pickup 'small by comparison'; p90 cycle time rose as 'volume exceeds review capacity' and fell when PRs bypassed review. Not on U1.","proposed":"Add to U1 ev: 'He et al. (one company, 196,212 PRs): after a 2x AI mandate, AI-authored PRs waited about 15% longer to first human review or comment, and spent about 20% longer from first review to merge; the tail fell again only when PRs bypassed human review.'","source":"research/text/sources/arxiv-2607.01904-msft-2x.txt:963-987"},
{"skill":"research-fold-in","key":"N:C15","severity":"fix","rule":"Confirms a link: add the source to that link's evidence","finding":"C15 rests on the reviewer report alone; DevCycle pipes review notifications into Slack; a LeadDev tech lead is a counter-case.","proposed":"Add to C15 ev: 'DevCycle (pHmgr2dCQak 00:13:34, 2023): review notifications are routed into Slack through the GitHub and Graphite Slack integrations. Against: a LeadDev tech lead (bgGpPWBy3pc 00:09:32) starts each day in GitHub's notifications.'","source":"research/text/talks/devinterrupted/pHmgr2dCQak.clean.txt:35; research/text/talks/leaddev/bgGpPWBy3pc.clean.txt:25"},
{"skill":"research-fold-in","key":"N:C26","severity":"consider","rule":"Supports a new cause measured in another setting: add the entity with an open reservation","finding":"No source measures DMs or team leaders as default reviewers; the handbook (32188, bypassing the response center), a Pluralsight panel ('reliable go-to's'), Capital One (one person does most team-channel reviews) and He et al. (a few high-volume reviewers) show the same concentration. Capital One runs against C26>U1 ca ('shorter when more than one person can').","proposed":"Add to C26 ev: 'Related, other settings: TOC Handbook ch. 30 (32188): customers bypass the response center to call a field engineer they know. Pluralsight Flow panel (hrglWdu9HiA 00:44:58-00:45:45): remote teams rely on \"go-to's\" who approve every PR. No source measures review requests by direct message.' Add to O:C26>U1: 'Capital One (rT2Del5pwg4 00:12:04): on teams that post requests to a channel, one person does most reviews (about 50 against 2 to 7 for the others). A public request does not by itself spread the reviews.'","source":"research/text/cox-schleier-2010-toc-handbook.txt:32188; research/text/talks/leaddev/hrglWdu9HiA.clean.txt:115,117; research/text/talks/aie/rT2Del5pwg4.clean.txt:35; research/text/sources/arxiv-2607.01904-msft-2x.txt:946-948"},
{"skill":"research-fold-in","key":"N:C9","severity":"consider","rule":"Confirms a link: add the source","finding":"C9 says a channel shows a status email cannot; DevCycle uses emoji status on channel posts. No numbers; does not support the commitment mechanism of C9>U4.","proposed":"Add to C9 ev: 'DevCycle (pHmgr2dCQak 00:14:22, 2023): an eyes emoji marks a PR as being reviewed and a check mark as approved, with no automation.'","source":"research/text/talks/devinterrupted/pHmgr2dCQak.clean.txt:37"},
{"skill":"research-fold-in","key":"N:C11","severity":"question","rule":"Supports a new cause measured in another setting: add the entity with an open reservation","finding":"Third source for PRs no human owns and reviewers avoid: a LinearB customer's bot PRs ('who's going to do this review ... it's not coming from a human').","proposed":"Owner to decide with round-1 finding 32: extend C11 to PRs with no human author, or add a condition.","source":"research/text/talks/devinterrupted/lWCOUkFN0VE.clean.txt:43"},
{"skill":"source-extraction","key":"N:C8","severity":"fix","rule":"Do not leave the only copy in /tmp. A claim that cannot be re-checked is a claim you will have to withdraw later.","finding":"C8's new text states what GitHub and GitLab list and how GitHub delivers review requests; no product documentation is saved in research/.","proposed":"Save GitHub 'About notifications' and the review-requested filter docs, and GitLab 'To-Do List' docs, to research/text/sources/ with URL header and fetch date; add a README row.","source":""},
{"skill":"research-fold-in","key":"PAGE:frt-candidates","severity":"consider","rule":"Supports no specific link: leave it out of the tree","finding":"Sources for the public-channel candidate are in research/ and not in frt-candidates.md: an instance (DevCycle), its risk (Capital One), a reminder alternative (Nudge).","proposed":"Owner to add under 'A public channel per team': 'Instance: DevCycle (pHmgr2dCQak 00:14:22, 2023), ready PRs posted to the team channel with emoji status, spread from one team to another, no numbers. Risk: Capital One (rT2Del5pwg4 00:12:04), one person does most channel reviews. Alternative: Nudge, one age-based reminder to the identified blocker, 197 to 77 hours.'","source":"research/frt-candidates.md:7-20"},
{"skill":"research-fold-in","key":"PAGE:research-notes","severity":"consider","rule":"Keep a change log in the page.","finding":"notes-toc-handbook/README.md:79-80 still says the cloud is the owner's call; it was decided on 7 December.","proposed":"Add under 'Applied later': '7 December 2026: core conflict replaced by the owner (want 2: pending reviews before new work or a new agent session); C25 and C25 > E22 added in the owner's wording. Part 3's C25 > C15 and C8+C15 > E13 not taken up.'","source":"research/notes-toc-handbook/README.md:79-80; research/skill-audit/MERGED.md:62-68"},
{"key":"N:R6","status":"still open","round1":true,"n":1},
{"key":"L:R6>R3","status":"still open","round1":true,"n":2},
{"key":"PITCH:Why the obvious answers don't close it","status":"still open","round1":true,"n":3},
{"key":"L:U2>E7","status":"still open","round1":true,"n":4},
{"key":"L:E7>U13","status":"still open","round1":true,"n":4},
{"key":"L:E7>E2","status":"still open","round1":true,"n":4},
{"key":"L:C7>E2","status":"still open","round1":true,"n":4},
{"key":"L:E3>U1","status":"still open","round1":true,"n":4},
{"key":"N:E7","status":"still open","round1":true,"n":5},
{"key":"N:U13","status":"still open","round1":true,"n":6},
{"key":"L:E21>U13","status":"still open","round1":true,"n":7},
{"key":"L:E9>E11","status":"still open","round1":true,"n":8},
{"key":"L:E9>E11","status":"still open","round1":true,"n":9},
{"key":"N:U11","status":"still open","round1":true,"n":10},
{"key":"N:U6","status":"still open","round1":true,"n":11},
{"key":"N:E16","status":"still open","round1":true,"n":12},
{"key":"N:E18","status":"still open","round1":true,"n":13},
{"key":"N:C5","status":"still open","round1":true,"n":14},
{"key":"N:U8","status":"still open","round1":true,"n":15},
{"key":"N:U7","status":"still open","round1":true,"n":16},
{"key":"L:U13>U6","status":"still open","round1":true,"n":17},
{"key":"N:E21","status":"still open","round1":true,"n":18},
{"key":"N:E19","status":"still open","round1":true,"n":19},
{"key":"N:R2","status":"still open","round1":true,"n":20},
{"key":"N:R9","status":"still open","round1":true,"n":21},
{"key":"O:C24>E2","status":"still open","round1":true,"n":22},
{"key":"N:U10","status":"still open","round1":true,"n":23},
{"key":"O:E15>U13","status":"still open","round1":true,"n":24},
{"key":"PAGE:Evidence","status":"still open","round1":true,"n":25},
{"key":"N:E24","status":"still open","round1":true,"n":26},
{"key":"N:U1","status":"still open","round1":true,"n":27},
{"key":"L:R1>E1","status":"still open","round1":true,"n":28},
{"key":"L:C13>U6","status":"still open","round1":true,"n":29},
{"key":"L:U5>U2","status":"still open","round1":true,"n":30},
{"key":"L:C3>E8","status":"still open","round1":true,"n":31},
{"key":"N:U1","status":"still open","round1":true,"n":32},
{"key":"N:C23","status":"still open","round1":true,"n":33},
{"key":"N:E8","status":"still open","round1":true,"n":34},
{"key":"N:E16","status":"still open","round1":true,"n":34},
{"key":"N:E17","status":"still open","round1":true,"n":34},
{"key":"N:C3","status":"still open","round1":true,"n":34},
{"key":"N:U2","status":"still open","round1":true,"n":34},
{"key":"N:R7","status":"still open","round1":true,"n":34},
{"key":"N:R6","status":"still open","round1":true,"n":34},
{"key":"N:R8","status":"still open","round1":true,"n":34},
{"key":"N:R1","status":"still open","round1":true,"n":34},
{"key":"N:E19","status":"still open","round1":true,"n":34},
{"key":"PAGE:Evidence","status":"still open","round1":true,"n":35}
]
```
