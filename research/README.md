# Research folder

Working copies of the sources used to build and check the tree in `../index.html`.
Every file here was produced by extracting text from a book or paper that lives in the
local Calibre library or was downloaded for this work.

**These are local working copies. Do not redistribute them.** Books are copyrighted.
Papers are author-hosted or publisher PDFs. Quotes used in the tree and in
`branches/` are short and attributed; the full texts are here only so a claim can be
re-checked without downloading again.

## What is here

| File | Source | Extent | Used for |
|---|---|---|---|
| `text/scheinkopf-1999-thinking-for-a-change.txt` | Scheinkopf, *Thinking for a Change* (1999), Calibre | full book, 437k chars | CLR list, CRT procedure, communication CRT |
| `text/dettmer-2007-logical-thinking-process.txt` | Dettmer, *The Logical Thinking Process* (2007), Calibre | front matter and chapter 1 only (the PDF stops at p30) | eight CLR names and order, connection types |
| `text/goldratt-1994-its-not-luck.txt` | Goldratt, *It's Not Luck* (1994), Calibre | full book, 469k chars | one or two core problems, UDEs as derivatives |
| `text/goldratt-2000-necessary-but-not-sufficient.txt` | Goldratt, Schragenheim, Ptak (2000), Calibre | full book, 415k chars | the rules argument: technology is necessary, not sufficient |
| `text/cox-schleier-2010-toc-handbook.txt` | Cox and Schleier (eds.), *Theory of Constraints Handbook* (2010), Calibre MOBI via `ebook-convert` | full book, 3.3M chars; main text ends near line 38,500, then notes, references and index | CRT method, multitasking, measures, buy-in; handoff in `handoff-cox-schleier.md` |
| `text/forsgren-accelerate.txt` | Forsgren, Humble, Kim, *Accelerate* (2018), Calibre | full book, 385k chars | change approval findings |
| `text/cialdini-influence.txt` | Cialdini, *Influence*, Calibre | full book, 1.3M chars | commitment and consistency, social proof |
| `text/rackham-spin-selling.txt` | Rackham, *SPIN Selling*, Calibre | full book, 444k chars | implied vs explicit needs, implication questions, value equation |
| `text/pci-dss-4.0.1.txt` | PCI DSS v4.0.1, official PDF | full standard, 1.4M chars | requirement 6.5.1, change approval |
| `text/maddila-2022-nudge.txt` | Maddila et al., *Nudge* (2022), arXiv 2011.12468 | full paper | overdue PR notification trial |
| `html/maddila-2022-nudge.html` | same, arXiv HTML render | full | source of the text above |
| `text/mark-2005-fragmented-work.txt` | Mark, Gonzalez, Harris (CHI 2005) | full paper | work fragmentation, 24 workers, 3 days |
| `pdf/mark05.pdf` | same | | |
| `text/mark-2008-interrupted-work.txt` | Mark, Gudith, Klocke (CHI 2008) | full paper | interruption cost: faster, more stress |
| `pdf/mark-2008-interrupted-work.pdf` | same | | |
| `text/parnin-2011-resumption.txt` | Parnin and Rugaber, *Resumption Strategies* (2011) | full paper | 10,000 sessions, 86 programmers |
| `pdf/parnin.pdf` | same | | |
| `text/bird-2011-ownership.txt` | Bird et al., *Don't Touch My Code!* (FSE 2011) | full paper | ownership and defects |
| `pdf/bird.pdf` | same | | |
| `text/markey-2000-bystander.txt` | Markey, *Bystander intervention in computer-mediated communication* (2000) | full paper | named vs unnamed requests, 4,833 participants |
| `text/sadowski-2018-modern-code-review.txt` | Sadowski et al., *Modern Code Review: A Case Study at Google* (2018) | full paper | review latency, change size, satisfaction |
| `text/minh-2026-agent-pull-requests.txt` | Minh et al., *Early-Stage Prediction of Review Effort in AI-Generated PRs* (MSR 2026) | full paper | agent PR size distribution, ghosting |
| `html/octoverse-2026.html` | GitHub Octoverse 2026 | full page | merged PR counts, agent-started share, multi-file share |

