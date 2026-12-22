# Evidence grading and citation check: link evidence and open reservations

Skills: `evidence-grading`, `citation-verify`. Checked against the tree as dumped on
7 December 2026 after the overnight commits (`179c3`), including the new local copies of
the CircleCI report and Reinertsen. Reused `verify-quotes.py` and `verify-numbers.py`
(both pass: 0 unsupported figures, 0 failed quotations); this file reports what those
scripts do not catch, because they accept any quote attributed to the 3 December
interview and do not check that a figure belongs to the source named beside it.

## Summary

Items checked: the `en` field of all 123 links; 53 other link fields (`ifText`,
`because`, `cl`, `ca`, `su`, `ad`, `rv`, `pe`, `ta`) that carry a quote, a number or a
named source; all 66 OPEN `me` texts. 41 sources graded. Each quote and number was
searched in `research/text/`, `research/text/sources/`, `research/text/talks/**`,
`research/notes-*.md` and `reviews/`. Five sources have no local text and were fetched
from the web, which is stated per row below: SmartBear's best-practices page, Stack
Overflow 2025 AI page, Anthropic's skills study page, Software Engineering at Google
ch. 9, and the PDFs of Bacchelli and Bird (2013) and Brynjolfsson et al. (2025), which
were extracted with `pdftotext` outside `research/`. Two web reads (Anthropic, SmartBear)
came through a summarising fetch tool, not the raw page.

Findings: 9 `fix`, 3 `question`, 14 `consider`. The three that matter most:

1. **L:U9>U12** still says "Faros 2025: no significant company-level correlation". The
   overnight pass removed this claim from U12 and the pitch because no local text
   supports it and the 2026 report contradicts it, but this link was missed.
2. **O:E1>E11** cites Honeycomb as 2x PRs and 1.5x incidents. That is the podcast figure;
   `notes-primary-sources-2026.md` §5 rates it "differs": Honeycomb's own blog reports
   incidents at 1.7x baseline in Q1 2026 and 2.9x in Q2 2026, with PR throughput at
   about 2.5x.
3. **L:C2>E16** says delegating generation "produced the weakest comprehension". On
   Anthropic's page the lowest-scoring pattern is iterative AI debugging (24%);
   delegation scored 39%. The Evidence row has the same error and gives the control
   group as 65% where the page says 67%.

## Sources graded

