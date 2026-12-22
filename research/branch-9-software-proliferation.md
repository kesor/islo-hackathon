# Branch 9: software became cheap, so more of it exists

## What the claim actually contains

The proposal bundles two different claims. They have different evidence and they
belong in different places.

**Claim A (supply).** Producing a small piece of software became cheap, so teams
build tools that would previously have been bought, or would never have existed.
More software enters the repositories, so more of it passes through review.

**Claim B (buying).** Engineers believe they do not need to pay for software,
because an agent can produce a version in a day.

Claim B is a cause of Claim A, not a separate branch. As a statement about the
buyer of a solution, it belongs in the pitch, not in the causal map. As a
statement about why the team builds instead of buying, it is a policy entity in
the tree.

There is a third claim, which is the one that matters for the review bottleneck
and which the proposal did not state:

**Claim C (ownership).** The tools that get built do not come with an owner past
the demo. They add code to review, and later they add defects, without adding
review capacity.

Claim C is the interesting one and the least supported.

## Evidence for Claim A, piece by piece

**Producing software got cheaper.** Verified at the level of the change, not the
tool.

- GitHub Octoverse 2026: more than 40% of pull requests in September 2026 began
  with an agent's first draft, up from 17% in March.
- Minh et al. (MSR 2026), 33,707 agent-authored PRs from 2,807 repositories:
  28.3% merge in under one minute, and 85% of the distribution has a mean of about
  10 changed lines.
- Sadowski et al. (Google, 2018): median change is 24 lines. A ten-line change is
  small even by that standard.

What this supports: the *unit* of production became cheap. What it does not
support: that a whole working tool is cheap. No dataset I found counts "tools
built" as a unit.

**People build instead of buy when they can.** Supported indirectly.

- Katz and Allen (1982), 50 R&D project groups: performance rises to about 1.5
  years of group tenure, holds, and declines by about 5 years, and the decline is
  associated with a not-invented-here attitude: groups prefer their own solutions
  and discount outside technology. I read the abstract from the publisher
  listing; the PDF is paywalled. The direction is solid, the coefficients are
  unverified.
- Silic and Back (2014), shadow IT: employees use systems outside the IT
  department, most commonly "greynet, content apps, and utility tools". The
  sample is a survey of employees; the paper is a conference paper, not a
  journal study. It supports the behaviour, not its size.
- Ko et al. (2011), end-user software engineering: non-professionals build
  software that carries real risks, including safety and privacy, and the tools
  rarely get professional review. This is a survey of the field, not a
  measurement of volume.

**Cost is underestimated.** Established, with a caveat.

- The planning fallacy: people underestimate the time and cost of their own
  projects and underweight the base rate from similar projects. It is one of the
  better replicated findings in judgement research. I did not open the original
  paper for this note, so treat the citation as background, not as a quote.
- The specific comparison in the proposal is build price against buy price, with
  ownership left out. That is the planning fallacy applied to a purchase
  decision: the build estimate is optimistic, and the ownership cost is not in
  the estimate at all.

## Evidence against or missing

- **No study measures build-versus-buy substitution after AI agents.** The
  behaviour is too new for the datasets I could reach. This is the central gap.
- **No study measures the review load these tools add.** Even if the substitution
  happens, the added review demand is inferred, not measured.
- **Shadow IT research measures existence, not volume.** Silic and Back show that
  employees build outside IT. They do not show that AI increased it.
- **The GitClear figures are vendor data and I could not open the page.** The
  vendor's summary, read from a search result, reports analysis of 211 million
  changed lines, with 2024 the first year copy-pasted code outpaced refactored
  code, refactoring line moves down 70%, code block duplication up 81%, and
  two-week code churn up 15%. The page returned 403. Label it vendor data, and do
  not use it as evidence that teams build instead of buying. It is evidence about
  what happens to code after it is written.
- **Scope problem.** The tree covers one team's path from a written change to a
  running change. A script or a spreadsheet macro built by one engineer may never
  enter that path. If the tools are reviewed in the same repositories, they are in
  scope. If they are not, they are a different system and this branch does not
  belong in this tree.

## What would measure it

1. Count repositories created per quarter, and repositories with fewer than N
   commits after 90 days. A tool built and abandoned looks like this.
2. Count pull requests whose description names an internal tool, a script, or an
   automation, as a share of all pull requests.
3. Ask ten engineers what they built in the last quarter that they would have
   bought three years ago. The answer is a self-report, not a measurement, but it
   is the cheapest test of Claim B.
4. Compare review load for tool repositories against product repositories, per
   100 changed lines.

The first two are available from the GitHub API. The third needs a survey. The
fourth needs a repository classification that most teams do not have.

## Proposed tree structure

Minimal, three entities:

- **C12 (condition)**: "A working first version of a small internal tool costs an
  engineer hours with an agent, and needs no procurement step."
- **R8 (policy)**: "The build option is compared with the purchase price, and not
  with the cost of owning the result: review, security, dependencies, on-call and
  maintenance."
- **E19 (effect)**: "Teams build small internal tools in the same repositories
  that would previously have been bought or never built." Caused by C12 and R8,
  and it feeds E1 (code output rises).

Kept out of the tree, for lack of evidence:

- **E20 (effect)**: "The tools enter the codebase without an owner past the
  demo." It would feed E2 (review demand) and E11 (defects). Shadow IT supports
  unowned tools in general. Nothing measures it for agent-built tools.
- A link from E19 to C5 (fewer people can judge each piece), because tool
  proliferation fragments the reviewer pool. Plausible, unmeasured.

## Verdict

Claim A is supported at the level of the change and inferred at the level of the
tool. Claim B is supported as a general human tendency (NIH, shadow IT) and
unverified for AI agents. Claim C is a hypothesis.

If the branch goes into the tree, R8 and E19 carry open reservations, and E19
states that it assumes the tools are reviewed in the same repositories.
