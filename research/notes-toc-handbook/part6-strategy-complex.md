# TOC Handbook part 6: chapters 16–19 and 33–37 (strategy, complex organisations, Lean/TOC)

Source: Cox and Schleier (eds.), *Theory of Constraints Handbook*, McGraw-Hill 2010. Line numbers refer to `research/text/cox-schleier-2010-toc-handbook.txt`. Ranges read: 16947–20704 and 34219–37644. Tree: `/tmp/crt-entities.txt` (63 entities, 7 Dec 2026).

Chapters and authors:

- Ch 16, Holistic TOC implementation case studies: Alan Barnard and Raimond E. Immelman (public-sector waste management in four African cities; First Solar).
- Ch 17, Traditional strategy models and TOC: Marjorie J. Cooper.
- Ch 18, TOC strategy: Gerald Kendall.
- Ch 19, Strategy: H. William Dettmer.
- Ch 33, TOC in complex organizations: James R. Holt and Lynn H. Boyd.
- Ch 34, Applications of S&T trees: Lisa A. Ferguson.
- Ch 35, Complex environments: Daniel P. Walsh.
- Ch 36, Combining Lean, Six Sigma and TOC: AGI-Goldratt Institute.
- Ch 37, Using TOC in complex systems: John Covington.

Data vs opinion: almost everything in these chapters is practitioner opinion or illustration. The only outcome numbers are consulting case results (Boeing PCIP, GKN, Norris/AOT, First Solar). None of them is about software or code review.

## Summary

1. The closest match to the review queue is Holt and Boyd's Boeing PCIP case (ch 33). A group that had no delivery commitments to other units released many projects at once, multitasked, and stretched a job of 10 engineer-hours from one month to six. The fix was a measure that makes waiting visible: count the items in progress times the days they have been open. The case supports R2 (no turnaround, no owner) as a cause of E22 and E3, separate from capacity (C5 → E2).
2. Kendall (ch 18) states the test the tree needs. Projects move much slower than their touch time, and he gives two competing explanations: the constraint is the attention of people who appear in no plan, or it is the capacity of one skill group. Adding people helps only in the second case. He recommends a Pareto of what tasks are waiting for. That is the measurement that would separate the capacity branch (C5 → E2 → E3) from the scheduling branch (R2 → E22 → E3).
3. Barnard and Immelman (ch 16) give a method for U14 (delays blamed on people): write a "symptomatic" conflict for the side that suffers the UDE and a "systemic" conflict for the side that gets blamed. They report that one party's systemic conflict is usually the other party's symptomatic conflict. They also describe Goldratt's X-Y syndrome: X improves, and the constraint moves to Y, a neighbouring link. That describes E1 → E2.
4. The AGI chapter (ch 36) supplies a distinction the tree lacks. Under the "relay runner" rule, a worker who is *blocked* moves to the next job and returns as soon as the first job is unblocked. On that reading, an author starting new work while waiting (E13) is not the damage. The damage is that the unblocked item then waits for someone busy on other work (E22, C22).
5. Walsh (ch 35) and AGI (ch 36) give the Lean/TOC wait-versus-touch framing: cycle time = productive time + queue time. Walsh says manufacturing cycle times of "10, 20, or more times" touch time are "not uncommon". He cites his own 2004 paper for this; it is opinion about manufacturing, not data about software.
6. I found no sentence saying "the constraint is rarely where people think it is". The nearest statements are AGI's "The nature of many constraints in organizations is policy constraints" and Barnard's claim that assumptions, more often than lack of resources, block performance.

## Findings with quotes

### 1. Example CRTs, UDEs and core conflicts in organisations

**Holt and Boyd, ch 33: UDEs of complex organisations (opinion, generic list).** Lines 34298–34346. Selected:

- "1. Most of the experts are heavily overloaded." (34298)
- "2. Resources are not available when needed." (34302)
- "3. Much work has to be done by less qualified experts." (34306)
- "4. There are too many needless delays." (34310)
- "8. Sometimes, our very expensive resources are left idle." (34326)

UDE 1 and UDE 8 sit in the same list: experts are overloaded and also sometimes idle. That pairing points to a timing and allocation problem, not a shortage. It matches the reviewer's account that review capacity is usually ample but people are on other work. Mapping: UDE 1 → E2/U8; UDE 2 → C22/E22/U1; UDE 3 → U6/C13; UDE 4 → U1/U13.

