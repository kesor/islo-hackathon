# TOC Handbook part 5: services chapters (28–30), notes for the review-bottleneck CRT

Source: Cox and Schleier (eds.), Theory of Constraints Handbook, McGraw-Hill 2010. Line numbers refer to `research/text/cox-schleier-2010-toc-handbook.txt`. Range read: 29989–32278.

- Ch. 28 "Services Management", Boaz Ronen and Shimeon Pass (29989–30726).
- Ch. 29 "Theory of Constraints in Professional, Scientific, and Technical Services", John Arthur Ricketts (30732–31535).
- Ch. 30 "Customer Support Services According to TOC", Alex Klarman and Richard Klapholz (31541–32273).

## Summary

Ronen and Pass (ch. 28) give the most transferable model. A service bottleneck is a group of skilled people whose demand always exceeds capacity. They are productive only 40–80% of their time. The rest is "garbage time", caused mainly by rework from an incomplete kit and by unnecessary meetings. Their fixes are: remove garbage time, pick work by value per bottleneck hour ("strategic gating"), release work only in a complete kit and small batches through a gatekeeper ("tactical gating"), and move routine tasks to non-bottleneck resources ("offload"). Each fix maps to an existing entity or a gap in the review tree.

Ricketts (ch. 29) adds the utilization conflict ("universally high utilization and high overall productivity are an inherent conflict"), a constraint that moves between skill groups from month to month, and the client as co-producer whose side can hold the constraint. All three map onto review.

Klarman and Klapholz (ch. 30) do not model queues, support engineers' workload, or multitasking. The chapter covers the economics of field-service contracts: revenue erosion, warranty accounting, and tiered pricing. Their CRT figures (30-1, 30-4 to 30-7) are images and are missing from the text. Their cloud 30-8 has its assumptions in the text. That cloud, "every request served the same way" versus "do not spend scarce experts on unnecessary requests", transfers to R3 almost word for word.

Multitasking gets one explicit mention in the 2,290 lines: a single clause in ch. 28 (30535). Ricketts describes the mechanism without the term: starting more work than capacity allows slows earlier commitments. These chapters give no data on bad multitasking in service work. They do not support or refute the owner's belief that it is a major cause; the evidence for that has to come from other chapters (critical chain, project management).

None of the three chapters measures wait time against touch time. All numbers are consultant experience or single cases. No study reports a method.

## Findings with quotes

### 1. What the constraint is

Ronen and Pass treat the IT development group as a "permanent bottleneck": demand stays above capacity whatever is added.

- "These internal bottlenecks will remain bottlenecks even if more resources are added to the respective departments" (30345).
- "no matter how many development people we add to the IT department, there will always be more demand by other departments for development projects" (30347).
- Customer-facing operations should not be the bottleneck: "The operations, logistics, and customer service departments should not be bottlenecks and these departments should be planned and run with a proper amount of protective capacity" (30349). "Protective capacity is a controlled excess capacity aimed at protecting the undisturbed flow of service transactions" (30349).
- Bottlenecks are hard to see when work in process (WIP) is not physical: "In the service environment, bottlenecks are not visible. This is especially true for service industries where WIP is virtual" (30249). The authors name software code as such WIP: "organizations where the WIP of the service is non-physical (e.g., software code, requests for life insurance policies)" (30220).

Ricketts: the constraint moves, and it may sit with the client.

- "it can be hard to keep the constraint from floating because demand for resources is driven by client engagements. One month the service provider may be short on auditors, the next month short on tax specialists" (31065).
- "Clients are often coproducers of services ... the constraint on services isn't always within the service provider; it can just as easily be within the client's organization" (31067).
- "It can be hard to find the services constraint when there are no piles of inventory to signal where the constraint might be" (31063).

