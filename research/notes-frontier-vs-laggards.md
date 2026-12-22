# Notes: how frontier teams got through, and what that means for the rest

Question from the owner (20 December 2026): how do companies like CodeRabbit make it while
others lag behind, and does the future reality tree leave room for solutions and tools that
help the laggards?

Main source: David Loker (VP of AI, CodeRabbit), "We went 28x - Building Trust while
Shipping Fast", 18 December 2026
(`text/sources/coderabbit-2026-we-went-28x.txt`). Other frontier cases are in
`talks/README.md`, section "Teams that reduced or removed human review". Every one of them
is self-reported, and most come from a company that sells the tooling it credits.

## How far apart the two groups are

- CodeRabbit: about 350 merged PRs a week in March 2026, just over 10,000 in the week before
  18 December, same headcount. Rollbacks (partial ones included) fell to about a quarter of
  March's level, incidents to under 20%. No absolute counts.
- SpaceX Grokbot (Lauren Tan): 11,000 PRs a month from about 227 contributors, revert share
  about 0.5%.
- Typical companies: across more than 400 DX customers, AI tool usage rose 65% and median
  PR throughput 7.76% (November 2024 to February 2026). Across about 1,000 Jellyfish
  companies, autonomous agents opened under 0.2% of merged PRs. At Aviv Ben-Yosef's round
  table of CTOs (December 2026), about half still have a human review every change.

CodeRabbit is at maturity level 3 in the tree (agents start from tickets): its own agents
open PRs from support tickets.

## What the frontier teams had, against the tree

Each row is something CodeRabbit's post says it did, the tree box it removes or goes
around, and what a typical company would need to do the same.

| What they did | Tree box it acts on | What a typical company lacks |
|---|---|---|
| Leadership told engineers to stop reading every line and run several agent sessions (wall 1) | R3, one approval rule for every change | A written change control that allows it (R6, C34); the company's leaders deciding it, instead of each engineer |
| "Fix whatever let it through": each escaped defect becomes a guardrail or agent-file rule (walls 1, 6) | E8, E7, C20; the same idea as Tan's "every correction becomes a check" | Months of engineer time spent on the checks while delivery continues; someone who owns the review queue (R14) |
| Simplified the codebase so there is one way to do each thing; wrote billing and subscription invariants as Lean theorems and TLA+ specs (wall 2) | C20, C48 | Debt clean-up aimed at the constraint (E46 says improvement goes elsewhere); formal-methods skills |
| Sorted PRs by risk. A human for moderate or high risk, for changes to invariants, and for PRs their agents open unprompted; the rest auto-merge (wall 3) | R3, R7, E2 | The risk score itself (they built CodeRabbit Triage); auditor acceptance |
| A tool that splits a large PR into pieces and points the reviewer at the risky parts (wall 3) | U2, E7, E8 | The tool (they built CodeRabbit Explain) |
| A simulated environment for agents to test in, and automated QA on top of it (wall 4) | Not in the tree. Staging only runs out at their PR volume | The environment (they built Hutch and Verify) |
| Their own CI and a deployment system that tests only what a release touches; flaky tests quarantined automatically (wall 5) | C23, CI runs of an hour or more | A platform team able to build CI |
| Agents that follow each release into production (wall 6) | E11, U11 | Production checks written down; SRE time |
| Counted rollbacks per PR, with the PR that caused it and the time to fix (wall 7) | R13, judging AI by adoption and output | A measure of flow and quality instead of adoption |
| Reframed the engineer as a tech lead of agents (wall 8) | E35 (fear for jobs), E23, E34 | Time and a leader who does this in person |

Two things in the post the owner's rules exclude:

- Quality as "a privilege you could lose": an engineer whose PRs caused enough large
  incidents could not merge without a human until their record improved. That is a
  per-person measure with a consequence.
- CodeRabbit's earlier "review exempt" list was per person (`frt-candidates.md`, risk-tiered
  change control).

## Why they get through: four differences

1. **They sell the fix.** CodeRabbit built Triage, Explain, Secure and Verify, then sells
   them. Tan's team, Tessl, Cognition, Aviator and OpenAI also sell the tooling they credit.
   Robinhood and Intercom are the exceptions in `talks/README.md`. For a vendor, the cost of
   owning home-built tools (R16) is product development, and the PRs it opens are partly
   its own product test. A typical company has to pay that cost out of delivery time.
