# TOC Handbook, part 3: daily management (ch. 24) and personal productivity (ch. 38)

Source: Cox and Schleier (eds.), Theory of Constraints Handbook, McGraw-Hill 2010. Text file `research/text/cox-schleier-2010-toc-handbook.txt`. Line numbers below refer to that file.

- Ch. 24 "Daily Management with TOC", Oded Cohen, lines 23945–26466.
- Ch. 38 "Theory of Constraints for Personal Productivity/Dilemmas", James F. Cox III and John G. Schleier Jr., lines 37645–38583 (the Goldratt bibliography starts at 38589).

Tree checked against: `/tmp/crt-entities.txt` (63 entities, 117 links, 7 Dec 2026).

## Summary

Neither chapter has data on multitasking. Cohen (ch. 24) does not discuss multitasking at all; his chapter teaches clouds (inner dilemma, day-to-day conflict, fire-fighting, UDE, consolidated), negative branches and IO maps, using invented or fictional examples. Cox and Schleier (ch. 38) give multitasking a one-line definition and several rules ("do not multitask on important tasks"), with one mechanism (the setup work is repeated on every restart) and one unsourced ratio (1 hour of focused work vs 4 hours of office time). They send the reader to the project-management chapters 3–5 for the actual argument (38178). The good-vs-bad multitasking distinction, buffer status as the single priority, full kit and daily buffer meetings are not in these two chapters.

What these chapters do give the tree:

1. Ch. 38's own personal-productivity rules, if every engineer follows them, produce E22. "Try to finish what you are doing before starting the new activity" (38080), "Eliminate or screen interruptions" (38282) and "have the next highest priority activities available" (38260) make a review request wait until the reviewer's current task ends, and make the next task they pick one from their own list. This is the mechanism behind the reviewer feedback (capacity ample, people busy and unaware), and it is a different mechanism from the setup-cost argument the authors give against multitasking.
2. Ch. 38 exempts tasks with wait time from the single-tasking rule (38076). Running several agent threads is that case, so E13 is locally sensible by the book's own rule; its cost shows up downstream (E22, U1), not in the engineer's own day.
3. Cohen's UDE syntax rules (25118–25138) say a UDE must not blame anyone and must not be a speculated cause. "Engineers multitask" fails both. Multitasking belongs in the tree as an intermediate effect driven by R1, R2, C2 and the personal rules above, not as a UDE.
4. Cohen's fire-fighting cloud (24807–25091) fits U4 (chat reminders): the chat ping is the emergency workaround, and his stated direction is to turn the emergency workaround into the procedure (24987–24989).
5. A reviewer's inner-dilemma cloud in Cohen's format is drafted below.

## Findings with quotes

### Ch. 38 (Cox and Schleier): multitasking definition and mechanism

Definition, the only one in either chapter (opinion, no data):

> "moving back and forth across several different tasks at one time" (38178)

The authors do not argue it here: "We discussed the problems of multitasking ... in Chapters 3, 4 and 5 on project management." (38178)

Mechanism, setup repetition (opinion):

> "Eliminate multitasking as much as possible. Start and finish a task; the preparation for completing a task in many cases exceeds the time to complete the task. Starting over requires repetition of this timely preparation." (38298)

Exception for wait time (opinion), the closest the chapter comes to a "good multitasking" case:

> "In this planning, avoid multitasking; focus on one task at a time. Unless wait time is involved in an activity, focusing on one activity at a time usually reduces the time involved and improves the quality of the activity." (38076)

Number, unsourced (anecdote):

> "many get to the office early so that they have quiet time to work before the chaos begins. In this manner, they complete 1 hour of focused work, which may have taken 4 hours of normal office time." (38524)

Other rules (opinion): "Do not multitask on important tasks. Eliminate distractions." (38138, repeated 38218); "Do not start too many different and unrelated activities at one time." (38178); "Turn off your cell phone ... This helps prevent multitasking." (38222).

Root the authors name for lost focus (opinion): unresolved conflicts, not organisational policy. "Conflict is a major obstacle draining the motivation, concentration, and energy, and thus increasing the time and effort required to complete even the simplest tasks." (38522). Also "Gain control—most individuals plan well, but they fail to execute." (38288). The chapter treats multitasking as a personal discipline problem. It does not name measures or pressure to start as causes.

### Ch. 38: priority between own work and a request from someone else

The chapter's one example of the reviewer's situation is a boss's request against the reader's own plan, decided by the individual case by case (illustration):

