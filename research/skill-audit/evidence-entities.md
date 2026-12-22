# Evidence grading and citation check: entity evidence and the Evidence table

Skills: `evidence-grading`, `citation-verify`. Checked against `/tmp/crt-dump.json` as
regenerated on 7 December 2026 after the overnight commits, so items already corrected
there (U12's Faros quote, the Honeycomb "informal economy" quote, the secondary notes on
rows 9, 18, 19, 30 and 32, the CircleCI local copy) are not reported.

Checked: the `ev` field of all 66 entities and all 34 Evidence rows. About 230 quotations
and figures were searched in the local texts with a whitespace- and punctuation-folding
search (`research/text/`, `text/sources/`, `text/talks/**`, `notes-*.md`, `reviews/`).
Four sources had no local copy and carry figures the tree relies on, so I fetched them
on 7 December 2026: the Anthropic skills study page, the Bacchelli and Bird ICSE 2013
PDF (Microsoft Research copy, extracted to `/tmp/cv-dl/bb.txt`, not saved in
`research/`), and the two GitHub docs pages. Everything else not local is listed under
finding 11 as unverified.

Findings: 11 fix (15 entries in the JSON, because some cover an entity and its Evidence row), 5 consider, 2 question. The three most important:

1. Octoverse: "merged pull requests more than tripled" is against two years earlier,
   not against the previous 12 months (C2, Evidence row 1).
2. Bacchelli and Bird: "91% of 798" reverses count and share (798 respondents are the
   91%), and row 30 says 915 managers where the paper says 165 (C5, row 30). Anthropic
   trial: the hand-coding group scored 67%, not 65% (E16, row 11).
3. E21 quotes the reviewer as saying agents "will always find something"; the review
   file has no such words. The reviewer said agents "can nitpick ad infinitum".

The project's `verify-quotes.py` and `verify-numbers.py` pass all of these. The quote
script marks any quote with a reviewer-report attribution as `interview` without
looking for it in `reviews/`. It skips quotes under four words. The number script
accepts a figure found in any local file. Running `verify-quotes.py --md` rewrote
`research/quote-check.md`; the result is the same: 121 quotations, 99 verbatim, 4
column-split, 11 secondary, 6 interview, 1 warning.

## Findings by item

### N:C2 and EV row 1 (GitHub Octoverse 2026), fix

Rule: "Numbers. Find the number in the source with its unit, sample and comparison."
Source, `research/html/octoverse-2026.html:20`: "Commits ... climbed even faster to
34.3 billion, more than three times where they stood two years ago. Merged pull
requests more than tripled to 1.3 billion over the same period". "The same period" is
the two-year comparison.

- C2 now: "Merged pull requests more than tripled in 12 months, to 1.3 billion."
  Proposed: "Merged pull requests reached 1.3 billion in the 12 months to October 2026,
  more than three times the level two years earlier."
- Row 1 `f` now: "1.3 billion merged pull requests, more than triple the year before".
  Proposed: "1.3 billion merged pull requests, more than three times the level two
  years earlier".

### N:E16 and EV row 11 (Anthropic skills trial), fix

Rule: "Numbers. Find the number in the source with its unit, sample and comparison."
The page (fetched 7 December 2026, not in `research/`) says: "the AI group averaged 50%
on the quiz, compared to 67% in the hand-coding group" (Cohen's d = 0.738, p = 0.01).
It recruited "52 (mostly junior) software engineers". The delegation pattern had n = 4,
with average scores under 40%.

- E16 now: "(about 50% against 65%)". Proposed: "(50% against 67%)".
- Row 11 `f` now: "(about 50% against 65%, p = 0.010)". Proposed: "(50% against 67%,
  p = 0.01)". `t` now "52 developers". Proposed: "52 mostly junior engineers".
- Row 11 `l`: add "The page is not in research/; figures checked against the live page
  on 7 December 2026. The 'delegated code generation' group was 4 people."

