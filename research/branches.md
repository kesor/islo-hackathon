# Eight branches: evidence for, evidence against, and what they would change

Working notes for deepening the tree in `../index.html`. Every number below was read in
the source named, except where marked otherwise. Sources are in `text/` and `pdf/`.

Legend: **for** = supports the tree's current link. **against** = contradicts or weakens
it. **unverified** = I could not find evidence, or could not open the source.

---

## 1. Where the wait goes

**What the tree says.** U1 (time to first substantive review in days) is caused by E3
(queue) and E2 (demand above capacity). One number, no split.

**What the sources measure.**

Sadowski et al. (Google, 2018) report two separate waits, which is the split the tree
needs:

- Time to *initial feedback*: median under 1 hour for small changes, about 5 hours for
  very large changes.
- Time for the *entire review process*: median under 4 hours across all change sizes.

They also give comparison points for time to approval from Rigby and Bird: 17.5 hours at
AMD, 15.7 hours at Chrome OS, and 14.7, 19.8 and 18.9 hours for three Microsoft projects.
Another study they cite reports 24 hours at Microsoft. Sample: Google's internal review
tool, all changes; the paper does not state a single N for the latency figures, they are
tool-wide medians.

Maddila et al. (Nudge, 2022) do not split the wait. Their outcome is pull request
*lifetime*, creation to completion, not time to first review. In a randomised trial on
147 Microsoft repositories over nine months they identified 12,356 overdue PRs, sent
notifications on a random 8,500 (55%), and measured a 60.62% reduction in average
lifetime, from 197 hours to 77 hours. 81.53% of notified PRs closed within a week.

**Does Nudge separate awareness from prioritisation?** No. It measures neither. Its design
does assume the actor knows: activity detection filters out PRs where "sufficient action
is taking place", actor identification finds "who the blocker of the pull request is", and
the nudge goes to that person. A reminder to the identified blocker cutting lifetime by
60.62% is consistent with a prioritisation problem, not an awareness problem. It is not a
measurement of awareness, and I am not treating it as one.

**What I could not find.** No study that measures the time until a qualified reviewer has
*seen* a request, separately from the time until they act on it. The reason may be
mechanical: the review tools do not record reading.

**Measurement a team can run.**

1. `created_at` for each PR.
2. `review_requested` events, with the requested reviewer and timestamp.
3. The first `PullRequestReview` or `IssueComment` by a human who is not the author and
   not a bot.
4. The first approval.
5. `merged_at`.

This gives two intervals: request to first human action (T1), and first human action to
approval (T2). T1 is the closest available proxy for "no qualified reviewer has acted
yet". T2 is the part after someone has acted.

**What the API cannot provide.** GitHub has no read receipts. It cannot tell you when a
reviewer opened the PR, or whether a reviewer who never acted ever looked. So T1 cannot be
split into "did not see" and "saw and did not act". The only indirect probe is to compare
PRs where the reviewer was assigned at creation with PRs assigned later, and to ask the
reviewers directly. Both are weaker than a timestamp.

**Proposed tree change.** Split U1 into U1a (request to first qualified action) and U1b
(first action to approval). E2 and E3 explain U1a. U1b is driven by E7 (reviewer minutes
per PR) and by iteration count, not by the queue. Without the split, the tree claims one
cause for two different waits. This is a real defect in the current tree.

---

## 2. What drives PR size

**What the tree says.** U2 has two causes: U5 (batching while waiting) and C2 (agent
output).

**Evidence for agent output.**

- Octoverse 2026: 87% of agent-started PRs touch more than one file, against 79% of PRs
  without detected agent involvement.
- Minh et al. (MSR 2026), 33,707 agent-authored PRs from 2,807 repositories: a two
  component fit on total changes gives a dominant regime of 85% with mean about 10 lines
  and a secondary regime of 15% with mean about 240 lines. 28.3% of agent PRs merge in
  under one minute.

**Evidence against a simple "agents make PRs bigger".** The agent PR distribution is
bimodal. Most agent PRs are tiny. The claim that agents inflate the median is not
supported by that dataset; what agents add is a heavy tail of about 240-line changes.

**Human baselines for size.** Sadowski et al.: median change at Google is 24 lines, over
10% of changes modify a single line, over 35% touch a single file, about 90% touch fewer
than 10 files. Rigby and Bird, as reported by Sadowski: median 44 lines at AMD, 263 at
Lucent, and between those at Bing, Office and SQL Server. So a 240-line mode sits above
the Google median and below the Lucent median.

**Evidence for batching.** Faros AI 2025: average PR size up 154% on high-adoption teams.
That is a team-level correlation, not a per-PR causal estimate, and it does not separate
batching from agent output.

