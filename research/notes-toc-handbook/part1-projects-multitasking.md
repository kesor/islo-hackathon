# TOC Handbook (Cox and Schleier 2010), lines 2179–7342: multitasking and the review queue

Source: `research/text/cox-schleier-2010-toc-handbook.txt`. Line numbers are lines in that file. Chapters read in full: 1 (Goldratt), 2 (Ed Walker), 3 (Charlene Spoede Budd and Janice Cerveny), 4 (Realization Technologies, a Critical Chain software vendor), 5 (Rob Newbold, ProChain, also a vendor), 6 (AGI-Goldratt Institute, a consultancy). The chapter 4 endnotes (line 49889 onward) were also read, because the chapter's definition of multitasking is in endnote 4.

## Summary

None of these chapters treats multitasking as a root cause. Walker, Budd/Cerveny and Realization each derive it from policies: measuring people on utilisation or on their own task dates, releasing work as soon as it is funded or someone is free, and having no single priority system, so the loudest requester wins. Each chapter then gives it several effects: longer elapsed time per task, lower quality, waiting at hand-offs, and set-down and pick-up time. For the tree, that supports adding multitasking as an explicit intermediate effect with several causes and several effects, plus one or two policy roots that the tree lacks today: no limit on open work, and individual measures that give no credit for reviewing. The chapters supply mechanisms and vendor-reported case results. They contain no worked numeric example of multitasking itself: the "Wafer Experiment" that would show one lives on a website, not in the text. The best match to the reviewer feedback ("capacity is ample; reviewers are on other work and don't know they're needed") is CCPM's resource-buffer notification. A named person is told ahead of time that a hand-off is coming and is expected to set down current work and take it. The tree has the missing-signal side of this (C8, C11, C15) but no entity for the missing priority rule.

## Findings

### 1. Definition and mechanism

- Realization, chapter 4 endnote 4: "Multitasking is shuttling between tasks without finishing either, and hurts the quality of work because people lose concentration." (49889)
- Walker: resources "multitask (start one activity, stop, start another, stop, start another, stop, go back to the first, stop, go to the third, etc.) across activities, which generally extends the activity and completion times of each activity significantly and possibly delays the completion of one or more projects. This multitasking undoubtedly affects project quality as well." (2969). This is his assertion; he gives no data.
- Budd/Cerveny on why people do it: "Scheduling a resource to work on more than one task at a time can easily result in the resource multitasking in order to show 'progress' on all assigned tasks." (4259)
- Budd/Cerveny on scale: "Human resources may be assigned to three to five major projects, sometimes in addition to their functional duties." Official estimates "generally are two or more times their estimated dedicated durations." (3977). They state both as observations and cite no source.
- Budd/Cerveny on where padding goes: "about half of a task's 'safe' time … is there to cover interruptions, surprise rework, urgent unanticipated assignments, and task estimation error." (4039). This is a rule of thumb.
- Budd/Cerveny on switching cost: "most people realize that they are more productive when they concentrate their effort on one task (Rubenstein et al., 2001; Shellenbarger, 2003, 169)." (3979). The cited study is Rubinstein, Meyer and Evans 2001 on task-switching cost (4946). The chapter quotes no numbers from it.
- AGI on waiting: "when a task is interrupted and waits for a resource that is pulled away to work on other tasks at the same time, the task experiences waste in the time it waits … This is often the case when a resource is multitasked (Fig. 6-9)." (7103)
- AGI on hand-off waiting: "when a predecessor task completes its work, but does not pass on that work to the successor task. The successor task experiences waste by waiting for its handoff." (7105)
- AGI on switching cost: "when a task is multitasked, time is required for setting the task down and/or picking it back up. This time is all non-productive from the task's viewpoint" (7133)
- AGI on variability between people: "This variability is often reduced when each resource is allowed to focus on a task without multitasking." (7220). This is their opinion.
- Realization on quality: unsynchronized priorities "can cause the individual resources to multitask, which results in lower quality." (5101). They also say metered release cuts "the rework, errors, and multitasking that emanate from" starting before requirements are defined (5855).
- No worked lead-time example. Budd/Cerveny point readers to an online "Wafer Experiment" that "compares traditional multitasking on three projects with the CC approach" (4326, 4875). Its numbers are not in the book text. Walker's numeric thought experiments ("gedankens") quantify resource contention and scheduling to the calendar, not multitasking.