2. **Leadership changed the rule, then built the checks behind it.** The order in the post
   is: decide to stop reading every line, find out what is missing, and build each missing
   check when something escapes. The tree's R3 and R6 are company rules that only leaders
   can change. In a typical company the rule stays and engineers are asked to go faster
   under it (R1).
3. **They followed the constraint as it moved.** Review, then PR size, then staging, then
   CI, then production monitoring. Loker: "speeding up one stage never makes the pressure
   go away. It just shows up somewhere downstream". This is Goldratt's step 5 (when a
   constraint is broken, go back to step 1) without the name. The tree says typical
   companies have no queue in front of the constraint (R22), nobody owns the review queue
   (R14), and improvement goes to steps that do not limit delivery (E46).
4. **They measured outcomes, not adoption.** Rollbacks with cause and time to fix. The tree's
   R13 says leadership judges AI by adoption and output.

What the post does not show: any figure for features reaching customers, usage or revenue.
For a developer-tools company the engineers are close to the customers, so the product
constraint (C27, E37, E38, C46) may be smaller than for most companies. That is my
inference; the post says nothing about product.

## The walls are a prerequisite tree

In Goldratt's thinking processes the future reality tree says what the changed system looks
like. The prerequisite tree lists the obstacles between today and that state, each with an
intermediate objective that overcomes it. The TOC Handbook (2010, line 2475) says the
Strategy and Tactic tree "formally replaces the prerequisite tree" and orders the actions.
CodeRabbit's eight walls are a list of obstacles in the order one company hit them. A
laggard's path is the same kind of list, with different entries: an audit control to
change, no risk score, no flow measure, no owner for the queue.

So frontier cases give three things to the next trees:

- **Future reality tree:** proof that an injection can work somewhere (risk-tiered approval,
  correction becomes a check), and negative branches (staging and CI collapse, the
  constraint moves to product, per-person timeouts).
- **Prerequisite or Strategy and Tactic tree:** the obstacles, in order, with how one team
  got past each.
- **The maturity selector:** each injection needs a level tag. Most companies are at levels
  1 and 2, so an injection that assumes agents doing their own QA (level 3) does not help
  them yet.

## Does the future tree allow tools for laggards

Nothing in the tree or the owner's rules rules out a product. The pitch has a `[SOLUTION]`
marker for one. The owner's rules set its limits: it must not need filing by hand, must not
score individual people, and must work at maturity levels 1 and 2.

The candidates in `frt-candidates.md`, sorted by whether a tool could carry them:

| Candidate | Can a tool carry it at levels 1–2 | Frontier counterpart |
|---|---|---|
| Public channel per team for review requests | Yes: a bot posting from code-host events | none |
| Measuring a change without measuring people | Yes: per-PR counts from code-host data, no names | CodeRabbit's rollback tracking (wall 7) |
| Every correction of an agent becomes a check | Partly: a tool can propose the check from review comments (Jain mined 200 candidates, 64 rules, 19 deterministic checks); a human writes or accepts it | "Fix what let it through" (walls 1, 6) |
| Risk-tiered change control | Partly: classification and audit evidence can be automated; changing the written control is a leadership and auditor decision | Triage (wall 3) |
| Direction and a release mechanism (freeze, full kit, stagger) | Partly: a tool can show the queue in front of the constraint and how much work is open; deciding what to freeze is a decision | none in the post |
| Aviv Ben-Yosef's success metric per feature | Yes, if the system fills it in | none |

What the frontier vendors already sell: risk triage, PR explanation, security scans and
automated QA (CodeRabbit), and review comments mined into rules (Aviator). I have not
checked the wider market. In the post and the talks, no vendor describes selling the step
that came before their tools: finding which step limits delivery, measuring flow per PR,
and changing the written approval rule with evidence an auditor accepts. Laggards are
missing exactly that step (R13, R14, R22, R6). Seddon's order in the owner's guide (understand
the system, redesign it, then add the software) says tools bought before that step speed up
the current design.

Open questions for the owner:

- Is the product for the step before the vendors' tools (measure, find the constraint,
  change the rule), or a level-1-to-2 version of their tools?
- Should the prerequisite tree be built from the frontier walls plus the owner's 80+ client
  companies, so the obstacles are the laggards' and not CodeRabbit's?