**What I could not find.** Any study that relates a PR's size to how long the author's
*previous* PR waited. That is the direct test of U1 → U5 → U2 and I found nothing. It is
**unverified**.

**What would measure it.** For each PR: diff size, the author, and the wait on that
author's previous PR. A regression with author fixed effects separates "authors who batch"
from "authors whose last PR waited". The GitHub API supplies all three.

**Proposed tree change.** Keep both causes, but change U2's wording from a median claim to
a distribution claim: the median rose, and the tail rose more. The MSR data says agent
output alone does not move a median. If the team's median doubled, batching is the
stronger candidate and agent output is the tail.

---

## 3. Team requests and named requests

**What the tree says.** C8 explains why requests move to chat: the tool has no presence,
estimate or ranking. Nothing in the tree is about who the request is addressed to.

**Evidence.** Markey (2000, *Computers in Human Behavior* 16:183-188) observed 4,833
participants in 400 chat groups. A stranger asked the group for help.

- Request naming a person: mean response 36.38 s.
- Request not naming anyone: mean response 51.53 s.
- Difference: F(1,396) = 18.86, p < 0.01.
- Group size: overall correlation with response time r(400) = 0.14, p < 0.01. Without a
  name, r(200) = 0.25, p < 0.01. With a name, r(200) = 0.03, not significant.
- The paper's conclusion: the bystander effect was "virtually eliminated" when a name was
  used.

**Against transfer.** That is a chat room, a stranger, and a request for help with no
shared work. The 15-second difference is small in absolute terms. It says the mechanism
exists in text chat; it does not say it survives in a code review where the reviewer is
already assigned by the tool.

**Code-review data.** I found no study comparing latency for a review request addressed to
a team with one addressed to a named person. **Unverified.**

**Proposed tree change.** A new condition, not a change to C8: C11, "a review request
addressed to a team leaves responsibility undivided; a request addressed to a person
assigns it", with C11 → U1. It belongs under U1, not under C8, because C8 is about the
notification channel and this is about the addressee. In GitHub the two are separable:
team review requests and user review requests are different events.

---

## 4. Public acceptance and follow-through

**What the tree says.** C9: a request answered in a public channel is an active, public,
freely chosen commitment; a tool assignment is none of those.

**Evidence for the mechanism.**

- Cialdini, *Influence*, chapter 3: commitments are most effective when they are "active,
  public, effortful, and freely chosen". Verified in the book text.
- Gollwitzer and Sheeran (2006): meta-analysis of 94 independent tests, implementation
  intentions had an effect of d = 0.65 on goal attainment. The primary article is
  paywalled; the figure and the 94-test count are consistent across three secondary
  sources that quote the abstract. Treat as **verified from the abstract, primary not
  opened**.

**What is missing.** Whether a public acceptance in a team channel shortens the time to
*completion* of a review, compared with a private assignment. I found no peer-reviewed
field study, and no vendor dataset that isolates public from private acceptance.
**Unverified.**

**What would measure it.** Compare time to approval for PRs whose reviewer replied in a
channel against PRs where the reviewer was only assigned, controlling for PR size,
reviewer and time of day. Requires joining chat and GitHub timestamps, which is the hard
part.

**Proposed tree change.** None on current evidence. C9 stands as a mechanism for why the
request moves to chat. The claim that it shortens completion is one link further and does
not have support.

---

## 5. What pings and not-ready PRs cost reviewers

**What the tree says.** U4 → E2, drawn as a loop: chat traffic lowers the capacity
available to review.

**Evidence against the capacity claim.** Mark, Gudith and Klocke (CHI 2008) ran a
controlled experiment with 48 participants on an email task. Interrupted participants
finished *faster*, not slower:

- Time to perform the task: 22.77 min baseline (SD 7.60), 20.31 min with same-context
  interruption (SD 5.94), 20.60 min with different-context interruption (SD 4.93), p < .05.
- Errors: 1.94, 1.93, 1.84. No significant difference.
- Email length: 31.49 words baseline against 29.17 and 30.16. Shorter when interrupted,
  p < .04.
- Stress: 6.92 baseline against 9.46 and 9.13 on a 1-20 scale, p < .001. Time pressure and
  effort also higher.

So the lab result is the opposite of a throughput loss: people worked faster, wrote less
and reported more stress. A capacity-loss link is not supported by this study.

**Evidence on resumption.** Parnin and Rugaber (2011) analysed 10,000 recorded sessions
from 86 programmers, plus a survey of 414. In 10% of sessions the first edit came less
than a minute after the session started; in about 30% the edit lag was over 30 minutes.
Note what "edit lag" is: session start to first edit, not interruption to resumption.