| Source | Type | Local text / how checked | Grade | What it cannot support |
|---|---|---|---|---|
| GitHub Octoverse 2026 | Vendor census, all GitHub | `html/octoverse-2026.html`, all figures verbatim | directional | Your team; agent share is a floor; GitHub sells Copilot |
| Faros AI 2025 (Productivity Paradox) | Vendor telemetry, 10,000+ devs | secondary only: `sources/dora-2025-faros-takeaways.txt` (Faros's own 2026 comparison table) | directional, superseded | Cause; company-level effect; the 2026 dataset reports different sizes |
| Faros AI 2026 (Acceleration Whiplash) | Vendor telemetry, 22,000 devs | `sources/faros-2026-report-pdf.txt`, `faros-2026.txt` | directional | Cause; within-team quarter comparison, p < 0.05 filter |
| LinearB 2026 benchmarks | Vendor telemetry | `sources/linearb-review-bottleneck.txt` (LinearB blog citing the report; `linearb-benchmarks-2026.txt` has no 17.6) | directional | 5.3x is LinearB's ratio; 17.6/3.4 = 5.2 |
| LinearB 2022 talk (MXW4i_0UWes) | Vendor talk, 733,000 PRs | transcript, 00:04:02 | directional | Post-AI conditions |
| CircleCI 2026 State of Software Delivery | Vendor telemetry, 28M workflows, Sept 2025 | `sources/circleci-2026-sod.txt`: 59%, 70.8%, "lowest level in over 5 years", +15%, −7% verbatim | directional | Output; workflow runs are a proxy |
| DORA 2025 | Survey, ~5,000 | `sources/dora-2025-full-report.txt`: 90%, "in part, because it is harder to review larger batches of code" (column-split) | directional | Cause; the batch line is a hypothesis |
| Stack Overflow 2025 | Survey, multi-select | 66% and 45% secondary via LinearB blog; 46%/33% checked on the web page (45.7% and 32.7% of 33,244) | directional | Frequency; salience only |
| Minh et al., MSR 2026 | Peer-reviewed mining, 33,707 agent PRs | `text/minh-2026-agent-pull-requests.txt`: 28.3%, 85%/15%, ~10/~240 lines verbatim | moderate | Commercial teams |
| Anthropic 2026 skills study | Randomized trial, 52 devs | web page via fetch summary, not local | moderate (one RCT) | Productivity; agents; a known codebase |
| Brynjolfsson, Chandar, Chen 2025 | Payroll data (ADP) | web PDF, extracted: "declined nearly 20% compared to its peak in late 2022" | moderate | Cause (authors say so) |
| SmartBear / Cisco | Vendor case study, 2,500 reviews, 2006 | web page (via fetch summary): 200-400 LOC, 60-90 min, 70-90%, <500 LOC/h, no 2,500; book figures only secondary in `sources/sprintanddrift.txt`: 300-400 lines, 450 LOC/h, 60 min, 2,500 reviews | directional | Model-assisted review; the threshold itself |
| Software factory guide | Owner's own harness, n = 1 | `notes-software-factory-guide.md`; quotes checked in the guide file | anecdote, measured on one loop | Rates for other teams |
| Reviewer report, 3 Dec 2026 | Owner's own review (review file line 8-9: "The reviewer is also the tree owner") | `reviews/2026-12-03-evgeny-partial.md` | one practitioner's account | Frequency; independence from the tree author |
| Kraken (A6MTGtC90rE) | LinearB-hosted interview, one company | transcript 00:24:06 | anecdote, speaker's estimate | A rate |
| Uber (hX140a5klW0) | Conference talk, one company | transcript 00:06:27 | anecdote with numbers | Other teams |
| Cursor, Capital One, Ironclad, Chainguard, Duolingo, Tessl, Meta, CodeRabbit, Jellyfish, Honeycomb talks | Talks, mostly vendors or frontier teams | transcripts at the cited timestamps | anecdote | Typical practice (owner's standing position) |
| Honeycomb blog | One company, internal counts | `sources/honeycomb-30-70.txt` via notes §5 | anecdote with numbers | Cause |
| Maddila et al., Nudge | Randomized trial, 8,500 PRs, 147 repos | `text/maddila-2022-nudge.txt` verbatim | moderate (one RCT) | Other companies' channels |
| Markey 2000 | Field experiment, 4,833 people | verbatim | moderate | Assigned code review |
| Mark, Gudith, Klocke 2008 | Lab experiment, 48 | Table 1 and 3 values match | moderate | Lost minutes |
| Bacchelli and Bird 2013 | Field study, Microsoft | web PDF, extracted: "often (from 20% to 40% of the times) … even go to talk in person"; "the second most frequent category … concerns understanding" | moderate | AI-era review |
| Cialdini, Influence | Research synthesis | verbatim | secondary for the experiments | Software teams |
| Reinertsen 2009 | Queueing book | `text/reinertsen-2009-flow.txt` verbatim | secondary | Measured software queues |
| Accelerate 2018 | Survey | verbatim | directional | Team-level uniform gate |
| PCI DSS 4.0.1 6.5.1 | Standard | column-split, verbatim | primary text | Teams out of scope |
| ISO/IEC 27001 A 8.32 | Standard | not local, not fetched | unverified quote | Approver count |
| Software Engineering at Google ch. 9 | Published practice | web page: verbatim in two parts | primary text, one company | Fit at your volume |
| GitHub protected-branch docs | Vendor docs | not local, not fetched | unverified quote | Any team was forced |
| TOC Handbook (Cox and Schleier 2010) | Practitioner chapters | every cited line opened; authors match chapter heads | opinion and case reports | Effect size |
| Katz and Allen 1982; Silic and Back 2014 | Field study; survey | not local; Evidence row declares abstract only | secondary | Coefficients; AI |

## Findings by item

### L:U9>U12 — fix
Rule: "Never invent a number." and "Treat contradictions as findings." The `en` field
says "Faros 2025: no significant company-level correlation." No local text contains it;
`loop-report.md` line 302 records that the claim was removed from U12 and the pitch for
this reason. Proposed `en`: "Faros 2025, as described in its 2026 report: “the expected
productivity gains were not materializing in delivery outcomes” (research/text/sources/faros-2026-report-pdf.txt). CircleCI 2026: main-branch throughput down 7% while feature-branch throughput rose 15%."

### L:U13>U6 — question
Rule: "No match means it is a paraphrase: remove the quote marks, or find the real
sentence." "someone starts yelling and pressuring people" is not in the review file;
R26 there reads "Someone then escalates and pressures for approval, and the PR gets a
rubber stamp" (reviews/2026-12-03-evgeny-partial.md:183). If the raw interview has these
words, keep them and save the raw text; otherwise proposed: "Reviewer report, 3 December
2026: someone escalates and pressures for approval, which ends in a rubber stamp."

### L:E1>E14 — question
Same rule. "a major reason for delays" is not in the file; R18 has "This is a major
cause of delay" (line 134-135), as the documenter's wording. Proposed: drop the quote
marks: "…: conflicts between open PRs are a major cause of delay."

### L:C14>U4 — question
Same rule. "many pings" is not in the review file (R1 `said` is cut with "…"). Confirm
from the raw interview or drop the quote marks.

### L:C2>E16 — fix
Rule: "Quote the sentence, not the gist." Anthropic's page (fetched, not local): low
scorers were AI delegation 39%, progressive AI reliance 35%, iterative AI debugging 24%;
high scorers 65% to 86%. Proposed `en`: "Octoverse 2026: more than 40% of PRs in
September 2026 started as an agent first draft. Anthropic 2026 (52 developers, chat
assistant, unfamiliar library): participants who handed code writing or debugging to the
assistant averaged 24% to 39% on the comprehension quiz, against 65% to 86% for those
who asked for explanations. Read on the web; no local copy."

### L:C2>E17 — consider
Rule: "Give the denominator." "cut quiz scores by 17%" is 17 percentage points (50%
against 67%); relative to the control it is 25%. Proposed: "Anthropic 2026 trial (52
developers): the AI group averaged 50% on the quiz against 67% (p = 0.01), with the
largest gap on debugging questions."

### L:C2>E16 `ad` — consider
Rule: "Check transfer." "Hand-written code with heavy assistant completion produces a
weaker version … (Anthropic 2026)": the study used a chat assistant on a new library, not
completion on a known codebase. Proposed: add "an extrapolation; the study did not test
completion".

### L:E24>E22 — fix
Rule: "Find the number in the source with its unit, sample and comparison." Handbook line
34812: unpushed, the job "can easily take six months or longer to complete and may take
15 hours of engineer time". Proposed: "…a job of 10 engineer-hours takes a month if
pushed, and six months or longer and 15 engineer-hours if not."

### L:C24>E8 — fix
Rule: "Check … that the URL opens the same paper." The "is this something I need to
ship? Is it slop I need to close?" passage is in the segment from 00:26:57; 00:27:44 is
about migrations and SOC 2. Proposed: "CodeRabbit (4Cjb7691GJ8 00:26:57)".

### L:C23>U9 — consider
Rule: "Give the denominator." Transcript 00:06:27: 30 minutes p95 at 90 requests an hour,
3 to 4 hours at 130. Proposed: "Uber (hX140a5klW0 00:06:27): p95 land time rose from 30
minutes at 90 land requests an hour to 3 to 4 hours at 130, keeping trunk green."

### L:E1>E2, L:E3>U1, L:U5>U2, L:U2>E7, L:C3>E11, L:U1>E13, L:E1>U3, L:E13>E18, L:C7>E2, L:E7>U13, L:E7>E2, L:E13>E2 — consider
Rule: "Treat contradictions as findings." These cite Faros 2025 only. Faros's own 2026
comparison (sources/dora-2025-faros-takeaways.txt; faros-2026-report-pdf.txt) reports:
median time in PR review +441.5% (2025: +91%), PR size +51.3% (2025: +154%), merged PRs
per developer +16.2% (2025: +98%), bugs per developer +54% (2025: +9%), PR contexts per
day +67.4% (2025: +47%). Faros attributes the gap to "different dataset composition".
The 2025 PR count is per developer; E1>U3 and E13>E2 drop "per developer". Proposed:
on each link add the 2026 figure after the 2025 one, e.g. "Faros 2025: PR size +154%;
Faros 2026, 22,000 developers: +51.3%", and write "98% more merged PRs per developer".

### L:C7>E2 — consider
Rule: "Distinguish association from cause." "…on the same people" is not in Faros; the
data are cohort averages and do not say the authors and reviewers are the same people.
Proposed: drop "on the same people".

### L:U5>U2, L:U2>E7, L:U2>E9 — consider
Rule: "Treat contradictions as findings." SmartBear's web page (fetched) gives 200-400
lines in 60-90 minutes, 70-90% defect discovery, and a drop above 500 LOC per hour, and
no sample size. The 2,500 Cisco reviews come from SmartBear's book, which (as quoted in
sources/sprintanddrift.txt) gives 300-400 lines, 60 minutes, and below-average defect
density above 450 lines per hour in 87% of cases. Proposed for U2>E9: "SmartBear (code
review vendor) case study at Cisco, 2,500 reviews of 3.2 million lines by 50 developers:
reviewers find fewer defects past 300-400 lines or above about 450 lines per hour
(book); SmartBear's web page states 200-400 lines in 60-90 minutes and under 500 lines
per hour." The `cl` on U5>U2 and C16>U2 ("roughly 400 changed lines or 10 files") has
no source for "10 files": source it or mark it as the owner's cut-off.