Mapping. The constraint in these chapters is the capacity of a group of skilled people. A policy decides how that capacity is spent (gating, complete kit). Attention appears only as "garbage time". This fits C5/E2: the constraint is the people able to judge an area, and it moves between areas (31065). The co-producer point fits E22 and C22: the author has to answer each round, so the constraint can sit on the author's side. The "permanent bottleneck" point says demand for review will keep exceeding capacity whatever is added, because agent output can grow faster than reviewers (E1). That is a hypothesis to test, not something the chapter shows for review.

### 2. Garbage time and the complete kit (rework loops)

- "the percentage of the time that bottlenecks are productive is much lower than 100 percent—usually in the range of 40 to 80 percent" (30380).
- "Garbage time of a bottleneck is the time devoted to activities that either nobody should be doing or surely should be done by another (non-bottleneck) resource. The garbage time is caused by activities such as rework due to an incomplete kit of requirements or instructions, and participation in unnecessary meetings" (30380).
- Their procedure: "monitoring the wasted times, classifying them according to their causes, using the Pareto analysis to identify the main causes, and implementing remedies" (30382).
- The complete kit is "the set of items needed to complete a given task (e.g., information, drawings, materials, components, documents, tools)" (30411). Their call-center example: "in order to serve a customer the service provider needs a complete kit that includes customer name; address; ... nature of failure/complaint; etc." (30441).
- Subordination of requesters to the bottleneck: "to request only necessary IT applications, to eliminate any 'nice to have' features, and to submit the requirements in a complete kit" (30411).
- Quality of the service process measured by "right first time service" and garbage time (30493).

Mapping. A pull request without stated intent or verification evidence (E15) is an incomplete kit. The reviewer either reconstructs the intent (E8, E7: touch time) or sends it back with questions (U13: one more round and one more wait). Mechanical checks done by a qualified reviewer are garbage time by Ronen and Pass's definition, work "that surely should be done by another (non-bottleneck) resource" (E10, C13). Hours spent re-reading after rebases (E14) count the same way. "Right first time" maps to the share of PRs approved in the first round, the inverse of U13/E21.

### 3. Gating: priorities, release, and who shouts loudest

- Strategic gating: "Instead of letting chance dictate which tasks will be carried out and which will be abandoned, it is much wiser to choose to accomplish those tasks that will bring most value" (30390). Priority = value / bottleneck time ("specific Throughput", 30392).
- The failure it replaces: "the decision of which tasks to deliver in a given year was influenced mainly by the organizational power of the requesting unit ('he who shouts louder, wins')" (30394).
- Tactical gating, a "gate keeper" who releases tasks using: "DBR scheduling", "Introduction of tasks in complete kit", "Introduction of tasks in small batches", "Preventing task introduction in an unplanned manner" (30435–30445). DBR is drum-buffer-rope: the bottleneck sets the release pace.
- "DBR and the complete kit would bring about better results than DBR alone" (30451).

Ricketts on release when inputs cannot be controlled (support desks bound by service level agreements): "in DBRS, the service provider cannot control the inputs to the service process" (31176). The fix is to vary capacity instead: "When the buffer grows beyond its upper threshold, the rope triggers an increase in capacity" (31178).

Mapping. U4 (chat reminders) and C11 (requests go to a channel) produce the "he who shouts louder, wins" ordering: PRs whose authors ping get reviewed, quiet ones age. The tree has no entity for how review order is chosen. Nothing in the tree corresponds to tactical gating: no gatekeeper, no complete-kit check before a PR enters the queue, no limit on unplanned entry (C24: work arrives straight from tickets and alerts). C16/U2 cover the missing small-batch release.

Ch. 30 has a parallel: customers bypass the response center and call a field engineer they know directly (32188). "the smaller it is, the more it hints to a system that is not managed by its managers, but rather by the whims of its clients" (32188). In review this is a direct message to a friendly reviewer instead of the queue.

### 4. Offload

