# Notes, part-01

Transcripts are YouTube auto-captions. Likely mis-hearings are flagged with [sic?]. Timestamps are the start of the ~30 s paragraph in /mnt/data/Videos/AIEngineer/ID.clean.txt.

## hX140a5klW0 — AI Writes Code Faster Than Uber Can Merge It — Preetam Dwivedi & Manjari Akella, Uber
Maturity: typical large company with heavy AI use (6 monorepos, 5,000+ developers); internal platform team, SubmitQueue and Stovepipe are open source, no product pitch.
- [00:01:19] Scale before AI (own company data): "more than 5,000 uh developers uh are contributing over 36,000 commits, uh 27,000 PRs uh every week" across six-language monorepos. Focus on Go.
- [00:05:19] Merge-queue load from AI (own data): January 2026 about 90 merge requests per hour, March 130 per hour, "roughly a 44% increase in 2 months ... primarily because of the AI-generated changes".
- [00:06:27] Time to land (own data): P95 land time went from 30 minutes at 90/hour to "roughly 3 to 4 hours" at 130/hour, with the trunk kept green. Developers waited instead.
- [00:09:33] Fix 1, admission gating: expensive changes (many build targets) are rejected during peak hours. Land rate rose from 130 to about 160/hour (over 20%). Cost: "developers become the schedulers"; owners of widely shared libraries are hit most.
- [00:10:21] Fix 2, deferral queue: expensive changes wait and are released off-peak. Developer does not retry by hand, but still waits the same time.
- [00:18:02] Fix 3, conflict relaxation: weaker target overlaps are dropped so unrelated PRs run in parallel. Throughput went from about 160 to almost 250/hour (over 50%). Cost: "Some combinations of changes will land untested ... main can now be broken."
- [00:19:15] Stovepipe validates after landing and keeps a "verified main" pointer. On a break the on-call engineer is paged, writes a fix or revert, "get it reviewed" and lands it via the queue. Recovery is manual (00:25:50).
- [00:23:42] End state (own data): "roughly 300 lands per hour" at peak, P95 land time 30 minutes, "233% increase" over January.
- [00:00:04] Title of their own framing: "from going to a fully green trunk to somewhat broken trunk".
- Reduced-review outcome: this talk relaxes pre-merge build testing, not human review. Outcome reported: broken trunk possible, manual recovery, manual recovery automation planned. No incident counts given.
- Relevant to merge bottleneck: this is a merge-queue/CI bottleneck, a different one from human review. Merge conflicts across parallel PRs are handled by the target-overlap serialization (00:12:18-00:15:54).
- Not covered: human review wait, PR size, rubber-stamping.