### 2. Numbers that bear on hand-offs and priority (Walker's thought experiments, not field data)

- Priority choice on a shared resource: the path planned at 26 periods finishes "in period 39" if one activity gets the shared resource first, or "period 35" the other way round (3210). With no priority rule, contention adds 9 to 13 periods to a 26-period plan, and which of the two you get depends on who goes first.
- Starting each step on a calendar date instead of when the previous step finishes: three activities of expected duration 4 each take "an actual expected duration of 13.11 periods" instead of 12 (3126–3131). The mechanism: "optimistic completion times are leveraged only by the last activity" (3131).
- Padding plus calendar scheduling: 12 periods with no padding and relay start; 12.67 with calendar starts; 13.33 with 25 percent padding and calendar starts; a planned 15 that is then "beaten" (3146–3152). The plan that looks best on paper is the slowest in fact.
- Walker states the analogous point in practice: "Seldom, however, can a resource immediately reschedule what it is doing to start an activity early unless given warning." (3400). This is the CCPM case for advance notice.

### 3. How the writers classify multitasking: an intermediate effect of policy

- Walker, Guideline X: "measuring resource managers by resource utilization creates inflated activity time estimates, timing issues in the use of resources, multitasking within and across projects, and ultimately project lateness." (2904)
- Walker, the conflict behind it: "The resource managers must have the resources available for the projects" versus "The resource managers must keep their resources busy." (2967). Walker phrases it as a TOC conflict cloud.
- Walker on the absent priority rule: the resource manager "usually responds to the squeaky wheel, the project manager who yells the loudest, instead of having a formal mechanism for prioritizing activities" (2969)
- Walker on root location: behaviours "are driven by policies and measures" (3511); "Underlying conflicts among the goals and measures of managers create many of the surface problems" (3517)
- Walker, Guideline III: "Recognize that 100-percent resource utilization may be counter to the objectives of the project and the organization goal." (2890). Guideline XII: "Recognize that not all projects can start as soon as possible. Projects should be pipelined based on the capacity of critical resources" (2908).
- Budd/Cerveny on release policy: "new projects are entered into a system as soon as they are funded" (3966); many organisations "simply cram as many projects as possible into the system … The assumption that an early start makes possible an early finish is incorrect." (4324)
- Budd/Cerveny name the same belief earlier: "The generally held erroneous assumption that an early start helps ensure an early finish" (4124)
- Budd/Cerveny on management attitude: multitasking "is rampant in multi-project environments, and generally is highly valued by management" (4326)
- Realization on WIP as the driver: "When too many projects are in execution compared to available capacity … it automatically causes execution priorities to become unsynchronized." (5099); "The higher the WIP, the smaller the chances that task priorities will be synchronized!" (5103)
- Realization's reinforcing loop: "As these wait times accumulate, projects become late, firefighting starts, and resources are pulled in multiple directions at once. Priorities keep changing and people are forced to multitask." (5074). The waits listed include "Waiting for resources because they have been assigned to other tasks" and "Waiting for specifications, approvals … because the supporting resources … were busy elsewhere" (5056, 5058).
- Realization on individual task measures: under task-level accountability, resources "have an incentive to work on easy tasks—tasks that will help them beat or meet their estimates—instead of working on tasks that are most critical to the project." (5126)
- Realization on plan granularity: "Too many tasks in a project plan induce multitasking" (5412)
- Goldratt, chapter 1, does not mention multitasking. Three of his lines support the policy reading:
  - "Tell me how you measure me and I will tell you how I will behave." (2289)
  - "For the non-constraints, 'more is better' is correct only up to a threshold, but above this threshold, more is worse." (2252)
  - "The number one reason for not doing what should be done is doing what should not be done." (2268)
