# Evidence grading and citation check, round 2: entity evidence, the Evidence table, the new cloud

Skills: `evidence-grading`, `citation-verify`. Tree as dumped on 7 December 2026 from the
working copy (68 entities, 34 Evidence rows), compared with a dump of commit 179c3.

Checked in round 2: the 22 round-1 findings; the `ev` of the 3 new or reworded entities
(C8, C25, C26) and of the 6 whose evidence changed in 2f533 (C2, C5, E1, E16, E17, E18;
E21, R10 and U11 under the round-1 status); the `ev` of the 6 entities the change touches
(C9, C11, C15, E22, U1, U4); the `en` of the 3 new links (C8 > C15, C25 > E22, C26 > U1)
and of the changed C9 > U4; the 5 changed Evidence rows (1, 7, 11, 20, 30); and the
sourced statements in the new cloud tab (5 arrow cards and the assumption note). Two
sources were fetched on 7 December 2026 and not saved in `research/`: the Anthropic
skills study page and GitHub's "Managing scheduled reminders for your team" page.
`verify-quotes.py` now reports 126 quotations with 2 FAIL, both in the new cloud text;
`verify-numbers.py` finds every figure somewhere in `research/`.

Round-1 findings: 10 fixed, 12 still open, 0 obsolete. New findings: 3 fix, 5 consider,
1 question. The three most important new ones:

1. C8 says, citing the reviewer report, that "GitHub has no reminder and no escalation".
   GitHub has team scheduled reminders: a Slack message listing "all open pull requests
   that you or your team have been asked to review", with a minimum-age filter (GitHub
   docs, checked 7 December 2026). Escalation is still absent.
2. C8 cites Nudge's 60% as if it were a cut in all review waits. The paper's 60% is for
   overdue pull requests only (8,500 of them, 197 to 77 hours on average), against overdue
   pull requests that got no nudge, and the nudge went to whoever blocked the PR, author
   or reviewer.