> "you are delayed because your boss asks for your help with a problem. You weigh the situation of heading to the cleaners versus helping your boss—priority control." (38094)

Rule for incoming requests (opinion):

> "Interruptions happen; try to reduce the possibility of them occurring. Sometimes an interruption is important and you have to reprioritize your activities. Try to finish what you are doing before starting the new activity." (38080)

> "In many situations, you do not question interruptions to your plan. ... Avoid interruptions and certainly question them." (38052)

> "The most effective way to control interruptions is to remove yourself from environments that permit them." (38054)

Applied to review: a review request is an interruption under these rules. The engineer who follows them finishes the current task, screens notifications, and looks at the request in the next gap. That is E22 and C15 described as advice.

### Ch. 38: personal buffer management (the buffered to-do list)

The "buffer" here is a stock of the person's own ready work, not a time buffer on a work item (method description):

> "The 'buffer' is the amount of work (measured in time) you have planned and with you, ready to be worked on in case Murphy strikes and you cannot perform the next scheduled task." (38244)

> "If you could not accomplish an activity in order, you moved on to the next highest activity in which you could meet the requirement." (38258)

> "Always have additional high priority work available to substitute where Murphy strikes and the completing of a scheduled task is delayed or when you finish a task ahead of time." (38300)

Red/yellow/green zones are by planned sequence within the day (38246), not by how much of an item's due-date buffer is used. The chapter's personal BM keeps one person busy; it says nothing about which of two people's work goes first.

Full-kit equivalent at the personal level (opinion): "have all the materials needed to complete the task—then do it" (38222); "identify any requirements for accomplishing the activity (e.g., files, reports, books, notes ...)" (38248); failure to buffer results in "having the wrong items to complete an activity" (38260).

BM as a record of disruptions (method): "An additional purpose of BM is to identify the cause of disruptions to your schedule." (38260)

Results claimed for the buffered to-do list (opinion, no data): "has proven highly effective for most students and managers" (38210); "works extremely well for students and also for some professionals" (38526).

### Ch. 38: the one case (Sheila Taormina)

A student's TP analysis of her swimming, written 1992, Olympic gold in the 4x200 relay in 1996 (38329–38507). Anecdote, n=1, attribution to TP is hers (38507, "She credits the use of the TP for her success"). One core problem relevant here: "I am stressed during the day to accomplish many tasks" (38402), which she links to "a lack of focus and concentration in practice" (38432). Personal, not organisational; it does not transfer to the review queue beyond "many open tasks reduce focus".

The chapter's own personal clouds (college student, white-collar burnout, figs. 38-3 and 38-4) are images; their box text is not in the text file. The prose gives the burnout cloud as A "have a satisfying life", B "achieve his life goals", C "meet the necessary conditions of his life", conflict "there is not enough time" (37873). No cloud in either chapter is about helping a colleague vs doing one's own work.

### Ch. 24 (Cohen): what applies

No multitasking, no full kit, no buffer-status priority, no daily meeting. Buffer management appears only as a source of incidents for clouds: "BM provides management with many incidents of disruption to the flow." (23981); "The reasons for buffer penetration are collected and analyzed. We can select three typical problems, build their Clouds, and consolidate them" (25455).

UDE rules (method, used to check the tree). A UDE "must not blame someone", "must not be a speculated cause", "should contain one entity", "should not include its cause in its verbalization", "should be factual and not subjective" (25118–25138). A problem is a UDE when it has "negative implications on the performance of the system", "has been in existence for a length of time (at least several months)" and "There have been attempts to sort it out with little or no success." (25156–25160). "if there is a UDE, there is a Cloud" (25108).

System view of personal problems (opinion): "A problem is not totally one person's fault. Actually, in most cases we can reveal the system fault that causes the problem to happen." (24548). D–D′ assumptions "can reveal different mind-sets, organizational behaviors, policies, or procedures that drive opposing actions" (24416).

Priority changes as a UDE (invented example): "UDE #2—Production priorities change too frequently." (25505), consolidated into generic B "Meet our department performance measurements" (25541) against generic D′ "Accommodate all customer demands for schedule changes" (25603). The conflict behind frequent re-prioritisation is a measurement on one side and requests from others on the other. The same shape fits "own tickets closed (R1)" vs "review requests from teammates".

Pre-emption cost (fiction, from The Goal): the machinist is told to break a setup that "just took him and his helper an hour and a half" (24635). This is the classic bad-multitasking case (pre-empting work in progress for a newer priority), but Cohen uses it only to teach the conflict cloud.