- Outside my range, but relevant: chapter 15 calls it "The original UDE (bad multitasking)" (16680). It also says the "earlier we start, the earlier we finish" assumption is "true only when we are not bad multitasking" (15803). Chapter 21 describes two people who each need the other's input and keep switching to other work, so "the two resources are frequently waiting for each other" (21121). That is E22 almost word for word. Whoever reads those chapters should check them.

The writers place multitasking in the middle of the chain. Policies on WIP release, utilisation and task-date measures, and the lack of a single priority produce it. It then produces long elapsed times, waiting at hand-offs, quality loss and padding. Chapter 15 labels it a UDE because people can see and complain about it, while the causes it lists are policies.

### 4. Remedies (CCPM rules)

- Pipelining: "Limit the number of projects being run at a time … Any extra projects will only spread resources more thinly and destroy synchronization. Enforce this rule even if it means leaving some resources idle!" (5105, Realization)
- Transition: "Put 25 to 50 percent of the workload temporarily on hold" (5355, Realization)
- Full kit: "no task should be started unless all required materials are available and the task is at the start of a FIFO work queue" (4082, Budd/Cerveny). Full kitting is "clarifying requirements, getting sign offs, staging of materials" (5363, Realization).
- Finish-before-start: "once a task is begun, it should be completed before another queued task is begun." The most important exception is "when the resource is required on a CC task" (4280, Budd/Cerveny).
- Notification ahead of hand-off: "a resource that is assigned to a task on the Critical Chain immediately begin that task as soon as the preceding task is completed. CC uses a notification system that informs the next resource" (4270). Resource buffers "do not have any task time: they are communication tools" (4278). The notice should give time to "'set down' his or her current work in an orderly fashion" (4280). "Some project members will have comparatively inflexible line duties and will require more set-down and set-up time" (4635).
- Relay race: resource managers should "Emphasize fast turnover of work (analogous to relay race transfers) when a task is completed" (4790). Newbold: "Perform work as a relay race ('get it, work it, move it'), not a train schedule." (6087)
- One priority system: "Prioritize tasks according to buffer consumption … When every person and department follows these priorities, they are all synchronized" (5145, Realization). Budd/Cerveny: "It does not make sense to permit, by default, the setting of priorities by a resource manager or other person who may not have a global perspective" (4337).
- Team measures: "Direct all performance evaluation, positive and negative, to the project team, not to individual project team members." (4756); "Include team performance on projects assigned to individual resources in their overall evaluation." (4794)
- Work outside projects: "Up to 10 to 50 percent of work … does not come from projects … it just lands on people's desks." (5827). At about 10 to 15 percent, use "a central gating and dispatching mechanism" (5829). Above 20 percent, "dedicate capacity for it", for example "a rotating pool … for only a few weeks at a stretch" (5831). Review is work of this kind.
- Planned slack on specialists: specialists show as "20 to 30 percent utilized … Keeping their planned workload at 20 to 30 percent is a good practice" (5580, Realization opinion)

### 5. Case results (vendor and consultant reports, no control groups)

- Pharmaceutical company, after the WIP-reduction step: "finished 11 projects compared to 6 projects in the prior 8 weeks" (5371)
- Military testing organisation: "Within three months, the organization was delivering 25 percent more projects, with 30 percent reduction in cycle times … the goal of 40 percent increase in Throughput was realized in eight months." (5322)
- Aircraft depot: active aircraft in sheet metal went "from four to three" with overtime. The sheet-metal phase went "from 65 days to 47 days" (5560). This is the clearest WIP-down, lead-time-down data point in the range, but overtime was added at the same time.
- Food packaging: "Throughput from 72 sales projects per year to 116, and then from 116 to 171" (5230)
- IT provider for telecoms: "14 percent higher revenue per person and 20 percent shorter project durations" (5242)
- Warner Robins Air Logistics Center (US Air Force repair depot): "reducing the number of in-service planes from 12 to 7" without added resources (3490). This was published in Interfaces (3825).
- Failure rates: before Realization's process, "roughly only one-third" of adopters saw significant gains and "one-third … failed to take off" (5934). Newbold quotes Gupta (2005): "15% of the implementations failed to take hold[,] despite initial successes[;] 15% … failed to even take off" (6122). He also quotes Retief (2009): "most [Critical Chain] implementations have failed after the person driving the process has moved on" (6124).
- Concentration on a few people: "one is loaded 170 percent, while the other is loaded only 30 percent" while the group's load reads 100 percent (7161, AGI illustration, not data)

