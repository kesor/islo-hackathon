# Research gaps: research-fold-in and source-extraction over the current tree

Skills: `research-fold-in`, `source-extraction`. Checked 7 December 2026 against the tree
as committed at 179c3 (dump regenerated after the overnight commits: 66 entities, 123 links,
66 open reservations, 34 evidence rows).

## Summary

I read 24 research note files: `notes-primary-sources-2026.md` (13 items),
`notes-software-factory-guide.md`, `talks/README.md` and the 9 files in `talks/notes/`,
the 7 files in `notes-toc-handbook/`, `branches.md` (8 branches), and also
`branch-9-software-proliferation.md`, `notes-ownership-cost.md` and
`notes-open-source-question.md`. I gave each finding that names an entity, a link or a
mechanism in the tree one verdict, and quoted transcripts and source texts directly for every
finding listed below. The `branches.md` and branch 9 findings are already in the tree. Most talk findings
either already appear in the tree or support no specific link. For source-extraction I
checked every source named on a node, a link or an evidence row against `research/text/`,
`text/sources/`, `html/`, `pdf/` and the transcripts.

Findings: 48 JSON rows (37 research-fold-in, 11 source-extraction). 35 are `fix`, 9 are `consider` and 4 are `question`. Some numbered findings below cover several JSON rows; finding 4, for example, is five rows, one per link.

The three most important:

1. **L:R6>R3 is contradicted for SOC 2 and ISO 27001.** Intercom (4_VQBbs2iQA 00:16:41)
   says its auditors confirmed SOC 2, ISO 27001 and HIPAA compliance with automatic
   approval: "You do not need humans in the loop to meet these certifications." That
   makes two companies, Intercom and CodeRabbit, both self-reported. The pitch
   (`pitch.md:160-161`) still says "auditors under SOC 2 and PCI DSS ask for that approval".
2. **Five links cite Faros 2025's "+91% review time" as if it measured reviewer effort.** These are
   U2>E7, E7>U13, E7>E2, C7>E2 and E3>U1. Faros measures elapsed time, waiting included
   (`notes-primary-sources-2026.md:13`), and U13's own evidence says so. The only published
   touch-time figure runs the other way. In LinearB 2026 (9aRcukdqGOc 00:16:46), AI PRs took
   194 minutes in review against 252 for manual PRs. E7 has no supporting measurement.
3. **He et al. (arXiv 2607.01904) contradicts the round-count mechanism under U13, and the
   tree does not mention it.** At one company, review rounds stayed flat after a 2x AI mandate
   (Poisson coefficient −0.014, not significant), while time from first human review to merge
   rose about 20% on AI-authored PRs. The same paper finds revert rates and follow-up fixes
   flat while the share of PRs with a substantive human review fell from about 39% to about
   21%. That is evidence against L:E9>E11, and the link does not mention it.

Source-extraction: 18 sources cited in the tree have no local extract. Among them are
Bacchelli and Bird (2013), which is quoted verbatim on four entities, the Anthropic
comprehension trial (three entities) and the GitHub protected-branch documentation (quoted on
R7). Every file in `text/` has a README row, and every file in `text/sources/` carries a URL
header and is named in a note. Five files in `text/sources/` do not say whether they are full
texts or partial.

TOC Handbook proposals: I did not repeat the seven proposals in `notes-toc-handbook/README.md`.
Finding 26 lists part-file proposals that the README does not list and that the tree has not taken up.
One of them conflicts with the evidence: part 3, proposal 5 rewords U13 to say that review
rounds are rising. He et al. measured rounds flat.

## Findings by item

### N:R6, L:R6>R3, O:R6>R3, PITCH:Why the obvious answers don't close it

**1 (fix).** Rule: "When a finding contradicts a link, remove the link. Weakening the
wording until the link survives is not enough." Intercom, 4_VQBbs2iQA 00:16:41 (verified in
the transcript): "we've also worked with our auditors to ensure that we're fully SOC 2, ISO
27001, HIPAA compliant, all that. You do not need humans in the loop to to meet these
certifications." Intercom does not sell review tools. R6 lists only CodeRabbit as a
counter-case. Add to R6's evidence: "Intercom (4_VQBbs2iQA 00:16:41, own practice, no auditor
statement): auditors accepted automatic approval of a share of PRs (17.6%, wording
ambiguous) for SOC 2, ISO 27001 and HIPAA." Add the same case to O:R6>R3.

There is evidence on the other side. An audience member on the Chainguard panel
(U-SZ_7LE134 00:35:35) said a data security audit would not accept a change without "a
second pair of eyes". Thoughtworks' CTO (zECLHcSnIoI 00:08:45) describes a regulated client
whose rigor sits in code review. Add both.

**2 (question).** Two companies report that a SOC 2 audit passed without a per-PR human
approval, and nobody reports this for PCI DSS 6.5.1. On that evidence the link holds where
the auditor reads the control as one human approval per change. Proposed R6 text: "The
organisation's auditor reads its change-approval control (PCI DSS 6.5.1, or SOC 2 CC8.1 as
the auditor applies it) as one recorded human approval per pull request." Does the owner
want R6 narrowed this way, or should the tree stay as written while it waits for an auditor's
statement?

**3 (fix).** Rule: "then search the pitch and the story text for sentences that relied on
the link". `pitch.md:160-161` says "A human still approves, and auditors under SOC 2 and PCI
DSS ask for that approval." Replace with: "A human still approves. PCI DSS 6.5.1 requires
documented approval by authorized parties; two companies say their SOC 2 auditors accepted
release-level or automatic approval (Intercom, CodeRabbit, both self-reported)."

### N:E7, L:U2>E7, L:E7>U13, L:E7>E2, L:C7>E2, L:E3>U1

**4 (fix).** Rule: "Check the citations before you give a verdict." The Faros 2025 +91%
figure is "time in PR review", and it is elapsed time
(`research/notes-primary-sources-2026.md:13`, reading note b). U13's own evidence says
"Every published 'review time' mixes touch time and waiting". Five links still cite 91% as
reviewer effort, in these fields:

- L:U2>E7 `en`: "Faros 2025: review time up 91%"
- L:E7>U13 `en`: "Faros 2025: 91% more time in PR review"
- L:E7>E2 `en`: "Faros 2025: review time up 91% while PR count rose 98%"
- L:C7>E2 `en`: "91% more time in PR review, on the same people"
- L:E3>U1 `en`: "Faros 2025: review time up 91%"

U1 is the wait to the first review decision. Faros's figure runs from the first review to
merge, so it does not measure U1 either.

Delete the 91% clause from all five. On the E7 links write: "No published dataset measures
reviewer reading minutes. Faros's +91% is elapsed time from first review to merge."