### N:C5, N:C8, N:U13 and EV row 30 (Bacchelli and Bird 2013), fix

Rule: "Give the denominator." Paper, extracted text lines 761 and 774: "most of the
respondents (798, 91%) answered positively"; "the answer to the second question is
positive in 716 (82%) cases". Line 56: "surveyed 165 managers and 873 programmers". So
798 is the number who agreed, not the sample.

- C5 now: "91% of 798 Microsoft developers said files they are not familiar with take
  longer to review, and 82% said ...". Proposed: "798 of the surveyed Microsoft
  programmers (91%) said files they are not familiar with take longer to review, and 716
  (82%) said ...".
- Row 30 `t` now: "surveys of 873 programmers and 915 managers". Proposed: "surveys of
  873 programmers and 165 managers".
- Row 30 `f` now: "91% of 798 respondents said ...; 82% said ...". Proposed: "798
  respondents (91%) said ...; 716 (82%) said ...".

The other Bacchelli and Bird claims are verbatim in the paper: both quotations in E8,
"higher communication bandwidth" and "20% to 40%" (C8, line 794), the 44% and 14% that
Aviator cites (E17: 383 programmers, 44%, rank finding defects first; 78 comments, 14%,
are defects), and understanding as the second most frequent comment category (U13, line
710). Row 30 `l` can now say "checked against the paper PDF on 7 December 2026; the PDF
is not in research/".

### N:E21, fix

Rule: "Quotes. ... No match means it is a paraphrase: remove the quote marks, or find
the real sentence." The `ev` field quotes the reviewer: agents "will always find
something". Neither review file contains it. `reviews/2026-12-03-evgeny-partial.md:197`
has the reviewer's words: "the reviewer might be using LLMs as well which if
misconfigured can nitpick ad infinitum". Line 41 has the paraphrase "it always finds
something".

Proposed: "Reviewer report, 3 December 2026 (...): a misconfigured agent reviewer "can
nitpick ad infinitum"; engineers who noticed this leave nitpick-only findings out."

The same field says "only one talk is transcribed so far". That is out of date:
`research/text/talks/` now holds 159 transcripts. Proposed: delete the sentence.

### N:R10, fix

Rule: "Quotes. `grep -F` a 5–8 word span." The quote "as soon as funded" is not in
the book. `research/text/cox-schleier-2010-toc-handbook.txt:3966` reads: "new projects
are entered into a system as soon as they are funded". Proposed: work is released "as
soon as they are funded". The same paraphrase is in `notes-toc-handbook/README.md`
("releasing work as soon as it is funded"), without quote marks, which is fine there.
The rest of R10 is verbatim: the "earlier we start, the earlier we finish" belief and
"only when we are not bad multitasking" are both at line 15803.

### N:U11, fix

Rule: "Quote the sentence, not the gist." The quote is verbatim
(`text/sources/dora-2025-full-report.txt:2287–2288`, split across columns), but the
sentence that holds it does not parse: "AI adoption “it continues its detrimental
relationship with software delivery stability”". Proposed: "DORA 2025 (about 5,000
respondents) concludes that AI “continues its detrimental relationship with software
delivery stability”."

### N:E1 and EV row 7 (CircleCI 2026), fix

Rule: "Numbers. Find the number in the source." The local copy
`text/sources/circleci-2026-sod.txt` has 59% (line 32), 15% and 7% (lines 274–279),
70.8% and "lowest level in over 5 years" (line 416), and "more than 28 million CI
workflows across thousands of teams" (lines 29–30). It does not have 22,000
organisations.

- E1 now: "across 22,000 organisations". Proposed: "across more than 28 million CI
  workflows from thousands of teams".
- Row 7 `t` now: "28 million workflow runs, 22,000 organisations". Proposed: "28
  million workflow runs, thousands of teams", or keep 22,000 and name the page it comes
  from.

### EV row 20 (Accelerate), fix