Fire-fighting (method + invented example, 24807–25091). Fires come from three causes:

> "1. Lack of knowledge ... 2. Lack of authority—the lieutenant has the responsibility but lacks the authority. ... 3. Lack of confidence" (24827–24835)

> "we have to approach the fire-fighting problem with the view that it is a manifestation of a system failure." (24839)

> "Develop the solution by examining the actions used in emergencies, upgrade and formalize the actions so that they support both needs of the Cloud, and integrate them into the existing procedures." (24989)

Mapping: a chat reminder (U4) is the author escalating because they cannot merge without approval (lack of authority, R3/R6) and do not know who will review (lack of knowledge, C11). Cohen's direction is to write the working escalation into the procedure rather than to suppress it.

Inner-dilemma cloud recipe (method): start from D (the forced action) and D′ (the preferred action), then C, B, A (24234–24242); entities must be whole sentences with no "because" in them (24336–24343); break the cloud on B–D, C–D′ or D–D′ (24446–24450).

## Proposed changes to the tree

### 1. Placement of multitasking: intermediate effect, not UDE

Reasoning from Cohen's rules: "Engineers multitask" names a behaviour, carries a judgment, and is the speculated cause of the delays; it fails "must not blame someone" and "must not be a speculated cause" (25126–25128). U14 already records blame on people as a UDE, so a people-blaming UDE would contradict the tree. The observable harm is already in U1, U13 and U9. In a CRT the behaviour sits between the policies that make it sensible (R1, R2, C2's wait time, the personal rules in C25 below) and the UDEs it produces. Cohen: D–D′ assumptions expose "policies, or procedures that drive opposing actions" (24416).

Two mechanisms need separating, because they predict different data:

- (a) Switching overhead (Cox 38298): each return to a task repeats setup. This lowers the effective capacity of authors and reviewers. It predicts more active minutes per review (E7) and more review rounds (E18 → E15 → U13).
- (b) Finish-own-first ordering (Cox 38080, 38282): requests from others wait for the next gap. This adds wait time without lowering capacity. It predicts long elapsed time with short active time per review.

The reviewer feedback ("capacity is usually ample; the queue comes from people being busy and not knowing") fits (b). The tree should carry (b) as the main path to U1 and (a) as a secondary path to U13.

### 2. New entity E24 [effect]

> E24 [effect] Each engineer has several items open at once: their own pull requests in review, one or more running agent sessions, and review requests from teammates. They work on one at a time and choose the order themselves.

Links:
- E13>E24. If engineers start new work rather than wait, then each holds more open items, because the earlier items are not closed.
- C2>E24. If an agent session runs for minutes without the engineer, then the engineer has a gap to fill with another item, because Cox's single-task rule exempts "wait time" (38076).
- R2>E24 is not needed; R2 acts on the order (via C25), not the count.
- E24>E22. If each person has several open items and picks the order, then a hand-off from someone else waits until that person reaches it, because nothing places it ahead of their own items.
- E24>E18 (replacing or alongside E13>E18). Same content, routed through the hub.

### 3. New entity C25 [condition]

> C25 [condition] Engineers finish the task in hand before turning to a request from a colleague, and mute or batch notifications to protect focus time. This is the standard personal-productivity advice (Cox and Schleier, Handbook ch. 38, lines 38080, 38282).

Links:
- C25>E22. If each engineer finishes the current task before a colleague's request, then every hand-off waits for the other person's next gap, because a review request is treated as an interruption.
- C25>C15. If people screen notifications to protect focus, then they check only chat between tasks and rarely the review tool's list.

