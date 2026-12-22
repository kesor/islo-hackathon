# Candidate changes for the future reality tree

The current reality tree in `../index.html` is a diagnosis and holds no solutions. Ideas
for changes that come up while building it are kept here, with the entities each one
would act on, until the diagnosis is accepted and a future reality tree is built.

## A public channel per team for review requests (owner, 7 December 2026)

Requests and reminders posted in a channel that the team can see, kept for pull requests
and for that team only. The owner says this alone is a large improvement for many
engineers, because many organisations now send them as direct messages to one person,
often the team leader (C26).

- Acts on: C26 (a direct message is seen by one busy person), C15 (people check chat, not
  the code host), U1. Uses C9 (an answer given in public is a commitment).
- Assumption it breaks: that only the person messaged can pick the request up.
- Risk to test: team leaders told the owner the team channel is too noisy to read. A
  channel kept for review requests has to stay free of other traffic, or it fails the same
  way as the code host's views (C8).
- Must not need filing by hand (owner's rule): posting can be done by a bot from code-host
  events.

## Who is doing the reviews (owner, 7 December 2026)

The reviewer's conflict's want 2 (do pending reviews before new work or a new agent session,
C25) puts the check on every engineer, because nobody owns the queue (R2, C11). Features
move at different speeds, so some engineers start new work far more often than others.
The future reality tree has to say who reviews, without asking anyone to drop work in
progress.

## Measuring a change without measuring people (owner, 7 December 2026)

Any new measurement risks becoming how people are judged ("Tell me how you measure me and
I will tell you how I will behave", Goldratt). Count per pull request or request, from
code-host data, without names, for a fixed period, announced to the team. Details are in
the Evidence tab, section "Measuring without measuring people".

## Every correction of an agent becomes a check (Lauren Tan, SpaceX, 7 December 2026 note)

Each time an engineer corrects an agent, the correction is written as a lint rule, a type
constraint or a test rather than a line in a rules file, so the class of mistake no longer
needs a reviewer to catch it. Tan's team reports that after six months there was little
left to review and agents merge most of their own pull requests (O_zcc6Xl12g 00:08:41 to
00:09:23; notes in `talks/notes/notes-late.md`).

- Acts on: E8 and E7 (what a reviewer has to rebuild and read), C20 (debt copied by the
  next agent), and R3 where the gate is a team choice rather than an audit requirement (R6).
- Evidence: one level-4 team, self-reported, from a vendor of the tool. Revert share steady
  at about 0.5% with 11,000 pull requests a month; no baseline before agents.
- Risk to test: at maturity levels 0 to 2 the six months of investment are the cost, and
  the checks themselves need review. Dex Horthy and Cognition report going back to review
  after skipping it (C20 evidence).

## Risk-tiered change control under SOC 2 CC8.1 (owner's draft, 13 December 2026)

Source: `../reviews/2026-12-13-owner-cc81-draft.md` (version with the PCI DSS section, 13
December 2026). The draft proposes risk tiers (low:
automated gates and sampling; standard: one human; high: qualified humans), deterministic
classification, retrospective sampling of auto-approved changes, the PR as the change
record, evidence produced by the pipeline, and the rules themselves under change control.

- Acts on: R3 (one gate for every change), R7 (a fixed approval count per branch), R6 (the
  approval the audit expects), and through them E2 and U8.
- Text it rests on: AICPA TSC CC8.1 names verbs, not a reviewer, and its points of focus
  are not each required (`text/sources/aicpa-tsc-2017-rev2022.txt`, criterion at line
  2362, paragraphs .05 to .07). PCI DSS 6.2.3 allows code review "using either manual or
  automated processes, or a combination of both"; 6.2.3.1 applies only "If manual code
  reviews are performed" (`text/pci-dss-4.0.1.txt`). Accelerate (2018, chapter 7): approval
  by an external body correlated with longer lead time and lower deployment frequency and
  had no correlation with change fail rate; segregation of duties can be met by a review
  "either before or immediately following commit" plus a fully automated deployment
  pipeline (`text/forsgren-accelerate.txt`, lines 1000 to 1005).
- Cases in `talks/README.md`: Robinhood (about 60% of data-pipeline PRs merge with no
  human review, PR-related incidents down about 30%, narrow scope), Intercom (about 17.6%
  approved automatically; says its auditors accepted it for SOC 2, ISO 27001, HIPAA),
  CodeRabbit (the release, not the PR, is the approved change), Honeycomb (testing
  auto-landing about 20%), Had (blast radius by component, Reversim kusesp7q1KY), Tan
  (review of verification artifacts). All self-reported; none has an auditor's statement.
- Sufficiency gap (TOC): Appendix B keeps one human on every "standard" change, which is
  most application code. The reported auto-approved shares are about 18% to 20% outside
  narrow scopes (Intercom, Honeycomb). Tiering alone takes that share off E2; the rest of
  the load stays. It needs a second injection that shrinks what a human reads on standard
  changes, such as Tan's "every correction becomes a check" above, and an answer to "who
  is doing the reviews" (C25).
- Negative branches to test (the draft's section 8, plus the tree):
  - An "AI review with high confidence" gate meets E21 (an agent reviewer finds something
    every round) and C6/E10 (comments on mechanical points); Zhong et al. 2026 found
    faster agent review "do not translate into better review quality" (arXiv 2607.13196).
  - Humans choosing the tier: CodeRabbit's "review exempt" list is per person, which the
    draft rules out ("Humans do not self-select the tier").
  - Changing a control in the middle of a SOC 2 Type 2 period: the draft says both designs
    get tested. Not yet sourced in `research/`.
  - The written control and the practice diverge (owner, 13 December 2026: future tree
    only, `../reviews/2026-12-13-evgeny-chat.md`): rubber stamps (U6) mean the documented
    control already does not operate as written. The draft calls this audit risk; the
    software-factory guide calls it "a control's confidence while doing nothing" (§11).
- Claims in the draft that need a source or a narrower wording before use:
  - "Code generation velocity has increased by orders of magnitude": DX's median PR
    throughput rose 7.76% (`text/sources/getdx-velocity-longitudinal.txt`); orders of
    magnitude is the frontier (Tan, 3 to 300 PRs).
  - "Studies have shown elevated rates of security issues in AI-generated code": name
    them. Candidates: Veracode 2025 GenAI Code Security Report (gated; quoted secondhand
    in `talks/notes/notes-leaddev.md` 00:29:37) and Perry et al., CCS 2023 (not saved).
  - "Points of Focus language is frequently interpreted as requiring different humans":
    no source; Accelerate says segregation is "often required … by auditors" (line 1004).
- The draft's PCI DSS section (11) quotes 6.2.3, 6.2.3.1 and 6.5.1 as the standard
  words them. One step is the draft's reading, not the text: that an automated gate
  authorised by management counts as an "authorized party" under 6.5.1. The QSA decides;
  the draft says to engage the QSA early (11.5).

## Direction and a release mechanism (owner, 16 December 2026)

The owner's answer to question 19: engineers may choose how much and what to start. What is
missing is a reason that serves the whole company, a queue in front of the constraint with
the right work in it, and a release of work at the pace that refills that queue. Goldratt's
Critical Chain Strategy and Tactic talks (`/mnt/data/Videos/Goldratt/CCPM-2008`, 2008) give an
order for projects:

Practitioners call the rule "stop starting, start finishing" (David Anderson, TOCICO 2004,
on a software project). Goldratt goes further than stopping new starts:

1. **Freeze.** Rank the open projects and freeze from the bottom until about 25% of the open
   work is frozen. Only stopping new starts "is too slow" ("Freezing projects", 0:11). He
   advises against a more exact figure: that would be working within the noise.
2. **Full kit.** Use the freed people to finish preparation, so nothing starts before
   everything it needs is there. For a pull request that would be the intent and how to check
   it (E15); for a ticket, the outcome it serves (C19).
3. **Stagger.** Release new projects at the pace of the constraint.

A Strategy and Tactic tree would supply the reason: "What for?" and "How?" for each level.

- Acts on: R20, R21, R22, and through them E44, E45, E40, E13, E24 and E46.
- Assumption it breaks: that an earlier start gives an earlier finish.
- Risks to test: finding the constraint, which may be review, product or sales and can move;
  and R13, because a team judged by output will read a freeze as lost output.
- Must not need filing by hand, and must not set limits that score individual people
  (owner's rules).

## Proposals from Aviv Ben-Yosef's livestream (16 December 2026)

Source: "Figuring Out Eng Leadership in 2027", YouTube aUTUbCx2BUM. He advises CTOs. Notes
and timestamps: `research/talks/notes/notes-other-channels.md`. None of these has outcome data.

1. **A hypothesis, a success metric and a deadline on each large feature** [00:28:41]. An
   alert reports the result when the deadline passes, and features that miss their goal are
   cut. Acts on C19 (tickets carry no outcome) and E40 (overproduction). The owner's rule
   applies: the metric belongs to the feature and is filled in by the system, not filed by
   hand.
2. **Engineers make product decisions within a stated objective** [00:17:59], and go
   straight to sales, marketing and customer success. Acts on C43 and C27 by moving part of
   product's work to engineering. Risk: this raises output again if nothing holds back new
   work (R20).
3. **A graduation step for internal tools** [00:09:30]. Once a tool becomes important, it
   gets a named owner in engineering and goes through the normal build process. Acts on R16
   and E20.
4. **Team rituals kept on purpose, ownership of each area rotated, teams measured on shared
   outcomes** [00:39:16]. Acts on E49, C49 and E17. Shared outcomes fit the no-per-person-metrics
   rule.
5. **Relax human review for simple changes, with automatic checks** [00:21:57]. About half of
   his round table already does. This is one side of the approval conflict (GATE), not a
   resolution of it.

## Count the customer requests answered, not the pull requests (owner, 20 December 2026)

The owner wants tools for companies that want to make more money, not more pull requests.
The measure that is missing everywhere in `research/`: of the changes shipped last quarter,
how many answered a customer request, complaint or need, and what happened to the sales and
retention of the customers who asked. Seddon's split of value demand from failure demand
applies: a change that fixes a defect the company shipped is failure demand, not new value.

- Acts on: R13 and R23 (judging by local output), C19 (tickets carry no link to a customer
  or outcome), E40 and E51 (overproduction reaching customers), U15 (Throughput).
- What a tool could do from data the company already has, with no filing by hand: link
  merged changes to support tickets, CRM requests and feature-flag exposure; report per
  release the share that answered a request, the share that fixed an earlier change, and
  usage by customers within a quarter; and set that against spend per pull request on AI,
  review and CI (E50).
- Evidence it is needed: CodeRabbit's PR output rose 28x while its changelog peaked at 38
  entries a month and its revenue growth rate did not rise (`notes-throughput-vs-prs.md`).
- Risks to test: linking a change to a request needs the request to exist somewhere
  machine-readable; and a share per team must not become a score per person (owner's
  rules).