**5 (fix).** Rule: "Contradicts a link: remove the link, re-point what is still supported."
LinearB 2026 (9aRcukdqGOc 00:16:46, vendor, 8.1 million PRs): "the typical AI assisted PR
gets reviewed in about 194 minutes compared to 252 minutes for manual PR". At Kraken
(A6MTGtC90rE 00:24:06), size explained 5–10% of the review slowdown. E7 cites no measurement
of its own. Add to E7's evidence: "Against: LinearB 2026, AI PRs reviewed in 194 minutes once
picked up against 252 for manual PRs (elapsed, vendor). No dataset shows reviewer minutes per
PR rising." O:E7>U13 already proposes dropping the link if minutes fell. Settle it as
proposed there.

### N:U13, L:E21>U13, L:U5>U13, L:E15>U13, L:E8>U13, L:C20>U13, O:E21>U13

**6 (fix).** Rule: "Check the citations before you give a verdict." He et al., arXiv
2607.01904 (`text/sources/arxiv-2607.01904-msft-2x.txt`, about lines 600–630): review
rounds per PR did not change (Poisson −0.014 and −0.007, not significant). After the mandate,
"AI-authored PRs take about 20% longer from first human review to merge". They "accumulate
more comments without more revision rounds". U13 cites the same paper only for the +23%
review lead. Add to U13's evidence: "He et al.: review rounds flat after a 2x AI mandate,
while time from first human review to merge rose about 20% on AI-authored PRs (one company,
196,212 PRs)." Add the same to O:E21>U13.

**7 (consider).** Rule: "When a finding contradicts a link, remove the link." Six links feed
U13 through extra rounds: E21, U5, E15, E8, C20 and E14. At the one company with data, T2
rose without rounds rising, which fits E22 and C23 (waiting per round, CI per round) better.
Each round-based link should get an open reservation (category `ca`, causality existence) with
the measurement "rounds per PR against T2 per round". Remove E21>U13 if rounds are flat on
the team. The owner's reviewer report says rounds "did not rise everywhere".

### L:E9>E11, L:E1>E11, N:U11

**8 (fix).** Rule: "Don't add a source to the evidence list unless it supports a specific
link". The converse applies here too: contrary evidence belongs on the link it contradicts.
U11 lists Jellyfish and He et al. as "Against", but L:E9>E11 cites only DORA and CircleCI.
In He et al., the share of PRs with a substantive human review fell from about 39% to about
21%. Over the same period, reverts and follow-up bug-fix PRs did not rise (7- and 14-day
differences of 0.3 and 0.6 percentage points, p = 0.78 and 0.63). That is depth falling
without defects rising. Other reports point the same way. Robinhood (MQiojLnK-E0 00:23:20,
own data): about 60% of data-pipeline PRs merge with no human review, and "Incidents tied to
these PRs are down about 30%". Warp (LL0YmIyBKSU 00:24:42, vendor): PRs rose 40%, and the
revert rate "hasn't gone up". Add these to L:E9>E11 `en` as "against". Add an OPEN entry
on E9>E11 (category `ca`, causality existence) with this settling measurement: escaped
defects per 100 merged PRs, for PRs with and without a substantive human review, at the same
size.

**9 (question).** He et al. call their proxies coarse: reverts and follow-up fixes miss
incidents and maintainability. Do they count as a contradiction under the skill's rule
(remove the link)? Or are they too weak to remove it, so that the link stays with the
reservation?

**10 (fix).** U11 cites two Honeycomb figures, the podcast's 1.5x and the blog's 1.7x and
2.9x. A third Honeycomb figure from the same speaker is lower. LeadDev (iUdVYR2XuWI 00:22:12,
verified): "we're seeing about 25 to 30% more incidents um, 2x the number of PRs". Add it,
and say that the company's three figures disagree.

### N:U6

**11 (consider).** Rule: "Sharpens a definition: change the entity's wording or metric."
U6's first measure is "approvals with zero human comments". In He et al., silent approvals
stayed at about 50% of PRs, while PRs with any human review fell from 89% to 68% and the
substantive share fell from about 39% to about 21%. On that team, U6's measure would have
read flat while human reading fell by half. Replace the first sentence of U6's evidence with:
"Your PR events: the share of merged PRs with a substantive human review (a human-written
comment or change request), and the share with no human review at all."

### N:E16, L:E18>E16, L:C2>E16

**12 (fix).** Rule: "Confirms a link: add the source to that link's evidence; quote the
number". Three verified reports show authors who do not know their own change. E16 has only
lab evidence (Anthropic, METR):

- Litt (WkBPX-oDMnA 00:09:51 and 00:10:57). A coworker's basic question showed he did not
  understand his own agent's PR. His rule now: "I don't send code to uh others on my team to
  review unless I can pass the quiz about what my agents wrote."
- Gemini CLI maintainer (HgA0spItnZI 00:11:58). Asked why they made a design decision,
  contributors answer "Gemini told me to, or Claude told me to".
- SmartSense CTO (aFT4njgcbEI 00:19:28): "you can't even pick up the phone and call, hey
  Jake, what … were you trying to do here?"

Add them to E16 and to L:E18>E16.

### N:E18

**13 (fix).** Rule: "Confirms a link". Sonar State of Code 2027
(`text/sources/sonar-2027-blog.txt:280`; vendor survey, 1,026 respondents): the share who
"always check AI-generated code before committing fell from 48% to 39%". Kraken
(A6MTGtC90rE 00:05:40): "I'll verify it works and then... send it over, but … my trust in
that has dropped significantly." Sonar appears nowhere in the tree. Add both to E18.

### N:C5, L:C5>E2, N:U8

**14 (fix).** Rule: "Confirms a link". Robinhood (MQiojLnK-E0 00:02:03, verified): "the
number of people who understand what is safe to merge into a production data pipeline did
not grow at all … The queue builds up in front of the few people with the context". This is
C5's wording, measured on one team. C5 and L:C5>E2 have no field source. Add it to both.

**15 (fix).** U8's evidence has only Capital One. Add:

- Sonar 2027 (`sonar-2027-blog.txt:279`): "53% of respondents now spend more time reviewing
  code than creating it, compared with 18% who say that was true before they adopted AI
  tools". This covers all respondents, not only seniors.
- Thoughtworks CTO (zECLHcSnIoI 00:22:12): "a lot of senior engineers are bogged down with
  the code review".
- CodeRabbit lead (0dbMKGS7uWk 00:05:54, vendor): "the staff engineers the lead engineers
  become the bottleneck".

### N:U7

**16 (fix).** Rule: "Confirms a prediction: mark the predicted effect as confirmed". U7
carries only a measurement recipe. Stanford, Denisov-Blanch (tbDDYKRFjhk 00:10:24,
`text/sources/stanford-denisov-blanch-100k-talk.txt`; 136 teams in 27 companies, git data):
AI raises output by about 30–40%, and rework cuts the net gain to "about 15 to 20%". Add
"Stanford (tbDDYKRFjhk 00:10:24): rework cuts a 30–40% output gain to 15–20% net." Honeycomb
(iUdVYR2XuWI 00:12:35): of 70 PRs a day, "maybe one to three … would be reverts or reworks".

