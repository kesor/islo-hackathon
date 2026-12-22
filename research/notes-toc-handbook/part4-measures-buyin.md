# TOC Handbook, part 4: measures, continuous improvement, buy-in, sales flow

Source: Cox and Schleier (eds.), *Theory of Constraints Handbook*, McGraw-Hill 2010. Plain text at `research/text/cox-schleier-2010-toc-handbook.txt`. Line numbers below refer to that file.

Chapters read in full:

- Ch 13, Charlene Spoede Budd, "Traditional Measures in Finance and Accounting, Problems, Literature Review, and TOC Measures" (lines 13320–14645).
- Ch 14, Debra Smith and Jeff Herman, "Resolving Measurement/Performance Dilemmas" (14647–15461).
- Ch 15, Alan Barnard, "Continuous Improvement and Auditing" (15463–16946).
- Ch 20, Efrat Goldratt-Ashlag, "The Layers of Resistance—The Buy-In Process According to TOC" (20705–21039).
- Ch 21, Mauricio Herman and Rami Goldratt, "Less Is More—Applying the Flow Concepts to Sales" (21041–21406).

Tree checked against: `/tmp/crt-entities.txt` (63 entities, 117 links, 7 Dec 2026) and `.agents/skills/crt-reservation-round-trip/SKILL.md`.

## Summary

1. The closest match to the review problem is chapter 21, not the accounting chapters. Herman and R. Goldratt describe two people who need each other's input, each switching to other work while the other is busy, so both keep waiting (line 21121). That is E22 almost word for word. Their fix was a cap on open work, not a new measure. Their results are one company's self-report over three months.
2. The handbook supports the reviewer who said credit is given to the team. Budd (13) says TOC evaluation "should be on a team basis" (14147). A team measure on its own does not produce the "my work first" conflict. Smith and Herman (14) give a mechanism that fits R2 without any individual measure: where a formal metric is missing, people act on how they think they are measured (14763). Review has no formal measure. The engineer's own ticket does.
3. Bad multitasking appears in ch 15 and ch 21 only, in both cases as an author's claim. Ch 15 states the assumption behind E13 directly: "the earlier we start, the earlier we finish" (15803). No chapter in this range gives data that isolates multitasking from other causes.
4. Layers of resistance: ch 20 gives three basic layers (problem, solution, implementation) and a finer list numbered 0 to 9. The skill file and review page say "first layer" and "second layer" in the three-layer sense. That is consistent with the basic model, but anyone who has read the finer list will take "Layer 1" and "Layer 2" to mean different things. The review page does not test Layer 2, "the problem is out of my control", and the tree's own text invites that answer.
5. The measures that transfer to a review queue are: reason codes for "what was this waiting for" plus a Pareto of them (Barnard, 16154), buffer zones in thirds with a red-zone share (15996, 21296), value-days applied as PR-days (14062–14086), and the output-versus-WIP curve (21183). These are useful as settling measurements for links, not as a solution.

## Findings

### 1. Local efficiency measures and measurement dilemmas

**Smith and Herman (ch 14): measures pull functions into conflict.**

- "Commonly these 'extreme positions' represent the most apparent or obvious way to meet a particular metric." (14667). Their list of pairs ends with "utilization versus new business development". Opinion, drawn from consulting experience.
- "Each local manager, measured on improving his or her functional responsibility, will drive the organization directly into conflict with itself." (14701). Opinion.
- Their three causes of unsynchronised behaviour (14759–14767). The second one fits a review queue:
  > "There are no formal metrics or there are significant gaps in the formal metric system. This means resources tend to drive behavior around how they perceive they are measured or believe they should be measured." (14763)

  Maps to R2. Review has no owner and no turnaround, so it has no formal metric. The engineer's own ticket shows up on the board and at standup. This explains why the author's own work wins without any per-engineer output measure. Opinion. The authors give no study.
- "Not only is it simply the existence of a metric that drives a specific behavior, it is also the lack of another directly conflicting metric" (14755). Opinion. They call "tell me how you measure me" an oversimplification of this.
- A measure "is not used to reward or punish individuals" (15220). Opinion and prescription.
- Their measures for a non-constraint area (14933–14953) are reliability, stability, speed/velocity, strategic contribution, local OE and local improvement/waste. Speed/velocity is cycle time: "the time that released material spends within an area rather than the standard machine or labor process time" (15100). For review, that is elapsed time in review, not reviewer minutes.