- "Offloading bottlenecks is achieved by directing part of the tasks of the bottleneck to other non-bottleneck resources. Candidates for offload are repetitive tasks or those that do not require the highest professional skills" (30422).
- Ch. 30 tiers support requests by expertise needed: "1. Problems the customer can easily resolve. 2. Problems that the Response Center ... can fully resolve ... 3. ... can diagnose, but will still necessitate the on-site arrival of the Field Service Engineer ... 4. ... has difficulty diagnosing" (31889–31901). Measures: Call Avoidance Rate (32184) and Response Center Close Call Rate, "the fraction of calls that are remotely resolved" (32196).

Mapping. The review equivalent tiers changes by who must look: the author's own check, CI and linters, an AI reviewer, a qualified human. The tree has the bot tier (C13) but no tier the author must clear before requesting review. R3 says every change gets the same human approval. Offload in TOC moves work off the bottleneck. C13 does something else: it adds output (E21: comments every round) and leaves the human approval in place (C6). TOC's offload test asks whether the bottleneck's hours per PR went down.

### 5. The utilization conflict and starting too much (closest to multitasking)

- UDE: "A corresponding UDE in PSTS is finishing client projects late by starting more projects than the service provider can handle at once" (30907). PSTS = professional, scientific and technical services.
- Mechanism: "if senior management complains that utilization is too low, more jobs get pushed into the factory or more services projects get launched. However, the crush of new work and the confusion sown by expediting slow down work on previous commitments, which further depresses utilization" (30911).
- Conflict: "universally high utilization and high overall productivity are an inherent conflict, and no amount of compromise will make it go away" (30913). Oscillation is the sign of a compromise on a conflict (30913).
- Resolution: "just measure utilization of the constraint, and nothing else" (30917). Non-constraints should sometimes be idle: "it's normal for non-constraints to be idle occasionally. Indeed, it's necessary for them to be idle at times" (31158).
- Experts pulled several ways: "the benefits experts are likely pulled in several directions at once" (30965).
- "Arbitrarily starting fewer jobs or projects isn't the answer, however, because the number of jobs or projects is a symptom, not a cause. Unless you know which jobs or projects to start—and how to manage their constraints—you haven't really solved the problem" (30907).
- The only explicit mention of multitasking: "TOC's contribution to quality is limited to the issues of where to focus the efforts for quality improvement and the recommendation to eliminate bad multitasking (BMT) as a way to improve the quality of execution in project management" (30535). Ronen and Pass put it under project management, not service queues.

Mapping. R1 (judged by output) → E13 (start new agent threads instead of waiting) matches 30911. Ricketts names the cause as managing by utilization, not as switching cost. In the review tree, the multitasking claim has two parts with different support. (a) Engineers keep many agent threads and PRs open, so each PR waits longer for its author's next gap (E13 → E22). Ricketts 30911 describes this: new work slows "previous commitments". (b) Switching between tasks lowers the quality of each one (E18 → E11). Only 30535 touches this, as a one-line claim. Ricketts 30907 also cautions that a WIP cap alone does not fix it: the team has to choose which work to start against the constraint.

### 6. Cloud 30-8 (Klarman and Klapholz) transferred to review

Their cloud: A increase CS profitability; B efficiency and effectiveness; C keep service-contract revenue; D do not provide unnecessary services; D' provide all services on request (31771). Assumptions in the text, quoted:

- "BD2: Unnecessary services compete for the same resources, which may be busy providing truly necessary service" (31824).
- "BD6: There is an ability of CS to distinguish between the necessary and the unnecessary services" (31832).
- "CD'5: Service contracts do not discriminate between necessary and unnecessary services" (31851).
- "CD'7: Clients sometimes are unable to distinguish between necessary and unnecessary services" (31855).
- "DD'2: There is no ability on the part of the customer to distinguish between the necessary and the unnecessary services at all times" (31868).
- "DD'3: There is no need on the part of the customer to distinguish between the necessary and the unnecessary services at all times" (31870).
- "The customers have every incentive to call for help, even if the problem is minor and can be solved by them" (31744).
- Their injection: make the distinction "as clear to the customer as it is to CS" and align incentives (31874), carried out as tiered, differently priced service options (31913–32061).

