# Technical debt, overproduction, complexity and repeated work: research of 16 December 2026

Question from the owner: teams at meetups say that once engineering uses AI well, the
technical-debt backlog drains very fast, which leaves more time to fill. Is that also why
engineers write so many internal tools?

## Findings

1. **Old debt is cleared much faster: supported by company accounts, not by a study.**
2. **Total debt does not clearly fall: the repository studies point the other way or show
   no net change.**
3. **Engineers do more work nobody asked for: supported by one internal survey.** It gives
   lower cost as the reason.
4. **Spare hours as the reason: practitioner accounts only.** No source measures it.
5. **Teams build instead of buying: two 2026 surveys.** `branch-9-software-proliferation.md`
   said no study measured this; that is now out of date.

## Sources used in the tree

| Source | What it says | Used on | Limit |
|---|---|---|---|
| Google, [arXiv 2501.06972](https://arxiv.org/abs/2501.06972) | Migration time cut by an estimated 50%, review included | C47 | Engineers' own estimate |
| Slack, `talks/notes/notes-tessl-01.md`, jCVvVVXcxbQ 00:23:41 | More than 50% of legacy JavaScript converted in six months, against two years without AI | C47 | Own estimate |
| LaunchDarkly, `talks/notes/notes-devinterrupted.md`, 7EWPe7HfADs 00:22:21 | A third of an 18-month backlog cleared in a day; a rewrite by two engineers in one quarter | C47, E41 | Vendor, anecdote |
| Tessl, `talks/notes/notes-tessl-00.md`, GRixg2mdJJA 00:11:23 | Quality work that sat on a backlog gets done | E41 | Vendor, anecdote |
| Anthropic, 2 December 2025, [link](https://www.anthropic.com/research/how-ai-is-transforming-work-at-anthropic) | 132 surveyed: 27% of Claude-assisted work would not have been done otherwise; 8.6% of Claude Code tasks are papercut fixes | E40, as an example | Vendor, self-reported; explains it by cost |
| Axian, 5 November 2026, [link](https://www.axian.com/2026/11/05/ai-bottlenecks-in-software-development-why-faster-coding-can-slow-delivery/) | "We can't feed requirements in fast enough"; teams "potentially sitting idle" | C27, E40 | One consultant |
| DX Q2 2026, `text/sources/getdx-q2-2026.txt` | 4 to 6 hours a week saved; innovation ratio flat | E40 > U12 | Vendor; does not say where the hours went |
| McKinsey State of AI 2026, `text/sources/mckinsey-2026-state-of-ai.txt` (a secondary article is in `mckinsey-2026-build-vs-buy-secondary.txt`) | 32% of respondents: their organisation skipped at least one software purchase because it could build the function with agentic coding tools | E20, E31 | Counts organisations, not tools |
| Retool, 17 February 2026, [link](https://retool.com/blog/ai-build-vs-buy-report-2026) | 35% replaced at least one SaaS tool; reasons for building outside IT led by speed, 31% | E20 | Vendor, own customers |

## Evidence against

- [arXiv 2603.28592v3](https://arxiv.org/abs/2603.28592), 302,600 AI commits: 439,817 code
  smells fixed, 432,748 introduced (a net cut of 7,069); about 1.5 times as many security
  issues introduced as fixed; 22.7% of tracked AI-introduced issues survive.
- [arXiv 2511.04427](https://arxiv.org/abs/2511.04427), Cursor adoption: complexity up 41%,
  static-analysis warnings up 30%, both persistent; the velocity gain was gone after two
  months.
- [arXiv 2511.04824](https://arxiv.org/abs/2511.04824): 26.1% of agent commits in Java
  target refactoring, with small gains in size and complexity and no consistent fall in
  design smells. Not cited in the tree.
- GitClear, read through [Artifipedia](https://artifipedia.com/blog/ai-code-quality):
  refactoring fell from 25% of changes in 2021 to 3.8% in early 2026.
- Atlassian State of Developer Experience 2026, through
  [InfoQ](https://www.infoq.com/news/2026/10/atlassian-devex-2026/): developers reporting ten
  or more hours saved a week fell from 68% to 26%, and 44% name technical debt as friction.
- Sonar, `text/sources/sonar-2027-blog.txt`: 95% report a positive effect of AI on technical
  debt and 89% a negative one.
- Ethan Ding, [April 2026](https://ethanding.substack.com/p/claude-code-is-not-making-your-product),
  doubts the "cleared six years of backlog" claims that circulate without a company name.

## How both can be true

The company accounts count items on a list written before AI. The repository studies count
what static analysis finds in all code, including what agents added since. A list can empty
while the code gets no cleaner.

## The owner's answers, and what they changed

- **Low cost, not spare hours, is the main reason** (question 17, answer c). The box "hours
  that no product item fills" and its links are gone. C47 alone explains the clean-up.
- **Overproduction.** Product not feeding enough work while engineers create a lot of it is
  the waste Ohno called "the largest loss in production" (`~/src/suckless/software-factory-guide/GUIDE.html`,
  section on kanban). E40 is that box.
- **Old debt falls, new debt grows, and nobody knows the total** (question 18, answer a).
- **The code-smell totals are sums over more than 6,000 repositories.** The fixes and the
  new smells need not be in the same project, and the model, date and user matter.
- **Anthropic's engineers are beyond even a mature AI engineering organisation.** Their
  figures are examples, not rates.

## Is agent-written code more complex? (C48)

The owner says yes. The studies disagree:

| Source | Result |
|---|---|
| arXiv 2511.04427, Cursor adoption in open-source projects | Complexity up 41%, and it stayed up |
| arXiv 2606.21804, four agents | Follow-up tasks fail more often on agent code, by up to 13.1 points. Complexity metrics do not explain it; small behaviour differences do |
| arXiv 2603.27130, real repositories | Cyclomatic complexity 2.62 for AI and 2.47 for human code per function (Cohen's d 0.030); nesting depth 0.787 against 0.582 (d 0.172) |
| arXiv 2508.21634, 500,000 samples, three 2025 models | AI code is simpler: Python 1.84 to 2.47 against 3.97 for human code, Java 1.83 to 2.35 against 3.48. Generated single functions, not changes to a codebase |

The per-function averages can stay level while a project gets more complex, because there is
more code and more of it repeats. The Cursor study measures projects; the other two measure
functions.

## Knowledge silos and repeated work (C49, E43)

The owner reported a claim: engineers who use AI on their own machines create knowledge
silos, and others redo the same work fast with AI because they lack the context.

| Source | What it says | Limit |
|---|---|---|
| LeadDev panel, 0dbMKGS7uWk 00:13:32 (2026) | The moderator's global team ends up "with a lot of siloed code that's reproduced", because the conversations "are just not happening" | One team |
| Roadie, 11 June 2026, quoting Taroon Mandhana of Atlassian | "We're seeing patterns of duplication and tech debt increasing as people quickly produce features" | Vendor quoting a panel; no numbers |
| CodeRabbit, 22 April 2026 | "Every engineer now runs a private agent, on their own machine, in sessions nobody else can see" | Vendor, argument |
| LeadDev, 28 July 2026 | 25,264 agent pull requests: in 79% one developer both reviewed and modified the work | Open source |
| LeadDev, 2026 engineer paradox | "No study has yet measured AI directly making engineers lonelier or teams more siloed" | States the gap |

No source counts repeated work.

## Brain fry (U10)

Bedard et al., Harvard Business Review, 5 March 2026, 1,488 US employees, read through
`text/sources/brain-fry-hbr-2026-summary.txt`: mental fatigue from using or overseeing AI
beyond one's capacity, reported by 14% of those who use AI at work. The term covers
oversight of AI in any job. Engineers, the owner says, use it for too much code. The
software factory guide does not contain the term.

## What would settle it

From the tracker and the code host, per team and quarter: open debt items older than a year,
debt items opened since the rollout, product items waiting, and merged pull requests with no
product item. For repeated work, a code-similarity search over repositories created or
changed last quarter, with two engineers judging the matches across teams.

Texts of the sources are in `text/sources/`, saved on 16 December 2026.