**Holt and Boyd, core conflict (opinion, Goldratt's growth-vs-stability cloud).** 34361: "[A] a successful company ... needs to have [B] continuous growth ... must [D] continually acquire additional capability. ... needs to have [C] stable operations ... must [D′] avoid disruptions to the current capability." The cloud maps loosely onto R1 (adopt AI tools to grow output) against U11/U12 (stability). It is too generic to serve as this tree's core conflict.

**Holt and Boyd, why internal requests lose (opinion).** 34487: "transactions and requests between organizational units are not as clearly defined as market transactions and are difficult to prioritize with each unit's market transactions." Same line: "many parts of the complex organization seem to have their own independent performance measurement systems. An example of this is sales measurements (such as keeping the sales funnel full) triggering over-commitment of development resources." Mapping: a review request is an internal request with no defined terms (R2, C11, C14). The reviewer's own assigned work is that person's "market transaction" and wins. R1 is the measurement that drives over-commitment.

**Barnard and Immelman, ch 16: the dual cloud (method, opinion).** 17374: verbalise "both the symptomatic conflicts they experience in having to deal with their UDEs and the systemic conflicts of the part they are blaming for causing their UDEs ... Not verbalizing both conflicts has two major negatives. The distrust between those blaming and those being blamed will continue and it will not be possible to find the 'core conflict'." 17527: "typically the systematic conflict of one stakeholder is the same as the symptomatic conflict of the one they are blaming." 17384: "there is one core conflict for each stakeholder." Mapping: U14 (delays blamed on people). Author and reviewer are the same people in different roles (C7), so the two clouds should converge on one conflict.

**Barnard and Immelman, X-Y syndrome (Goldratt, opinion).** 17072: "even if X was the constraint initially, soon their improvements will be blocked by another upstream or downstream link (Y) ... When Y fails to improve its performance, 'X' will start feeling frustrated and will start fighting the entire system." Mapping: AI tools improved writing (X), and review (Y) now blocks: E1 → E2/E3. The frustration describes U14 and U4.

**Barnard and Immelman, stop list (opinion).** 17786: existing programs "frequently ... fall into the category of 'what should be STOPPED so we can START doing what is really needed now.'"

**Cooper, ch 17, quoting Kerr 1975 (opinion, cited).** 18828: "reward systems that are fouled up in that behaviors which are rewarded are those which the rewarder is trying to discourage, while the behavior he desires is not being rewarded at all." Mapping: R1. Merged PRs are counted. Review turnaround and review depth are not counted.

**Ferguson, ch 34: Goldratt's "engines of disharmony" (opinion).** 35797: "3. People are operating under conflicts." 35805: "5. There are gaps between responsibility and authority." Mapping: the author is responsible for getting the change merged but has no authority over the reviewer's time. The reviewer has authority over the approval and is not responsible for turnaround (R2, C11).

**Covington, ch 37: define the system before looking for the constraint (opinion, with case results).** 37311: "If the system is not defined properly, then identifying a constraint or doing a Thinking Processes (TP) analysis is meaningless." 37322: "GKN had been working on the wrong system—the physical plant location and treating them as independent cost centers." GKN results reported after reorganising into "value lanes" (data, consultant-reported, 37371–37377): net profit +85%, inventory −22%. Mapping: a team that measures each engineer's own output treats each engineer as a separate cost centre (R1). The system that matters is the flow of one change from request to production (U9).

### 2. Multitasking

**Barnard and Immelman, ch 16: the multitasking game (simulation, not field data).** 17469: changing "from a rule of 'multitasking' (based on an assumption that the earlier we start the earlier we finish) to a rule of 'no multitasking' (based on a realization that the later we start the sooner we finish) we can do double the amount of projects in half the time with the same resources." Root cause given: the assumption "the earlier we start the earlier we finish". 18255: the games show "how frequently it is that assumptions block this potential, rather than the lack of resources or starting conditions, which are usually blamed for poor performance." The 2x and half-time figures come from a classroom game.

**Kendall, ch 18: touch time vs elapsed time, and two hypotheses (opinion and one anecdote).**

- 19540: "projects always seem to progress at a rate that is much slower than the 'touch time' or addition of the estimated task times for the critical chain."
- 19542, hypothesis 1: "The constraint is really management/support group attention. That is, the biggest gaps in project execution times are reflected in non-modeled resources, whose time and attention are not visible in any project plan. ... The POOGI process focuses on a Pareto analysis of what project tasks are waiting for." (POOGI: Goldratt's process of ongoing improvement.)
- 19546, hypothesis 2 and the warning: "the biggest constraint is still caused by behaviors and capacity of one project resource group ... The potential danger ... is that the organization assumes that by elevating this resource pool by adding more resources, this will increase the capacity ... If the real constraint is caused by lacking management or support group attention, then increasing the number of active projects without increasing management or support capacity will actually decrease project flow of all projects."
- 19556: "No matter which direction for a solution is chosen, the correct first step ... is to reduce the amount of active project work in progress ... 'Reducing Bad Multitasking.'"
- 19560 (anecdote): an organisation "cut their number of active projects in half, only to have the CEO remark that no one saw any effects. ... All the resources were already so busy on the first 11 of their top 40 projects that no tasks on the other active projects were being worked on." 19562: freed resources must be moved onto the remaining projects, otherwise "the benefit of freezing is moot."
- 19578: "not assigning new work to a resource until a task is completely finished prevents multitasking—one of the biggest wastes of resources."

Mapping: in this tree, the reviewer's attention is the "non-modeled resource". Review is in nobody's plan (R2). Hypothesis 1 corresponds to R2 → E22 → E3, and hypothesis 2 to C5 → E2 → E3. The CEO anecdote warns that capping open PRs alone does nothing unless reviewer time moves to the PRs that remain.

**Holt and Boyd, ch 33: Boeing PCIP (Product Cost Improvement Program, an engineering group that evaluates cost-saving proposals).**

- Mechanism (opinion), 34781: "Without real delivery commitments, it is easy for the group to release many projects into the system and, due to multitasking, take a long time to complete projects."
- Numbers (illustrative; the text says "assume"), 34812: "If an engineer starts the project today and pushes all of the necessary reviews, approvals, and other interactions with other units, the project will require 10 hours of PCIP engineer time and can be completed in one month. Without diligent follow-up and focus on this project, however, significant multitasking with its attendant switching costs and lead-time effects can occur. ... the project can easily take six months or longer to complete and may take 15 hours of engineer time."
- Measure proposed, 34804: for groups that handle "small projects, assignments, papers, or mental tasks ... count the number of such items in progress and measure how long they take to complete." 34810: "The longer the projects, assignments, papers, or mental tasks are held in the system, the larger the value of IDD." (IDD: inventory dollar-days, the value of work in progress times the days it has been open.)
- Results (data, consultant-reported, cited to Mortenson 2002 and Chambers 2003), 34814: Throughput (net cost savings) of more than "$62 million, a 500 percent increase over similar periods before T/D and IDD were implemented. In addition, flow time decreased by 50 percent". The group manager said "all of the group's prior measures could be eliminated because T/D and IDD were all they really needed". (T/D: throughput per day.)

Mapping: the mechanism in 34781 is R2 → E22. A work unit with no commitments to others has a queue with no turnaround, and multitasking follows. The illustrative 10 hours of touch time inside 1 to 6 months of elapsed time has the same shape as "waiting dominates touch time in review". The book's remedy is a WIP-age measure ("PR-days open"), which targets C8 ("the tool shows no wait time").

**Holt and Boyd: commitment measures should not punish (opinion).** 34739: "The purpose of measuring TDD is not to punish or reward unit management but to tell upper management where attention is needed. ... Units with the highest TDD should not be punished." (TDD: throughput dollar-days, the value of a late handoff times the days late.) 34687: "A unit that incurs TDD will not automatically receive additional resources. The first question ... is why the unit manager has committed to deliver things that the unit does not have the capacity to deliver." Mapping: a review turnaround commitment fixes R2 without feeding U14 only if the measure goes to the team, not to individual reviewers.

**AGI-Goldratt Institute, ch 36: the relay runner rule (opinion).** 36731: "When work is present, the operator works head down at a fast pace ... until the work is completed or he is blocked. Should the operator become blocked, he works on the next sequenced job until the previous work becomes unblocked. ... early finishes are passed on immediately." 36727: under work-to-schedule rules, "the student syndrome and Parkinson's Law" appear. Mapping: switching to other work while blocked is allowed under this rule. Bad multitasking is when an unblocked item waits because its owner is on something else. For an author waiting on review, starting another thread (E13) matches the relay-runner rule. The loss comes when the review returns and the author is deep in another thread, or the request arrives while the reviewer is busy (E22, C22). This narrows the claim that multitasking is the cause: the destructive part is that returning work has no priority over current work.

**Kendall: flow doubling overloads the person who fixes problems (opinion, worked example).** 19992: "if a shop floor lead hand is used to personally deal with 10 problems a shift, and flow doubles without changing quality processes, now that same individual is trying to cope with 20 or more problems per shift. As flow increases, without increasing machine capacity or work force, the ability to deal with some underlying problems can create a bottleneck." Mapping: E1 + C5 → U8 (senior engineers repairing others' changes). This passage supports the capacity branch for the few people who judge risky changes.

### 3. Capacity constraint vs policy constraint

- AGI, 36657: "The application of these steps in a situation where the system constraint is physical is usually obvious and straightforward. However, often it is not a physical constraint. The nature of many constraints in organizations is policy constraints. In that case, the Five Focusing Steps break down into three questions" (What to change, what to change to, how to cause the change). Opinion.
- Barnard and Immelman, 18255 (quoted above): assumptions, more often than "the lack of resources", block performance. Opinion.
- Kendall, 19542–19546 (quoted above): the only passage in my ranges that gives a test. Pareto what tasks are waiting for. If they wait for attention, adding resources or work lowers flow.
- Holt and Boyd, UDE 1 and UDE 8 together (34298, 34326): overload and idle time in the same expert pool. Overload and idle time together suggest a timing or policy constraint, not a capacity one.
- Walsh, 36222: "the most fertile area for reducing cycle time is not in improving the time to perform the task but rather reducing the queue." 36113: "variability ... causes major impact to the work schedules, which become the single greatest contributor to the resource queue." Walsh separates Type 1 (variability inside the task) from Type 2 (variability mostly in the queue). Review looks like Type 2 for small PRs and Type 1 for large or unclear PRs (U2, E8).
- Covington, 37276 (data, consultant-reported): "Reduced rework from a 50 percent rework rate to a 10 percent rework rate in several product lines (thus gaining additional constraint capacity for free)." Mapping: each extra review round (E21, U13) uses reviewer capacity, so cutting rounds adds capacity without adding reviewers.
- Covington, 37521 (case): exploiting the constraint meant moving non-constraint work off it. A new COO took "legal matters and minutia of day-to-day operations, freeing the Bishop". Mapping: if a few senior reviewers are the real constraint (C5, U8), exploit them by moving mechanical review (E10) and non-review duties elsewhere before adding reviewers.
- Cooper/Kerr and First Solar (18045): the CEO refused new accounting rules "insisting that it would introduce a policy constraint". This shows a policy can be judged by its effect on throughput. It does not give a test.

I found no statement in these ranges that the constraint is usually somewhere other than where people believe. Covington's bishops named the constraint at once (37483: "The team did not even hesitate ... They even mentioned that this is the case in 9 out of 10 churches"), so that case shows the opposite.

### 4. Lean/TOC: wait vs touch time

- Walsh, 36103–36105: task time = "set-up time plus work time plus set-down time plus resource queue time. ... The queue time or white noise is the time when no value-added or productive time is being realized. ... The accumulative effect of productive time plus queue is equal to the total cycle time." Definition.
- Walsh, 36144: "It is not uncommon to schedule the manufacturing cycle time with 10, 20, or more times than the actual touch time (Schragenheim and Walsh, 2004)." Opinion, manufacturing only.
- Walsh, 36224: simplified DBR (Drum-Buffer-Rope scheduling) loads the constraint "to no more than 85 to 90 percent". Rule of thumb, opinion.
- AGI, 36494: "Waiting—time when no value is being added to the product or service." 36546: value stream mapping separates "value added (VA) and non-value added (NVA) activities". Neither chapter names "flow efficiency" or "value-added ratio", and neither gives a ratio for knowledge work.
- AGI, 36700–36706: the TOC "unbalanced line" keeps protective capacity on non-constraints. Lean's balanced line treats spare capacity as waste and works "when there is little or no variation". Mapping: a team where every engineer is fully loaded with their own agent work (E13, E18) is a balanced line. Every review request then waits, because nobody has slack.
- Holt and Boyd, 34525–34533 (Goldratt's reading of Ford and Ohno): "Improving flow (or equivalently lead time) is a primary objective ... a practical mechanism that guides the operation when not to produce ... Local efficiencies must be abolished." Mapping: R1 measures local efficiency (output per engineer). C2 means there is nothing that tells authors when not to produce.

## Proposed tree changes

1. **Add link R1 → E22.** Holt and Boyd 34487 and Kerr 18828: work that is measured (own output) beats internal requests that are not measured (review). The tree already has R1 → E13 and R2 → E22. Without R1 → E22, the reason reviewers choose their own work first is missing.
2. **Reword R2, or add a condition beside it:** "Review has no commitment date and no measure: no one tracks how long a PR has been open or waiting, so waiting has no cost to anyone." Source: PCIP, 34781 and 34804–34810. Link it to E22 and U14. C8 covers the tool UI. This entity covers the team's measures.
3. **Narrow E13 using the relay-runner rule (36731).** Proposed wording: "Engineers start new work while waiting, and do not drop it when the review or the change request comes back, so returned work waits behind current work." That keeps E13 → E22 and makes clear what goes wrong. Starting other work while blocked is not the defect. Keep E18 as is.
4. **Add a diagnostic node, or a note on E3, that tells the two branches apart.** Following Kendall 19542: for a sample of waiting PRs, record what each was waiting for. Categories: (a) qualified reviewer busy reviewing other PRs, which supports C5 → E2; (b) reviewer on own work, in a meeting or offline, which supports R2/C22 → E22; (c) author not responding, which supports E13 → E22. If (b) and (c) dominate, E2 should be weakened to "in a few areas" and the scheduling branch should carry the main weight.
5. **Add link E1 → U14 (X-Y syndrome, 17072).** Authors whose writing speed rose see the reviewer as the obstacle.
6. **Add link E21 → E2.** Each extra round consumes qualified-reviewer capacity (Covington 37276: lower rework rate = "constraint capacity for free"). Today E21 reaches only U13.
7. **Add a note on C13 (AI reviewers) from Kendall 19546.** If the constraint is attention, adding review capacity (bots) does not shorten the wait. C13 → U6 and C13 → E21 already say it may add load. No new link is needed, but the explanation belongs in the writeup.
8. **Candidate core conflict, built with the dual-cloud method (17374, 17527).** A: the team delivers changes quickly and safely. B: I deliver my own assigned work, which is what I am measured on (R1). C: my teammates' changes get through review. D: I stay on my own work, my agent threads and my next ticket. D′: I drop my work to review or respond when a PR is handed to me. The author's symptomatic cloud and the reviewer's systemic cloud are the same cloud with roles swapped, because of C7. The assumption under B–D is "my contribution is measured by what I produce, not by how fast what others produce gets through". That assumption is R1. This would make R1 plus R2 the core, with C5 as a real but local capacity limit.

## What does not transfer

- **Separate resources vs the same people.** Kendall's freeze-WIP rule and DBR assume the constraint resource is distinct from the people feeding it. In this tree, authors and reviewers are the same people (C7). Freezing authoring frees reviewer time, but it also stops the writing the organisation is paying the AI tools for (R1, U12). Concentrating freed resources (19562) means moving the same engineers from writing to reviewing.
- **Relay runner assumes one job stream.** The relay-runner station has a sequenced queue of one kind of work. An engineer has their own tickets, several agent threads and incoming reviews, with no sequencing rule across them. That missing rule is R2. The book's rule therefore describes the target state, not the current one.
- **Touch-time ratios are manufacturing.** Walsh's "10, 20, or more times" refers to scheduled manufacturing cycle times, is cited to his own paper, and is not measured data. Use the review-specific research for the ratio. Use the book only for the definition (cycle time = touch + queue).
- **PCIP numbers are hypothetical.** The 10 hours / 1 month vs 15 hours / 6 months figures are an "assume" example. Only the 500% and 50% results are reported outcomes, and they come from consultant and company sources (Mortenson 2002; Chambers 2003), not an independent study.
- **The multitasking game's "double the projects in half the time"** comes from a classroom simulation. Do not cite it as a field result.
- **TDD and commitments.** TDD needs promised handoff dates between separately measured units. Review across team boundaries (C14) fits. Review inside one team has no unit boundary, so a per-PR turnaround target would be a commitment by individuals. Holt and Boyd (34739) warn against punishing individuals for estimate misses, because it makes them pad estimates.
- **Physical vs judgement capacity.** Covington's furnaces and forges have fixed, known capacity. A reviewer's capacity depends on change size and clarity (U2, E8, E15). So C5 is partly a capacity limit and partly a consequence of how changes are written. The book's capacity/policy split is cleaner than review allows.
- **Lean "waiting" waste** covers inventory that sits. It says nothing about a PR that waits while its author's context decays, or about the rebase and conflict cost that grows with age (E14). The software cost of waiting is higher than the manufacturing analogy suggests, and the book gives no figure for it.