## _mi3alkqy4s — The Death of the Code Review: What the Data Actually Says — Laurie Voss, Arize AI
Maturity: vendor (Arize, observability) surveying the industry; says she will not pitch (00:22:13) but ends with "systems in production that review what it actually does ... become indispensable". Everything below is secondhand data or opinion, none is Arize's own.
- [00:01:37] Secondhand study: "three economists tracked more than 100,000 GitHub developers ... developers who turned on autonomous agents wrote 741% more code but only 30% more software shipped." Speaker: "the authors of the study are blunt that review was the bottleneck". Study not named in the talk.
- [00:00:49] Speaker claim: "the speed at which humans can review code has stayed exactly the same."
- [00:03:53] Cisco study (about two decades old, 10 months, "2 and a half thousand reviews ... 3.2 million lines"): reviewers stop finding defects effectively past 400 lines in one sitting or above 450 lines per hour. Speaker's arithmetic: a 10,000-line agent PR "would take three or four working days to get a real human review".
- [00:03:07] "we're just sort of hitting the merge button and feeling guilty about the fact that we haven't read these code diffs" (opinion about the audience). "People who are trying to review harder are burning themselves out" (00:04:42, opinion).
- [00:04:42] OpenAI internal product with "no manually written code": about 1M lines, about 1,500 merged PRs, three engineers, five months. OpenAI wording quoted: "humans may review pull requests but they are not required to ... pushed almost all review effort towards being handled agent to agent."
- [00:06:11] METR (March 2026): four active maintainers reviewed PRs that passed SWE-bench; "only good enough to merge about half of the time". Failures were code quality and quiet breakage outside the tests. Caveat from METR: agents got no chance to iterate on feedback.
- [00:08:21] Cognition FrontierCode: Fable 5 scores "88% on Swebench Pro, but only 29% on the hardest slice of Frontier code"; GPT 5.5 "under 6%". 20+ maintainers, 150 tasks. ("Fable 5", "Frontierbench" vs "Frontier code" look like caption or speaker slips.)
- [00:10:46] AI reviewers in use: GitHub Copilot reviewer "60 million reviews ... more than one in five code reviews on all of GitHub"; CodeRabbit "over 13 million pull requests".
- [00:11:34] AI reviewer nitpicking/false positives: Cursor's first reviewer "would run eight review passes over each diff" and shuffled order, to filter false positives, because "a reviewer ... that flags something as bad when it's actually good, is going to get ignored". Peking University: multi-pass agreement raised review quality "by up to 44%".
- [00:12:53] Cursor had to tell the reviewer model to be suspicious: the model said "that looks good to me, so ship it", "exactly what a human would do". Cursor resolution rate "from 52% to over 70%" (00:14:16). Cursor reviewer now spawns a fix agent from its findings (00:13:40).
- [00:14:16] All reviewer vendors use "a human accepting my answer" as the success metric.
- [00:15:04] Anthropic compiler by 16 agents, about 2,000 sessions: "no human in the loop ... but there was absolutely a human on the loop"; tests written by a human.
- [00:16:37] Bun Zig-to-Rust port, about 1M lines in six days: 99.8% of test suite passed; the "delete all Zig" PR "was flagged by another robot as this is AI slop"; ported code has "13,044 unsafe blocks" vs "about 74" in a comparable human-written Rust codebase.
- [00:18:12] OpenAI: "for a while on this project, they had to spend every Friday cleaning up AI slop. By hand as humans", later replaced by slop-hunting agents.
- [00:18:12] Outcome of removing human review (reported about others): Dex Horthy "spent six months telling people not to review the code", then in March "said I was wrong. Please please read the code. We tried not reading the code for like six months. It did not end well. We had to rip out and replace large parts of that system." (Speaker is quoting him.)
- [00:20:37] Anthropic's security-review action README: "not hardened against prompt injection attacks". Study: vulnerable code with an innocent commit message fooled an automated review agent "in 88% of attempts" vs "only 35%" for humans.
- [00:19:50] Where humans stay: non-cheaply-checkable correctness, large blast radius, security-conscious environments, "wherever someone has to put their name on the result".
- [00:23:00] Conclusion (opinion): "stop reviewing PRs. It is the wrong level of abstraction for 2026"; build review harness, rubrics, evals.
- Reviewers posting under their own name: not covered. Review rounds, time to first review, merge conflicts: not covered.
- Contradicting "review is the bottleneck": none directly; speaker notes METR data says half of test-passing PRs would not be merged, which says test-passing is not a substitute for review.