### L:U13>U6

**17 (fix).** The link rests on the reviewer report alone. eBay (TJPInBjhE4Q 00:03:54,
verified): "PRs are sitting unreviewed for 3 days, 4 days, and then they suddenly get a
thumbs up at 11:00 p.m. before a Friday deadline." Add it to the `en` field.

### N:E21, L:E21>U13

**18 (fix).** E21's non-convergence claim rests on vendors and the reviewer report. Two
teams that do not sell review report it:

- Uber uReview (EL123UNokkI 00:12:22): with low-quality comments the agent "fixes something,
  goes back, gets another code review, and has to kind of like fix backwards".
- OpenAI (CeOXx-XTYek 00:15:03): "the Codex driving the code author was willing to be
  bullied by the PR reviewer … things were not converging".

Add both to E21. These do not answer finding 7: they show rounds failing to converge, not
the number of rounds rising.

### N:E19

**19 (fix).** E19 rests on Cialdini and the software factory guide. A software engineer
describes the mechanism first-hand. G2i (6qkzlT962es 00:07:23, verified): team pressure "can
pressure engineers to merge PRs faster than they can judge leading to code being merged
without full understanding". At 00:07:59 he admits he merged code he "didn't necessarily
review with a level of detail that I normally do" because peers were merging fast. Add it.

### N:R2

**20 (fix).** R2's evidence is about wait times (LinearB, Farley, GOTO 2019), not about the
schedule. Bloomberg (ipton3qu7zM 00:12:19 and 00:17:13, LeadDev 2022, pre-AI): reviews are
slow because people "feel that doing code reviews is not part of their job". She also asks
"does anybody actually estimate time for code review and add it in" and expects that most
people do not. Add it as direct evidence that review gets no planned time.

### N:R9, L:R9>R2

**21 (fix).** Cat Hicks (LLJCut3VwwQ 00:07:11, LeadDev 2023, researcher at an analytics
vendor), quoting a developer: "the thing I mostly do at work is I make other people's code
better that doesn't count". In the same talk (00:02:27 to 00:03:14), 88% of 465 managers
called making technical work visible critical, and 24% of developers said their manager had
enough visibility. Add to R9. This is field evidence, where R9 now has only the Goldratt and
Smith-Herman quotations and the owner's account.

### N:C24, O:C24>E2

**22 (fix).** O:C24>E2 says "Only one vendor reports this path". Three more report it:

- Vorflux (TlOAhw9t5DA 00:12:40, vendor): an automation told to "solve all the sentries"
  produced "a flood of PRs … that nobody has times to time to merge".
- Autonomy AI (KzhjnILSP0Y 00:18:32, vendor): an average non-technical contributor opens
  about 50 PRs a quarter, 74% merged.
- Warp (LL0YmIyBKSU 00:25:31, vendor): "60% of our work is starting in Slack".

Replace "Only one vendor reports this path" with "Four vendors report this path (CodeRabbit,
Vorflux, Autonomy AI, Warp), all about their own or customers' frontier teams". Keep the
maturity level 3 tag.

### N:U10, L:E23>U10

**23 (fix).** U10 has no evidence, only a survey design. Ironclad (dSg0pu8d6qg 00:03:38,
verified): "the joy and the pride got taken away and replaced with me reviewing AI slop
code". At 00:15:46, babysitting flaky CI tends "to make engineers feel a little bit lower
morale". Böckeler (66MSLYmcILg 00:21:24): reviewing "doesn't feel productive". Add these to
U10 and to L:E23>U10, which now cites the reviewer report alone.

### L:E15>E8, L:E15>U13, O:E15>U13

**24 (consider).** Rule: "Contradicts a link". Minh et al.
(`text/minh-2026-agent-pull-requests.txt`; 33,707 agent PRs): PR title and description text
predicts review effort at AUC 0.57 (TF-IDF) and 0.52 (CodeBERT). Size and files touched
predict it well. In open-source agent PRs, what the description says did not predict how
hard the review was. Add this to O:E15>U13 as "against (open source, agent PRs only)". The
same paper reports agents that never answer feedback ("ghosting": 10.0% of rejected Codex
PRs that got feedback). That is the author leg of a round, which E22 covers for humans only.

### EVIDENCE table

**25 (fix).** Rule: "Don't add a source to the evidence list unless it supports a specific
link. A source that supports no link makes the tree look better supported than it is." Two
rows in the evidence table are cited on no entity and no link (search of all NODES and
EDGES text):

- "GitClear, AI code quality reports (2024, 2026)"
- "Mark, González and Harris, No Task Left Behind? (CHI 2005)"

Remove both rows. Alternatively, cite GitClear on U7 with its existing caveat (vendor data,
page returned 403).

### TOC Handbook part-file proposals (not in `notes-toc-handbook/README.md`)

**26 (consider).** The README lists seven proposals. The part files contain more that bear
on specific links, and the tree has taken none of them up:

| Proposal | Where in the notes |
|---|---|
| E24>E9, E24>E14, C7>E24, R10>E3 | part1, "Proposed tree changes", items 1–2 |
| Cite handbook line 7137 under U5 and line 6667 under E15 | part1, item 7 |
| C25, "finish the task in hand first", with links C25>E22 and C25>C15 | part3, item 3 |
| The AND link C8+C15>E13 | part3, item 4 |
| Belief clause on E13 (Barnard, line 15803) | part4, P2 |
| E14>E10 | part5, "New links among existing entities" |
| E2 shortage moves between areas month to month (line 31065) | part5, "Rewordings" |
| E10 reworded as garbage time (line 30380) | part5, "Rewordings" |
| Reservation on the author leg of E22 (line 31067) | part5, "New links among existing entities" |
| R1>E22, E1>U14, E21>E2 | part6, items 1, 5, 6 |

Part 3, proposal 5 (reword U13 to "the number of review rounds per pull request is rising")
conflicts with finding 6: do not apply it as written.

### Other findings the tree does not use

**27 (consider).** DORA 2024 (`text/sources/dora-2024-genai-pdf.txt:351-378`): a 25%
increase in AI adoption goes with a "3.1% increase in code review speed" and a "1.3%
increase in approval speed" (self-reported, before agents). This runs against U1. The tree
does not cite it. Add it to U1 as "against", with the report's own caution that faster does
not mean more thorough.

**28 (consider).** L:R1>E1. Honeycomb (iUdVYR2XuWI 00:08:30, verified): the doubling goal
set in August "didn't really get traction … until about February", and the speaker ties the
rise to a model release. He et al. found that a 2x mandate did nearly double PRs. Add both
to the link: one company where a mandate moved output, and one where it did not.