3. The cloud tab puts quote marks on two phrases with no source ("who is doing the
   reviews?", "review as soon as a request arrives"), and its need-1 card claims "fewer
   defects" with no source while Evidence row 23 (Mark 2008) found no difference in
   errors under interruption.

## Round-1 status

Fixed: N:C2, EV row 1 (Octoverse), N:E16, N:C5, EV row 30 (Bacchelli and Bird), N:R10,
N:U11, N:E1, EV row 7 (CircleCI), EV row 20 (Accelerate). E16 and row 11 now give 67%;
row 30 gives 165 managers and "798 respondents (91%)".

Still open (round-1 proposed text stands):

- EV row 11 (Anthropic): `f` fixed; `t` still says "52 developers" and nothing says the
  delegation pattern was 4 people.
- N:E21: the quote is fixed; "only one talk is transcribed so far" is still there
  (159 transcripts exist).
- N:C13: still "the talk -aVBe6SlPTw says 800k" (the company total, not coverage) and
  "the 83 talks reviewed".
- EV rows 3, 13, 14, 16, 24, 27, and entities C3, E17, E18, R1, R8, U2: still no note that
  the source is not in `research/`. Row 11 now has the note.
- N:R6: SOC 2 CC8.1 unsourced; "most SaaS vendors selling to enterprises carry a SOC 2
  report" unsupported; CodeRabbit timestamp 00:30:51 missing.
- N:C6 and EV row 15: "Since 1 September 2026 ... opt-in preview" still has no source; the
  docs page checked on 7 December 2026 calls approvals configurable, not a preview.
- EV row 31: still "(2023)" against a 2022 local text.
- N:R7: still "it has no risk dimension".
- N:E14: Tessl timestamp still 00:10:06 (should be 00:10:53); still no maturity level.
- N:C23: still no maturity level.
- N:R2: still "proposed that no review sit unattended for more than two to three days";
  Farley still without timestamp.
- EV row 10: still "28.3% of agent PRs merge with no iteration".

## New findings

### N:C8, fix (GitHub reminders)

Rule (citation-verify 5): "Claims about products. Check the vendor's current docs for what
a feature can do, and when it shipped. Write the date you checked." The `ev` says:
"Reviewer report (3 December 2026): GitHub has no reminder and no escalation". GitHub's
page "Managing scheduled reminders for your team" (checked 7 December 2026) says
reminders "send a message to your team in Slack" listing "all open pull requests that you
or your team have been asked to review", can skip pull requests younger than a set number
of hours, cover up to five repositories per reminder and show up to 20 of the oldest pull
requests per repository. An organisation owner must authorise the Slack workspace first.
The page does not say the reminder shows how long each request has waited. The
reviewer's recorded words (`reviews/2026-12-03-evgeny-partial.md:200`) are "In GitHub there
is no good indication how long something has been waiting for. There is also no
escalation path." The "no reminder" part is the write-up's (line 57), not the reviewer's.
The pitch audit raised the same point for the pitch from memory (`pitch.md` finding 8);
this confirms it from the docs.

The entity text survives: reminders arrive in Slack, outside "those views", and do not
escalate. Proposed `ev` sentence: "Reviewer report (3 December 2026): GitHub gives "no
good indication how long something has been waiting for" and has "no escalation path";
Dependabot and Renovate PRs add to the noise. GitHub does offer opt-in team scheduled
reminders that post a team's open review requests to Slack, filtered by minimum age, up
to five repositories per reminder (GitHub docs, checked 7 December 2026); they sit outside
the code host's views and do not escalate."

### N:C8, fix (Nudge figure)

Rule (citation-verify 3): "Find the number in the source with its unit, sample and
comparison." `research/text/maddila-2022-nudge.txt` (abstract): "In a randomized trial on
147 repositories in use at Microsoft, Nudge was able to reduce pull request resolution
time by 60% for 8,500 pull requests, when compared to overdue pull requests for which
Nudge did not send a notification"; elsewhere "from 197 hours on average to 77 hours";
and Nudge sends to "the appropriate actor (author or reviewer(s))". The `ev` drops
"overdue" and the comparison, and ends "so the normal request flow was leaving that time
on the table", an inference the paper does not make (rule 9: "put your interpretation in
a separate sentence"). Proposed: "Maddila et al. (Nudge, Microsoft) built a separate
system that notifies whoever is holding an overdue pull request, author or reviewer. In a
randomized trial on 147 repositories it cut resolution time of 8,500 overdue pull requests
by 60% (197 to 77 hours on average) against overdue pull requests that got no
notification. The tool's own request flow gave no such prompt."

### N:C8, question (GitLab)

Rule (citation-verify 5). The text says GitLab's views also show no wait time and no
escalation. Nothing in `research/` covers GitLab's merge request views, to-do list or
reviewer reminders. Has the owner checked GitLab? If not, either check its current docs
and add the date, or say "GitHub" only.

### PAGE:cloud, fix (quote marks without source)

Rule (citation-verify 2): "No match means it is a paraphrase: remove the quote marks, or
find the real sentence." `verify-quotes.py` FAILs two spans in the cloud tab
(`index.html:3961`, `:3965`): "who is doing the reviews?" and "review as soon as a request
arrives". The first is the owner's open question (`research/frt-candidates.md:23`, "Who is
doing the reviews (owner, 7 December 2026)"). The second is a hypothetical want, not a
quote. Proposed: "the owner's open question, who is doing the reviews (research/frt-candidates.md)",
and "Want 2 is narrower than reviewing as soon as a request arrives", both without quote
marks.

### PAGE:cloud, consider (need-1 card: "fewer defects")

Rule (evidence-grading 7): "Treat contradictions as findings." The card "Ship value →
one task at a time" says "A task finished with full attention is finished sooner and with
fewer defects than one split with other work." The handbook quote that follows supports
"sooner" (as practitioner claim, which the card says). Nothing cited supports "fewer
defects", and Evidence row 23 (Mark, Gudith and Klocke 2008) found interrupted
participants finished faster "with no difference in errors". Leroy (row 24) supports a
drop in performance on the next task, from student lab tasks. Proposed: "A task finished
with full attention is finished sooner than one split with other work; switching leaves
attention on the previous task (Leroy 2009, lab tasks), though in Mark et al. (2008)
interrupted email tasks had no more errors." Or drop "and with fewer defects".

### PAGE:cloud, consider (handbook attribution)

Rule (citation-verify 4): "Attribution. Check the organisation, the authors." The quote
"Start and finish a task; the preparation for completing a task in many cases exceeds the
time to complete the task" is verbatim at `research/text/cox-schleier-2010-toc-handbook.txt:38298`.
It is in chapter 38, "Theory of Constraints for Personal Productivity" by Cox and
Schleier, a list of personal-effectiveness rules. "The handbook's rule" suggests a
general TOC rule. Proposed: "Cox and Schleier's personal-productivity rule (TOC Handbook
2010, ch 38, line 38298)". The Scheinkopf check at line 26962 is verbatim and in
Scheinkopf's chapter 25. The Parnin and Rugaber figures are verbatim in the abstract
(`research/text/parnin-2011-resumption.txt`: "10,000 recorded sessions of 86 programmers",
"only 10% of the sessions have programming activity resume in less than 1 min after an
interruption").

### N:C26, consider

Rule (evidence-grading 7): "Report both, explain how both can be true, and say what would
settle it." C26 says a direct message to one person waits "much longer than when the
whole team owns the request". Markey (row 25, C11), the one measurement nearby, points
the other way: requests naming one person were answered faster (36.38 s against 51.53 s).
The `ev` notes Markey measured a visible request, but does not say how both hold or what
settles it, and "much longer" has no measurement (rule 2). Proposed addition: "Both can
hold: Markey's named helpers were idle chat users; a team leader messaged privately is
often busy for hours. The C26 > U1 measurement settles it. The owner has not measured the
difference."

### PAGE:cloud, consider ("many teams")

Rule (evidence-grading 2): "Never invent a number. No 'around', no 'studies show'." The
cloud intro says want 2 "is the rule many teams expect without stating it". C25's only
source is the owner: "this is the expectation on the teams the owner works with".
Proposed: "the rule the owner sees on the teams they work with, unwritten (C25)".

### N:E16, N:E17, N:E18, consider

Rule (evidence-grading 4): "Distinguish association from cause." The Anthropic page
(checked 7 December 2026) gives the pattern scores from a qualitative split with n = 4
per low-scoring pattern (delegation 39%, progressive reliance 35%, iterative debugging
24%) and says the analysis shows associations, not causes. E16 ("debugged iteratively ...
scored lowest (24%)"), E17 ("handed code writing or debugging ... understood ... least
(24% to 39%)") and E18 give these as results. The figures are correct. Proposed: add
"(4 participants per pattern; the authors call it an association)" after the 24% to 39%
figures in E16, E17 and E18.

Passing without findings: C25, C9, C11, C15, E22, U1, U4 evidence; the `en` of C9 > U4,
C25 > E22 and C26 > U1 (owner statements, labelled as such); C8 > C15 (its reviewer-report
sentence carries the same wording issue as C8 and is covered by that fix); Evidence rows
1, 7, 20 and 30 as changed.

```json
[
{"skill":"citation-verify","key":"N:C8","severity":"fix","rule":"Claims about products. Check the vendor's current docs for what a feature can do, and when it shipped. Write the date you checked.","finding":"ev says 'GitHub has no reminder and no escalation'. GitHub has opt-in team scheduled reminders to Slack listing open review requests, with a minimum-age filter, up to 5 repositories per reminder and 20 oldest PRs per repository. The reviewer's recorded words say no wait indication and no escalation path; 'no reminder' is the write-up's.","proposed":"Reviewer report (3 December 2026): GitHub gives \"no good indication how long something has been waiting for\" and has \"no escalation path\"; Dependabot and Renovate PRs add to the noise. GitHub does offer opt-in team scheduled reminders that post a team's open review requests to Slack, filtered by minimum age, up to five repositories per reminder (GitHub docs, checked 7 December 2026); they sit outside the code host's views and do not escalate.","source":"docs.github.com/en/organizations/organizing-members-into-teams/managing-scheduled-reminders-for-your-team (7 Dec 2026); reviews/2026-12-03-evgeny-partial.md:57,200"},
{"skill":"citation-verify","key":"N:C8","severity":"fix","rule":"Numbers. Find the number in the source with its unit, sample and comparison.","finding":"Nudge's 60% is for 8,500 overdue PRs against overdue PRs not notified (197 to 77 hours), and notifications went to author or reviewer; 'leaving that time on the table' is an inference not in the paper.","proposed":"Maddila et al. (Nudge, Microsoft) built a separate system that notifies whoever is holding an overdue pull request, author or reviewer. In a randomized trial on 147 repositories it cut resolution time of 8,500 overdue pull requests by 60% (197 to 77 hours on average) against overdue pull requests that got no notification. The tool's own request flow gave no such prompt.","source":"research/text/maddila-2022-nudge.txt (abstract; contributions list)"},
{"skill":"citation-verify","key":"N:C8","severity":"question","rule":"Claims about products. Check the vendor's current docs.","finding":"Nothing in research/ covers GitLab's views, to-do list or reminders, yet the text includes GitLab.","proposed":"Owner to check GitLab's current docs and add the date, or limit the claim to GitHub.","source":""},
{"skill":"citation-verify","key":"PAGE:cloud","severity":"fix","rule":"No match means it is a paraphrase: remove the quote marks, or find the real sentence.","finding":"verify-quotes.py FAILs \"who is doing the reviews?\" and \"review as soon as a request arrives\": the first is the owner's open question, the second a hypothetical want.","proposed":"the owner's open question, who is doing the reviews (research/frt-candidates.md); Want 2 is narrower than reviewing as soon as a request arrives (no quote marks)","source":"index.html:3961,3965; research/frt-candidates.md:23"},
{"skill":"evidence-grading","key":"PAGE:cloud","severity":"consider","rule":"Treat contradictions as findings.","finding":"Need-1 card claims 'fewer defects' with no source; Evidence row 23 (Mark 2008) found interrupted tasks finished faster with no difference in errors.","proposed":"A task finished with full attention is finished sooner than one split with other work; switching leaves attention on the previous task (Leroy 2009, lab tasks), though in Mark et al. (2008) interrupted email tasks had no more errors. Or drop 'and with fewer defects'.","source":"index.html cloud card 'Ship value → one task at a time'; EVIDENCE row 23"},
{"skill":"citation-verify","key":"PAGE:cloud","severity":"consider","rule":"Attribution. Check the organisation, the authors, the year.","finding":"'The handbook's rule' is from ch 38, Cox and Schleier, Theory of Constraints for Personal Productivity; quote verbatim.","proposed":"Cox and Schleier's personal-productivity rule (TOC Handbook 2010, ch 38, line 38298)","source":"research/text/cox-schleier-2010-toc-handbook.txt:37645,38298"},
{"skill":"evidence-grading","key":"N:C26","severity":"consider","rule":"Treat contradictions as findings. Report both, explain how both can be true, and say what would settle it.","finding":"Markey (named requests answered faster) points against 'much longer than when the whole team owns the request', which has no measurement.","proposed":"Add: Both can hold: Markey's named helpers were idle chat users; a team leader messaged privately is often busy for hours. The C26 > U1 measurement settles it. The owner has not measured the difference.","source":"EVIDENCE row 25"},
{"skill":"evidence-grading","key":"PAGE:cloud","severity":"consider","rule":"Never invent a number. No 'around', no 'studies show'.","finding":"'the rule many teams expect without stating it' rests on the owner's teams only (C25 ev).","proposed":"the rule the owner sees on the teams they work with, unwritten (C25)","source":"index.html cloud intro"},
{"skill":"evidence-grading","key":"N:E16, N:E17, N:E18","severity":"consider","rule":"Distinguish association from cause.","finding":"Pattern scores 24%, 35%, 39% come from groups of 4 and the page calls them associations.","proposed":"Add '(4 participants per pattern; the authors call it an association)' after the pattern figures.","source":"anthropic.com/research/AI-assistance-coding-skills, checked 7 Dec 2026"},
{"key":"N:C2","status":"fixed","round1":true},
{"key":"EV:GitHub Octoverse 2026","status":"fixed","round1":true},
{"key":"N:E16","status":"fixed","round1":true},
{"key":"EV:Anthropic, How AI assistance impacts the formation of coding skills (Jan 2026)","status":"still open","round1":true},
{"key":"N:C5","status":"fixed","round1":true},
{"key":"EV:Bacchelli and Bird, Expectations, Outcomes, and Challenges of Modern Code Review (ICSE 2013)","status":"fixed","round1":true},
{"key":"N:E21","status":"still open","round1":true},
{"key":"N:R10","status":"fixed","round1":true},
{"key":"N:U11","status":"fixed","round1":true},
{"key":"N:E1","status":"fixed","round1":true},
{"key":"EV:CircleCI, 2026 State of Software Delivery","status":"fixed","round1":true},
{"key":"EV:Forsgren, Humble and Kim, Accelerate (2018)","status":"fixed","round1":true},
{"key":"N:C13","status":"still open","round1":true},
{"key":"EV:Silic and Back, Shadow IT (2014); EV:Brynjolfsson, Chandar and Chen; EV:Veracode; EV:GitHub docs, Using Copilot code review; EV:SmartBear; EV:Leroy; EV:SPACE","status":"still open","round1":true},
{"key":"N:R6","status":"still open","round1":true},
{"key":"N:C6","status":"still open","round1":true},
{"key":"EV:Maddila et al., Nudge: Accelerating Overdue Pull Requests toward Completion (2023)","status":"still open","round1":true},
{"key":"N:R7","status":"still open","round1":true},
{"key":"N:E14","status":"still open","round1":true},
{"key":"N:C23","status":"still open","round1":true},
{"key":"N:R2","status":"still open","round1":true},
{"key":"EV:Early-Stage Prediction of Review Effort in AI-Generated Pull Requests (MSR 2026)","status":"still open","round1":true}
]
```