Rule: "Give the denominator." Row `t`: "Survey research, 2,000+ respondents".
`research/text/forsgren-accelerate.txt:334`: "over 23,000 survey responses from around
the world ... over 2,000 unique organizations". Proposed: "Survey research, 23,000+
responses from 2,000+ organisations". The quote "It is, in fact, worse than having no
change approval process at all" is verbatim (line 1000).

### N:C13, fix

Rule: "Attribution. Check the organisation, the authors, the year." The field says
Microsoft's reviewer covers more than 600K pull requests per month and "the talk
-aVBe6SlPTw says 800k". In the talk, 800k is the company's total: "more than 800k PRs
created and reviewed on a monthly basis" (00:01:02). Coverage is "more than 90% of the
pull requests" (00:03:20). Proposed: "(Engineering@Microsoft blog, Sneha Tuli, July
2025; in a later talk, -aVBe6SlPTw, she gives the company total as more than 800k PRs
a month, over 90% of them reviewed by the tool)".

The field also says "No speaker in the 83 talks reviewed says ...". The research folder
now has 159 transcripts. Proposed: name the set that was searched, or re-run the search
over all 159 and update the number.

### Evidence rows without a local copy and without a note saying so, fix

Rule (evidence-grading 1): "Open the source. If you cannot, say so, and say whether you
are quoting it from a secondary source." Rows 9, 18, 19, 30 and 32 now say this. These
rows still do not:

| Row | What is not local | Proposed addition to `l` |
|---|---|---|
| 3 Silic and Back | The paper. The quote "greynet, content apps, and utility tools" is only in `research/branch-9-software-proliferation.md` | "The paper is not in research/; the quotation comes from branch-9 notes and was not re-checked." |
| 11 Anthropic | The page (checked live, see above) | see above |
| 13 Brynjolfsson et al. | The paper. "Nearly 20%" and "16%" appear in no local text | "The paper is not in research/; figures not re-checked against it." |
| 14 Veracode | The report. 45%, 72%, 100+ models and 80 tasks appear only in `talks/notes/notes-leaddev.md` | "The report is not in research/; figures are from the vendor summary." |
| 15 GitHub Copilot docs | The page (checked live, see finding 13) | "Checked live on 7 December 2026; not in research/." |
| 16 SmartBear | 2,500 reviews at Cisco is in `text/sources/sprintanddrift.txt:33` (a Substack citing the vendor). "200-400 lines", "60 to 90 minutes" and "70-90%" appear in no local text | "Read through a secondary source (sprintanddrift); the 200–400, 60–90 minute and 70–90% figures are from the vendor page and were not re-checked." |
| 24 Leroy | The paper; no URL either | "The paper is not in research/; the finding is from the abstract as commonly cited." Better: add the DOI and say whether the abstract was read. |
| 27 SPACE | The paper; no URL | "Not in research/." and the ACM Queue URL |

The same applies to entity fields that use these figures: C3 (Veracode), E17
(Canaries), E18 (Leroy), R1 (SPACE), R8 (Silic and Back), U2 (SmartBear).

### N:R6, fix