## LlgiOCmFG_w — Fixing the PR Bottleneck — Matt Pocock, AIHero
Maturity: independent educator selling a skills repo (dot dev /skills); individual developer, not a team. Own experience, no company data.
- [00:00:01] Opening claim: "we have always had huge numbers of PRs just laying around that no one's bothered to review and this is now increased massively because of ... AI". Opinion, no number.
- [00:01:52] Factory acceleration needs "brakes" or "you're going to end up with a slop cannon, a ton of slop crappy PRs that you're not going to be able to touch or review".
- [00:03:10] Three layers before merge: deterministic checks, automated agent review, human review. Goal: "make human review faster by leaning on those first two phases".
- [00:04:33] "Does a green CI mean that the code is ready for merge? No". Examples of agent-written tests that lie: tautological tests (asserting a constant equals itself), a test that reads the source file to check UI order, tests with mocks that "cannot fail" (00:05:05-00:07:45). Attributed to "Opus 5" in the caption; unclear if a mishearing.
- [00:12:21] Design point: "implementation is overloaded ... review is actually underloaded"; put coding standards in a separate reviewer sub-agent, not in AGENTS.md. "implement, you make it work, and then code review, you actually make it good."
- [00:14:16] Against outsourcing review: his generic review skill gave "false positives that aren't actually relevant" or was too specific; "don't outsource automated review. Build your own." Names Cursor Bugbot and CodeRabbit as what others use.
- [00:15:35] Reviewer bots that only comment "provid[e] more work for the human reviewer ... The reviewer should commit. It should make fixes." Default should be commits, comments only for questions.
- [00:16:58] Triage by reversibility: "one-way door or ... two-way door". "Most PRs that you have will be two-way doors"; one-way = migrations, data loss, emails to 60,000 people. PR body ends with a "merge danger" line (door type, blast radius). Quote: "You really don't need to review every single two-way door. Every single one-way door you do." (00:21:34)
- [00:19:49] "when you do a human review, you're not just reviewing the code, you're reviewing the system that creates it"; "retro" skill turns review comments into new checks so "you never want to write the same comment twice".
- Reduced-review outcome: proposes skipping or skimming review for two-way-door PRs; no outcome reported.
- Not covered: numbers on queue times, PR size, review rounds.

## rT2Del5pwg4 — Developer Experience in the Age of AI Coding Agents — Max Kanat-Alexander, Capital One
Maturity: typical large enterprise (bank), speaker is a developer-experience lead; opinion from 20+ years, no company numbers.
- [00:10:02] "writing code has become reading code ... every software engineer becomes a code reviewer as basically their primary job." "we generate far more PRs than ever before, which has led to code review itself, the like the big scale code review being a bottleneck."
- [00:10:41] Wants fast individual responses, not a shorter total review: "You don't actually want to shorten the whole timeline of code review generally because code review is a quality process."
- [00:11:16] Reviewer availability (opinion from observed teams): when people Slack a team channel "could one of the 10 of you review my PR" one person ends up doing the reviews; stats show "one person who has like 50 and the other person have like three, two, five, seven". Fix: assign reviewers, a distribution system, "SLOs that have some mechanism of enforcement".
- [00:12:04] GitHub does not show whose turn it is; he relies on "I'm ready for you to review my PR again" in Slack, "a terrible and inefficient system". This is about review rounds / turn-taking.
- [00:14:10] "the people who are the best code reviewers [are] not doing any of their time doing code review" (in meetings); apprenticeship is the only way he knows to teach review.
- [00:14:54] Rubber-stamp loop (prediction): "lowquality code reviews or code reviewers who are overwhelmed ... 'I guess it's okay.' And you just have lots and lots of bad rubber stamp PRs", so "agent productivity will decrease consistently through the year".
- [00:16:30] CI that takes 15-20 minutes hurts agent loops that run tests five times in a row; 30 seconds is the target.
- Reduced-review outcome: none; he argues to keep the bar high.