**29 (consider).** L:C13>U6 rests on the reviewer report alone. Three secondhand sources
show automation bias:

- Wharton, via Sonar (03l29gJXpCE 00:06:35): people followed the AI nearly 80% of the time
  when it was wrong.
- Duolingo proctors (CDqzWpwkSls 00:06:14): proctors with calibration scores above 90%
  accepted 50% of fake AI signals.
- A study via Voss (_mi3alkqy4s 00:20:37): an innocent commit message fooled an automated
  reviewer in 88% of attempts, against 35% for humans.

All three are secondhand, and the proctor case is not code review. Add them as "related
mechanism" only after checking the primary studies.

**30 (fix).** Rule: "Confirms a link: add the source". `notes-software-factory-guide.md`,
"Tree changes", says the §5 batch measurement was applied to "U5 → U2 and U2 → E7". Only
L:U2>E7 carries it. Add it to L:U5>U2: "Software factory guide, section 5 (one harness):
five items in one worker turn gave an 18–20 minute review using 70% or more of the reviewer's
context; one item gave a 10-minute review."

**31 (consider).** Tan's team, via the software factory guide §7, reviews verification
artifacts (a video, a property test, a proof) instead of the diff. The team reports 11,000
PRs in a month and 0.5% cancelled merge requests. This is a frontier counter-case to C3>E8
and E16>E8: intent was not rebuilt from the diff there. Add it to the `ad` field
(additional cause) of C3>E8 as a case where the link does not hold.

**32 (question).** Two sources describe a pickup delay that comes from reluctance or from no
owner, not from capacity or gaps:

- LinearB leader survey (9aRcukdqGOc 00:19:09, verified): "if I look at it and I start
  reviewing it then then it becomes my problem".
- LinearB host (9EoR151niMY 00:20:23): agent-created PRs that "no one picks … up for a
  review".

No entity covers "agent-started PRs have no human owner, and reviewers avoid taking one".
Is this C11 for agent PRs, or a new condition?

**33 (question).** Four sources name manual QA and testing as a co-bottleneck:

- SmartSense (aFT4njgcbEI 00:18:56): PRs get stuck in review, "And QA sometimes too".
- Harness (A5GjRAS9rhw 00:23:11, verified): "we're shipping more code, but it's all stuck
  in test".
- Tilt (0dbMKGS7uWk 00:16:31): "QA just couldn't keep up".
- The LeadDev survey: QA and testing named by 17% (already on C19).

The tree has CI (C23) but no QA stage. Is QA outside the tree's boundary? If so, say so in
the page.

## Source-extraction findings

**34 (fix, ten JSON rows).** Rule: "Do not leave the only copy in /tmp. A claim that
cannot be re-checked is a claim you will have to withdraw later." The 18 sources below are
cited on entities or links but have no local extract in `research/`. I searched `text/`,
`text/sources/`, `html/` and `pdf/` by name.