**The 23-minute figure.** I did not find "23 minutes" in Mark, Gonzalez and Harris (CHI
2005), which is the paper usually cited for it. The paper reports 24 information workers
observed for three days, 57% of working spheres interrupted, and about 11 minutes in a
working sphere before switching. I could not verify the 23-minute figure in any
peer-reviewed paper I opened. Do not use it.

**Not-ready PRs.** I found no study measuring review time for drafts, failing CI or
unresolved conflicts. **Unverified.**

**Proposed tree change.** This branch falsifies the current link as drawn. Either remove
U4 → E2, or change what it carries: the supportable claim is that interruptions raise
stress and shorten the reviewer's written output, not that they remove review capacity.
If kept, the edge should point at U6 or U10, not at E2. That is a different tree.

---

## 6. Review speed and review depth

**What the tree says.** E9: depth per line falls as size rises and the queue grows. U6:
approvals with no substantive comment rise.

**Evidence for fast and thorough.** Sadowski et al.: median latency for the whole review
under 4 hours, median change 24 lines, median one reviewer, over 80% of changes with at
most one iteration of resolving comments, and 97% of developers satisfied with the review
tool. Fast reviews and satisfaction coexist there.

**Why that does not settle it.** The fast reviews are also small reviews: a 24-line median
against the 900-line PRs the tree is about. The paper does not separate speed from size,
and it reports no comments-per-line figure.

**What I could not find.** Any study that correlates time to first review with comments
per changed line, or with the share of approvals that carry no comment. **Unverified.**

**Measurement mismatch.** "No comment" in one study can mean no inline comment, no review
comment, or no change request. The tree's U6 counts approvals with no substantive human
comment, which is narrower than "no comment". Any comparison across studies has to state
which one it uses.

**Proposed tree change.** None. The branch neither supports nor contradicts E9.

---

## 7. Reviewer familiarity and defects

**What the tree says.** C5: the set of people who can judge an area is bounded by who has
worked there. E17: fewer people build that context.

**Evidence for the cost of unfamiliar reviewers.** Bird et al. (FSE 2011) studied Windows
Vista and Windows 7. The abstract reports that ownership measures, including the number of
low-expertise developers and the proportion of ownership held by the top owner, have a
relationship with both pre-release faults and post-release failures, and that removing
low-expertise contributions "dramatically decreases" the performance of defect prediction.
I could not read the coefficient tables: the PDF's embedded fonts extracted as garbage in
my copy. Direction verified, magnitude **unverified**.

**Evidence for the benefit side.** I found no study measuring how much context an outside
reviewer gains by reviewing. E17 → C5 asserts the loss side only.

**Proposed tree change.** None yet. Bird supports the cost half of C5 → E11. The benefit
half, that outside review builds the next reviewer, is untested in the literature I could
open and should stay out.

---

## 8. Review latency as a metric

**What the tree says.** R1: leadership judges the AI rollout by output, not lead time. U1
defines a "substantive" first review as a human comment or change request.

**Evidence on multi-dimensional measurement.** The SPACE framework (Forsgren et al., 2021)
proposes five dimensions: satisfaction and well-being, performance, activity,
communication and collaboration, and efficiency and flow. Its argument is that no single
metric covers productivity. DORA's 2025 report reports throughput rising with AI adoption
and stability falling, which is the same point in different data.

**Evidence on gaming.** I found no peer-reviewed case study of review-latency gaming. The
common claim, that a fast one-word comment stops the clock, is mechanically plausible and
**unverified**. Vendor and blog sources repeat it without data.

**The tree's own exposure.** U1's definition is gameable by construction: a human reply of
"looking" qualifies as a substantive first review and stops the clock, while carrying no
review. If a team adopts U1 as a target, the metric can improve while the queue does not.

**Proposed tree change.** None to the causal structure. If U1 is adopted as a tracked
metric, the definition needs a second condition: a comment that changes the reviewer's
state or the change's state, not just any human comment. That is a definitional change,
not a new entity.

---

## Summary of what these branches would change

| Branch | Verdict | Effect on tree |
|---|---|---|
| 1. Wait split | Supported that two waits exist, not measured separately | Split U1 into U1a and U1b |
| 2. Size drivers | Agent PRs bimodal, not uniformly large | Reword U2 as a distribution; batching carries the median |
| 3. Named requests | Mechanism verified in chat, not in code review | Add C11 → U1 |
| 4. Public commitment | Mechanism verified, software effect unverified | No change |
| 5. Ping cost | **Contradicted** for capacity; stress and shorter output instead | Remove or repoint U4 → E2 |
| 6. Speed vs depth | Not established | No change |
| 7. Familiarity | Cost side supported, benefit side untested | No change |
| 8. Latency metric | No evidence, definition is gameable | Tighten U1's definition if used as a target |
