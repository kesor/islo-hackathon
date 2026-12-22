# Measurement audit, round 2: predictions, settling measurements, metrics

Skills: `prediction-first`, `settling-measurement`, `metric-design`. Tree as in the working copy on 7 December 2026 (68 entities, 126 links, 69 open reservations), compared with 179c3 by field.

Items checked in round 2: 47. That is 18 predicted effects (the 3 new links, the 14 other links into E22, U1, C15 or U4, and U4 > U10), 16 settling measurements (the 3 new ones, the 4 rewritten since 179c3, and 9 others on links into E22, U1 and U4), 10 entity falsify and evidence fields (C25, C26, C8, C9, C15, C5, U1, U4, E22, E3), the core conflict and 2 measurement statements on the Cloud tab. Round-1 findings: 91; 1 fixed (O:E22>U1), 90 still open, 0 obsolete. Commit 2f533 changed facts and quotes, not the measurement fields round 1 flagged. New findings: 17 (10 fix, 6 consider, 1 question).

The three most important new findings:

1. C26 (requests sent by direct message to one person) has no measurement that sees a direct message. Its falsify and settling measurement compare code-host requests to one person with requests to a team, which is the query already on C11 > U1 with the opposite predicted sign. Its prediction counts PRs requested from "the team leader", which is one identifiable person per team. Code-host data cannot separate C26 from C11 or C5; only an anonymous survey question can, and the owner has to decide whether that is allowed (question on N:C26).
2. C25 (review before new work) is tested by an excess of reviews at the start of the day, which R2, E22 and C22 predict too, and by reviews after the reviewer opens or merges their own PR, which also happens because the reviewer is on the code host at that moment (C8). The proposed test compares the hour after a task boundary with the hour after a mid-task push.
3. "Top three approvers make more than half of approvals" (C5 evidence, and four of my round-1 proposals) is true by arithmetic in any area with five or fewer approvers.

Where this agrees or disagrees with other notes. The O:E24>E22 finding extends `research/notes-toc-handbook/README.md:32` (the waiting-for log) with a sixth reason for C26. The owner position that review pings are often direct messages makes round-1 N:U4 stronger: the channel export undercounts exactly where C26 holds.

## Round-1 status

Proposed text for still-open findings is in `measurements.md` under the same key.