Rule (evidence-grading 2): "Never invent a number. No 'around', no 'studies show'."
"SOC 2 Trust Services Criteria CC8.1 asks that changes to software are authorized,
tested and approved before implementation; most SaaS vendors selling to enterprises
carry a SOC 2 report." Neither part has a source in `research/` or an Evidence row. The
second half is a frequency claim with nothing behind it. Proposed: add an Evidence row
for the AICPA Trust Services Criteria (2017, revised points of focus 2022) quoting CC8.1,
or mark it "from the criteria text, not in research/". Replace "most SaaS vendors
selling to enterprises carry a SOC 2 report" with "SOC 2 reports are a common
requirement in enterprise purchasing (not measured here)", or delete it. The PCI DSS
quote is verbatim (column-split, `pci-dss-4.0.1.txt:5280`). The CodeRabbit counter-case
is in the transcript at 00:27:44 ("the definition of change at CodeRabbit is now a
release"), with the "review exempt" list at 00:30:51, not 00:27:44. Proposed: cite
"00:27:44, 00:30:51".

### N:C6 and EV row 15 (GitHub Copilot review docs), question

Rule: "Claims about products. Check the vendor's current docs ... Write the date you
checked." Checked 7 December 2026. The page confirms "by default, Copilot's reviews do
not count toward required approvals" and that Copilot leaves a "Comment" review by
default. On approvals it says: "Approvals are off by default and can be configured at
the enterprise, organization, and repository levels." It does not call the feature a
preview and gives no date. "Since 1 September 2026 ... opt-in preview" and "optionally
limited to file paths" need a changelog source, or they should become "Copilot approvals
can be turned on per enterprise, organisation or repository (GitHub docs, checked 7
December 2026)". "Azure DevOps Copilot review still only comments" has no source in
`research/`. Where did it come from?

### EV row 31 (Nudge), question

The row says 2023. The local text is arXiv 2011.12468v5, dated 17 June 2022, with a
TOSEM header; `research/README.md` and the file name say 2022. Which year is meant: the
TOSEM issue or the preprint? The numbers are verbatim: 147 repositories, 8,500 pull
requests, 60%, and developers "perceive the notifications sent as useful".

### N:R7, consider

Rule (evidence-grading 9): "put your interpretation in a separate sentence." The quote
checks against the live page (7 December 2026). "It has no risk dimension" is the
tree's reading. The same page lets code owners be required, so the approval required
depends on the paths a change touches. That is a coarse risk proxy. Proposed: "The
setting counts approvals per branch; the only other dimension is the file paths, through
required code-owner review."

### N:E14, consider

Rules: "Attribution." and the brief's maturity tag. The Tessl quote is in the block at
00:10:53, not 00:10:06 (`text/talks/tessl/APYUJoQkVUo.clean.txt:33`). E14 has no
maturity level. All three cases are heavy-AI companies: Uber ("typical large company
with heavy AI use" in `talks/README.md`), Tessl (a vendor whose own tooling merges with
no human review, level 4), and Duolingo (auto-closing agent PRs, level 2 to 3). Proposed:
fix the timestamp. Either tag E14 at level 2, or add one pre-AI source for long-lived
branches. Lujan (GOTO 2019, ly86Wq_E18o 00:29:57) suggests a team policy that a review
not stay "unattended for more than two or three days".

### N:C23, consider

Maturity. C23 has no level. Its sources are Uber (heavy AI), CodeRabbit (vendor, level
3 to 4), Honeycomb and Ironclad. Only Chainguard's panelist describes a small team. The
quotes are verbatim, including CodeRabbit's "three minutes ideally" and "roughly four
minutes". Proposed: tag C23 at level 2, or say in the field that the hour-long CI case
is Ironclad's and the capacity limit is Uber's at 90 to 130 merge requests an hour.

### N:R2, consider

"A GOTO 2019 talk (ly86Wq_E18o) proposed that no review sit unattended for more than
two to three days". The transcript says "two or three days ... or whatever" (00:29:57),
as an example of a team policy. Proposed: "suggested a team policy such as no review
unattended for more than two or three days". "Farley (2022) called open-ended review
waits a reason continuous integration fails" is supported by his "if you can't process
my pull request at least once per day then by definition continuous integration is
impossible" (UQrlEXU6RM8 00:10:34). Cite that timestamp.

### EV row 10 (Minh et al.), consider

"28.3% of agent PRs merge with no iteration." The paper: "the first regime,
representing 28.3% of all PRs, consists of instant merges (verified via raw timestamps,
<1 minute from creation to merge)". C12 already words it correctly. Proposed: "28.3%
merge within one minute of creation". The AUC is 0.9571 (CI 0.955 to 0.962), which
rounds to the row's 0.96.

## Grades per Evidence row

Grades follow the skill: two independent peer-reviewed studies agreeing = strong; one
peer-reviewed study = moderate; survey or vendor telemetry = directional; read through
another source = secondary; no sample or method = not evidence. "Local" means a text
copy is in `research/`. Maturity uses the tree's levels 0 to 4 where the source
describes companies.

| # | Source | Type | Local | Grade | Maturity of population |
|---|---|---|---|---|---|
| 1 | Octoverse 2026 | Vendor census | yes | directional; 1.3 billion comparison wrong | all GitHub, mostly 0 to 2 |
| 2 | Katz and Allen 1982 | Field study, abstract only | no | secondary (declared) | n/a |
| 3 | Silic and Back 2014 | Survey | no | secondary (undeclared) | n/a |
| 4 | GitClear | Vendor telemetry | no | secondary (declared) | customers, 1 to 2 |
| 5 | DORA 2025 | Survey, ~5,000 | yes | directional | mixed, mostly 1 |
| 6 | Faros 2025 | Vendor telemetry | partly (via 2026 report and takeaways) | directional | customers, 1 to 2 |
| 7 | CircleCI 2026 | Vendor telemetry | yes | directional; 22,000 not in source | customers |
| 8 | LinearB 2026 | Vendor telemetry, gated report | landing pages only | directional | customers, 1 to 2 |
| 9 | Stack Overflow 2025 | Survey | no | secondary (declared) | developers, 1 |
| 10 | Minh et al. MSR 2026 | Peer-reviewed mining | yes | moderate | open source, agent PRs |
| 11 | Anthropic 2026 | RCT, 52 | no (checked live) | moderate for learning; 65% wrong | n/a |
| 12 | METR 2025 | RCT, 16 | yes | moderate, small n | open-source experts, 1 |
| 13 | Canaries 2025 | Payroll data | no | secondary (undeclared) | labour market |
| 14 | Veracode 2025 | Vendor test | no | secondary (undeclared) | n/a |
| 15 | GitHub Copilot docs | Vendor docs | no (checked live) | product fact; preview date unverified | n/a |
| 16 | SmartBear/Cisco | Vendor study, 2006 | via Substack | secondary (partly undeclared) | pre-AI |
| 17 | PCI DSS 4.0.1 | Standard | yes | primary text | n/a |
| 18 | ISO 27001 | Standard | no | secondary (declared) | n/a |
| 19 | SWE at Google | Book | no | secondary (declared) | frontier, one company |
| 20 | Accelerate | Survey research | yes | directional; sample misstated | pre-AI |
| 21 | Reinertsen 2009 | Book, theory | yes | mechanism, not measurement | n/a |
| 22 | Mark 2005 | Observational, 24 | yes | moderate, small n | pre-AI |
| 23 | Mark 2008 | Lab, 48 | yes | moderate | pre-AI |
| 24 | Leroy 2009 | Lab | no | secondary (undeclared) | n/a |
| 25 | Markey 2000 | Field experiment, ~4,833 | yes | moderate | n/a |
| 26 | Bird 2011 | Repository study | yes | moderate (direction only, declared) | pre-AI, one company |
| 27 | SPACE 2021 | Framework | no | not evidence of a rate (declared as framework) | n/a |
| 28 | Sadowski 2018 | Case study | yes | moderate | frontier pre-AI, one company |
| 29 | Cialdini | Synthesis | yes | mechanism | n/a |
| 30 | Bacchelli and Bird 2013 | Field study | no (checked live) | moderate; 915 and "91% of 798" wrong | pre-AI, one company |
| 31 | Nudge | Deployed RCT | yes | moderate | one company, pre-AI |
| 32 | GitHub protected branches | Vendor docs | no (checked live) | product fact | n/a |
| 33 | Goldratt et al. 2000 | Novel | yes | mechanism | n/a |
| 34 | Scheinkopf, Goldratt | Method | yes | method, not evidence | n/a |

Talk citations in entity fields: every timestamped quote listed in C14, C19, C20, C21,
C22, C23, C24, E3, E14, E15, E17, E21, E22, U1, U6, U8, U9, U11, U12 and U13 was found
verbatim in its transcript at the cited block, except those reported above (E14 and R2
timestamps, R6's second timestamp). Caption errors are kept as heard: "number two code
committee" for CodeRabbit's second-largest committer (C24, 00:52:48), and "a informal
economy" (E22). Talk sources are single-company self-reports or vendors. The fields
already label them as such, as the owner's position on conference speakers requires.

Confirms `notes-toc-handbook/README.md`: its statement that the handbook's evidence is
"practitioner opinion, worked examples or consultant case reports without control
groups" holds for every handbook quote in E24, R9 and R10. All are verbatim except R10's
"as soon as funded".

```json
[
{"skill":"citation-verify","key":"N:C2","severity":"fix","rule":"Numbers. Find the number in the source with its unit, sample and comparison.","finding":"Octoverse says merged PRs more than tripled against two years earlier, not in 12 months.","proposed":"Merged pull requests reached 1.3 billion in the 12 months to October 2026, more than three times the level two years earlier.","source":"research/html/octoverse-2026.html:20"},
{"skill":"citation-verify","key":"EV:GitHub Octoverse 2026","severity":"fix","rule":"Numbers. Find the number in the source with its unit, sample and comparison.","finding":"'more than triple the year before' is against two years earlier.","proposed":"1.3 billion merged pull requests, more than three times the level two years earlier","source":"research/html/octoverse-2026.html:20"},
{"skill":"citation-verify","key":"N:E16","severity":"fix","rule":"Numbers. Find the number in the source with its unit, sample and comparison.","finding":"Hand-coding group averaged 67%, not 65%.","proposed":"(50% against 67%)","source":"anthropic.com/research/AI-assistance-coding-skills, checked 7 Dec 2026; not in research/"},
{"skill":"citation-verify","key":"EV:Anthropic, How AI assistance impacts the formation of coding skills (Jan 2026)","severity":"fix","rule":"Numbers. Find the number in the source with its unit, sample and comparison.","finding":"67% not 65%; p = 0.01; 52 mostly junior engineers; delegation group n = 4; page not in research/.","proposed":"f: (50% against 67%, p = 0.01); t: Randomized trial, 52 mostly junior engineers; l: add 'Page not in research/; checked live 7 December 2026. The delegation group was 4 people.'","source":"live page, 7 Dec 2026"},
{"skill":"evidence-grading","key":"N:C5","severity":"fix","rule":"Give the denominator.","finding":"798 is the number who agreed (91%), not the sample; 82% is 716.","proposed":"798 of the surveyed Microsoft programmers (91%) said files they are not familiar with take longer to review, and 716 (82%) said reviewers who know the files give different feedback","source":"Bacchelli and Bird 2013 PDF, extracted lines 761, 774"},
{"skill":"citation-verify","key":"EV:Bacchelli and Bird, Expectations, Outcomes, and Challenges of Modern Code Review (ICSE 2013)","severity":"fix","rule":"Numbers. Find the number in the source with its unit, sample and comparison.","finding":"Paper surveyed 165 managers, not 915; '91% of 798' reverses count and share.","proposed":"t: surveys of 873 programmers and 165 managers; f: 798 respondents (91%) said ...; 716 (82%) said ...; l: add 'checked against the paper PDF on 7 December 2026; not in research/'","source":"Bacchelli and Bird 2013 PDF, lines 56, 761, 774"},
{"skill":"citation-verify","key":"N:E21","severity":"fix","rule":"No match means it is a paraphrase: remove the quote marks, or find the real sentence.","finding":"'will always find something' is not in the review files; the reviewer wrote 'can nitpick ad infinitum'. 'only one talk is transcribed so far' is out of date (159 transcripts).","proposed":"Reviewer report, 3 December 2026 (...): a misconfigured agent reviewer \"can nitpick ad infinitum\"; engineers who noticed this leave nitpick-only findings out. Delete 'The reviewer suggests ... only one talk is transcribed so far.'","source":"reviews/2026-12-03-evgeny-partial.md:197"},
{"skill":"citation-verify","key":"N:R10","severity":"fix","rule":"Quotes. grep -F a 5-8 word span of the quote in the text.","finding":"'as soon as funded' is not verbatim; the book says 'as soon as they are funded'.","proposed":"work is released \"as soon as they are funded\"","source":"research/text/cox-schleier-2010-toc-handbook.txt:3966"},
{"skill":"evidence-grading","key":"N:U11","severity":"fix","rule":"Quote the sentence, not the gist.","finding":"Quote is verbatim but the sentence does not parse: AI adoption “it continues ...”.","proposed":"DORA 2025 (about 5,000 respondents) concludes that AI “continues its detrimental relationship with software delivery stability”.","source":"research/text/sources/dora-2025-full-report.txt:2287-2288"},
{"skill":"citation-verify","key":"N:E1","severity":"fix","rule":"Numbers. Find the number in the source.","finding":"22,000 organisations is not in the local CircleCI report, which says thousands of teams.","proposed":"across more than 28 million CI workflows from thousands of teams","source":"research/text/sources/circleci-2026-sod.txt:29-30"},
{"skill":"citation-verify","key":"EV:CircleCI, 2026 State of Software Delivery","severity":"fix","rule":"Numbers. Find the number in the source.","finding":"22,000 organisations not in the report text.","proposed":"t: Vendor telemetry, 28 million workflow runs, thousands of teams","source":"research/text/sources/circleci-2026-sod.txt:29-30"},
{"skill":"evidence-grading","key":"EV:Forsgren, Humble and Kim, Accelerate (2018)","severity":"fix","rule":"Give the denominator.","finding":"Sample is 23,000+ survey responses from 2,000+ organisations, not 2,000+ respondents.","proposed":"t: Survey research, 23,000+ responses from 2,000+ organisations","source":"research/text/forsgren-accelerate.txt:334"},
{"skill":"citation-verify","key":"N:C13","severity":"fix","rule":"Attribution. Check the organisation, the authors, the year.","finding":"800k in the talk is the company's monthly PR total, not the tool's coverage; '83 talks reviewed' is out of date (159 transcripts).","proposed":"(Engineering@Microsoft blog, Sneha Tuli, July 2025; in a later talk, -aVBe6SlPTw, she gives the company total as more than 800k PRs a month, over 90% of them reviewed by the tool). Re-run the search over all 159 transcripts and update the count.","source":"research/text/talks/tessl/-aVBe6SlPTw.clean.txt 00:01:02, 00:03:20"},
{"skill":"evidence-grading","key":"EV:Silic and Back, Shadow IT (2014); EV:Brynjolfsson, Chandar and Chen; EV:Veracode; EV:GitHub docs, Using Copilot code review; EV:SmartBear; EV:Leroy; EV:SPACE","severity":"fix","rule":"Open the source. If you cannot, say so, and say whether you are quoting it from a secondary source.","finding":"Seven rows cite sources with no local copy and do not say so.","proposed":"Add to each l: 'The source is not in research/; figures/quotation not re-checked against it' (SmartBear: 'read through sprintanddrift; 200-400, 60-90 min, 70-90% not re-checked'). Same for C3, E17, E18, R1, R8, U2.","source":"research/text/sources/sprintanddrift.txt:33; research/branch-9-software-proliferation.md"},
{"skill":"evidence-grading","key":"N:R6","severity":"fix","rule":"Never invent a number. No 'around', no 'studies show'.","finding":"SOC 2 CC8.1 has no source or Evidence row; 'most SaaS vendors selling to enterprises carry a SOC 2 report' has nothing behind it. CodeRabbit review-exempt list is at 00:30:51.","proposed":"Add an Evidence row for AICPA Trust Services Criteria CC8.1 or mark it 'not in research/'; replace the 'most SaaS vendors' clause with 'SOC 2 reports are a common requirement in enterprise purchasing (not measured here)' or delete it; cite 4Cjb7691GJ8 00:27:44, 00:30:51.","source":"research/text/talks/other/4Cjb7691GJ8.clean.txt:85,95"},
{"skill":"citation-verify","key":"N:C6","severity":"question","rule":"Claims about products. Check the vendor's current docs ... Write the date you checked.","finding":"Current docs (7 Dec 2026) say Copilot approvals are off by default and configurable at enterprise, organisation and repository level; no preview, no 1 September 2026 date. Azure DevOps claim has no source.","proposed":"Copilot approvals can be turned on per enterprise, organisation or repository (GitHub docs, checked 7 December 2026); give a source for the Azure DevOps claim or drop it.","source":"docs.github.com/en/copilot/how-tos/use-copilot-agents/use-code-review"},
{"skill":"citation-verify","key":"EV:Maddila et al., Nudge: Accelerating Overdue Pull Requests toward Completion (2023)","severity":"question","rule":"Attribution. Check the organisation, the authors, the year.","finding":"Local text is arXiv v5 dated 17 June 2022 with a TOSEM header; README and file name say 2022.","proposed":"Owner to choose the year (TOSEM issue or preprint) and use it everywhere.","source":"research/text/maddila-2022-nudge.txt:1"},
{"skill":"evidence-grading","key":"N:R7","severity":"consider","rule":"Quote the sentence, not the gist. Keep the source's wording ... and put your interpretation in a separate sentence.","finding":"'no risk dimension' ignores required code-owner review, which varies approval by file path.","proposed":"The setting counts approvals per branch; the only other dimension is the file paths, through required code-owner review.","source":"docs.github.com about-protected-branches, checked 7 Dec 2026"},
{"skill":"citation-verify","key":"N:E14","severity":"consider","rule":"Attribution. Check ... that the URL opens the same paper.","finding":"Tessl quote is at 00:10:53, not 00:10:06; all three cases are heavy-AI companies and E14 has no maturity level.","proposed":"Tessl (APYUJoQkVUo 00:10:53); tag E14 at level 2 or add the pre-AI case: Lujan, GOTO 2019 (ly86Wq_E18o 00:29:57), a review left 'unattended for more than two or three days'.","source":"research/text/talks/tessl/APYUJoQkVUo.clean.txt:33"},
{"skill":"evidence-grading","key":"N:C23","severity":"consider","rule":"Check transfer. ... Say what the transfer to the reader's population assumes.","finding":"Sources are Uber, CodeRabbit (level 3-4 vendor), Honeycomb, Ironclad; C23 carries no maturity level.","proposed":"Tag C23 at level 2, or say the hour-long CI is Ironclad's case and the capacity limit is Uber's at 90-130 merge requests an hour.","source":""},
{"skill":"citation-verify","key":"N:R2","severity":"consider","rule":"Quotes. ... No match means it is a paraphrase.","finding":"Talk says 'two or three days ... or whatever' as an example policy; Farley's CI claim has a direct quote at 00:10:34.","proposed":"a GOTO 2019 talk (ly86Wq_E18o 00:29:57) suggested a team policy such as no review unattended for more than two or three days; Farley (UQrlEXU6RM8 00:10:34): 'if you can't process my pull request at least once per day then by definition continuous integration is impossible'.","source":"research/text/talks/other/ly86Wq_E18o.clean.txt:75"},
{"skill":"citation-verify","key":"EV:Early-Stage Prediction of Review Effort in AI-Generated Pull Requests (MSR 2026)","severity":"consider","rule":"Numbers. Find the number in the source with its unit, sample and comparison.","finding":"28.3% are instant merges (<1 minute from creation), not 'merge with no iteration'.","proposed":"28.3% of agent PRs merge within one minute of creation.","source":"research/text/minh-2026-agent-pull-requests.txt:1"}
]
```