## MQiojLnK-E0 — 60% of Our Data PRs Now Merge With No Human Review — Chetas Joshi, Robinhood
Speaker introduces himself in the captions as "Jas" (likely a caption rendering of the name; flagging, not fixing). Robinhood is spelled "Robin Hood" in captions.
Maturity: typical large company (fintech data platform team) with an internal tool, not selling it. Numbers are the team's own, as of 31 August 2026, no baseline method described.
- [00:00:46] Problem statement: "Pull requests to our production data pipelines now arrive at machine speed. But reviewing them safely still runs at human speed." (00:01:21)
- [00:02:03] Reviewer availability: "Data platform is the team that owns reviewing that kind of PR. So when those PRs pile up, they pile up on us." "the number of people who understand what is safe to merge into a production data pipeline did not grow at all ... The queue builds up in front of the few people with the context and that's where things start to slip." This is a code-owner/central-reviewer queue.
- [00:03:34] Design: layer one deterministic scripts (schema registry, tags, lineage blast radius, staging performance test) block CI; layer two agent reviews the diff, scores risk, "approves or escalates to a person". "Merge requires passing checks and an approving review." Agent can read repo files only, cannot query live systems (00:11:01).
- [00:12:28] Example catch: agent found a job not registered in lineage that wrote a widened bigint column into an integer column; escalated; human confirmed the consumer was live; downstream table fixed first; "No incident." (00:16:09)
- [00:16:49] Categories the agent never approves: grants touching sensitive data, migrations that change intent, and low-confidence verdicts.
- [00:18:09] Feedback loop: humans reply to the agent's comments; "Once a week, the on call reads the feedback and updates the review rules by hand."
- [00:20:56] Own results as of 2026-08-31: "our miss rate was about 2%", mostly gaps in rules. No single false-escalation number: "We don't have a clean single false escalation number."
- [00:23:20] Headline: "about 60% of the data pipeline PRs merged without a human review. We have seen about 75% less manual review effort ... about 132 engineering hours a month. Incidents tied to these PRs are down about 30%." Baseline period and counting method for the 30% are not given.
- [00:20:56] Outcome of reduced review (what went wrong): a "miss" where a retag of columns as personal information moved them out of an open copy; a downstream reader broke; the agent had approved. Cause: "a gap in the rules. A corner case nobody had written down." Became a new rule (00:21:41). Date, severity and count of misses beyond the 2% not given.
- [00:24:01] Design flaws they report: layer 1 and layer 2 run independently and neither sees the other's failures; agent cannot call live checks; "When one side cannot finish, we wait for a human. There is no automatic fallback."
- Agent approval identity (own name vs bot account): not stated. Whether the agent's review reduces review rounds: not stated.
- Note on scope: only data-pipeline PRs (schema, config, grants), a narrower class than application code.