Their warranty accounting point maps onto R4. Warranty expense depends on "the product quality, and the terms and conditions of the warranty ... These are determined solely by the company's business entity" (32133), yet CS pays for it. The fix charges it to the unit that causes it: "The pain is sharp and is felt immediately and deeply ... Each unit is measured accurately on what affects it the most" (32133).

Their knowledge point fits C5/E17: "large chunks of the expertise required ... are not properly documented ... Usually it resides in the memory of the service providers" (32095).

### 7. Numbers (all experience or single case; none has a stated method)

| Line | Claim | Type |
|---|---|---|
| 30347 | IT development demand "in excess of 300 to 500 percent" of capacity | consultants' experience, no data |
| 30380 | Bottlenecks productive 40–80% of time | consultants' experience (cites own book) |
| 30384 | Garbage-time removal gives "20 to 40 percent increase in the bottleneck's Throughput" | "typical result", experience |
| 30394–30396 | Financial institute: demand 400% of IT capacity; strategic gating raised effective IT capacity 15% and products delivered 15% | one case, no method or baseline |
| 30424 | Insurance salespeople: 13% of day in sales meetings, 1 meeting/day → 2/day after offload, sales +20% | one case |
| 30527 | IT development garbage time "40 to 70 percent of the labor cost" | experience, literature claimed but not cited |
| 30802 | TOC improvements "20 to 50 percent" (Mabin and Balderstone, 2000); "no more than one in ten project managers" use TOC project management frequently | first is a cited literature review; second has no source |
| 32065 | Tiered pricing "alone can decrease up to half the expenses of the CS department" | "personal communications of CS managers", anecdote |

No chapter reports lead time, wait time, queue length, or the split between waiting and touch time.

## Proposed changes to the tree

New entity IDs continue from the current maxima (C24, R8, E23).

### New entities

- **E24 [effect]** The first review round on many pull requests is spent on questions about what the change is for and how it was tested, not on defects. Source: incomplete kit (30380, 30411). Observable: share of first-round comments that are questions.
  - E15 > E24: if PRs say what changed but not what it is for or how it was checked, then the reviewer asks before judging, because the intent and evidence are missing from the kit.
  - E24 > U13: if the first round is spent on questions, then approval needs at least one more round, because the defects have not been looked at yet.
- **E25 [effect]** The order in which pull requests get reviewed follows who reminds most, in chat or by direct message, and who knows whom, not age, value or risk. Pull requests whose authors do not chase them wait longest. Source: "he who shouts louder, wins" (30394); bypassing the response center (32188).
  - U4 > E25, C11 > E25, C8 > E25: if the tool shows no wait time and requests go to a group, then reviewers pick by whoever is in front of them, because nothing else ranks the queue.
  - E25 > U1: if quiet PRs wait longest, then the tail of time-to-first-decision grows faster than the median, because ordering by reminders pushes them back each time.
- **R9 [root]** Nothing limits what enters the review queue: no cap on how many PRs an author may have open, and no check that a PR states its intent and evidence before review is requested. Source: tactical gating (30435–30445).
  - R9 > E3: if any amount of work can enter, then the queue grows whenever output exceeds review capacity, because nothing upstream slows release.
  - R9 > E13: if open PRs per author are not capped, then authors start more agent threads while waiting, because nothing stops them.
  - R9 > E15: if a request needs no stated intent or evidence, then PRs arrive without them, because it costs the author nothing to skip them (with R4).
  - Reservation: R9 may overlap R2 (the queue has no owner). Keep them separate only if owning the queue and gating its entry are different policies in the teams studied. Ricketts 30907 also warns that a cap alone is not enough.