**Budd (ch 13): accounting reports local efficiencies.**

- Without TOC training, accountants report "local efficiencies, and providing other misleading information such as unit costs" (13340). Opinion, supported by one anecdote.
- "TOC is very much a team sport. Therefore, evaluation should be on a team basis. Individual evaluation should be in the form of mentor feedback for improvement" (14147). Prescription with no data. This agrees with the reviewer report that credit goes to the team.
- The examples in 13920–13974 show idle time on a non-constraint and a "cost saving" at a non-constraint that never reaches the bottom line. Worked arithmetic on an invented company, so not data.

**Barnard (ch 15): remove the bad measure first.**

- "it appears to be more important to remove 'bad' measurements that drive 'bad' behaviors (such as local efficiency measurements that result in local optima and poor synchronization), than it is to replace these with 'good' measurements." (16202). This is Barnard reporting Goldratt's view. No data.
- With many measures in conflict, "people will tend to focus on those measurements they believe are most important in the eyes of management, neglecting the others" (16228). Opinion. It fits R1 and R2 together: adoption and merged PRs are visible to leadership, and review turnaround is not.
- The incentive research (Glucksberg's candle problem, an LSE study of 51 pay-for-performance plans) comes through Pink (2007) (16208–16222). Second-hand, and the researcher's name is misspelt in the book. Do not cite it from here.
- Goldratt's four "concepts of supply chains", the third being "Local efficiencies must be abolished." (16142, repeated in ch 21 at 21087).

**Herman and R. Goldratt (ch 21): measuring load instead of output.**

> "One of the major enemies of flow is 'local efficiencies'—the perception that any point in the chain must work as much as possible. In essence, it corresponds to the erroneous view that encourages measuring the load (number of opportunities) of the funnel instead of measuring the output of the funnel." (21213)

Their examples include "Number of projects a designer is working on—the more the better." (21223). In software terms, load is open branches, agent threads and tickets in progress (E13). Output is changes merged to main and reaching users. R1's "PRs merged" is a count of output at the gate. It is not a load measure, so this quote does not support R1 as worded. It supports a separate claim: teams treat being busy, meaning several threads in flight, as being productive.

### 2. Layers of resistance (ch 20, Efrat Goldratt-Ashlag) compared with the skill file

**Basic model (20746–20760).** Three layers taken from Goldratt's three questions: what to change, what to change to, how to cause the change. Order matters: "There is no sense in talking about the solution before we agree on the problem" (20760).

**Finer layers (20784–20950).** These are the exact headings:

| No. | Heading | Group |
|---|---|---|
| 0 | There is no problem | Disagreement on the problem |
| 1 | Disagreeing on the problem | Disagreement on the problem |
| 2 | The problem is out of my control | Disagreement on the problem |
| 3 | Disagreeing on the direction for the solution | Disagreement on the solution |
| 4 | Disagreeing on the details of the solution | Disagreement on the solution |
| 5 | "Yes, but..." The solution has negative ramifications | Disagreement on the solution |
| 6 | Yes, but… we can't implement the solution | Disagreement on the implementation |
| 7 | Disagreement on the details of the implementation | Disagreement on the implementation |
| 8 | You know the solution holds risk | Disagreement on the implementation |
| 9 | "I don't think so"—Social and psychological barriers | Outside the change |

She notes that published outlines contain "anywhere between three and nine Layers" (20772), and that the number depends on the size of the change. The chapter gives no data and draws on her experience.

**Where the skill file and review page agree with ch 20**

- Agree on the problem before showing any solution (20760, 20816). The page does this.
- Start from four to seven UDEs "verbalize[d] from the other party's point of view. Remember, mirroring the other party's terminology is key" (20801). The pitch lists five symptoms up front and then nine more, which is inside that range. Section 1 of the page ("your words first") covers the terminology point.
- Do not blame. The audience is "at least partially responsible for the problem", and a logical tree can make them "feel blamed or even attacked" (20803, 20822). Section 5 of the page and U14 cover this.
- "TOC recommends verbalizing the problem in a conflict format (i.e., a cloud)" to show "we actually understand the conflict in which they are trapped" (20822). The page's conflict card covers this.
- Reservations build ownership: "If we accept their reservations and ask for their input of how to overcome them … the more it will become their change too." (20974). The round trip covers this.

**Differences to fix**

1. Layer numbering. The skill file says "Agreement on the problem is the first layer of resistance" and calls direction of solution "the second layer". Ch 20 numbers the finer layers from 0, and in that list "the first layer" (Layer 1) is only "disagreeing on the problem", while direction of solution is Layer 3. Fix: in the skill file and in the comment at `index.html` line 4306, write "the first of the three basic layers (agreement on the problem; in the handbook's finer list, Layers 0–2)". For the conflict-card row, write "Layer 3 in the handbook's list (direction of the solution)". Cite ch 20 next to GSP 6.
2. Layer 0 and Layer 1 are separate tests. Layer 0 is "we do not have this". Layer 1 is "we have it, but the problem is something else" (20805). "We have this / Not on my team" tests Layer 0. The "how would you say it" box partly tests Layer 1. Nothing asks the reviewer what they think the problem is, as opposed to what bothers them. Proposed change: after Section 1, add one question: "If you had to name the one problem behind these, what is it?" Compare the answer with the tree's roots. A different answer is a Layer 1 reservation, not a wording issue.
3. Layer 2, "the problem is out of my control" (20835), is not tested. Ch 20 calls it rare and "very hard to overcome". The tree invites it. R1 is a leadership policy, and the page says "a root cause stops because the team cannot move it" (`index.html` line 3624). An engineer reading R1 can agree with everything and still say "nothing I can do". Proposed change: on each root (R1–R4, R8), ask "Could your team change this without asking anyone above it? If not, who could?" Record the answer as a Layer 2 marker, not as a reservation against the entity. For the pitch: if most reviewers say R1 is out of their hands, the audience for R1 is leadership, and the engineer-facing pitch should lead with R2–R4.
4. Layer 9 (social and psychological barriers) should be the last thing considered. "As long as we haven't addressed the inherent objections, we should not focus on it" (20955). The skill file's "Reading the results" section has no rule against reading a reviewer's rejection as conservatism. Add one line: treat a rejection as an unaddressed earlier layer until each earlier layer has been checked with that reviewer.
5. Ch 20 gives no "can I have a copy" test. That test comes from GSP 6 only. Keep the GSP citation.

### 3. Measures that would fit a review queue (for falsifiers and method)

| TOC measure | Source | Review-queue version | Use in tree |
|---|---|---|---|
| Value-days: "every amount of currency invested for a day results in a lost opportunity … every day the amount is not recovered repeats the lost opportunity" (14076). Throughput value days track "orders that are delayed" (14086). | Budd, ch 13 | PR-days: the sum over open PRs of days since the review request, optionally weighted by changed lines. A PR has no money value, so a count or size weight replaces dollars. | Daily series for E3 (queue accumulates). It rises sharply before the median wait (U1) moves, as in Budd's Fig 13-9 description (14078). |
| Buffer zones in thirds; act on red; "if a buffer is maintained without too much red zone penetration … should not be improved further until red zone penetration becomes too much (more than 10 percent)" (15996). Green only: "safe to reduce the buffer" (16458). | Barnard, ch 15 | Set a turnaround target, e.g. one working day to the first decision, and split it into thirds. Report the share of PRs past two thirds (red) and past the target (black). | Gives U1 a threshold instead of a trend. The 10% figure is Barnard's opinion and not tested. |
| Reason codes: "we should also record 'What (resource) the order or task was waiting for?'" then Pareto weekly (16154). Ch 21 uses the same rule: "a reason would be defined as the resource or activity for which the opportunity is waiting" (21292). | Barnard, ch 15; Herman and R. Goldratt, ch 21 | For each PR in red or black, record what it waited for: reviewer on own work or agent session (E22/R2), reviewer in meetings, reviewer in another time zone (C22), CI or the merge queue (C23), code-owner team (C14), author fixing (U13), or a reviewer who was never named (C11). | The best discriminator in this range. It tests whether E22 (each side acts in the other's gaps) dominates, or C22, C23 or C11 does. The owner's and manager's multitasking claim predicts E22 and "own work" codes at the top of the Pareto. |
| Calm-between-the-extremes curve: output against number of open items. Too few open items leaves capacity idle. Too many reduces output through bad multitasking (21183, Fig 21-4). | Herman and R. Goldratt, ch 21 | Weekly merged PRs per engineer, plotted against open PRs plus agent branches per engineer, across weeks or teams. | Falsifier for E13 → E22 → U1. If output keeps rising with open work and never falls, the multitasking path is weak. |
| Wait versus touch: "time wasted on the critical chain due to resource or information unavailability … normally 25 to 50 percent" (16273). | Barnard, ch 15 | Share of PR lifetime spent waiting for a person, compared with time someone was working on it (review sessions, fix commits). | A baseline for U9 and U13. Barnard's 25–50% has no source. Measure it rather than quote it. |
| Five questions on buffers (15256–15272): are items on time? is the trend worse? what is the recovery plan? is it working? what prevents recurrence? | Smith and Herman, ch 14 | A weekly review-queue check. | Method only. It is part of a solution and should stay off the problem page. |

Delay raises the cost of handling, which matches E14 and U13: "Try to imagine that in production the longer the work order is in the queue, the longer the touch time becomes. In sales, this is the reality." (21108). For PRs: a stale branch needs a rebase, and the reviewer has to rebuild the author's intent. That supports the E14 → U13 link. Opinion, with no data.

### 4. Multitasking quotes

- Barnard (ch 15), on how and when to start changes:
  > "some stakeholders believe that the earlier we start, the earlier we finish—an assumption that is true only when we are not bad multitasking." (15803)

  He proposes testing "that starting new initiatives (that share resources with existing initiatives) sooner will not simply result in both the current and new initiative finishing later" (15803). He refers to chapters 3–5 for evidence. This is the assumption under E13. Opinion.
- Barnard lists "Do too many things at the same time" as an error of commission (16377).
- Barnard's example of a conflict cloud turned into a Strategy and Tactic tree uses "bad multitasking" as the UDE (16680).
- Herman and R. Goldratt (ch 21) give the mutual-wait mechanism:
  > "To complete the task, one needs the input of the other … but since the other is not available (busy on another task), the first resource jumps to another task. When the second resource becomes available, the first one is now busy on the other task, so the second resource jumps again to another task, and so forth. Basically, the two resources are frequently waiting for each other." (21121)

  This is E22, with author and reviewer as the two resources and each round of review as another hand-off.
- They believed they were already prioritising, and were not: "many thought that this was actually a proof that we had managed the bad multitasking because it seemed that we were really focusing on the good opportunities. However, on this point we were terribly wrong." (21123). This predicts that engineers will reject E22 by saying "I review the important ones first". That should be expected as a reservation, not counted as a refutation.
- The root in their CRT is a policy with a positive need behind it: "Salespeople fill the funnel with almost any request" driven by "Ensure enough opportunities" (21135–21137). The software parallel is starting another agent thread to keep delivery up (E13).
- Their fix was a cap on open work: "set a maximum number of open projects (even if it means freezing existing projects). Only when a project is completed is a new project opened." (21181). Results (21239–21243): hit ratio rose from 11% to 40%, sales cycle fell from 32 to 17 days, and average Throughput per order rose from 52% to 68%. These were measured over three months on a rolling five-week average, after cutting 250 open opportunities by 50%. The data is self-reported by one company's CEO. The co-author runs Goldratt Consulting. The authors themselves are "very cautious about concluding the results" (21233). There was no control group, and the chapter reports a side effect: the plant was overloaded and orders were postponed (21267).
- In the addendum, individual pressure does not fix a generic flaw: "When variability in the individual performance … is relatively low, the source of the disruption to flow probably lies in the first path. … trying to motivate, measure, place sanctions, or provide higher rewards to salespeople will most likely amplify frustration" (21348). Opinion. It supports U14 and the rule against blaming people.

## Proposed changes to the tree

These are proposals, to go through the reservation round trip before being applied.

**P1. New root, replacing the removed R1 → R2 path.**

> R9 [root] Each engineer's own tickets are tracked on the board and discussed at standup; reviews of other people's changes are not tracked anywhere.

Links:
- R9 > R2. If each engineer's tickets are visible at standup and reviews are not, then engineers schedule review after their own tickets, because people act on what they think they are measured on where no formal measure exists (Smith and Herman, 14763). This does not depend on individual credit, so it survives the reviewer's report.
- R9 > E22. If only one's own work is tracked, then a review request waits for a gap in that work.

Open reservation (CLR type: something else also causes the effect): R2 may follow from C8 and C15 (the tool does not surface requests) without any tracking asymmetry.

Settling measurement: on teams that list reviews owed at standup or on the board, the median time to first decision should be lower at similar PR volume.

**P2. Reword E13 to state the belief behind it.**

Current: "Engineers start new work rather than wait, and spin up more agent threads instead, so open branches per engineer rise."

Proposed: "When a change is blocked on review, engineers start new work or another agent thread rather than wait, expecting that starting sooner finishes sooner; open branches per engineer rise."

The belief is from Barnard (15803). It can be checked by asking engineers, and it gives E13 a cause other than U1 alone.

**P3. Add the mechanism to the existing link E13 > E22.** Add to its `because` field: "each engineer now has more threads in flight, so the next gap for the other person's request comes later; two people who need each other each switch away while waiting (ch 21, 21121)."

Settling measurement: the output-versus-WIP curve (section 3). The link weakens if merged PRs per engineer keep rising as open branches per engineer rise.

**P4. Settling measurement for U1, E22 and C22.** Use a "waiting for" reason code on every PR past two thirds of a stated turnaround target, with a weekly Pareto (Barnard 16154; ch 21, 21292). This one measurement separates the multitasking explanation (E22, R2) from the time-zone (C22), CI (C23) and unowned-request (C11) explanations. Attach it to the E22 > U1 and C22 > U1 links in `OPEN`.

**P5. Optional new effect, only if a reviewer confirms it.**

> E24 [effect] Being busy on several things in flight is taken as being productive: an engineer with one open change and an empty afternoon is asked what they are working on.

This is the software form of "the perception that any point in the chain must work as much as possible" (21213). R1 > E24 > E13. Open reservation: no source in this range shows the belief in software teams. The tree owner's and manager's belief in multitasking is not evidence for it. Put it to a reviewer before adding it.

**P6. Do not reinstate R1 > R2.** Budd (14147) and the reviewer report agree that team credit is normal and recommended. R1 still feeds E1 and E13 through adoption and merge counts. Leave those links.

**Review process changes** (from section 2): fix the layer numbering in the skill file and the `index.html` comment; add a Layer 1 question ("name the one problem behind these"); add a Layer 2 question per root ("could your team change this without asking anyone above it?"); and add a rule to treat Layer 9 as the last explanation for a rejection.

## What does not transfer

- **Throughput is money.** Throughput dollar-days and value-days need a value per item. A PR has none that anyone records. PR-days weights a one-line fix the same as a feature. Use it as a queue-size signal, not as a priority rule.
- **The constraint resource also produces the input.** In a factory the bottleneck machine does not also feed itself. Here the same engineers write and review (C7). Subordinating to review means fewer authoring hours from the same people. "Protect the constraint from idleness" turns into "protect reviewers from their own authoring work", which has no factory equivalent.
- **No due dates.** Buffer management in ch 14 and ch 15 hangs off a drum schedule or a due date. PRs have neither. Ch 21 hit the same gap ("we do not have a due date that would determine the release point", 21179) and used a cap on open items and a stated standard duration per step. That is the usable precedent: a turnaround target per review step, not a schedule.
- **Software has no cost accounting of this kind.** Ch 13 and most of ch 14 attack absorption costing, standard costs and labour efficiency. Software teams do not absorb overhead into inventory or report labour efficiency per engineer. The nearest equivalents are informal: ticket counts, velocity, "what are you working on". The argument transfers. The specific accounting mechanisms do not.
- **Evidence quality.** None of the five chapters has a controlled comparison. The figures are one company's self-report (ch 21), a company president's conference talk (ch 14, LTI: revenue $260M to $1.2B, RACE under 5% to over 22%, 15343), a literature review of published TOC cases with no reported failures (Mabin and Balderstone, 14703, 15646; selection bias is likely), and unsourced rules of thumb (Barnard's 25–50%, 10% red; Smith and Herman's 20% red-zone arrivals, 15030). Cite them as practitioner claims.
- **Delay effects.** In sales, delay lowers the chance of winning (21108). In review, delay mostly raises rework (rebase, re-reading). A late PR is rarely lost outright, so a dropout-based process like the one at 21286–21296 has no direct counterpart. Abandoned or superseded PRs are the closest.