Reservation to test: C25 may be a condition (general advice, outside the team's control) or a root (the team could adopt a review-first rule). If the team has discussed and rejected a review-first rule, mark it root.

### 4. New link C8 + C15 > E13 (AND)

If the review tool does not show which reviews are waiting on me (C8), and I check only chat between tasks (C15), then in a gap while an agent runs I start new work from my own backlog rather than review, because the next item I can see is my own (Cox: "The key is always to have the next highest priority activities available", 38260).

### 5. Reword U13 (removes the cause from the UDE, per 25134)

Current: "Time from the first review decision to approval is rising: each round of change requests costs another wait for re-review."

Proposed: "Time from the first review decision to approval is rising, and the number of review rounds per pull request is rising." The wait per round already enters through E22>U13.

### 6. Split R2 (optional)

R2 holds two policies: review comes after own work; the queue has no owner and no turnaround. They break differently (a review-first rule vs a named reviewer of the day). Proposed:

- R2a [root] Review is done after one's own project work.
- R2b [root] The review queue has no owner and no stated turnaround.

R2a>E22, R2a>C25 (it is the team-level version of the personal rule). R2b>E3, R2b>U14, C11 and R2b together >U1.

### 7. Reviewer's inner-dilemma cloud (Cohen's format, 24191–24532)

Built D/D′ → C → B → A.

- A: The team gets working changes to production quickly.
- B: Changes that teammates have finished get merged without waiting.
- C: My own committed work gets done on time and with full attention.
- D (forced): Stop what I am doing and review the colleague's pull request now.
- D′ (preferred): Finish my current task or agent session, then review.

Assumptions:
- B–D: The author cannot merge without my approval (R3, R6). Nobody else will pick it up if I don't (C11, R2b). The author starts new work while waiting, so the change goes stale (E13, E14).
- C–D′: Coming back to my task costs me the setup again (Cox 38298). I am judged on my own tickets, not on reviews (R1). Review time is not visible in my measures.
- D–D′: Requests arrive at random moments (C22). I cannot see how long the PR has waited (C8). There is no agreed time of day for reviews.

Candidate injections:
- D–D′: Fixed review slots twice a day for everyone (Cox's "Group errands", 38286, applied to reviews). Satisfies C (no interruption mid-task) and bounds B's wait to half a day. Negative branch to check: slots that fall at different hours in different time zones (C22) still leave one-day waits.
- B–D: A named reviewer of the day per area, who is expected to be interrupted. Satisfies B; others keep C. Negative branch: if C5 limits who can judge an area to one or two people, the rotation is short.
- C–D′: Count review turnaround in the team's measure (breaks R1's assumption). Supports a later D–D′ injection; alone it does not remove the interruption cost.
- Using Cox's buffered list: when an agent session starts, the next item is the oldest waiting review, not a new agent thread. This turns the gap in C2 into review time instead of E13.

### 8. U4 as a fire (Cohen's fire-fighting cloud, 24857–24887)

- B (jeopardised need): My change gets merged in time for the work that depends on it.
- D: Ping the reviewer in chat, then again on day 2 and 3.
- D′ (procedure): Review requests go through the review tool's assignment.
- C (need behind the procedure): Reviewers are not interrupted by side channels; requests are tracked in one place.
- A: Changes reach production quickly and the team works without constant interruption.

Cohen's direction (24987–24989): keep what makes the chat ping work (a named person, a public request, a visible age; see C9) and write it into the procedure, e.g. requests posted to a team channel with a named reviewer and an age shown, escalated after a stated time.

### 9. Open reservations

- The manager's view that multitasking is "major and destructive" rests, in the TOC literature, on the project-management chapters (Cox points to ch. 3–5, line 38178), not on these chapters, which give only assertions and one unsourced 1:4 ratio. Check ch. 3–5 before citing TOC numbers.
- Mechanism (a) vs (b) can be told apart in the team's data: if active review minutes per PR are small and elapsed time to first review is days, (b) dominates. If active minutes rose (E7) and rounds rose, (a) also contributes.
- E13's "spin up more agent threads" may be rational per Cox's wait-time exception (38076). If so, the tree should not imply that agent parallelism alone is the fault; the fault is that the gaps are not used for reviews (link 4).

## What does not transfer

- Personal productivity assumes one person owns the plan. Review is a dependency between two people's plans. Cox's rules (finish first, screen interruptions, always have your own next task ready) raise one person's output and lengthen the other person's wait. Applied to every engineer they produce E22; the book does not discuss this.
- Cox's "buffer" is a stock of the individual's own tasks, not a protection on a work item's due date, so it cannot rank a colleague's pull request against one's own ticket. Buffer-status priority, the TOC rule that would rank them, is not in these chapters.
- The setup-cost argument (38298) assumes long preparation per task. For a review, setup is reading the change into one's head, which grows with PR size (U2); for a running agent session the engineer's setup is small and the wait is long. The argument fits reviews of large PRs better than it fits agent threads.
- Cohen's fire-fighting cloud assumes a manager and subordinates. Peer review has no one who "puts out the fire" by authority; the closest is the code owner (C14).
- Evidence: ch. 24 has no data; its examples are invented (hospital, shipping clerk, production manager) or fictional (The Goal). Ch. 38 has no data on multitasking; its one case (Sheila Taormina) is n=1 with self-reported attribution, and its 1:4 focus ratio has no source.