- **C25 [condition]** Engineers are judged by their own output, so time spent reviewing or waiting counts as idle; an engineer with a PR in review starts other work rather than reviewing someone else's. Source: utilization conflict (30911–30917).
  - Reservation: possibly the same as R1 stated at team level. Merge into R1 if so.
  - Proposed cloud (Ricketts-style, for C25/R1/E13): A = the team delivers changes to production quickly. B = each engineer produces as much as possible. C = each PR is merged soon after it is written. D = while waiting, start another agent task. D' = while waiting, review others' PRs. Assumption under B–D: "an engineer not writing code is idle" (30915–30917). Ricketts's injection: measure the use of the constraint (qualified reviewers' hours on review), not every engineer's output.

### Rewordings

- **R2**: add that reviewers get no reserved time: "Review is scheduled after project work and gets whatever time is left; its queue has no owner and no stated turnaround." Source: protective capacity (30349).
- **E2**: add that the area short of reviewers changes over time: "...and which area is short changes from month to month with where agents produce most changes." Source: floating constraint (31065).
- **E10**: state it as time on work a non-bottleneck could do: "Qualified reviewers spend part of their review time on checks a linter, CI, or the author could do (style, naming, formatting, missing descriptions, re-reading after rebases), and less on design and correctness." Source: garbage time (30380).
- **R3**: use the cloud 30-8 wording: "The approval rule treats every change the same: it does not distinguish changes that need a qualified human's judgment from changes the author or automated checks can clear." Source: CD'5 (31851).

### New links among existing entities

- E14 > E10: if branches need rebases and conflict fixes, then reviewers re-read unchanged logic, because the diff shifts after each rebase (garbage time, 30380).
- C22 > E22 already exists. Add a reservation to E22 from Ricketts 31067: in some teams the constraint for a PR is the author's response time, not the reviewer's, so measure both legs of each round.
- R4 > E24 (with E15): if the reviewer pays for a missing description, the author has no reason to write one (31744, 32133).

### Open reservations

- Ronen and Pass hold that a permanent bottleneck stays one "even if more resources are added" (30345). If true for review, adding reviewers raises throughput but the queue does not disappear, and gating is the lasting fix. No data in these chapters shows this for review.
- 40–80% productive time (30380) has no method. Do not cite it as a measurement; it can prompt a time log of reviewer hours by cause.
- Bad multitasking: one clause in these chapters (30535). Ricketts's mechanism (30911) supports E13 → E22 (more open work, longer waits). It does not show that switching itself lowers review or authoring quality (E18 → E11). That link needs a source from outside these chapters.

## What does not transfer

- **Control of inputs.** Support desks cannot gate arrivals (31176); Ricketts's support model varies capacity instead (31178). Review requests come from teammates under the same management, so the team can cap and gate inputs (R9). Copying the DBRS answer (add reviewers when the queue passes a threshold) skips the cheaper option.
- **Separate servers and customers.** In ch. 28–30, requesters and the bottleneck are different people. In review, the same engineers write and review (C7). Offloading reviewers or raising review capacity takes hours from authoring, and protective capacity for review comes out of the same people's time. The CUT diagram (30351), which plots each resource's load against its cost, assumes separate resources.
- **Pricing as the incentive.** Ch. 30's fix is differential pricing of service contracts (31913–32061). Teams do not charge for review. The nearest equivalents push cost onto the author (size limits, required self-review evidence, failed-first-round metrics per author). These are policies, and they draw the gaming problems pricing avoids.
- **Ch. 30 is about business economics.** Its CRTs cover revenue erosion and warranty accounting for field service. It has no queue, response-time, or engineer-workload model to borrow. Only cloud 30-8 and the bypass metric (32188) transfer.
- **Unnecessary requests.** In ch. 30 a customer's call can be unnecessary. A PR needs approval because of R6/R7, even when its content would not need a human. What transfers is the tiering, not the idea of refusing a request.
- **Wait versus touch time.** The research behind the tree finds waiting dominates (70–80% availability and time zones against 5–10% size, one company). These chapters have nothing comparable; they assume the bottleneck's busy time is what matters. The garbage-time model counts time the bottleneck wastes, not time work sits idle. The tree's main finding (E22, C22: work waits for the next free moment) gets the least support from these chapters.