| Source | Cited on | Note |
|---|---|---|
| Bacchelli and Bird, ICSE 2013 | E8, C5, U13, C8, L:E8>U13, L:C8>U4, E17 (via Aviator) | quoted verbatim; author copy at the Microsoft Research URL in the evidence row |
| Anthropic, Shen and Tamkin, January 2026 | E16, E17, E18, L:C2>E16, L:C2>E17 | public web page |
| Brynjolfsson, Chandar and Chen, "Canaries in the Coal Mine?" | E17, L:C2>E17 | PDF URL in the evidence row |
| Stack Overflow Developer Survey 2025 | C3, L:C3>E8, L:C3>E11 | public page |
| Veracode 2025 GenAI Code Security Report | C3 | gated; if only the summary is available, mark the citation secondary |
| SmartBear / Cisco review study | U2, L:U2>E7, L:U2>E9, L:U5>U2 | only secondhand locally (Voss transcript, `sprintanddrift.txt`) |
| GitHub docs, About protected branches | R7, L:R7>R3 | quoted verbatim on R7 |
| GitHub docs, Using Copilot code review | C6, `pitch.md:269` | the 1 September 2026 opt-in date needs a dated copy |
| SOC 2 Trust Services Criteria CC8.1 | R6 | AICPA text |
| ISO/IEC 27001:2022 Annex A 8.32 | R6 | paywalled; mark secondary and say where the wording came from |
| Software Engineering at Google, ch. 9 | L:R6>R3 (`ad`) | free HTML at abseil.io |
| Forsgren et al., SPACE (2021) | R1 | ACM Queue, open access |
| Leroy 2009, attention residue | E18 | paywalled; mark secondary |
| Katz and Allen 1982 | R8, L:R8>E20 | the abstract was read from the publisher listing; save that abstract |
| Silic and Back 2014 | R8, L:R8>E20 | SSRN |
| GitClear reports | evidence table | 403 when fetched; see finding 25 |
| Software factory guide (owner's) | E19, U14, U13, C20, L:U2>E7, L:E15>U13, L:E14>E11, L:C20>E11, L:C20>U13, L:U1>U14, L:R2>U14 | lives at `~/src/suckless/software-factory-guide/GUIDE.html`, outside this repo; `notes-software-factory-guide.md:3-4` says the text was stripped for reading but no copy was kept |
| "The planning fallacy" | R8, L:R8>E20 | no author or paper named; `branch-9-software-proliferation.md` says the original was not opened |

Action for each row: save a text copy under `text/sources/` with a URL header and add a
README row. If only an abstract or summary can be had, save that and mark the citation
secondary on the node or link. For the planning fallacy, name a source (for example Buehler,
Griffin and Ross 1994) and extract it, or delete the sentence.

**35 (consider).** Rule: say for each file "whether it is the full text or a partial
extract". `README.md:68` covers all of `text/sources/` in one row. Five files are partial
according to `notes-primary-sources-2026.md`:

| File | What it is | Note line |
|---|---|---|
| `linearb-benchmarks-2026.txt` | the landing page; the report is behind a form | 107 |
| `uber-ureview-blog.txt` | extracts made with a page-reading tool | 65 |
| `uber-ureview-talk.txt` | the site's written summary, not a transcript | 4 |
| `uber-merge-queue-talk.txt` | the site's written summary, not a transcript | 4 |
| `robinhood-talk.txt` | the site's written summary, not a transcript | 4 |

The README does not say any of this. Add one README row per file for these five, stating
the extent. No file in `text/` or `html/` lacks a provenance row, and every file in
`text/sources/` starts with a `URL:` line.

## JSON

```json
[
{"skill":"research-fold-in","key":"N:R6","severity":"fix","rule":"When a finding contradicts a link, remove the link. Weakening the wording until the link survives is not enough.","finding":"Intercom says its auditors accepted automatic PR approval for SOC 2, ISO 27001 and HIPAA; R6 lists only CodeRabbit as a counter-case. Counter-evidence on the other side (Chainguard panel audience, Thoughtworks regulated client) is also absent.","proposed":"Add to R6 ev and O:R6>R3: 'Intercom (4_VQBbs2iQA 00:16:41, own practice, no auditor statement): \"You do not need humans in the loop to meet these certifications\" (SOC 2, ISO 27001, HIPAA), with about 17.6% of PRs approved automatically (wording ambiguous). Against: an audience member on the Chainguard panel (U-SZ_7LE134 00:35:35) whose data security audit required a second pair of eyes; Thoughtworks CTO (zECLHcSnIoI 00:08:45) on a regulated client whose rigor sits in review.'","source":"research/text/talks/aie/4_VQBbs2iQA.clean.txt [00:16:41]; research/talks/notes/notes-leaddev.md (U-SZ_7LE134, zECLHcSnIoI)"},
{"skill":"research-fold-in","key":"L:R6>R3","severity":"question","rule":"When a finding contradicts a link, remove the link.","finding":"Two companies report passing SOC 2 without per-PR human approval; none reports this for PCI DSS 6.5.1. The link holds only where the auditor reads the control as one human approval per change.","proposed":"Narrow R6 to: 'The organisation's auditor reads its change-approval control (PCI DSS 6.5.1, or SOC 2 CC8.1 as the auditor applies it) as one recorded human approval per pull request.' Owner to decide.","source":"research/text/talks/aie/4_VQBbs2iQA.clean.txt [00:16:41]; research/text/talks/other/4Cjb7691GJ8.clean.txt [00:27:44]"},
{"skill":"research-fold-in","key":"PITCH:Why the obvious answers don't close it","severity":"fix","rule":"Then search the pitch and the story text for sentences that relied on the link (see tree-pitch-sync).","finding":"pitch.md:160-161 states that auditors under SOC 2 and PCI DSS ask for the human approval, which two company reports contradict for SOC 2.","proposed":"Replace with: 'A human still approves. PCI DSS 6.5.1 requires documented approval by authorized parties; two companies say their SOC 2 auditors accepted release-level or automatic approval (Intercom, CodeRabbit, both self-reported).'","source":"pitch.md:160-161"},
{"skill":"research-fold-in","key":"L:U2>E7","severity":"fix","rule":"Check the citations before you give a verdict.","finding":"Cites Faros 2025 'review time up 91%' as reviewer effort; it is elapsed time including waiting.","proposed":"Delete the Faros 91% clause. Add: 'No published dataset measures reviewer reading minutes; Faros's +91% is elapsed time from first review to merge (research/notes-primary-sources-2026.md:13).'","source":"research/notes-primary-sources-2026.md:13"},
{"skill":"research-fold-in","key":"L:E7>U13","severity":"fix","rule":"Check the citations before you give a verdict.","finding":"en cites 'Faros 2025: 91% more time in PR review' as evidence that reviewer minutes rose.","proposed":"Delete the Faros clause; settle O:E7>U13 with its own measurement.","source":"research/notes-primary-sources-2026.md:13"},
{"skill":"research-fold-in","key":"L:E7>E2","severity":"fix","rule":"Check the citations before you give a verdict.","finding":"en cites 'Faros 2025: review time up 91% while PR count rose 98%' as reviewer effort per PR.","proposed":"Delete the 91% clause; keep the LinearB wait figure only as evidence of waiting, not of reviewer minutes.","source":"research/notes-primary-sources-2026.md:13"},
{"skill":"research-fold-in","key":"L:C7>E2","severity":"fix","rule":"Check the citations before you give a verdict.","finding":"en cites '91% more time in PR review, on the same people' as review load on authors.","proposed":"Replace with: 'Faros 2025, high-adoption teams: 47% more PRs touched per developer per day.' Drop the 91% clause.","source":"research/notes-primary-sources-2026.md:13"},
{"skill":"research-fold-in","key":"L:E3>U1","severity":"fix","rule":"Check the citations before you give a verdict.","finding":"en cites 'Faros 2025: review time up 91%' for the wait to first review; Faros measures first review to merge, which is not U1.","proposed":"Delete 'Faros 2025: review time up 91%'; keep the Faros 2026 pickup figure (+156.6%).","source":"research/notes-primary-sources-2026.md:11-13"},
{"skill":"research-fold-in","key":"N:E7","severity":"fix","rule":"Contradicts a link: remove the link, re-point what is still supported, and say so where readers will see it.","finding":"E7 cites no measurement. The only published touch-time figure runs the other way: LinearB 2026, AI PRs reviewed in 194 minutes against 252 for manual PRs once picked up.","proposed":"Add to E7 ev: 'Against: LinearB 2026 (9aRcukdqGOc 00:16:46, vendor): AI PRs reviewed in about 194 minutes once picked up, against 252 for manual PRs (elapsed). Kraken (A6MTGtC90rE 00:24:06): size explains 5 to 10% of its slowdown. No dataset shows reviewer minutes per PR rising.' Then apply O:E7>U13 as written.","source":"research/text/talks/devinterrupted/9aRcukdqGOc.clean.txt [00:16:46]"},
{"skill":"research-fold-in","key":"N:U13","severity":"fix","rule":"Check the citations before you give a verdict.","finding":"He et al. found review rounds flat after the mandate while time from first human review to merge rose about 20% on AI-authored PRs; U13 cites the paper only for review lead +23%.","proposed":"Add to U13 ev and to O:E21>U13: 'He et al. (arXiv 2607.01904, one company, 196,212 PRs): review rounds per PR did not change (Poisson -0.014, not significant), while AI-authored PRs took about 20% longer from first human review to merge and drew more comments without more rounds.'","source":"research/text/sources/arxiv-2607.01904-msft-2x.txt ~600-630"},
{"skill":"research-fold-in","key":"L:E21>U13","severity":"consider","rule":"When a finding contradicts a link, remove the link.","finding":"Six links feed U13 through extra rounds (E21, U5, E15, E8, C20, E14). At the one company with data, rounds were flat while T2 rose.","proposed":"Give each round-based link into U13 an open reservation (ca) with the measurement 'rounds per PR and T2 per round, last two quarters'. Remove E21>U13 if rounds are flat on the team.","source":"research/text/sources/arxiv-2607.01904-msft-2x.txt ~600-630"},
{"skill":"research-fold-in","key":"L:E9>E11","severity":"fix","rule":"When a finding contradicts a link, remove the link ... say so where readers will see it.","finding":"Depth fell (substantive human review about 39% to about 21%) without reverts or follow-up fixes rising at He et al.'s company; Robinhood reports incidents down about 30% with 60% of data PRs merged without human review; Warp reports revert rate flat on +40% PRs. None of this is on the link.","proposed":"Add to en: 'Against: He et al. (arXiv 2607.01904): substantive human review fell from about 39% to about 21% of PRs while reverts and follow-up bug-fix PRs stayed flat (0.3 and 0.6 points, p = 0.78 and 0.63). Robinhood (MQiojLnK-E0 00:23:20, own data): about 60% of data-pipeline PRs merge without human review, incidents tied to them down about 30%. Warp (LL0YmIyBKSU 00:24:42, vendor): revert rate flat on 40% more PRs.' Add OPEN E9>E11 [ca] with: 'Escaped defects per 100 merged PRs, with and without a substantive human review, at the same size.'","source":"research/text/sources/arxiv-2607.01904-msft-2x.txt ~630-650; research/text/talks/aie/MQiojLnK-E0.clean.txt [00:23:20]"},
{"skill":"research-fold-in","key":"L:E9>E11","severity":"question","rule":"When a finding contradicts a link, remove the link.","finding":"He et al. call their quality proxies coarse (miss incidents and maintainability).","proposed":"Owner to decide: remove E9>E11, or keep it with the reservation above.","source":"research/text/sources/arxiv-2607.01904-msft-2x.txt ~640-650"},
{"skill":"research-fold-in","key":"N:U11","severity":"fix","rule":"Confirms a link: add the source to that link's evidence; quote the number.","finding":"A third Honeycomb figure, lower than the two cited, is absent.","proposed":"Add: 'Honeycomb at LeadDev (iUdVYR2XuWI 00:22:12): \"about 25 to 30% more incidents, 2x the number of PRs\". Three figures from one company disagree (1.25 to 1.3x, 1.5x, 1.7x to 2.9x).'","source":"research/text/talks/leaddev/iUdVYR2XuWI.clean.txt [00:22:12]"},
{"skill":"research-fold-in","key":"N:U6","severity":"consider","rule":"Sharpens a definition: change the entity's wording or metric.","finding":"Silent approvals stayed about 50% at He et al.'s company while human reading fell by half; U6's first measure would read flat.","proposed":"Replace the first sentence of U6 ev with: 'Your PR events: the share of merged PRs with a substantive human review (a human-written comment or change request), and the share with no human review at all.'","source":"research/text/sources/arxiv-2607.01904-msft-2x.txt ~605-620"},
{"skill":"research-fold-in","key":"N:E16","severity":"fix","rule":"Confirms a link: add the source to that link's evidence; quote the number.","finding":"Three field reports of authors who do not know their own agent change; E16 has only lab evidence.","proposed":"Add to E16 and L:E18>E16: 'Litt (WkBPX-oDMnA 00:09:51, 00:10:57): a coworker's basic question showed he did not understand his own agent PR; he now sends no code to review \"unless I can pass the quiz about what my agents wrote\". Gemini CLI maintainer (HgA0spItnZI 00:11:58): contributors answer design questions with \"Gemini told me to, or Claude told me to\". SmartSense CTO (aFT4njgcbEI 00:19:28): \"you can't even pick up the phone and call\".'","source":"research/text/talks/aie/WkBPX-oDMnA.clean.txt; research/text/talks/tessl/HgA0spItnZI.clean.txt; research/text/talks/devinterrupted/aFT4njgcbEI.clean.txt"},
{"skill":"research-fold-in","key":"N:E18","severity":"fix","rule":"Confirms a link: add the source to that link's evidence; quote the number.","finding":"Sonar 2027 measures a fall in authors checking AI code before commit; not in the tree.","proposed":"Add: 'Sonar State of Code 2027 (vendor survey, 1,026 respondents): the share who always check AI-generated code before committing fell from 48% to 39%. Kraken (A6MTGtC90rE 00:05:40): \"I'll verify it works and then … send it over\", trust \"dropped significantly\".'","source":"research/text/sources/sonar-2027-blog.txt:280"},
{"skill":"research-fold-in","key":"N:C5","severity":"fix","rule":"Confirms a link: add the source to that link's evidence.","finding":"Robinhood describes C5 on one team; C5 and C5>E2 have no field source.","proposed":"Add to C5 and L:C5>E2: 'Robinhood (MQiojLnK-E0 00:02:03, own team): \"the number of people who understand what is safe to merge into a production data pipeline did not grow at all … The queue builds up in front of the few people with the context\".'","source":"research/text/talks/aie/MQiojLnK-E0.clean.txt [00:02:03]"},
{"skill":"research-fold-in","key":"N:U8","severity":"fix","rule":"Confirms a link: add the source to that link's evidence; quote the number.","finding":"U8 cites only Capital One.","proposed":"Add: 'Sonar 2027: 53% now spend more time reviewing code than creating it, against 18% before adopting AI tools (all respondents). Thoughtworks CTO (zECLHcSnIoI 00:22:12): \"a lot of senior engineers are bogged down with the code review\". CodeRabbit lead (0dbMKGS7uWk 00:05:54, vendor): staff and lead engineers \"become the bottleneck\".'","source":"research/text/sources/sonar-2027-blog.txt:279"},
{"skill":"research-fold-in","key":"N:U7","severity":"fix","rule":"Confirms a prediction: mark the predicted effect as confirmed.","finding":"U7 has no evidence; Stanford measured rework halving AI output gains.","proposed":"Add: 'Stanford, Denisov-Blanch (tbDDYKRFjhk 00:10:24; 136 teams, 27 companies, git data): AI raises output about 30 to 40%, and rework cuts the net to about 15 to 20%. Honeycomb (iUdVYR2XuWI 00:12:35): one to three of 70 PRs a day are reverts or reworks.'","source":"research/text/talks/aie/tbDDYKRFjhk.clean.txt [00:10:24]"},
{"skill":"research-fold-in","key":"L:U13>U6","severity":"fix","rule":"Confirms a link: add the source to that link's evidence.","finding":"Rests on the reviewer report alone; eBay describes the same pattern.","proposed":"Add to en: 'eBay (TJPInBjhE4Q 00:03:54, opinion): \"PRs are sitting unreviewed for 3 days, 4 days, and then they suddenly get a thumbs up at 11:00 p.m. before a Friday deadline.\"'","source":"research/text/talks/aie/TJPInBjhE4Q.clean.txt [00:03:54]"},
{"skill":"research-fold-in","key":"N:E21","severity":"fix","rule":"Confirms a link: add the source to that link's evidence.","finding":"Non-convergence rests on vendors and the reviewer report; two teams that do not sell review report it.","proposed":"Add: 'Uber uReview (EL123UNokkI 00:12:22): with low-quality comments the agent \"fixes something, goes back, gets another code review, and has to kind of like fix backwards\". OpenAI (CeOXx-XTYek 00:15:03): the author agent \"was willing to be bullied by the PR reviewer … things were not converging\".'","source":"research/text/talks/aie/EL123UNokkI.clean.txt [00:12:22]; research/text/talks/other/CeOXx-XTYek.clean.txt [00:15:03]"},
{"skill":"research-fold-in","key":"N:E19","severity":"fix","rule":"Confirms a link: add the source to that link's evidence.","finding":"E19 has no software-team source; G2i describes the mechanism first-hand.","proposed":"Add: 'G2i (6qkzlT962es 00:07:23, 00:07:59): team pressure \"can pressure engineers to merge PRs faster than they can judge\"; the speaker merged code he did not review at his usual level because peers were merging fast.'","source":"research/text/talks/aie/6qkzlT962es.clean.txt [00:07:23]"},
{"skill":"research-fold-in","key":"N:R2","severity":"fix","rule":"Confirms a link: add the source to that link's evidence.","finding":"R2 ev covers waits, not the schedule; Bloomberg 2022 is direct evidence that review gets no planned time.","proposed":"Add: 'Bloomberg (ipton3qu7zM 00:12:19, 00:17:13, LeadDev 2022, pre-AI): reviews are slow when people \"feel that doing code reviews is not part of their job\"; \"does anybody actually estimate time for code review and add it in\".'","source":"research/text/talks/leaddev/ipton3qu7zM.clean.txt"},
{"skill":"research-fold-in","key":"N:R9","severity":"fix","rule":"Confirms a link: add the source to that link's evidence; quote the number.","finding":"R9 has quotations and the owner's account, no field evidence; Hicks has it.","proposed":"Add: 'Hicks (LLJCut3VwwQ 00:02:27 to 00:07:11, Developer Success Lab, 2023): a developer said \"the thing I mostly do at work is I make other people's code better that doesn't count\"; 88% of 465 managers called making technical work visible critical, and 24% of developers said their manager had enough visibility.'","source":"research/text/talks/leaddev/LLJCut3VwwQ.clean.txt"},
{"skill":"research-fold-in","key":"O:C24>E2","severity":"fix","rule":"Supports a new cause measured in another setting: add the entity with an open reservation.","finding":"The reservation says only one vendor reports this path; four do.","proposed":"Replace 'Only one vendor reports this path' with 'Four vendors report this path (CodeRabbit 4Cjb7691GJ8; Vorflux TlOAhw9t5DA 00:12:40, alert automation gives \"a flood of PRs … that nobody has times to … merge\"; Autonomy AI KzhjnILSP0Y 00:18:32, non-technical contributors open about 50 PRs a quarter, 74% merged; Warp LL0YmIyBKSU 00:25:31, \"60% of our work is starting in Slack\"), all about frontier teams'.","source":"research/talks/notes/notes-02.md; notes-tessl-01.md; notes-other-channels.md"},
{"skill":"research-fold-in","key":"N:U10","severity":"fix","rule":"Confirms a link: add the source to that link's evidence.","finding":"U10 has no evidence; L:E23>U10 rests on the reviewer report alone.","proposed":"Add to U10 and L:E23>U10: 'Ironclad (dSg0pu8d6qg 00:03:38): \"the joy and the pride got taken away and replaced with me reviewing AI slop code\"; babysitting flaky CI lowers morale (00:15:46). Böckeler (66MSLYmcILg 00:21:24): reviewing \"doesn't feel productive\".'","source":"research/text/talks/aie/dSg0pu8d6qg.clean.txt [00:03:38]"},
{"skill":"research-fold-in","key":"O:E15>U13","severity":"consider","rule":"Contradicts a link: remove the link, re-point what is still supported.","finding":"In 33,707 open-source agent PRs, title and description text did not predict review effort (AUC 0.57 TF-IDF, 0.52 CodeBERT); size and files did.","proposed":"Add to the reservation: 'Against (open source, agent PRs only): Minh et al. find PR text predicts review effort at AUC 0.57 and 0.52; structure predicts it. Agents also leave feedback unanswered (10.0% of rejected Codex PRs that got feedback).'","source":"research/text/minh-2026-agent-pull-requests.txt"},
{"skill":"research-fold-in","key":"PAGE:Evidence","severity":"fix","rule":"Don't add a source to the evidence list unless it supports a specific link.","finding":"Two evidence rows are cited on no entity or link: GitClear, AI code quality reports; Mark, González and Harris (CHI 2005).","proposed":"Remove both rows, or cite GitClear on U7 with its caveat (vendor, 403).","source":"index.html EVIDENCE array (rows 'GitClear', 'Mark, González and Harris')"},
{"skill":"research-fold-in","key":"N:E24","severity":"consider","rule":"Supports no specific link: leave it out of the tree. (Converse: findings that bear on a link and are not in it.)","finding":"TOC Handbook part-file proposals not listed in notes-toc-handbook/README.md and not taken up. Part 3 proposal 5 (U13 'number of review rounds rising') conflicts with He et al.","proposed":"Owner to review: E24>E9, E24>E14, C7>E24, R10>E3 (part1); C25 'finish the task in hand first' with C25>E22, C25>C15 and AND link C8+C15>E13 (part3); E13 belief clause (part4 P2); E14>E10, E2 floating shortage, E10 garbage-time wording, E22 author-leg reservation (part5); R1>E22, E1>U14, E21>E2 (part6). Do not apply part3 proposal 5 as written.","source":"research/notes-toc-handbook/part1..part6"},
{"skill":"research-fold-in","key":"N:U1","severity":"consider","rule":"Contradicts a link: ... say so where readers will see it.","finding":"DORA 2024: a 25% increase in AI adoption is associated with 3.1% faster code review and 1.3% faster approval (self-reported, before agents). Not in the tree.","proposed":"Add to U1 ev as against: 'DORA 2024: 25% more AI adoption goes with 3.1% faster code review and 1.3% faster approval (self-reported, 2024); the report warns faster is not more thorough.'","source":"research/text/sources/dora-2024-genai-pdf.txt:351-378"},
{"skill":"research-fold-in","key":"L:R1>E1","severity":"consider","rule":"Confirms a link / contradicts a link.","finding":"Honeycomb's doubling goal did not move PRs for six months; He et al.'s 2x mandate did.","proposed":"Add to en: 'He et al.: a 2x mandate nearly doubled PRs by month 10. Against: Honeycomb (iUdVYR2XuWI 00:08:30): the goal set in August \"didn't really get traction … until about February\".'","source":"research/text/talks/leaddev/iUdVYR2XuWI.clean.txt [00:08:30]"},
{"skill":"research-fold-in","key":"L:C13>U6","severity":"consider","rule":"Check the citations before you give a verdict.","finding":"Automation-bias evidence (Wharton via Sonar, Duolingo proctors, prompt-injection study via Voss) is secondhand and not on the link.","proposed":"After checking the primary studies, add as related mechanism: people followed wrong AI advice about 80% of the time (Wharton, via 03l29gJXpCE 00:06:35); calibrated proctors accepted 50% of fake AI signals (CDqzWpwkSls 00:06:14).","source":"research/talks/notes/notes-00.md"},
{"skill":"research-fold-in","key":"L:U5>U2","severity":"fix","rule":"Confirms a link: add the source to that link's evidence; quote the number.","finding":"notes-software-factory-guide.md says the section 5 batch measurement was applied to U5>U2 and U2>E7; only U2>E7 has it.","proposed":"Add to en: 'Software factory guide, section 5 (one harness): five items in one worker turn gave an 18 to 20 minute review using 70% or more of the reviewer's context; one item gave a 10-minute review.'","source":"research/notes-software-factory-guide.md:38,78"},
{"skill":"research-fold-in","key":"L:C3>E8","severity":"consider","rule":"Contradicts a link: ... re-point what is still supported.","finding":"Tan's team reviews verification artifacts instead of the diff (11,000 PRs a month, 0.5% cancelled merge requests); a frontier case where intent was not rebuilt from the diff.","proposed":"Add to the ad field: 'Where review reads verification artifacts instead of the diff (Tan, via the software factory guide section 7, frontier team), reviewers do not rebuild intent from the diff.'","source":"research/notes-software-factory-guide.md:45"},
{"skill":"research-fold-in","key":"N:U1","severity":"question","rule":"Supports a new cause measured in another setting: add the entity with an open reservation.","finding":"LinearB reports reviewers avoiding AI PRs ('then it becomes my problem') and agent PRs nobody picks up; no entity covers an unowned or avoided agent PR.","proposed":"Owner to decide: extend C11 to agent-started PRs, or add a condition 'Agent-started PRs have no human owner, and reviewers avoid taking one' with link to U1 and an open reservation.","source":"research/text/talks/devinterrupted/9aRcukdqGOc.clean.txt [00:19:09]; 9EoR151niMY [00:20:23]"},
{"skill":"research-fold-in","key":"N:C23","severity":"question","rule":"Supports a new cause measured in another setting: add the entity with an open reservation.","finding":"Four sources name manual QA and testing as a co-bottleneck (SmartSense, Harness, Tilt, LeadDev survey 17%); the tree has CI but no QA stage.","proposed":"Owner to decide whether QA is outside the tree boundary; if so, state it on the page.","source":"research/text/talks/leaddev/A5GjRAS9rhw.clean.txt [00:23:11]"},
{"skill":"source-extraction","key":"N:E8","severity":"fix","rule":"Do not leave the only copy in /tmp. A claim that cannot be re-checked is a claim you will have to withdraw later.","finding":"Bacchelli and Bird (ICSE 2013) is quoted verbatim on E8, C5, U13 and C8 and has no local extract.","proposed":"Save the author PDF from the Microsoft Research URL, extract with pdftotext -layout to research/text/bacchelli-bird-2013-code-review.txt, add a README row.","source":""},
{"skill":"source-extraction","key":"N:E16","severity":"fix","rule":"Do not leave the only copy in /tmp. A claim that cannot be re-checked is a claim you will have to withdraw later.","finding":"Anthropic trial (Shen and Tamkin, January 2026) cited on E16, E17, E18, C2>E16, C2>E17 has no local extract.","proposed":"Save the page to research/text/sources/anthropic-2026-coding-skills.txt with URL header; add a README row.","source":""},
{"skill":"source-extraction","key":"N:E17","severity":"fix","rule":"Do not leave the only copy in /tmp.","finding":"Brynjolfsson, Chandar and Chen, Canaries in the Coal Mine? has no local extract.","proposed":"Extract the PDF at the evidence-row URL to research/text/sources/; add a README row.","source":""},
{"skill":"source-extraction","key":"N:C3","severity":"fix","rule":"Do not leave the only copy in /tmp.","finding":"Stack Overflow 2025 survey (C3, C3>E8, C3>E11) and Veracode 2025 (C3) have no local extracts.","proposed":"Save the Stack Overflow AI page; save Veracode's report or its summary and mark the citation secondary if only the summary is reachable.","source":""},
{"skill":"source-extraction","key":"N:U2","severity":"fix","rule":"Publishers block ... If you only get a snippet, mark the citation secondary.","finding":"SmartBear/Cisco study (U2, U2>E7, U2>E9, U5>U2) exists locally only secondhand (Voss transcript, sprintanddrift.txt).","proposed":"Save the SmartBear page to research/text/sources/, or mark the citation secondary on each item.","source":""},
{"skill":"source-extraction","key":"N:R7","severity":"fix","rule":"Do not leave the only copy in /tmp.","finding":"GitHub docs on protected branches (quoted on R7) and on Copilot code review (C6; dated opt-in in pitch.md:269) have no local copies.","proposed":"Save both pages with fetch date and URL header under research/text/sources/.","source":""},
{"skill":"source-extraction","key":"N:R6","severity":"fix","rule":"If you only get a snippet, mark the citation secondary.","finding":"SOC 2 TSC CC8.1, ISO/IEC 27001:2022 A 8.32 (paywalled) and Software Engineering at Google ch. 9 (L:R6>R3 ad) have no local extracts.","proposed":"Save the AICPA criteria text and the abseil.io chapter; mark ISO secondary and state where its wording came from.","source":""},
{"skill":"source-extraction","key":"N:R8","severity":"fix","rule":"A claim that cannot be re-checked is a claim you will have to withdraw later.","finding":"Katz and Allen 1982 (abstract only), Silic and Back 2014 and the planning fallacy (no author named) have no local extracts.","proposed":"Save the Katz and Allen abstract and the SSRN paper; name a planning-fallacy source (e.g. Buehler, Griffin and Ross 1994) and extract it, or delete the sentence.","source":"research/branch-9-software-proliferation.md"},
{"skill":"source-extraction","key":"N:R1","severity":"fix","rule":"Do not leave the only copy in /tmp.","finding":"SPACE (R1) and Leroy 2009 (E18) have no local extracts.","proposed":"Save the ACM Queue SPACE article; mark Leroy secondary if paywalled.","source":""},
{"skill":"source-extraction","key":"N:E19","severity":"fix","rule":"Keep the extracts ... Put them in one folder with a README.","finding":"The software factory guide is cited on 11 entities and links and lives only in ~/src/suckless/software-factory-guide/GUIDE.html, outside this repo; the stripped text was not kept.","proposed":"Save the tag-stripped text as research/text/software-factory-guide.txt with the source path and date, and add a README row.","source":"research/notes-software-factory-guide.md:3-4"},
{"skill":"source-extraction","key":"PAGE:Evidence","severity":"consider","rule":"Put them in one folder with a README that states, for each file ... whether it is the full text or a partial extract.","finding":"README.md:68 covers text/sources/ in one row; five files are partial and say so only in notes: linearb-benchmarks-2026 (landing page), uber-ureview-blog (page-reader extracts), uber-ureview-talk, uber-merge-queue-talk, robinhood-talk (site summaries, not transcripts).","proposed":"Add one README row per partial file stating its extent.","source":"research/notes-primary-sources-2026.md:4,65,107"}
]
```