## How the text was extracted

PDFs:

```sh
nix shell nixpkgs#poppler-utils -c pdftotext -layout input.pdf output.txt
```

EPUBs (Calibre books):

```sh
unzip -q book.epub -d dir
```

then strip tags and unescape entities with the small Python snippet in `tools/extract.py`.

The arXiv HTML render was fetched directly and stripped the same way, so its text has
the table of contents first and the body after it. Section lookups should use the last
match of a heading, not the first.

## Conference talks and other notes

| Path | What it is |
|---|---|
| `talks/README.md` | AI Engineer and Tessl talks on code review and software factories: findings by tree entity, teams that removed human review and what they report, and every talk with its notes and transcript |
| `reversim/README.md` | Reversim podcast and Reversim Summit (Israeli companies, 2009–2026): findings by tree entity, with a competing explanation for U12 and a counter-example to R6; 112 quotations checked against the saved transcripts by `reversim/verify-quotes.py` |
| `talks/notes/` | per-talk notes written by five Sonnet agents, with timestamps, exact numbers and a maturity tag |
| `text/talks/aie/`, `text/talks/tessl/` | transcripts from YouTube automatic captions, made with `tools/vtt2clean.py`; the `.vtt` originals are in `/mnt/data/Videos/` |
| `notes-project-management.md` | whether software organisations lack project-level planning (R25) and who sets priorities (R26): Ghaffari and Emsley, PMI, Flyvbjerg and Budzier, Weinberg, ProductPlan 2026, Sull et al., Cutler; copies of the free ones in `text/sources/` (fetched 17 December 2026) |
| `notes-frontier-vs-laggards.md` | how frontier teams (CodeRabbit's 28x post, 18 December 2026, and the teams in `talks/README.md`) got through, what typical companies lack, the walls as a prerequisite tree, and which future-tree candidates a tool could carry; source text in `text/sources/coderabbit-2026-we-went-28x.txt` |
| `notes-throughput-vs-prs.md` | whether more PRs raise Throughput: CodeRabbit and Greptile pricing history from archive.org, CodeRabbit changelog counts per month, revenue growth before and after its PR increase, AI and CI spend, feature fatigue, Pendo, Seddon; source extracts in `text/sources/coderabbit-*` and `greptile-pricing-snapshots.txt` |
| `notes-delegation-motives.md` | why engineers hand work to AI (causes of C1), and starting against finishing (E48, R24): Anthropic, GitHub, METR, LeadDev, DORA, Atlassian, Shopify, Coinbase and Stack Overflow, each with its limits; copies in `text/sources/` (fetched 17 December 2026) |
| `notes-primary-sources-2026.md` | secondhand figures from talks traced to their primary sources (Faros, NBER w35275, Jellyfish, Sonar, Honeycomb, Uber, Robinhood, Microsoft, METR, DORA, LinearB), five 2025–2026 papers on review of AI PRs, and the evidence that review is not the main bottleneck; with a verdict per figure |
| `text/sources/` | plain-text copies of those primary sources; `tools/fetchtxt.py` fetched them |
| `text/sources/faros-2025-productivity-paradox.txt` | Faros AI, "The AI Productivity Paradox Report 2025" (published 23 July 2025; analysis as of June 2025), fetched from https://www.faros.ai/blog/ai-software-engineering and stripped with `research/tools/extract.py` | full blog post, including the methodology note | the 98% / 91% / 154% / 47% / 9% figures on E1, E2, E13, E18 and U2; the "no significant correlation ... at the company level" finding on U12; "most developers use only autocomplete features" on C1; the method (per-team change between lowest and highest adoption quarters, Spearman, p < 0.05) in the Evidence tab |
| `text/sources/circleci-2026-sod.txt` | CircleCI, *2026 State of Software Delivery* report PDF | full report, 8 pages, extracted with `pdftotext -layout` | main-branch success 70.8%, feature-branch +15%, main-branch −7% |
| `text/reinertsen-2009-flow.txt` | Reinertsen, *The Principles of Product Development Flow* (2009), extracted from the EPUB in Calibre for this pass | full book, 573k chars | the two queueing quotations in the Evidence tab; both verified verbatim |
| `text/sources/shapiro-2026-five-levels.txt` | Dan Shapiro, "The Five Levels: from Spicy Autocomplete to the Dark Factory" (23 January 2026): one developer's levels of AI use, the basis of the company maturity levels in the tree (`MATURITY` in `../index.html`) |
| `text/sources/getdx-*.txt` | DX: the longitudinal velocity report page and press release, the Q1 and Q2 2026 AI impact posts, the PR-size newsletter (fetched 12 December 2026; the full PDFs need an email and are not saved) | median PR throughput +7.76%, mean 13.1%; median PR size 44 to 72 lines; Change Confidence -6.1% |
| `text/sources/aicpa-tsc-2017-rev2022.txt` | AICPA, *2017 Trust Services Criteria (with Revised Points of Focus, 2022)*, TSP Section 100: the criteria a SOC 2 report is examined against (fetched 13 December 2026) | CC8.1 change management (line ~2360); points of focus are not each required (.05 to .07); no mention of code review, pull requests or human reviewers |
| `notes-product-constraint.md` | product as the limit before and after the code, and executives on AI spend without a visible gain (16 December 2026); sources in `text/sources/`: atlassian-2026, productcircle-2026, fullstory-2026, ng-2026, fortune-2026, kotaku-2026, mediacopilot-2026, lennys-cat-wu-2026, madrona |
| `notes-original-thinkers.md`, `book-quotes.tsv`, `tools/verify-book-quotes.py` | how Goldratt, Ohno, Deming, Shingo, Seddon, Reinertsen, Spear and Brooks explain effects in the tree, with the limit of each comparison (16 December 2026); the script checks the quotations against the books in `/mnt/data`, which are not copied here |
| `notes-technical-debt.md` | old debt, overproduction, complexity of agent code, knowledge silos and repeated work (16 December 2026); sources in `text/sources/`: mckinsey-2026, retool-2026, anthropic-2025, axian-2026, roadie-2026, coderabbit-2026, leaddev-2026, brain-fry, ding-2026, infoq-atlassian, artifipedia-gitclear, and the arXiv papers it lists |
| `talks/notes/notes-devinterrupted.md`, `notes-leaddev.md`, `notes-other-channels.md` | Dev Interrupted (17 talks), LeadDev (27), and GOTO, Latent Space, Pragmatic Engineer, Matt Pocock and ThePrimeagen (26); transcripts in `text/talks/devinterrupted/`, `leaddev/` and `other/` |
| `talks/notes/notes-late.md` | notes on 8 talks fetched late, and a check of 21 quotes against their transcripts |
| `notes-toc-handbook/` | six readers' notes on the TOC Handbook (Cox and Schleier 2010): multitasking, CRT method, measures, services; `README.md` there lists what was applied and what is proposed |
| `frt-candidates.md` | changes proposed while building the diagnosis, kept for the future reality tree: a public review channel per team, who does the reviews, measuring without naming people |
| `notes-software-factory-guide.md` | the owner's `~/src/suckless/software-factory-guide/`, read for the tree, with proposed changes |

Transcripts:

```sh
yt-dlp --skip-download --write-auto-subs --sub-langs "en-orig,en" --sub-format vtt -o "%(id)s.%(ext)s" -- ID
python3 tools/vtt2clean.py ID.en-orig.vtt ID.clean.txt
```

## What is not here

- `pci.pdf` (4.4 MB) was not kept; the extracted text is enough and the standard is
  public.
- Books not in the Calibre library were not consulted. If a source is cited in
  `branches/` as secondary, that is stated there.
- The eight-branch research notes are in `branches.md`, one section per branch, with a summary table at the end.