### L:E7>E2 — consider
Rule: "Vendor data is data. Label it." Proposed: "LinearB 2026 (vendor): agentic PRs
wait 17.6 hours for pickup at p75 against 3.4 for unassisted ones (LinearB states 5.3x)."

### L:E1>E2, L:E3>U1 — consider (same LinearB figure)
Local copy is a LinearB blog page citing the report; `linearb-benchmarks-2026.txt` does
not contain 17.6. Add "(LinearB blog, citing its 2026 benchmarks)".

### 21 links citing "Reviewer report, 3 December 2026" (L:C13>U6 … L:E14>U13), and OPEN texts citing "Reviewer, 3 December 2026" — consider
Rule: "Vendor data is data. Label it, and name the vendor's interest" (applied to an
interested source). The review file says "The reviewer is also the tree owner" (line
8-9); L:R9>R2 calls the same person "Owner". A reader sees an outside reviewer.
Proposed: "Owner's review, 3 December 2026 (Technical Director consulting on DevOps for
80+ customers; one practitioner's experience)". Owner's call, since the 80+ customers
are the basis of the account.

### L:U1>U14 — consider
Rule: "Attribution." "Review 1 (3 December 2026)" is cited, but the review file has no
statement about blame; the words ("the less accommodative teams are just criminal at how
long they take") are only in research/notes-software-factory-guide.md:72. Proposed:
"Review 1 (3 December 2026), raw words quoted in research/notes-software-factory-guide.md".

### L:R8>E20 — consider
Rule: "Cite the source or drop the claim." "Planning fallacy" has no source or local
text. Name Kahneman and Tversky (1979) and mark it not opened, or drop it.

### L:E22>U1 — consider
Rule: "Vendor data is data." The 70 to 80% is a spoken estimate ("maybe 5 to 10% … 70
to 80% something like that", 00:24:06) in a LinearB-hosted interview. Proposed:
"Kraken (A6MTGtC90rE 00:24:06, LinearB interview): from their own data, the speaker
estimates time zones, reviewer availability and team silos at about 70 to 80% of the
slowdown and size at 5 to 10%."

### L:C12>E20 — consider
"40% of PRs agent-started" drops "more than" and "in September 2026" from the source.

### L:C21>E11 — consider
Add the timestamps that `talks/notes/notes-late.md` verified: Tessl 00:15:36 (a check
removed so 35 tests went green), Meta 00:04:41 and 00:05:52.

### O:E1>E11 — fix
Rule: "Treat contradictions as findings." Proposed opening: "Honeycomb's blog (one
company, internal counts) reports PR throughput at about 2.5x its 2024 baseline and
incidents at 1.7x in Q1 2026 and 2.9x in Q2 2026; the 1.5x is from a podcast
(2NhZWzBMm2E). Jellyfish (vendor), about 1,000 companies, found no statistically
significant relationship between AI adoption and bug tickets or reverts (WqZq8L-v9pA
00:09:59)."

### O:E24>E22 — fix
Rule: "Check … that the URL opens the same paper." Line 19546 (Kendall, ch 18) is about
strategic assumptions on constrained resources; it does not propose recording what work
waits for. Lines 26888 (Scheinkopf, "What is the order waiting for?") and 16154 (Barnard,
reason codes and Pareto) do. Proposed: "Proposed in two handbook chapters (Scheinkopf
26888, Barnard 16154)."