- L:* (fix, prediction-first): still open. The Tree checks tab now says every prediction can be checked from four sources (PR and review events, CI and merge-queue logs, the planning board, one survey ...
- L:* (question, prediction-first): still open. No pe carries the date it was written, so none can be scored as a prediction made before the data.
- L:C2>U2 (question, prediction-first): still open. research/branches.md:83-89 and :300 show U2 was reworded to a distribution after Minh et al.
- L:C8>E22 (fix, prediction-first): still open. The pe ends 'as Nudge found': it cites the confirming study inside the prediction.
- L:R3>E2 (fix, prediction-first): still open. 'A sizeable share of reviewer cycles' has no threshold, and 'reviewer cycles' is not something the code host records.
- L:E14>E11 (fix, prediction-first): still open. 'A share of escaped defects traces to merge or rebase commits' is confirmed by any single case.
- L:C21>E11 (fix, prediction-first): still open. 'A share of escaped defects follows a PR that edited or removed a test' cannot fail: most PRs edit tests.
- L:C20>U13 (fix, prediction-first): still open. 'Change requests often name a pattern' has no threshold.
- L:C17>U5 (fix, prediction-first): still open. 'Often' has no threshold, so any count confirms.
- L:R2>E22 (fix, prediction-first): still open. Decisions clustering at the start of the day can follow request arrivals clustering at the same hours.
- L:E3>U1 (fix, prediction-first): still open. Uses 'weekly median time to first review'; U1 is defined on the first review decision at p50, p85 and p95, and the reservation on this link says averages hide the tail.
- L:C9>U4 (fix, prediction-first): still open. 'Picked up faster' has no stopping event; a chat reply would count.
- L:C15>U4 (fix, prediction-first): still open. 'First response' is met by a one-word chat reply.
- L:U2>E7 (fix, prediction-first): still open. Review minutes per PR are not in code-host data.
- L:U13>U9 (consider, prediction-first): still open. T2 is part of lead time, so they move together by construction.
- L:E12>U7 (consider, prediction-first): still open. Fix-PR lines are part of the rework ratio (lines changed within 21 days of a merge), so the two rise together by definition.
- L:U9>U12 (consider, prediction-first): still open. The pe restates U9 (coding time down, open-to-merge up); it does not reach U12's observable (no delivery gain for the money spent).
- L:R2>E3 (consider, prediction-first): still open. The pe describes R2 (no report, no agenda item), not the queue growth E3.
- L:C1>U5 (consider, prediction-first): still open. Whether a bundled fix was assistant-generated in the editor is not recorded anywhere.
- L:C2>E1 (consider, prediction-first): still open. 'PR descriptions written before the diff exists' has no timestamp in code-host data.
- L:E12>U9 (consider, prediction-first): still open. 'Lead time measured per defect' is undefined.
- L:E8>E7 (consider, prediction-first): still open. E7 is reviewer minutes; 'time to approval' mixes waiting and reading.
- L:R4>U2 (consider, prediction-first): still open. 'Smaller median PRs' uses a median across mixed agent and human PRs; U2 is about the tail.
- L:C5>E2 (fix, metric-design): still open, proposed text amended by the new N:C5 finding. 'Review requests cluster on the same two or three names' and 'those names also appear on most hotfixes' identify people.
- L:C7>E2 (fix, metric-design): still open. Tracks named top approvers' own PR counts and their personal review turnaround.
- L:C7>E18 (fix, metric-design): still open. Compares named top approvers' own PRs against the average.
- L:E13>E22 (fix, metric-design): still open. 'Engineers running more threads take longer to answer' is per-person response time.
- L:U4>U10 (fix, metric-design): still open. Links ping counts per reviewer to that reviewer's fatigue answer, which de-anonymises the survey.
- L:E7>U8 (fix, metric-design): still open. Senior engineers' own design and mentoring hours are a per-person measure of named people.
- L:E18>E11 (consider, metric-design): still open. 'A diff larger than the author's usual' needs a per-author baseline.
- L:R3>U8 (consider, metric-design): still open, proposed text amended by the new N:C5 finding. 'Top three approvers appear on most PRs' can be reported without names; the pe does not say so.
- O:* (fix, settling-measurement): still open. C8>E22, E7>U8 and C3>E8 still have no drop rule.
- O:C23>U2 (fix, settling-measurement): still open. The drop rule was added but uses median size across mixed agent and human PRs.
- O:C23>U13 (fix, settling-measurement): still open. Touch time is not in PR events or CI logs, so the three-way split cannot be run from the named sources.
- O:C8>E22 (fix, settling-measurement): still open. 'A large drop' is undefined, and nothing is held equal.
- O:E22>U1 (fix, settling-measurement): fixed. The round-1 drop rule is now the last sentence of the me. The drop rule is inverted.
- O:E22>E3 (consider, settling-measurement): still open. 'Reviewers' free hours' is not in code-host data, and the open count can dip after any hour with many decisions or few arrivals.
- O:E24>E22 (consider, settling-measurement): still open (only the citation changed; see new finding). Three of the five reasons can be derived without asking anyone: CI or merge queue (check runs), no qualified reviewer (CODEOWNERS), different hours (time zones).
- O:R10>E24 (consider, settling-measurement): still open. 'Flat across the team' can mean flat over time or the same for everyone; neither is the R10 test.
- O:E24>E18 (fix, settling-measurement): still open. The drop rule was added; size is still not held equal, and larger PRs get more change requests whatever the author had open.
- O:C24>E8 (fix, settling-measurement): still open. Compares agent-started with engineer-started PRs, but C24 is about work started outside engineering from tickets, alerts and requests.
- O:C22>U1 (consider, settling-measurement): still open. Time zones are not in GitHub events.
- O:C22>U13 (consider, settling-measurement): still open. No size control.
- O:E15>U13 (consider, settling-measurement): still open. No size control; larger PRs need more rounds.
- O:E14>E11 (fix, settling-measurement): still open. 'If no escaped defect traces to a merge or rebase commit' keeps the link on a single case.
- O:C21>E11 (consider, settling-measurement): still open. Base rate added.
- O:U1>U14 (consider, settling-measurement): still open. The comparison and drop rule are now in place.
- O:R4>U2 (consider, settling-measurement): still open. Before and after agent review does not separate R4: with or without agent review the author pays nothing for size, so R4 predicts the same rise either way.
- O:E8>U13 (consider, settling-measurement): still open. Whether the reviewer read the diff or ran an agent is not in PR events.
- O:E16>U13 (fix, settling-measurement): still open. The drop rule was added, but the groups are still split by whether the reviewer read the diff.
- O:E7>U13 (fix, settling-measurement): still open. 'Reviewer active minutes per PR from the tool' does not exist in GitHub or GitLab.
- O:C13>U6 (consider, settling-measurement): still open. Drop rule added.
- O:R2>E22 (fix, settling-measurement): still open. Drop rule added, but there is no arrival baseline: decisions cluster at the start of the day if requests do.
- O:E13>E22 (fix, settling-measurement): still open. Drop rule added.
- O:U13>U6 (consider, settling-measurement): still open. 'As thorough' is undefined and comments are not normalised by lines changed in the round.
- O:C11>U1 (consider, settling-measurement): still open. 'The spread of reviews per reviewer' is a per-person count.
- O:U8>E17 (fix, settling-measurement): still open. The drop rule was added.
- O:R3>E2 (fix, settling-measurement): still open. Drop rule added ('under a tenth of reviewer cycles').
- O:E7>U8 (fix, settling-measurement): still open. 'Log senior hours from the calendar' measures named people.
- O:C3>E8 (fix, settling-measurement): still open. 'Review time' mixes waiting and reading.
- O:E1>E11 (consider, settling-measurement): still open (me rewritten since 179c3; C3>E11 still uses per 100 merged lines against per 100,000 here). Uses per 100,000 merged lines; C3>E11 uses per 100 merged lines for the same rate.
- N:E2 (fix, metric-design): still open. 'Minutes a day on review than they have free' is per-person load and not in code-host data.
- N:U8 (fix, metric-design): still open, proposed text amended by the new N:C5 finding. The entity now says 'measured as calendar hours in the review tool'; the review tool records events, not calendar hours.
- N:U1 (fix, metric-design): still open. Evidence excludes bot comments, not bot decisions.
- N:U6 (fix, metric-design): still open. 'Approvals with zero human comments' is beaten by a one-word comment, and agent findings posted under a human name count as human comments (C13).
- N:U7 (fix, metric-design): still open. The entity now says merged lines are rewritten 'through conflict resolutions on open branches'.
- N:U9 (fix, metric-design): still open. U9 now says median days per change and that the added time is before merge; one lead-time median cannot show where time was added, and a median hides the tail of a wait.
- N:U11 (consider, metric-design): still open. The entity now uses incidents per 100 merged PRs.
- N:U3 (consider, metric-design): still open. The evidence now gives the normalisation and baseline.
- N:U4 (fix, metric-design): still open, amended by the new N:U4 finding. A channel export misses direct messages, so moving requests to DMs lowers the count.
- N:U5 (consider, metric-design): still open. 'Unrelated files' needs a rule for 'unrelated'.
- N:U2 (consider, metric-design): still open. Lockfiles, snapshots and generated files inflate size and can be moved in or out of the count.
- N:U12 (consider, metric-design): still open. Evidence is only external studies; no measurement on the team is named.
- N:U13 (consider, metric-design): still open. T2 is cut by approving without addressing the change request.
- N:U10 (consider, metric-design): still open. Survey anonymity is not stated.
- N:U14 (consider, metric-design): still open. The entity now counts messages that name a person as the cause.
- N:E7 (fix, metric-design): still open. Minutes per PR are not in code-host data.
- N:E9 (consider, metric-design): still open. Agent findings posted under a human name raise comment density without any human reading (C13).
- N:E12 (fix, metric-design): still open. 'Rare' has no number and fix PRs have no definition.
- N:E13 (fix, metric-design): still open. 'Sit idle' is not observable and invites watching people.
- N:E14 (fix, metric-design): still open. E14 is now 'An open branch stays open for longer before it merges'.
- N:E24 (fix, metric-design): still open. 'Sample engineers for two weeks' observes people.
- N:C15 (fix, metric-design): still open. 'Open the review-requested list at least daily' cannot be read from GitHub.
- N:C8 (fix, metric-design): still open (entity text changed, falsify did not; see new finding). 'Picked up' has no stopping event.
- N:C9 (fix, metric-design): still open. 'Act on ...
- N:C5 (fix, metric-design): still open, proposed text amended by the new N:C5 finding. 'Spread evenly' and 'within weeks' have no measure.
- N:C2 (consider, metric-design): still open. 'Rare' has no number; co-author trailers miss undetected agent work (Octoverse calls its signal a floor).
- N:C3 (consider, metric-design): still open. A sample of rejected changes is biased: mechanical faults are caught by CI and rarely reach a human rejection.
- N:E16 (consider, metric-design): still open. Asking five named authors to explain their files tests individuals (same on O:C2>E16).
- N:E22 (consider, metric-design): still open. Self-logged touch time is per person.
- N:C23 (consider, metric-design): still open. C23 is now about CI run time only; the falsify still tests the merge queue.

## New findings by item

**O:C26>U1** (fix, settling-measurement). Rule: "Does a result exist that removes the link? A measurement that can only confirm the link settles nothing. / metric-design: Chat has message timestamps but no link to the review unless the team writes the PR number." The me compares code-host requests to one named person with requests to a team. That is the comparison already written on O:C11>U1, with the opposite predicted sign, and it cannot see C26's mechanism: a PR requested from the team on the code host can still be sent by direct message to the team leader. 'Picked up' has no stopping event. Nothing is held equal. Areas with a single requested reviewer are often areas with one qualified person (C5, E2), which explains a longer wait equally well.
Proposed: Replace the me with: 'The direct message is not in code-host data. Ask authors, anonymously, one question per team of at least five: where did your last review request or reminder in chat go (team channel, direct message, nowhere)? From code-host events, compare p50 and p85 time to first review decision (approval or change request) between teams where most answers are direct message and teams where most are team channel, at the same PR size and the same number of people who approved in the area last quarter. Report per team, without names. If direct-message teams wait no longer, drop this link.' Append to both this me and O:C11>U1: 'The single-person against team comparison on code-host events is one query for C11 > U1 and C26 > U1. If single-person requests are faster, C11 > U1 holds and C26 > U1 has no code-host support; if team requests are faster, reverse C11 > U1 as its me says.'
Source: index.html OPEN['C26>U1'], OPEN['C11>U1']

**L:C26>U1** (fix, metric-design). Rule: "Owner: no measurement may score individual people. / metric-design: Write down the exact event that stops the clock." 'PRs whose only requested reviewer is the team leader' is the turnaround of one identifiable person per team, so 'without names' does not hide who it is. The code host does not record who leads a team. 'First review' has no stopping event; U1 defines it as an approval or change request.
Proposed: If this holds, on teams where most chat review requests go by direct message (anonymous survey, O:C26>U1), p50 and p85 time to first review decision (approval or change request) is longer than on teams where they go to the team channel, at the same PR size and number of approvers per area, and first decisions there come from fewer distinct reviewers per 100 PRs. Reported per team, without names.
Source: index.html EDGES C26>U1 pe

**N:C26** (fix, metric-design). Rule: "Check what the source can observe. / Chat has message timestamps but no link to the review unless the team writes the PR number." Clause 1 ('most requests are posted where the team can see them') needs direct-message data that a channel export does not contain. Clause 2 measures the code-host request target, which says nothing about where the chat message went, and duplicates C11's comparison with the opposite sign. 'First review' has no stopping event.
Proposed: Fewer than a third of answers to an anonymous one-question survey per team (where did your last review request or reminder in chat go: team channel, direct message, nowhere) are 'direct message'; or teams where most answers are 'direct message' have the same p50 and p85 time to first review decision as teams where most are 'team channel', at the same PR size. Reported per team of at least five, without names. The one-third threshold is the owner's choice.
Source: index.html NODES C26 falsify

**N:C26** (question, settling-measurement). Rule: "Owner: measurements count PRs or requests, from code-host data, reported without names." Code-host data cannot tell C26 (request sent by direct message to one person) from C11's diffusion observation (Capital One: one person ends up doing all the reviews) or from C5 (one person can judge the area): all three predict that first decisions on team-requested PRs concentrate on one reviewer and wait longer. Only a question to the people sending requests separates C26. That is a survey, not code-host data.
Proposed: Owner to decide: accept one anonymous survey question per team, counted per team of at least five, for C26 and U4; or keep code-host data only and mark C26 > U1 as not separable from C11 > U1 and C5 > E2 on the falsify and me.

**N:C25** (fix, metric-design). Rule: "Write down the exact event that stops the clock. / prediction-first: Explained equally well by a rival cause: it does not count as confirmation. Say which rival." 'Picked up' has no stopping event. An excess at the start of the day is also predicted by R2 > E22, E22 > U1 and C22 (requests from other time zones arrive overnight), so it does not test C25. An excess after the reviewer's own PR activity has a rival: a reviewer who is on the code host for their own PR sees the owed list there (C8), whether or not a norm says to review first. Opening one's own PR is a hand-off, not a start of new work.
Proposed: First review decisions (approval or change request) are no more frequent in the hour after the reviewer's own task boundary (own PR merged, own PR marked ready for review, or first push of a new branch) than in the hour after the reviewer's other pushes to an open PR of their own. Counted per review from code-host timestamps, reported for the team without names.
Source: index.html NODES C25 falsify

**L:C25>E22** (fix, prediction-first). Rule: "Make it specific enough to fail. / Explained equally well by a rival cause: it does not count as confirmation. Say which rival." 'Cluster just after reviewers open or merge their own pull requests' has no window, and the rival in N:C25 (being on the code host already) predicts the same cluster. The link's own claim, that a request waits for the next start, gives a second observable that the pe does not use. Agent sessions are not in code-host data unless they push a branch or open a draft.
Proposed: If this holds, more first review decisions follow the reviewer's own task boundary (own PR merged or marked ready, or first push of a new branch) within one hour than follow a mid-task push to their own open PR; and for requests to one named reviewer, T1 grows with the time from the request to that reviewer's next task boundary. Counted per request from code-host events, reported without names. Agent sessions that push nothing are not seen.
Source: index.html EDGES C25>E22 pe

**O:C25>E22** (fix, settling-measurement). Rule: "The drop rule. Name the result that would remove the link from the tree. / What to hold equal." The drop rule needs two results at once ('spread evenly over the day, with no excess after reviewers' own starts'); a start-of-day cluster with no excess after own starts leaves it undecided. 'Spread over the day' is R2's test. 'Own starts' is not defined, and the me names opening a PR, which is a hand-off.
Proposed: From code-host timestamps, count first review decisions in the hour after the reviewer's own task boundary (own PR merged or marked ready, or first push of a new branch) and in the hour after the reviewer's other pushes to an open PR of their own; report team totals per 100 reviews, without names. If the first count is no higher than the second, drop this link.
Source: index.html OPEN['C25>E22']

**L:C8>C15** (fix, prediction-first). Rule: "Name where the data lives. / metric-design: GitHub has no read receipts. It cannot tell you when someone opened the pull request." No data source records who set up a filtered view or how often anyone opens it. The pe sorts people by their own habits, and the people who build filters are those who already use the views, which is the reverse arrow this link's open reservation names (rv).
Proposed: If this holds, in weeks with more auto-merged bot and dependency-update PRs in the team's repositories, p50 and p85 time to first review decision on human PRs rise at the same human PR count and size, and fall after dependency updates are grouped into one weekly PR (code-host events only). Auto-merged PRs add notifications without review work, so the rise cannot come from capacity (E2).
Source: index.html EDGES C8>C15 pe

**O:C8>C15** (fix, settling-measurement). Rule: "metric-design: Write down the exact event that stops the clock. / Chat has message timestamps but no link to the review unless the team writes the PR number." Requests that 'also got a chat message' are biased toward slow ones, because day-1 and day-2 reminders (U4) are sent after a request has waited. Direct messages (C26) are not in a channel export. 'Picked up' has no stopping event. The comparison tests chat against tool, not whether noise in the views drives people away from them.
Proposed: Ask engineers, anonymously, which they check first for owed reviews: the code host or chat. From code-host events, compare p50 and p85 time to first review decision on human PRs in weeks with many auto-merged bot and dependency PRs against weeks with few, at the same human PR count and size. If most answers name the code host, or T1 does not rise with that noise, drop this link.
Source: index.html OPEN['C8>C15']

**N:C8** (consider, metric-design). Rule: "Write down the exact event that stops the clock. / Check what the source can observe." C8 now claims that owed reviews are drowned in noise. The falsify still tests chat against tool speed, which is C15 and C9, and does not test the noise.
Proposed: Review requests to the team's members are more than half of the PR events that notify them in a week (review requests, against bot and dependency PRs opened in their repositories, CI failures on their PRs and mentions), counted from repository events per team without names; or requests left in the tool reach a first review decision as fast as requests also posted in chat.
Source: index.html NODES C8 falsify

**N:U4** (fix, metric-design). Rule: "Chat has message timestamps but no link to the review unless the team writes the PR number. / Do not average across populations that behave differently." The owner now says review pings in many organisations are direct messages (C26). A channel export misses them, so U4's count is lowest where C26 holds, and its falsify ('requests are rare in chat') is met there by construction. The same gap affects the pe of C8>U4, U1>U4, C14>U4, C15>U4, U13>U4 and the 50-reminder samples in O:U13>U4 and O:C14>U4.
Proposed: Add to the round-1 U4 evidence: 'Where requests go to channels, count channel messages with a PR link per 100 PRs opened. Where they go by direct message (C26), the export does not contain them: count them with one anonymous survey question per team (requests or reminders sent by direct message last week), reported per 100 PRs opened. State which applies.' In O:U13>U4 and O:C14>U4 append: 'The sample covers channel requests only.'
Source: index.html NODES U4 ev

**O:E24>E22** (consider, settling-measurement). Rule: "The drop rule. Name the result that would remove the link from the tree." The five reasons have no category for C26 (request sent to one person only), a new cause of U1 that 'reviewer on own work' absorbs. The me states the E2 drop rule twice: '... if "no qualified reviewer" is, E2 does. If "no qualified reviewer" is the largest category, drop this link ...'.
Proposed: Add a sixth reason: 'request went to one person only (a single requested reviewer, from code-host events)'. Replace the last two sentences with: 'If "on own work" is the largest category, this link carries the wait. If "no qualified reviewer" is, drop this link and let E2 carry it.'
Source: index.html OPEN['E24>E22']

**L:E22>U1** (consider, prediction-first). Rule: "Explained equally well by a rival cause: it does not count as confirmation. Say which rival." 'First decisions cluster at gap times (start of day, after meetings)' is now also predicted by C25 > E22 and R2 > E22, and a start-of-day cluster by C22 (overnight requests). Only the second clause, long waits on quiet days, separates E22 from capacity (E2).
Proposed: If this holds, T1 is long even on days with few requests, at the same PR size; the clustering of decisions is tested on R2 > E22 and C25 > E22.
Source: index.html EDGES E22>U1 pe

**N:C5** (fix, metric-design). Rule: "settling-measurement: Is the metric defined so it can't be met trivially?" 'Share of approvals given by the top three reviewers per area ... Above 50% establishes it' is met by arithmetic in any area with five or fewer approvers: an even split among five gives the top three 60%, among four 75%. My round-1 proposals for N:C5, N:U8, L:C5>E2 and L:R3>U8 used the same top-three share and have the same flaw.
Proposed: C5 evidence: 'Count the people who approved at least one PR in each area last quarter. Fewer than six establishes it directly. Where there are six or more, the top three making more than half of approvals establishes it (an even split among six gives exactly half). Thresholds are the owner's choice.' Use the same two-step test in the round-1 proposals for N:C5, N:U8, L:C5>E2 and L:R3>U8.
Source: index.html NODES C5 ev

**PAGE:cloud** (consider, metric-design). Rule: "Write down the exact event that stops the clock. / Check what the source can observe." The note on the strong form says the two weak assumptions are measurable 'the first from who approves each area's merged PRs, the second from the time between an author's consecutive pushes on one PR'. A queue owner acts at the first review decision, not the approval. The gap between pushes measures how often someone pushes, which agent runs and batching set; the assumption is about task length against the review wait.
Proposed: '... the first from who makes the first review decision on each area's PRs, day by day; the second from the time between a branch's first commit and its PR being marked ready for review, compared with T1 at p50 and p85.'
Source: index.html:3961

**CLOUD** (consider, metric-design). Rule: "Keep a paired measure: throughput with change failure rate. / Count up, changed lines flat: work was split into more items; volume did not rise." The objective pairs throughput with breakage, which the rule asks for. 'Value per week' has no count; the tree reads it as merged PRs (U3), which splitting work raises without more value.
Proposed: In the Cloud tab, under the objective: 'Read as merged PRs reaching production per week, with changed lines per week to catch splitting, paired with change failure rate (U11); team totals, never per person.'
Source: index.html CLOUD objective

**L:C9>U4** (consider, prediction-first). Rule: "Make it specific enough to fail." The ad now limits the link to organisations where requests go to a channel. The pe does not name that population, so a direct-message organisation reads as a failed prediction. The round-1 'picked up' finding still stands.
Proposed: Prefix the pe with 'Where requests go to a team channel,' and apply the round-1 replacement for 'is picked up faster'.
Source: index.html EDGES C9>U4

## Findings as JSON

```json
[
 {
  "skill": "settling-measurement",
  "key": "O:C26>U1",
  "severity": "fix",
  "rule": "Does a result exist that removes the link? A measurement that can only confirm the link settles nothing. / metric-design: Chat has message timestamps but no link to the review unless the team writes the PR number.",
  "finding": "The me compares code-host requests to one named person with requests to a team. That is the comparison already written on O:C11>U1, with the opposite predicted sign, and it cannot see C26's mechanism: a PR requested from the team on the code host can still be sent by direct message to the team leader. 'Picked up' has no stopping event. Nothing is held equal. Areas with a single requested reviewer are often areas with one qualified person (C5, E2), which explains a longer wait equally well.",
  "proposed": "Replace the me with: 'The direct message is not in code-host data. Ask authors, anonymously, one question per team of at least five: where did your last review request or reminder in chat go (team channel, direct message, nowhere)? From code-host events, compare p50 and p85 time to first review decision (approval or change request) between teams where most answers are direct message and teams where most are team channel, at the same PR size and the same number of people who approved in the area last quarter. Report per team, without names. If direct-message teams wait no longer, drop this link.' Append to both this me and O:C11>U1: 'The single-person against team comparison on code-host events is one query for C11 > U1 and C26 > U1. If single-person requests are faster, C11 > U1 holds and C26 > U1 has no code-host support; if team requests are faster, reverse C11 > U1 as its me says.'",
  "source": "index.html OPEN['C26>U1'], OPEN['C11>U1']"
 },
 {
  "skill": "metric-design",
  "key": "L:C26>U1",
  "severity": "fix",
  "rule": "Owner: no measurement may score individual people. / metric-design: Write down the exact event that stops the clock.",
  "finding": "'PRs whose only requested reviewer is the team leader' is the turnaround of one identifiable person per team, so 'without names' does not hide who it is. The code host does not record who leads a team. 'First review' has no stopping event; U1 defines it as an approval or change request.",
  "proposed": "If this holds, on teams where most chat review requests go by direct message (anonymous survey, O:C26>U1), p50 and p85 time to first review decision (approval or change request) is longer than on teams where they go to the team channel, at the same PR size and number of approvers per area, and first decisions there come from fewer distinct reviewers per 100 PRs. Reported per team, without names.",
  "source": "index.html EDGES C26>U1 pe"
 },
 {
  "skill": "metric-design",
  "key": "N:C26",
  "severity": "fix",
  "rule": "Check what the source can observe. / Chat has message timestamps but no link to the review unless the team writes the PR number.",
  "finding": "Clause 1 ('most requests are posted where the team can see them') needs direct-message data that a channel export does not contain. Clause 2 measures the code-host request target, which says nothing about where the chat message went, and duplicates C11's comparison with the opposite sign. 'First review' has no stopping event.",
  "proposed": "Fewer than a third of answers to an anonymous one-question survey per team (where did your last review request or reminder in chat go: team channel, direct message, nowhere) are 'direct message'; or teams where most answers are 'direct message' have the same p50 and p85 time to first review decision as teams where most are 'team channel', at the same PR size. Reported per team of at least five, without names. The one-third threshold is the owner's choice.",
  "source": "index.html NODES C26 falsify"
 },
 {
  "skill": "settling-measurement",
  "key": "N:C26",
  "severity": "question",
  "rule": "Owner: measurements count PRs or requests, from code-host data, reported without names.",
  "finding": "Code-host data cannot tell C26 (request sent by direct message to one person) from C11's diffusion observation (Capital One: one person ends up doing all the reviews) or from C5 (one person can judge the area): all three predict that first decisions on team-requested PRs concentrate on one reviewer and wait longer. Only a question to the people sending requests separates C26. That is a survey, not code-host data.",
  "proposed": "Owner to decide: accept one anonymous survey question per team, counted per team of at least five, for C26 and U4; or keep code-host data only and mark C26 > U1 as not separable from C11 > U1 and C5 > E2 on the falsify and me.",
  "source": ""
 },
 {
  "skill": "metric-design",
  "key": "N:C25",
  "severity": "fix",
  "rule": "Write down the exact event that stops the clock. / prediction-first: Explained equally well by a rival cause: it does not count as confirmation. Say which rival.",
  "finding": "'Picked up' has no stopping event. An excess at the start of the day is also predicted by R2 > E22, E22 > U1 and C22 (requests from other time zones arrive overnight), so it does not test C25. An excess after the reviewer's own PR activity has a rival: a reviewer who is on the code host for their own PR sees the owed list there (C8), whether or not a norm says to review first. Opening one's own PR is a hand-off, not a start of new work.",
  "proposed": "First review decisions (approval or change request) are no more frequent in the hour after the reviewer's own task boundary (own PR merged, own PR marked ready for review, or first push of a new branch) than in the hour after the reviewer's other pushes to an open PR of their own. Counted per review from code-host timestamps, reported for the team without names.",
  "source": "index.html NODES C25 falsify"
 },
 {
  "skill": "prediction-first",
  "key": "L:C25>E22",
  "severity": "fix",
  "rule": "Make it specific enough to fail. / Explained equally well by a rival cause: it does not count as confirmation. Say which rival.",
  "finding": "'Cluster just after reviewers open or merge their own pull requests' has no window, and the rival in N:C25 (being on the code host already) predicts the same cluster. The link's own claim, that a request waits for the next start, gives a second observable that the pe does not use. Agent sessions are not in code-host data unless they push a branch or open a draft.",
  "proposed": "If this holds, more first review decisions follow the reviewer's own task boundary (own PR merged or marked ready, or first push of a new branch) within one hour than follow a mid-task push to their own open PR; and for requests to one named reviewer, T1 grows with the time from the request to that reviewer's next task boundary. Counted per request from code-host events, reported without names. Agent sessions that push nothing are not seen.",
  "source": "index.html EDGES C25>E22 pe"
 },
 {
  "skill": "settling-measurement",
  "key": "O:C25>E22",
  "severity": "fix",
  "rule": "The drop rule. Name the result that would remove the link from the tree. / What to hold equal.",
  "finding": "The drop rule needs two results at once ('spread evenly over the day, with no excess after reviewers' own starts'); a start-of-day cluster with no excess after own starts leaves it undecided. 'Spread over the day' is R2's test. 'Own starts' is not defined, and the me names opening a PR, which is a hand-off.",
  "proposed": "From code-host timestamps, count first review decisions in the hour after the reviewer's own task boundary (own PR merged or marked ready, or first push of a new branch) and in the hour after the reviewer's other pushes to an open PR of their own; report team totals per 100 reviews, without names. If the first count is no higher than the second, drop this link.",
  "source": "index.html OPEN['C25>E22']"
 },
 {
  "skill": "prediction-first",
  "key": "L:C8>C15",
  "severity": "fix",
  "rule": "Name where the data lives. / metric-design: GitHub has no read receipts. It cannot tell you when someone opened the pull request.",
  "finding": "No data source records who set up a filtered view or how often anyone opens it. The pe sorts people by their own habits, and the people who build filters are those who already use the views, which is the reverse arrow this link's open reservation names (rv).",
  "proposed": "If this holds, in weeks with more auto-merged bot and dependency-update PRs in the team's repositories, p50 and p85 time to first review decision on human PRs rise at the same human PR count and size, and fall after dependency updates are grouped into one weekly PR (code-host events only). Auto-merged PRs add notifications without review work, so the rise cannot come from capacity (E2).",
  "source": "index.html EDGES C8>C15 pe"
 },
 {
  "skill": "settling-measurement",
  "key": "O:C8>C15",
  "severity": "fix",
  "rule": "metric-design: Write down the exact event that stops the clock. / Chat has message timestamps but no link to the review unless the team writes the PR number.",
  "finding": "Requests that 'also got a chat message' are biased toward slow ones, because day-1 and day-2 reminders (U4) are sent after a request has waited. Direct messages (C26) are not in a channel export. 'Picked up' has no stopping event. The comparison tests chat against tool, not whether noise in the views drives people away from them.",
  "proposed": "Ask engineers, anonymously, which they check first for owed reviews: the code host or chat. From code-host events, compare p50 and p85 time to first review decision on human PRs in weeks with many auto-merged bot and dependency PRs against weeks with few, at the same human PR count and size. If most answers name the code host, or T1 does not rise with that noise, drop this link.",
  "source": "index.html OPEN['C8>C15']"
 },
 {
  "skill": "metric-design",
  "key": "N:C8",
  "severity": "consider",
  "rule": "Write down the exact event that stops the clock. / Check what the source can observe.",
  "finding": "C8 now claims that owed reviews are drowned in noise. The falsify still tests chat against tool speed, which is C15 and C9, and does not test the noise.",
  "proposed": "Review requests to the team's members are more than half of the PR events that notify them in a week (review requests, against bot and dependency PRs opened in their repositories, CI failures on their PRs and mentions), counted from repository events per team without names; or requests left in the tool reach a first review decision as fast as requests also posted in chat.",
  "source": "index.html NODES C8 falsify"
 },
 {
  "skill": "metric-design",
  "key": "N:U4",
  "severity": "fix",
  "rule": "Chat has message timestamps but no link to the review unless the team writes the PR number. / Do not average across populations that behave differently.",
  "finding": "The owner now says review pings in many organisations are direct messages (C26). A channel export misses them, so U4's count is lowest where C26 holds, and its falsify ('requests are rare in chat') is met there by construction. The same gap affects the pe of C8>U4, U1>U4, C14>U4, C15>U4, U13>U4 and the 50-reminder samples in O:U13>U4 and O:C14>U4.",
  "proposed": "Add to the round-1 U4 evidence: 'Where requests go to channels, count channel messages with a PR link per 100 PRs opened. Where they go by direct message (C26), the export does not contain them: count them with one anonymous survey question per team (requests or reminders sent by direct message last week), reported per 100 PRs opened. State which applies.' In O:U13>U4 and O:C14>U4 append: 'The sample covers channel requests only.'",
  "source": "index.html NODES U4 ev"
 },
 {
  "skill": "settling-measurement",
  "key": "O:E24>E22",
  "severity": "consider",
  "rule": "The drop rule. Name the result that would remove the link from the tree.",
  "finding": "The five reasons have no category for C26 (request sent to one person only), a new cause of U1 that 'reviewer on own work' absorbs. The me states the E2 drop rule twice: '... if \"no qualified reviewer\" is, E2 does. If \"no qualified reviewer\" is the largest category, drop this link ...'.",
  "proposed": "Add a sixth reason: 'request went to one person only (a single requested reviewer, from code-host events)'. Replace the last two sentences with: 'If \"on own work\" is the largest category, this link carries the wait. If \"no qualified reviewer\" is, drop this link and let E2 carry it.'",
  "source": "index.html OPEN['E24>E22']"
 },
 {
  "skill": "prediction-first",
  "key": "L:E22>U1",
  "severity": "consider",
  "rule": "Explained equally well by a rival cause: it does not count as confirmation. Say which rival.",
  "finding": "'First decisions cluster at gap times (start of day, after meetings)' is now also predicted by C25 > E22 and R2 > E22, and a start-of-day cluster by C22 (overnight requests). Only the second clause, long waits on quiet days, separates E22 from capacity (E2).",
  "proposed": "If this holds, T1 is long even on days with few requests, at the same PR size; the clustering of decisions is tested on R2 > E22 and C25 > E22.",
  "source": "index.html EDGES E22>U1 pe"
 },
 {
  "skill": "metric-design",
  "key": "N:C5",
  "severity": "fix",
  "rule": "settling-measurement: Is the metric defined so it can't be met trivially?",
  "finding": "'Share of approvals given by the top three reviewers per area ... Above 50% establishes it' is met by arithmetic in any area with five or fewer approvers: an even split among five gives the top three 60%, among four 75%. My round-1 proposals for N:C5, N:U8, L:C5>E2 and L:R3>U8 used the same top-three share and have the same flaw.",
  "proposed": "C5 evidence: 'Count the people who approved at least one PR in each area last quarter. Fewer than six establishes it directly. Where there are six or more, the top three making more than half of approvals establishes it (an even split among six gives exactly half). Thresholds are the owner's choice.' Use the same two-step test in the round-1 proposals for N:C5, N:U8, L:C5>E2 and L:R3>U8.",
  "source": "index.html NODES C5 ev"
 },
 {
  "skill": "metric-design",
  "key": "PAGE:cloud",
  "severity": "consider",
  "rule": "Write down the exact event that stops the clock. / Check what the source can observe.",
  "finding": "The note on the strong form says the two weak assumptions are measurable 'the first from who approves each area's merged PRs, the second from the time between an author's consecutive pushes on one PR'. A queue owner acts at the first review decision, not the approval. The gap between pushes measures how often someone pushes, which agent runs and batching set; the assumption is about task length against the review wait.",
  "proposed": "'... the first from who makes the first review decision on each area's PRs, day by day; the second from the time between a branch's first commit and its PR being marked ready for review, compared with T1 at p50 and p85.'",
  "source": "index.html:3961"
 },
 {
  "skill": "metric-design",
  "key": "CLOUD",
  "severity": "consider",
  "rule": "Keep a paired measure: throughput with change failure rate. / Count up, changed lines flat: work was split into more items; volume did not rise.",
  "finding": "The objective pairs throughput with breakage, which the rule asks for. 'Value per week' has no count; the tree reads it as merged PRs (U3), which splitting work raises without more value.",
  "proposed": "In the Cloud tab, under the objective: 'Read as merged PRs reaching production per week, with changed lines per week to catch splitting, paired with change failure rate (U11); team totals, never per person.'",
  "source": "index.html CLOUD objective"
 },
 {
  "skill": "prediction-first",
  "key": "L:C9>U4",
  "severity": "consider",
  "rule": "Make it specific enough to fail.",
  "finding": "The ad now limits the link to organisations where requests go to a channel. The pe does not name that population, so a direct-message organisation reads as a failed prediction. The round-1 'picked up' finding still stands.",
  "proposed": "Prefix the pe with 'Where requests go to a team channel,' and apply the round-1 replacement for 'is picked up faster'.",
  "source": "index.html EDGES C9>U4"
 },
 {
  "key": "L:*",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:*",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C2>U2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C8>E22",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R3>E2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E14>E11",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C21>E11",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C20>U13",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C17>U5",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R2>E22",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E3>U1",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C9>U4",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C15>U4",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U2>E7",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U13>U9",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E12>U7",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U9>U12",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R2>E3",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C1>U5",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C2>E1",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E12>U9",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E8>E7",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R4>U2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C5>E2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C7>E2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C7>E18",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E13>E22",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U4>U10",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E7>U8",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E18>E11",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R3>U8",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:*",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:C23>U2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:C23>U13",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:C8>E22",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:E22>U1",
  "status": "fixed",
  "round1": true
 },
 {
  "key": "O:E22>E3",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:E24>E22",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:R10>E24",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:E24>E18",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:C24>E8",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:C22>U1",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:C22>U13",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:E15>U13",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:E14>E11",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:C21>E11",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:U1>U14",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:R4>U2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:E8>U13",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:E16>U13",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:E7>U13",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:C13>U6",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:R2>E22",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:E13>E22",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:U13>U6",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:C11>U1",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:U8>E17",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:R3>E2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:E7>U8",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:C3>E8",
  "status": "still open",
  "round1": true
 },
 {
  "key": "O:E1>E11",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:E2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:U8",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:U1",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:U6",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:U7",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:U9",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:U11",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:U3",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:U4",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:U5",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:U2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:U12",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:U13",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:U10",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:U14",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:E7",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:E9",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:E12",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:E13",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:E14",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:E24",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:C15",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:C8",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:C9",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:C5",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:C2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:C3",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:E16",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:E22",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:C23",
  "status": "still open",
  "round1": true
 }
]
```