### 6. Other mappings to the review queue

- Reviews late in the flow: AGI calls a "review that generates a 'looping' back or rework loop … later in the process than it should be" transportation waste (7107). This maps to C24 and E16.
- Excess reviews: "inserting excessive or redundant reviews and sign offs" is non-value-added processing (7135). This maps to R3.
- Unrelated edits: in software, "the resources are asked to update the programming in the same part of the code for an additional need that is not associated with creating value for the project at hand." (7137). This is U5.
- Unclear "done": "people don't know what 'done' means … That can lead to quality problems when work is handed off before it is ready" (6667, Newbold). This maps to E15.
- Polishing (Parkinson's Law): "if work on a task proceeds extremely well … there is a tendency among some resources to continue improving the completed work" (4003). The authors add: "(In our experience, this is especially true on software projects.)" (4005). This is a weak match to E21, where review rounds keep finding something to fix.
- Student syndrome: people start "the last possible minute" before a due date (3989). It needs a due date. Review has none (R2, C8), so the trigger is the chat reminder (U4) rather than a deadline. This is my reading.
- Sandbagging (holding finished work until the due date, 3995) has no clear counterpart here: authors want their PRs reviewed.

## Proposed tree changes

1. **Add E24 [effect]: "Each engineer has several items open at once (their own agent threads, their own pull requests waiting on fixes, and review requests from others) and switches between them before finishing any one, so a pull request's elapsed time is many times the minutes anyone spends on it."**
   - Observable: open authored PRs plus pending review requests per engineer, and active minutes against elapsed time per PR.
   - Make it an effect, not a UDE or root. Walker (2904), Budd/Cerveny (4324) and Realization (5099, 5126) all derive it from policy.
   - Its weight comes from fan-out. Inbound: E13, C7, R2, and the new R9 and R10. Outbound: E22, E18, E9, U1, U13, E14.
   - Links (cause>effect):
     - E13>E24. If engineers start more agent threads instead of waiting, then each has more items open at once, because a new thread does not close an old one.
     - C7>E24. If every engineer is both author and reviewer, then review requests join their own work in the same queue, because the same person holds both.
     - R2>E24. If review has no owner and no turnaround, then each person orders their own queue, and own work goes first. Walker calls this deciding by "the squeaky wheel" (2969).
     - E24>E22. If each person is switching across many items, then a hand-off waits for the other person's next gap, because each takes the next item only when they put one down (7103, 21121).
     - E24>E18. This replaces or adds to E13>E18: attention per change falls because it is split (49889).
     - E24>E9. If reviewers switch between items, then review depth falls, because "people lose concentration" (49889, 5101).
     - E24>U1 and E24>U13: waiting time per hand-off.
     - E24>E14: branches stay open longer.
2. **Add R10 [root]: "Nobody limits how many changes a team or a person has open at once: new work starts whenever someone has a free moment or a new idea, and nothing is held back to finish what is open."**
   - This is the pipelining gap (5105, 2908, 3966).
   - Links: R10>E13, R10>E24, R10>E3.
   - Record this assumption on U1>E13: "engineers believe that starting another thread while they wait finishes work sooner". Budd/Cerveny call that belief "incorrect" (4124, 4324).
3. **Add R9 [root]: "Engineers are judged on the work they finish themselves (their tickets, their merged pull requests); time spent reviewing others' changes and how long teammates wait do not show up in that judgement."**
   - Basis: Walker Guideline X (2904), Realization's "incentive to work on easy tasks" (5126), and Goldratt's "Tell me how you measure me" (2289).
   - Links: R9>R2 (review goes after own work), R9>E13, R9>E24.
   - R1 covers leadership's view of the team. R9 is the individual measure that makes review a low priority. If the owner thinks R1 already covers it, reword R1 to include it instead of adding R9.
4. **Make the loop explicit.** U1>E13>E24>E22>U1 is a reinforcing loop. It matches Realization's "wait times accumulate … people are forced to multitask" (5074). Two of these links (E13>E24, E24>E22) are new. Show the loop in the diagram: it is the argument for why multitasking does more damage than any single link suggests.
5. **Reword C15 or add a link C15>E22.** C15 should name what is missing: no advance notice to a named reviewer that a hand-off is coming, so nobody sets work down to take it. This is CCPM's resource buffer (4270, 4278, 3400). It matches the reviewer feedback that reviewers "don't know their review is needed".
6. **Reservation on E2 (demand exceeds who can judge).** Reviewer feedback says capacity is usually ample. AGI's 170/30 split (7161) shows how the average can look fine while one or two go-to reviewers are overloaded. Suggested rewording: "Review requests in an area concentrate on one or two go-to reviewers, whose load is far above the team average even when the team's total review time would be enough." Keep E2's links but treat this as the condition that makes E2 true. If data shows no concentration, cut E2's weight and let E24 carry the queue.
7. **Optional, lower confidence.**
   - Add link C24>R3 or C24>E8 with AGI's "review later in the process than it should be" (7107) as the reasoning.
   - Cite 7137 under U5.
   - Cite 6667 under E15.

Of these, items 1, 2 and 4 would most strengthen multitasking's place in the tree. Item 1 gives it a node, item 2 gives it a policy root, and item 4 shows it feeding on itself. Keep it as an effect. In TOC logic a root is something you can change directly by policy. You cannot tell people to stop multitasking: the CCPM chapters change WIP release (5105), priority rules (5145) and measures (4756) and expect multitasking to fall as a result (5546).

## What does not transfer

- **Task size and wait share.** CCPM tasks take days to weeks, and multitasking stretches the work itself. A review takes minutes to an hour and the wait is days (U1). In review, multitasking hurts mostly by adding queue time at each hand-off, not by stretching touch time. This makes the hand-off argument (7103, 7105, 21121) stronger and the "task takes longer" argument (2969) weaker.
- **Agent threads.** An agent works while the human does something else, which looks like good parallelism. The TOC harm applies to the shared resource, here the engineer's attention for reading diffs and answering reviews. Running several agents is bad multitasking only to the extent that it adds items to that attention queue. I think this is the right reading, but the book does not address it.
- **No plan, no critical chain.** CCPM's notify-and-drop rule depends on knowing which task is on the critical chain and on buffer status. A reviewer has neither. A software team would need a stand-in such as queue age or "blocks a release". The book offers no such rule for many small, unplanned items. Chapter 4's non-project-work gating (5829–5831) is the closest fit.
- **Estimates, padding, student syndrome, sandbagging.** These assume each task has a promised duration. PRs and reviews carry none, so most of chapter 2's padding thought experiments and chapter 3's buffer arithmetic do not apply. Student syndrome needs a deadline. Review has none, so the trigger is a chat reminder (U4), and that is my inference.
- **Finish-before-start against review latency.** CCPM's rule tells the reviewer to finish their own task before starting another, except for critical-chain work. Applied without that exception, it delays reviews further. The book handles the conflict with the critical-chain exception plus advance notice (4280, 4635). A team needs to decide whether review counts as that exception. I think a fixed review slot or a rota (5831) is the closer fit than interrupting on demand, but that is my opinion, not the book's.
- **Evidence quality.** The case numbers come from vendors and consultants reporting their own clients (Realization, ProChain, AGI). There are no control groups. Several results bundle WIP cuts with overtime (5560) or other changes. Walker's numbers are thought experiments. The only peer-reviewed result cited in this range is Warner Robins (3825). The book's switching-cost claim cites Rubinstein et al. 2001 but quotes no figure from it.