### O:C23>U13, O:C24>E2, O:C20>E11, O:C20>U13, O:R3>E2 — consider
Rule: "Never invent a number." The new drop thresholds ("under a fifth", "under 5%",
"one PR in twenty", "under a tenth") have no source. As decision cut-offs they are the
owner's choice; say so, e.g. "(cut-off chosen for this tree)".

### PAGE:evidence, GitHub Octoverse 2026 — fix
"1.3 billion merged pull requests, more than triple the year before": the page says
"more than tripled to 1.3 billion over the same period", the period being "two years
ago". Proposed: "more than triple two years earlier".

### PAGE:evidence, Anthropic 2026 — fix
"about 50% against 65%": the page gives 50% against 67%. "those who delegated code
generation scored lowest": iterative AI debugging scored lowest (24%), delegation 39%.
Replace both.

### PAGE:evidence, Bacchelli and Bird 2013 — fix
"surveys of 873 programmers and 915 managers": the paper (web PDF) says "surveyed 165
managers and 873 programmers". Proposed: "165 managers".

## Outside these two skills, noticed while reading

- O:E22>U1 now contradicts itself: E22 is the availability cause, yet the added sentence
  says to drop this link "and keep the availability cause" when T1 is long on quiet days.
- O:E24>E22 states the "no qualified reviewer" outcome twice.
- Entity `ev` quotes C17 "would dangle forever" and E21 "will always find something" are
  not verbatim in the review file ("would make that separate PR dangle forever"; "it
  always finds something").

```json
[
{"skill":"evidence-grading","key":"L:U9>U12","severity":"fix","rule":"Never invent a number.","finding":"Faros 2025 'no significant company-level correlation' has no local source and was removed elsewhere as contradicted by the 2026 report.","proposed":"Faros 2025, as described in its 2026 report: “the expected productivity gains were not materializing in delivery outcomes” (research/text/sources/faros-2026-report-pdf.txt). CircleCI 2026: main-branch throughput down 7% while feature-branch throughput rose 15%.","source":"research/skill-audit/loop-report.md:302"},
{"skill":"citation-verify","key":"L:U13>U6","severity":"question","rule":"No match means it is a paraphrase: remove the quote marks, or find the real sentence.","finding":"'someone starts yelling and pressuring people' not in the review file.","proposed":"Reviewer report, 3 December 2026: someone escalates and pressures for approval, which ends in a rubber stamp.","source":"reviews/2026-12-03-evgeny-partial.md:183"},
{"skill":"citation-verify","key":"L:E1>E14","severity":"question","rule":"No match means it is a paraphrase: remove the quote marks, or find the real sentence.","finding":"'a major reason for delays' not in the review file; it says 'a major cause of delay'.","proposed":"...: conflicts between open PRs are a major cause of delay.","source":"reviews/2026-12-03-evgeny-partial.md:134"},
{"skill":"citation-verify","key":"L:C14>U4","severity":"question","rule":"No match means it is a paraphrase: remove the quote marks, or find the real sentence.","finding":"'many pings' not in the review file.","proposed":"Confirm from the raw interview or drop the quote marks.","source":"reviews/2026-12-03-evgeny-partial.md:195"},
{"skill":"evidence-grading","key":"L:C2>E16","severity":"fix","rule":"Quote the sentence, not the gist.","finding":"Delegation was not the weakest pattern; iterative AI debugging scored 24%, delegation 39%.","proposed":"Octoverse 2026: more than 40% of PRs in September 2026 started as an agent first draft. Anthropic 2026 (52 developers, chat assistant, unfamiliar library): participants who handed code writing or debugging to the assistant averaged 24% to 39% on the comprehension quiz, against 65% to 86% for those who asked for explanations. Read on the web; no local copy.","source":"https://www.anthropic.com/research/AI-assistance-coding-skills"},
{"skill":"evidence-grading","key":"L:C2>E17","severity":"consider","rule":"Give the denominator.","finding":"17% is percentage points (50% vs 67%), 25% relative.","proposed":"Anthropic 2026 trial (52 developers): the AI group averaged 50% on the quiz against 67% (p = 0.01), with the largest gap on debugging questions.","source":"https://www.anthropic.com/research/AI-assistance-coding-skills"},
{"skill":"evidence-grading","key":"L:C2>E16","severity":"consider","rule":"Check transfer.","finding":"ad applies a chat-assistant study on a new library to completion on known code.","proposed":"Add: an extrapolation; the study did not test completion.","source":""},
{"skill":"citation-verify","key":"L:E24>E22","severity":"fix","rule":"Find the number in the source with its unit, sample and comparison.","finding":"Source says six months or longer and 15 engineer-hours if not pushed.","proposed":"...a job of 10 engineer-hours takes a month if pushed, and six months or longer and 15 engineer-hours if not.","source":"research/text/cox-schleier-2010-toc-handbook.txt:34812"},
{"skill":"citation-verify","key":"L:C24>E8","severity":"fix","rule":"Check ... that the URL opens the same paper.","finding":"The 'should this PR exist' passage is in the 00:26:57 segment, not 00:27:44.","proposed":"CodeRabbit (4Cjb7691GJ8 00:26:57)","source":"research/text/talks/other/4Cjb7691GJ8.clean.txt"},
{"skill":"evidence-grading","key":"L:C23>U9","severity":"consider","rule":"Give the denominator.","finding":"Arrival rates missing.","proposed":"Uber (hX140a5klW0 00:06:27): p95 land time rose from 30 minutes at 90 land requests an hour to 3 to 4 hours at 130, keeping trunk green.","source":"research/text/talks/aie/hX140a5klW0.clean.txt"},
{"skill":"evidence-grading","key":"L:E1>E2,L:E3>U1,L:U5>U2,L:U2>E7,L:C3>E11,L:U1>E13,L:E1>U3,L:E13>E18,L:C7>E2,L:E7>U13,L:E7>E2,L:E13>E2","severity":"consider","rule":"Treat contradictions as findings.","finding":"Faros 2025 figures cited alone; Faros 2026 reports review time +441.5%, PR size +51.3%, merged PRs per developer +16.2%, bugs +54%, PR contexts +67.4%. 98% is per developer.","proposed":"Add the 2026 figure after each 2025 one, e.g. 'Faros 2025: PR size +154%; Faros 2026, 22,000 developers: +51.3%'; write '98% more merged PRs per developer'.","source":"research/text/sources/dora-2025-faros-takeaways.txt"},
{"skill":"evidence-grading","key":"L:C7>E2","severity":"consider","rule":"Distinguish association from cause.","finding":"'on the same people' is not in Faros cohort data.","proposed":"Drop 'on the same people'.","source":""},
{"skill":"evidence-grading","key":"L:U5>U2,L:U2>E7,L:U2>E9","severity":"consider","rule":"Treat contradictions as findings.","finding":"SmartBear web page (200-400, 500 LOC/h, no sample) and book (300-400, 450 LOC/h, 2,500 reviews) disagree; '10 files' has no source.","proposed":"SmartBear (code review vendor) case study at Cisco, 2,500 reviews of 3.2 million lines by 50 developers: reviewers find fewer defects past 300-400 lines or above about 450 lines per hour (book); SmartBear's web page states 200-400 lines in 60-90 minutes and under 500 lines per hour.","source":"research/text/sources/sprintanddrift.txt"},
{"skill":"evidence-grading","key":"L:E7>E2","severity":"consider","rule":"Vendor data is data. Label it.","finding":"5.3x is LinearB's own ratio; 17.6/3.4 = 5.2; pickup at p75; local copy is a LinearB blog.","proposed":"LinearB 2026 (vendor): agentic PRs wait 17.6 hours for pickup at p75 against 3.4 for unassisted ones (LinearB states 5.3x).","source":"research/text/sources/linearb-review-bottleneck.txt"},
{"skill":"evidence-grading","key":"L:*Reviewer report (21 links), O:*Reviewer (7 texts)","severity":"consider","rule":"Vendor data is data. Label it, and name the vendor's interest.","finding":"The reviewer is the tree owner; L:R9>R2 labels the same person 'Owner'.","proposed":"Owner's review, 3 December 2026 (Technical Director consulting on DevOps for 80+ customers; one practitioner's experience)","source":"reviews/2026-12-03-evgeny-partial.md:8"},
{"skill":"citation-verify","key":"L:U1>U14","severity":"consider","rule":"Check the organisation, the authors, the year.","finding":"Review 1 file has no blame statement; the words are only in the guide notes.","proposed":"Review 1 (3 December 2026), raw words quoted in research/notes-software-factory-guide.md","source":"research/notes-software-factory-guide.md:72"},
{"skill":"evidence-grading","key":"L:R8>E20","severity":"consider","rule":"Open the source. If you cannot, say so.","finding":"Planning fallacy has no source.","proposed":"Name Kahneman and Tversky (1979), not opened, or drop it.","source":""},
{"skill":"evidence-grading","key":"L:E22>U1","severity":"consider","rule":"Vendor data is data.","finding":"70 to 80% is a spoken estimate in a LinearB-hosted interview.","proposed":"Kraken (A6MTGtC90rE 00:24:06, LinearB interview): from their own data, the speaker estimates time zones, reviewer availability and team silos at about 70 to 80% of the slowdown and size at 5 to 10%.","source":"research/text/talks/devinterrupted/A6MTGtC90rE.clean.txt"},
{"skill":"citation-verify","key":"L:C12>E20","severity":"consider","rule":"Find the number in the source with its unit, sample and comparison.","finding":"Drops 'more than' and the month.","proposed":"Octoverse 2026: more than 40% of PRs in September 2026 agent-started.","source":"research/html/octoverse-2026.html"},
{"skill":"citation-verify","key":"L:C21>E11","severity":"consider","rule":"Attribution.","finding":"Tessl and Meta cited without timestamps that notes-late.md verified.","proposed":"Tessl (v-0JZTX7Kzg 00:15:36), Meta (DFDyRt4cU1Q 00:04:41, 00:05:52)","source":"research/talks/notes/notes-late.md:182"},
{"skill":"evidence-grading","key":"O:E1>E11","severity":"fix","rule":"Treat contradictions as findings.","finding":"Honeycomb 2x/1.5x is the podcast figure; the blog reports 2.5x PRs and 1.7x then 2.9x incidents.","proposed":"Honeycomb's blog (one company, internal counts) reports PR throughput at about 2.5x its 2024 baseline and incidents at 1.7x in Q1 2026 and 2.9x in Q2 2026; the 1.5x is from a podcast (2NhZWzBMm2E). Jellyfish (vendor), about 1,000 companies, found no statistically significant relationship between AI adoption and bug tickets or reverts (WqZq8L-v9pA 00:09:59).","source":"research/notes-primary-sources-2026.md:52"},
{"skill":"citation-verify","key":"O:E24>E22","severity":"fix","rule":"Check ... that the URL opens the same paper.","finding":"Kendall line 19546 does not propose recording what work waits for.","proposed":"Proposed in two handbook chapters (Scheinkopf 26888, Barnard 16154).","source":"research/text/cox-schleier-2010-toc-handbook.txt:19546"},
{"skill":"evidence-grading","key":"O:C23>U13,O:C24>E2,O:C20>E11,O:C20>U13,O:R3>E2","severity":"consider","rule":"Never invent a number.","finding":"Drop thresholds have no source.","proposed":"Add '(cut-off chosen for this tree)' after each threshold.","source":""},
{"skill":"citation-verify","key":"PAGE:evidence Octoverse","severity":"fix","rule":"Find the number in the source with its unit, sample and comparison.","finding":"Tripled against two years earlier, not the year before.","proposed":"more than triple two years earlier","source":"research/html/octoverse-2026.html"},
{"skill":"citation-verify","key":"PAGE:evidence Anthropic","severity":"fix","rule":"Find the number in the source with its unit, sample and comparison.","finding":"Control scored 67%, not 65%; lowest pattern was iterative AI debugging.","proposed":"about 50% against 67%; participants who used the assistant to debug iteratively scored lowest (24%), delegation 39%","source":"https://www.anthropic.com/research/AI-assistance-coding-skills"},
{"skill":"citation-verify","key":"PAGE:evidence Bacchelli","severity":"fix","rule":"Find the number in the source with its unit, sample and comparison.","finding":"Paper surveyed 165 managers, not 915.","proposed":"surveys of 873 programmers and 165 managers","source":"ICSE 2013 PDF, Microsoft Research (web)"}
]
```