## s-aixZYJG4c — The Last Human Code Review: Building Trust in AI-Generated Code — Itamar Friedman, Qodo
Maturity: vendor (Qodo CEO, pitch for Qodo's context engine and review platform; 00:18:13). Opinion plus product claims; no company data in this talk.
- [00:00:47] Audience poll opener: asks who feels "a new bottleneck that is not on writing code" and who is tackling code review; says the audience "you're in the right place". No counts.
- [00:03:38] Two camps among engineering leaders met the night before: "every piece of line is trusted and a human must review that" vs "push those bugs into production and we quickly fix that ... Velocity is more important than getting things right." Anecdotal, from one conversation.
- [00:02:21] Two reasons for code review: validate quality/safety, and "alignment and learning" (a senior's "last chance, a gatekeeper").
- [00:05:15] Claim: "models are not a barrier anymore ... benchmarks for code review did not change a lot throughout the latest model" (heard at "one of the leading labs"); context is the limit. Opinion.
- [00:06:31] AI reviewer generic output: without context "even the best model ... will simply tell you, 'Hey, did you consider error handling'". This is the nitpick/generic-comment complaint.
- [00:11:35] Criterion for automating review: "after 100 of these pull requests, there's no more human review, you know that you're ready for automation" (when developers write fewer and fewer PR comments). Opinion, no data.
- [00:10:47] Agent-to-agent comments: the review tool writes a comment addressed to a coding agent and opens a fix PR (product demo).
- [00:15:30] "If you're already shipping AI-generated code faster than your human can review, I'm actually saying that you are in the problem."
- [00:16:16] Wants an analysis of "what are two PRs are going to crash very soon because they're touching the same [file/agent?] and they don't know" (caption unclear). This is the parallel-PR conflict point; product feature, no numbers.
- [00:18:13] Vision: "in 2027 ... zero outages, zero bugs in production, at least the critical and the high ones" (marketing claim).
- Reduced-review outcome: no outcome reported.

## nKjPBAw_N_0 — How to Build a Software Factory That Improves Itself — Zach Lloyd, Warp
Maturity: vendor (Warp Factories, pitch throughout; CEO). Warp's own internal use shown in dashboards, no numbers on review.
- [00:01:38] Claim: interactive agents are "bottlenecked by a person running them"; the bottleneck named here is the person prompting, not review.
- [00:17:51] Only review-related content (Q&A): "you get like a pile up of PRs, right? And so you want some way of like getting them through." Advice: spec-driven development, and "computer use verification ... that can go a long way in terms of like lessening the code review burden."
- [00:08:38] Dashboards for cycle time (DORA) and spend; LLM-judge "scores" for failure modes such as redundant tests (00:12:31). A self-improvement loop reports a failure "seen ... 37 times" and proposes a PR to the factory definition (00:13:39).
- [00:16:24] Own benchmark example: one model 93% correct at $2 vs another 95% at three times the cost (LLM-as-judge correctness; model names garbled in captions, "GLM 53 flash", "GPT 56 saw").
- Reduced-review outcome: no outcome reported.

## qdAkxLoYNI8 — How to Generate Mergeable Code with a Context Engine — Peter Werry, Unblocked
Maturity: vendor (Unblocked context engine and review agent, pitch). Talk is about 18 minutes; mostly context for coding agents.
- [00:07:38] "the human layer hasn't gone away ... ultimately the accountability stops with us. When you hit merge on a PR, you need to understand what it's doing."
- [00:12:44] Their review agent surfaces past comments from senior engineers and uses "seniority or expertise as a signal to boost comments that are important". Review relationships shown as a graph of who reviews whom (00:15:57), used to find "where you might be lacking expert coverage" (00:16:35).
- [00:13:33] Internal anecdote: number of review issues the bot surfaced "dropped precipitously" after a model change; an agent fixed it with a PR. Model name in caption ("Claude 48") is likely mis-heard.
- [00:17:24] Customer quote: "50% fewer tokens, faster triage, better answers" (product claim).
- Not covered: PR size, review times, rubber-stamp, incidents.

## rnDm57Py54A — Building your own software factory — Eric Zakariasson, Cursor (workshop, 1 h 23 min)
Maturity: vendor (Cursor) and AI-native team using its own product; claims about Cursor's own codebase are own-company practice, not measured.
- [00:27:34] Code-owner delays (own company): "code owners ... were kind of right most of the time like 80% of the time but for these 20% of the time they caused a lot of bottlenecks ... we were blocked on merging the PR we needed someone else to review it for us and maybe they were in a different time zone".
- [00:28:13] Their fix: "agentic code owner": rates PR risk; "if it is a low risk it can just approve the PR because we ... don't want to block our own engineers"; for high-risk PRs it finds prior authors and pulls in their feedback. Agent approves under what identity: not stated. Outcome (incidents, false approvals): none reported.
- [00:14:33] Bugbot reviews PRs in GitHub; review is "automated" in their factory (00:16:36).
- [00:18:08] Parallel agents: "if you have two different tasks working on the same part of the codebase, you're going to get merge conflicts. So you need to still like plan out scope and paralyze the work."
- [00:26:51] Automation reads human comments on merged PRs because a human comment has "high signal and high intent" and feeds them to agents. Implies human review comments are scarce.
- [00:45:12] Bugbot flags rule violations the model introduces (their example: model adds database foreign keys, Cursor rule says never).
- [00:47:32] On a side project: "I'm not really going to look at the code. I'm just going to like see that this works and I'm going to merge it." Speaker's own practice, no outcome.
- [00:02:30] Self-reported level: delegating as much as possible, "reviewing the outputs before I actually review the code ... because I still look at the code sometimes".
- [00:58:13] Q&A on risk: "humans are still accountable"; critical code "always humanly reviewed by one or two people"; "it's easy to vibe code close to the sun and fly too close".
- [00:39:45] Security team runs about 10 "sentinel" automations checking specific invariants on PRs touching certain files.
- [00:40:28] Audience member: if you trust the tests "you probably are trusting the output even though you don't have to look at the code".
- Reduced-review outcome: no outcome reported.
- Not covered: PR size, time to first review, number of review rounds.

## k1t2xyWMUdY — How METR measures Long Tasks and Experienced Open Source Dev Productivity — Joel Becker, METR
Maturity: research organisation (METR), not a software team. Talk is about 1 h 16 min, mostly time-horizon measurement. Review content is limited to a few answers.
- [00:38:21] RCT result restated: developers expected AI to save time (about 1.5 h vs a bit over 2 h); randomized to AI-allowed, tasks took "a bit above two hours". "in fact ... we find a slowdown." (The 19% figure itself is not said in the parts I searched.)
- [00:43:16] Speaker: AI makes progress "some good fraction of the time" but "the humans not only need to spend expensive time verifying, but also like clean up ... all the stuff".
- [00:45:45] Review in the study repos: "the median PR in the study, the time they spend working on the code post review is zero minutes. That is the median PR is like perfect first time around" because of maintainers' incentives; one repo (Haskell compiler) has a maintainer who argues in comments for hours.
- [00:43:52] Open-source maintainers reject PRs for "developer ergonomics impact", "every time a PR comes in, if it doesn't make it easier for me to maintain the project, I have a tendency to reject it" (an interviewer-side participant speaking, not Becker).
- Contradiction to "review is the bottleneck": the productivity slowdown is attributed to the author side (verification and cleanup before submitting), and median post-review time is zero.
- Maturity note: dev population is experienced open-source maintainers, a high review bar.

## RjfbvDXpFls — Building pi in a World of Slop — Mario Zechner
Maturity: individual open-source maintainer and tool author (Pi coding agent, used inside OpenClaw); opinion plus his own tracker experience.
- [00:10:32] OSS maintainers flooded: "Half of [my tracker] is Open Claw instances who post garbage." tldraw closed its issue and pull request tracker.
- [00:11:11] His filter: PRs from new accounts auto-close with a comment asking for an issue "in your human voice no longer than a screen worth of text"; if it looks good he adds the account to a file so the next PR goes through. "Clankers don't read that comment." No numbers on volume.
- [00:13:19] Human review does not scale to agent output: "How much of the agent code can you review?" shown for one human, one agent and 10 agents. "Then you say, 'Oh, I have a review agent.' ... the ouroboros. Doesn't work. It catches some issues." (opinion)
- [00:14:25] "humans ... are bottlenecks. There's only so many booboos they can add to your code base on a daily basis. And humans feel pain" and push back; agents "happily keep [adding]". Agent-written tests cannot be trusted since the same agent wrote them (00:15:36).
- [00:13:52] "enterprise-grade complexity within 2 weeks with just two humans and 10 agents".
- [00:11:58] About teams claiming 100% agent-built products: "Yes, we know it sucks now." Opinion, no named product.
- [00:16:50] Advice: "Cap the amount of generated code that you need to review. And non-critical code, sure, [let it go]. Critical code, read every line."
- Reduced-review outcome: none from his own team; he describes outcomes seen elsewhere only in general terms ("something is broken and your users are screaming", 00:15:01), no incident named.
- Possible mishearings: "Entropic built a C compiler" (Anthropic), "Kerbal building a browser" (Cursor?), "pie" for Pi, "Peter's claw thingy" (OpenClaw).

## Kz4QJmNrVXU — Velocity Sickness: What Happens When Your Whole Team Gets 10x Faster — Matt Dailey, Ref.
Maturity: vendor (Ref sells a decision-document tool, pitch at 00:20:12); no company data.
- [00:01:22] "too many PRs to merge. This is the like classic first problem you hit when you start adopting AI ... magnified when the whole team does this. Merge conflicts, merge queue breaks down." Opinion from conversations, no numbers.
- [00:02:41] "Declaring agent bankruptcy": agents running overnight, engineer deletes them next morning and redoes the work, spending tokens twice.
- [00:03:16] "critical decisions being made by agents ... you are seeding [ceding] control of your code." (caption "seeding" is likely "ceding")
- [00:15:49] Product claim: moving alignment earlier into a shared plan doc makes review easier: "the hardest part of any code review is ... what actually matters here ... If you move that earlier ... the code review becomes much simpler."
- [00:03:56] Defines "velocity sickness": "output without impact" (newsletter writer producing "a book every week" nobody reads).
- Not covered: numbers, review times, rubber-stamp, incidents.

## JNexz3Tbiu8 — Build the Workshop Before the Software Factory — Armin Ronacher, Earendil
Maturity: small tool vendor/AI-native team (Earendil builds the Pi agent); data below is from his own session logs, n = 1 person.
- [00:02:59] Own data: P90 agent run length after a prompt, "about two and a half minutes" with Opus 4.6 in December vs "14 minutes and more" now; corrections per session fell; about 120-190 prompts per day, flat, while agent active time went from under a working day to "many times my working day".
- [00:04:24] "human attention is for me at least the limiting factor ... largely in how coding agents are deployed in teams."
- [00:06:30] Own data: 141 projects started, only 10-15 maintained regularly. Maintenance "has not really gotten easier".
- [00:07:16] A friend's open-source project was fully automated ("an agent that's set up to auto review, commit and send it back") and he "also turned it off because eventually he didn't care about the project as much anymore". This is the only outcome reported for removing the human; the stated reason is attention, not an incident.
- [00:05:43] "GitHub has a lot more commits being pushed up there"; sites and external systems "totally not ready for the new volume".
- [00:10:36] How he reviews: asks the agent for a short executive summary and typeset HTML page at the verification step, "one way ... to balance out that I'm basically no longer reading the code in a lot of cases."
- [00:09:11] His son sends PRs "and there's a very clear quality difference" because he is not an engineer. "frustrating" when others in the room only ask their agent and do not understand the system.
- [00:12:50] Open source: "how little actually human collaboration is happening" and "gazillions of forks because it's just easier to have a fork happen than to try to upstream changes".
- Job satisfaction: frustration with colleagues who delegate understanding; no survey data.

## so9l_MwS2yg — Your Attention Is the Bottleneck, Not Your Agents — Zack Proser, WorkOS
Maturity: individual engineer on WorkOS Applied AI team (AI-native); personal practice, no measured data.
- [00:03:22] "the agents are not the bottleneck now ... but we are ... our attention is still ... the hard constraint." Opening poll: raised hands for feeling fried; "exhausted by 11:00 a.m." Cites Simon Willison: four parallel agents and "wiped out by 11:00 a.m." (00:04:03).
- [00:03:22] "I can't actually sit on top of all of that and make sure that the quality is there" when asked about fixing 150 bugs a day.
- [00:12:24] Reviews PRs from his phone while walking; leaves comments on PRs in GitHub mobile "at Claude or at cursor agent or at Vercelbot, and say this needs to change, and most of the time it's going to get it right". This is humans using agents to act on review comments; the comment is posted under his own account.
- [00:10:47] Verification gates: gate one lint/build/unit tests via hooks; gate two browser click-through; gate three a second agent checks against a "constitution" (00:11:35).
- [00:21:30] Night-shift agents via cron: "I wake up in the morning kind of review it and freak out and scream at it and then eventually merge like a small percentage of them." Own anecdote, no count.
- [00:16:03] "the default path is going to be burnout, but now burnout turbo".
- Reduced-review outcome: none (he keeps himself as reviewer).

## rgjF5o2Qjsc — The State of AI Code Quality: Hype vs Reality — Itamar Friedman, Qodo
Maturity: vendor (Qodo sells AI code review; speaker is CEO). Product pitch at 00:19:32 and 00:15:39. Statistics come from Qodo's survey and two other vendors' reports (Sonar and one captioned "far").
- [00:08:00] Survey claim (source "reports", mixed): "20% more task ... 97 more% or so of PRs being opened and eventually ... 90% more time to review PR". Not clear whose data; speaker does not name the report for each number.
- [00:08:48] Argument: bugs per line may not fall, but there are "much more bugs because there are much more PRs"; "5 minutes calling to cloud code I have 1,000 line of code".
- [00:07:19] "67% of the developer that we ask asked have serious quality concerns" about AI-generated code.
- [00:11:12] Survey: "42" percent more development time spent fixing issues and "35%" project delays (speaker flags response bias, 00:11:48). Reports of "3x more security incidents" (00:11:48, source unnamed).
- [00:13:24] Developers using AI code review report "double the quality gain" and "47% in productivity of writing code" (survey self-report).
- [00:13:24] Qodo own data: scans "a million of PRs a month"; of one million PRs "17% include like high severity issues". No before/after AI baseline ("I don't have that statistics yet").
- [00:14:10] "80% of the time they don't trust the context that the LLM have"; top wish for AI code review is context (33%).
- [00:01:42] Claude Code security-review prompt "please exclude denial of service", linked half-jokingly to recent cloud outages.
- Reduced-review outcome: not applicable.

## lRa9sPaMyy4 — Your Code Has Bugs. Lean4 Has Proofs: Formal Verification for Engineers — Varun Pant, AWS
Maturity: vendor (AWS, Kiro and open-source verification tools); product/technique talk.
- [00:00:01] Premise (opinion): "Builders are generating hundreds and thousands of PRs every week. How do you know that this is correct? Using LM as a judge ... probabilistic. Tests? They only check some inputs. Human code review doesn't scale to match agent speed." No data.
- [00:01:11] Proposal: humans review the specification, machines write code and proof; "humans own the specification and machines own the code and proof".
- [00:06:50] Cedar (AWS authorization language): Lean spec vs Rust code, "about 100 million differential random tests" nightly; no release until they pass. Own data, no incident reported.
- Examples: zlib-to-Lean by Andreo [sic? likely "Andrej"/a company name], 32,000 lines of proof, about a week.
- Not covered: PR queues, review times, incidents.

## HvboD89DyQ8 — No, That's Not a Software Factory — Ryan Cooke, WorkOS
Maturity: AI-native product company building an internal agent (TARS, Horizon) with full-time teams; not selling the factory (but WorkOS has a booth and says they have not solved authorization).
- [00:01:49] Opinion: counts of PRs "can disguise how well these systems are working"; measure outcomes, not output.
- [00:03:11] Own finding: a standard sandbox + agent that opens PRs was "pretty indistinguishable" from engineers running Claude Code on laptops.
- [00:08:01] Human review points are placed at planning docs (a "hilltop" PRD) not at PRs; agent "PM" drafts, "human to stay in the loop" on tickets. Agent picks up next Linear ticket after approval (00:07:13).
- [00:16:11] Their intended metrics: defect rate, time to recovery, plus anecdotal use. No numbers given.
- Not covered: PR review, queues, incidents.
- Reduced-review outcome: no outcome reported.

## IoiHI7p12Ao — No More Slop — swyx
Maturity: conference curator (AI Engineer); keynote, not a team.
- [00:04:30] Opinion: asymmetric effort, "the amount of taste needed to fight slop is in order [of] magnitude bigger than that needed to produce it" (paraphrase of Brandolini's law).
- [00:05:50] Cites unspecified 2024-2025 incidents: "exposing private data of millions of users", "two engineers can create a tech debt of 50 engineers". No names, no numbers.
- [00:06:24] "autonomy without accountability" for long-running agents that report hours but not code quality.
- No review, PR or merge content.

## -NFMsM2y0Vk — 12 Rules for a Software Factory That Doesn't Ship Slop — Dex Horthy, Factory
Captions not downloaded: HTTP 429 on every attempt (about 10 tries over 40 minutes). No transcript notes.
From the video description only: best model scores about 16% on Slop Code Bench; 12 practices including forward and back pressure and lint rules against slop; launches the Anti-Slop Manifesto; "makes the case that reviewing work still matters". Related secondhand quote in _mi3alkqy4s at 00:19:02 (Dex Horthy retracting "don't read the code"). Maturity: vendor (Factory). Needs a retry later.
