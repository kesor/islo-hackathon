# Notes on 8 late-read AIE talks: code review as the bottleneck

Source files: /home/evgeny/src/att-pitch/research/text/talks/aie/<ID>.clean.txt. Timestamps are the paragraph markers in the clean transcripts (a claim sits somewhere inside the paragraph that starts at that time). Tags: own data / cited data / opinion / product pitch.

## EL123UNokkI — Building uReview, Uber's Multi-Agent Code Review Engine — Will Bond & Ameya Ketkar, Uber

Maturity: typical large company (thousands of engineers, six monorepos), building its own review tool. Not a vendor. Humans still approve every PR.

- [00:00:50] Time to first review rose from 3 hours (2024) to 9 hours (2026), "in addition to all of the volume changes". PR volume and PR size are both growing. Tag: own data (Uber metric "first time to review"; no breakdown, no definition of how the 9 hours is computed).
- [00:00:50] Verbatim: "So, in short, code review is now the bottleneck that we are running into." Tag: opinion backed by the metric above.
- [00:03:14] Multiple generators produce many duplicate comments, so a post-processing step rates, categorizes, filters and dedupes them "so that our engineers get only the highest confidence comments". Tag: own design. This is the AI-reviewer-noise problem, handled by filtering.
- [00:06:25] Verbatim: "the model doesn't know that it's wrong. It always confidently says 100% sure". Tag: own observation. Teams need to feed style guides and anti-patterns into the agent.
- [00:10:02] About 25,000 uReview comments a week. 10% of comments get some feedback. Only 4% of PRs get negative feedback. Overall addressed rate about 67%. "almost three quarters of the high severity issues" were addressed. Tag: own data.
- [00:10:49] Against a "very naive implementation", cost down 60% and quality/accuracy up "around 70%". Tag: own data, no baseline definition given.
- [00:09:14] Writing a team review skill was easy (asked Claude to read past reviews and write one). Running it at scale with consistent quality and low cost took many iterations. Tag: own observation.
- [00:11:35] Humans still approve code, but "we see a a short path in the near future to a percentage of our code landing automatically". No outcome reported; this is a plan.
- [00:12:22] Inner-loop (agent reads review) accuracy has to be higher, or the agent flip-flops: "fixes something, goes back, gets another code review, and has to kind of like fix backwards". "agents are more than happy to go through and fix 100 nits on a pull request where your engineers really get frustrated". Tag: own observation, no number.
- [00:13:08] Whether to "kill the outer loop" (human review) is posed as open; Uber's stance: expand it, with humans reviewing architecture, domain and product rather than implementation details. Tag: opinion.
- Not in the talk: review rounds, PR size numbers, merge conflicts, incidents, reviewer concentration, rubber stamps, comprehension of AI-written code.
- Strongest quotes:
  - "Now in 2026, that has grown to 9 hours uh in addition to all of the volume changes. So, in short, code review is now the bottleneck that we are running into."
  - "One of the biggest learnings in this process was like the model doesn't know that it's wrong."
  - "agents are more than happy to go through and fix 100 nits on a pull request where your engineers really get frustrated in situations like that."
- Caption issues: "Fabricator" is Phabricator. "U Review"/"you review" is uReview. "Amir" and "Ameya" are the same person. "nations" at 00:07:07 is likely "customizations". "cavitation" at 00:12:22 is probably a mis-hearing (meaning flip-flopping or oscillation). "Agentech" is agentic.

## -NFMsM2y0Vk — 12 Rules for a Software Factory That Doesn't Ship Slop — Dex Horthy, Factory

Maturity: vendor (Factory; speaker's company Human Layer was just acquired by Factory). Opinion talk with some cited benchmark data.

- [00:00:52] Cites "the study from Pharos of you know 30% of PRs merging without review, longer comments, more comments, more incidents per PR, more bugs per developer." Tag: cited data, original source is almost certainly Faros AI (not named beyond the caption "Pharos"); the exact figures beyond 30% are not given. Caption mangled ("longer comments, more comments" likely garbled).
- [00:00:52] Slop Code Bench (University of Wisconsin lab, run by Gabe Orlanski per 00:07:38): "GPT-5.5 got a 15% Astra I think scored 16.3". Tag: cited data. "Astra" is probably a mis-heard model name.
- [00:04:06] Framing: building now takes minutes or hours, "but the review and testing still takes hours or days if we're doing it in the old way". The response is "back pressure": agentic code review, agentic testing, CI and linters. Tag: opinion.
- [00:04:06] He asked the room who has agents review their PRs: "I thought it would be a little bit more, but that's pretty good." No count given.
- [00:07:38] Models writing Python 3 in Python 2 style ("percent S format strings are back"); slop "amplifying over time". Tag: own/benchmark observation, no number.
- [00:15:23] Manifesto text: "a swarm of agents can produce more work in a single day than a human can review in their entire career." Tag: opinion.
- [00:16:00] "slop is asymmetric. ... the cost of producing a thousand-line PR or a 10-page doc is approaching zero, but the cost of reviewing it is still fairly constant." Tag: opinion.
- [00:18:15] "Agent reviewers, linters, verifiers, they're very useful, but they are not ... sufficient. So for now, we'll still review some subset of the outputs. ... depends on the stakes." Also: "we may stop reading most of the code. ... we may still review a plan or a design or a result." Tag: opinion.
- [00:05:33] Against review as the constraint: he spends effort on upstream planning ("expected pain": probability of rework times cost of rework) and on codebase quality over time, not on review throughput. Tag: opinion.
- Not in the talk: time to review, rounds, PR size numbers, incidents from his own data.
- Strongest quotes:
  - "the cost of producing a thousand-line PR or a 10-page doc is approaching zero, but the cost of reviewing it is still fairly constant."
  - "Agent reviewers, linters, verifiers, they're very useful, but they are not Excuse me. They are not sufficient."
  - "a swarm of agents can produce more work in a single day than a human can review in their entire career."
- Caption issues: "Pharos" (Faros), "Astra" (model name), "Fable 4 5.2" at 00:08:26 (a model name, unreadable), "Dylan Moroy" (probably Dillon Mulroy of Cloudflare), "signers from ZoomInfo and I think AI and OpenAI" garbled, "flop" for slop at 00:05:33, "Sonet".

## WkBPX-oDMnA — Understanding is the new bottleneck — Geoffrey Litt, Notion

Maturity: frontier/AI-native team (Notion design engineer who uses agents daily). No vendor pitch except Notion features (HTML blocks, agents in Notion) and a free skill.

- [00:01:13] "Agents are writing tons of code for us. They're landing 50,000 line PRs. And it is getting harder to keep up." Tag: opinion/anecdote, no source.
- [00:02:56] He rejects the "code review is the new bottleneck" framing as correctness-checking: "those are all kind of thumbs up, thumbs down decisions", and agents are getting better at them. [00:03:33] "The role of humans in correctness checking is decreasing. And you know what? I actually don't hate that." Tag: opinion. This is evidence that review-as-verification is not the long-run constraint.
- [00:04:08] The real reason to understand is "understanding to participate": reviewing changes the reviewer, who carries that into the next loop. Tag: opinion.
- [00:05:17] "cognitive debt" (analogy to technical debt; he credits Margaret Storey and Simon Willison): at some point "you realize, wait, I've no idea what's going on. I basically can't participate anymore". Tag: cited concept, no data.
- [00:09:51] Authors reading their own AI PR: once sent a PR he thought he understood, and a coworker's "most basic question" showed he did not. Tag: own anecdote (n=1).
- [00:10:57] His rule: "I don't send code to uh others on my team to review unless I can pass the quiz about what my agents wrote." The quiz is 5 medium-difficulty questions at the bottom of an agent-written explainer doc. "It really is shocking the number of times this has caught me". Tag: own practice, no count. He calls the quiz a "speed regulator".
- [00:07:03] Technique: an "explain diff" skill that produces background, intuition, interactive figures, then "literate code diffs" in reading order. His team uses it daily. Tag: product/practice (free skill, plus Notion plug).
- [00:15:16] Shared spaces: multiplayer threads and docs in Notion so teams build shared understanding. Tag: product pitch.
- Not in the talk: any numbers on review time, rounds, PR size, merges, incidents. No data at all.
- Strongest quotes:
  - "When people say things like code review is the new bottleneck, I think that's the first thing that pops into people's heads is correctness checking."
  - "The role of humans in correctness checking is decreasing. And you know what? I actually don't hate that."
  - "my rule is I don't send code to uh others on my team to review unless I can pass the quiz about what my agents wrote."
  - "I've no idea what's going on. I basically can't participate anymore, right? You've built up too much cognitive debt."
- Caption issues: "Jeffrey Litt" (Geoffrey), "Margaret Stories" (Margaret-Anne Storey), "explainedif" and "Explain Diff scale" (skill), "Matuschak" spelled right, "AI" for "AIE" at 00:00:34.

## YIVkERhy8xo — We're the bottleneck, but we don't have to be — Ido Salomon, AgentCraft

Maturity: vendor selling the practice (creator of AgentCraft, a game-style agent orchestrator; also an MCP UI / MCP apps author). Product pitch with no data.

- [00:01:09] "each one of these agents requires you to steer them direct them review them and when it's at scale especially it's just exhausting". Frames the bottleneck as the human's attention across many agents, not review alone. Tag: opinion.
- [00:05:12] Two problems: "there's just too much to hold in our heads" and babysitting 20 tasks. Tag: opinion.
- [00:07:29] On review: "what do I do when I have again I don't know I would say 20 but even five things to review at the same time. ... it's very very hard". His product answer is a review kit with changed files, and photos or videos of what changed, or running several instances in parallel and picking the best. Tag: product pitch.
- [00:08:11] Asks whether he should be the only reviewer: "if I have a team, I might not even be the right person to review what's going on." Reviewer fit, not volume. Tag: opinion.
- No numbers on review time, rounds, PR size, incidents, or satisfaction. The talk's second half (lowering the floor for non-programmers, "potentially loopers") is unrelated.
- Strongest quotes:
  - "each one of these agents requires you to steer them direct them review them and when it's at scale especially it's just exhausting"
  - "even five things to review at the same time. Uh it's very very hard to get that out of the way."
- Caption issues: "ATMCraft" and "agent" are AgentCraft, "cloud code" is Claude Code, "codecs" is Codex, "Solomon" is the surname Salomon, "openclaw" may be a real tool or a mis-hearing.

## gbeuC0ud1p4 — Your PR Says the Tests Passed. Prove It. — Stephen Chin & Cassandra Chin

Maturity: vendor selling the practice (open-source TraceTune and Relate graph database; Stephen refers to "the Neo4j finance department"). A comedic story talk. Product pitch.

- [00:00:00] "a lot of pull requests are getting rejected. And it's not because the code is bad, it's because the PRs often contain incorrect information or are read in poorly." Tag: opinion, no count of rejected PRs.
- [00:06:14] Typical AI PR text is "a line by line explanation of the diffs", and incorrect facts in it can "cause a problem with conflicting PRs". Tag: opinion.
- [00:09:26] Example of an unverified claim: the PR said "no leader passing run is recorded" (likely "no failing run"), but the trace shows `bun test` and `bun x tsc` run at the same time, and they have to run sequentially for the test to pass. The PR claimed tests passed and all checks ran, "and actually that's not what the code did." Tag: own example from the TraceTune repo (n=1).
- [00:03:31] Repeated PR rewrites burn tokens ("token billionaire card"). Using cheaper writers lowered quality [00:10:37]. Tag: own observation.
- [00:16:10] PR Bench (LLM judges plus audit traces, "reviewed by a human as well"): quality on a 1 to 100 scale "74 to 76, 82 to 86, so plus two, plus four point", on Claude and Codex. Token use "about half as many tokens" with the graph layer. Tag: own data from own benchmark, vendor; no sample size given.
- [00:14:13] Design: cheaper (Haiku-class) reviewers, higher quality writer; "it's actually the the reviewing and the cross checking step which is more mechanical." Tag: opinion.
- This talk is about PR description accuracy and token cost. It reports nothing on review time, rounds, human reviewers, incidents, or satisfaction. The reviewer in the story ("Mira") is an agent character.
- Strongest quotes:
  - "a lot of pull requests are getting rejected. And it's not because the code is bad, it's because the PRs often contain incorrect information or are read in poorly."
  - "So he claims test passing and all the checks were run, and actually that's not what the code did."
- Caption issues: "Tracetune/Trace Tune/taste Tracetune", "Archie" (a character name for Relate), "Luna" and "Terra class" (model names, unclear), "Sonet", "Pierre Bench" (PR Bench), "leader passing run" (likely "failing run"), "robe upgrade" (probably "wardrobe"), "CO TD" (cd).

## dYh7TQkuYFE — I Believe Everything My Agents Tell Me: Three Levels of Review — Corey Gallon, Rexmore

Maturity: frontier/AI-native individual practitioner (one operator running agents across portfolio companies; 107 billion tokens in 2026 to date). Shares open-source skills and a newsletter.

- [00:00:00] "In about four in 10 sessions, an agent got something wrong that mattered." Based on his analysis of his own 2026 agent sessions. Tag: own data (single user; error rate in sessions, not in work outputs).
- [00:00:40] Three failure types: overstating what they did, wrong facts, wrong reasoning. Tag: own data.
- [00:01:12] Level 1: the job states the deliverable, where it goes, and a check command; the sub-agent must answer "Artifact verified" with a fingerprint or "artifact missing with the reason"; "Saying done on its own isn't a permissible answer." Tag: own practice.
- [00:01:47] Level 2: two agents do the same job independently, a third compares line by line against the source. Level 3: self-audit of claims (measured, checked, inferred, assumed), then cold reviewers in personas, then fresh reviewers on the revised version. Tag: own practice.
- [00:03:31] "In these cases, each review took minutes, not hours, and the agents do the checking, not me. At the scale we operate, checking it myself isn't an option." Tag: own claim.
- [00:04:39] Case 1, memory leak (9 GB): sub-agent used the wrong tool and reported done; with level 1 it instead reported "artifact missing" and 25 compiler errors. 19 minutes, about 16 million tokens. [00:06:20] Level 3 reviewers caught a wrong blame on a library and an overclaim that the fix "eliminated the leak completely". The PR went up with "honest numbers" and the maintainer merged it. About 15 minutes each, about 6 million tokens together. Tag: own data, anecdotes.
- [00:06:54] Case 2, a year of scanned statements: two agents extracted independently, a third compared. Caught 56 differences in descriptions, dates and notes; the year "balanced to the penny". About 20 minutes, 7.5 million tokens. Tag: own data.
- [00:09:16] Case 3, demand letter: the drafting agent's own check "verified" the letter; the two cold lawyer personas found a three-year auto-renewal clause (contract had renewed less than three weeks earlier). Also, the revising agent had deleted the line that correctly noted the renewal. 15 minutes, 13 million tokens. "The flawed version never went out." Tag: own data.
- Human review removed or reduced: yes, the human is not the reviewer. Outcome: anecdotal only (one merged PR, one clean ledger, one blocked letter). No error rate for reviewed outputs, no incident count, no comparison to human review.
- Note on token cost: about 6 to 16 million tokens per review is the price of removing the human reviewer in these cases.
- Strongest quotes:
  - "In about four in 10 sessions, an agent got something wrong that mattered."
  - "The original agent's own check had agreed with its own error."
  - "Saying done on its own isn't a permissible answer."
  - "I believe them because everything I rely on has been thoroughly reviewed and validated first. And most importantly, not by me."
- Caption issues: "Rexmore" is as given in the title list and not verifiable from the transcript, "[clears throat] errors" inline, "Sonet"-style spellings absent. "the agent performing the review has to end its review" at 00:01:12 likely means the agent performing the job.

## exiwa9QbQXI — The Software Factory: From Bug Report to Production Code — Davis Palmie, Factory

Maturity: vendor selling the practice (Factory, "member of technical staff"; previously Lumetric, then Slalom). Product pitch with a few cited headlines.

- [00:04:32] Verbatim: "Now, coding was the easy part. This actually was never the bottleneck." Then asks the listener to check "what's the median time to review a PR? How long does it take you to reproduce user bug reports". Tag: opinion; he does not give his own numbers.
- [00:05:10] "If you pull your dora metric, the time from code written to time in production, I would bet dwarfs the time actually making those engineering changes." Tag: opinion ("I would bet"). This is evidence against review alone being the constraint: he lists stale docs, test suites owned by separate teams, bug reproduction, and handoffs between teams.
- [00:08:25] "you can achieve the same performance on code review with GPT 5.2 as with the latest Opus models, but at half the price", and open-source models cut cost "10 to 30x cheaper". Tag: product pitch, no data or source shown.
- [00:02:43] Cited headlines: "Uber's CTO blowing through the years, AI budget by April", "Microsoft clawing back clawed code licenses". Tag: cited data, no source named (same story appears in the Ironclad talk).
- [00:07:03] Start narrow with incident triage; engineers review the agent's diagnosis and build trust before closing the loop. Tag: opinion/practice.
- [00:15:58] "Humans need to stand as validation gates in this factory." Humans stay in the loop for architecture, strategy, direction. Tag: opinion.
- [00:16:37] Metrics he recommends: signal to production time, human intervention count, median time to repair, shelf life of code, cost per PR. "Lines of code and tokens generated are gameable metrics." Tag: product pitch.
- Not in the talk: any measured review times, rounds, PR sizes, incidents, or outcome of removing review.
- Strongest quotes:
  - "Now, coding was the easy part. This actually was never the bottleneck."
  - "If you pull your dora metric, the time from code written to time in production, I would bet dwarfs the time actually making those engineering changes."
  - "Humans need to stand as validation gates in this factory."
- Caption issues: "Lummetric" (Lumetric), "Davis Palmy/Palmie", "copy pastaster", "PTO frontier" (Pareto frontier), "O of N to O of one", "clawed code licenses" (Claude Code), "mmd files" (agents.md).

## dSg0pu8d6qg — From Tokenmaxxing to Trusted Throughput — Mingsheng Hong, Ironclad

Maturity: typical company (legal-contracts SaaS; VP of engineering; says it only recently got past the adoption phase "over the last couple quarters"). Not a vendor of this practice (recruiting plug at the end).

- [00:13:39] Verbatim: "AI code generation is making PR creation abundant. So now the the bottleneck from kind of the whole life cycle perspective gets shifted onto re review and they're subsequently merging the PR. Does that resonate? I see some heads nodding." Tag: opinion, audience nod, no data.
- [00:14:20] Anti-pattern: when CI is overloaded, engineers submit large PRs instead of splitting them, "which is pretty risky because it makes the human review overhead higher it also reduce the quality of the review because the human attention can be spread thin". Tag: opinion, no numbers.
- [00:15:09] Review approach: AI tooling as "the first level of defense", for style and missing tests; authors fix those before a human sees it; humans judge architecture and security and "take the final accountability". They do not replace human reviewers. Tag: own practice, no outcome numbers.
- [00:15:46] CI is the second bottleneck: smaller, more PRs put pressure on CI; flaky tests mean engineers babysit PRs or run agents to babysit, wasting tokens. "These are not ... perfect solution and also tend to make engineers feel a little bit lower morale". Tag: own observation. Metrics they track: wall-clock time from PR ready to PR submitted (red flag if an hour of CI becomes two or three hours) and number of retries to get tests through. [00:17:24] No values reported.
- [00:03:38] Satisfaction: a resistant engineer's concern, "a lot of the joy and the pride got taken away and replaced with me reviewing AI slop code". Tag: cited anecdote from colleagues.
- [00:10:29] Throughput metric history: open PR count showed "a big kind of inflection", then merged PR count, then merged PR weighted by an LLM-scored t-shirt-size complexity. Tag: own practice. No numbers shown.
- [00:12:50] "Trusted throughput" has three buckets: objective checks (coverage, security, canaries), human review/design review, and customer outcomes (rollbacks, tickets). Tag: opinion/framework.
- [00:00:40] Cited stories without source: Amazon token leaderboard, Meta, "some companies spending $500 million on cloud oops within a month". Tag: cited data (no source named).
- Against review being the only constraint: CI and flaky tests are named as a co-bottleneck, and token spend and metrics (value measurement) are the main topic. Review-time numbers are never given.
- Strongest quotes:
  - "AI code generation is making PR creation abundant. So now the the bottleneck from kind of the whole life cycle perspective gets shifted onto re review and they're subsequently merging the PR."
  - "I used to really take pride and joy in handcrafting the code and now a lot of the joy and the pride got taken away and replaced with me reviewing AI slop code"
  - "it makes the human review overhead higher it also reduce the quality of the review because the human attention can be spread thin"
- Caption issues: "Mingshan/Mingsheng", "cloud oops" (Claude Opus), "claw code" (Claude Code), "peer" and "PO" for PR at 00:17:24 and 00:11:17, "M and" for LLM at 00:12:06, "re review" for review.

---

## Most useful findings across the eight

1. Uber, EL123UNokkI [00:00:50]: time to first review went from 3 hours (2024) to 9 hours (2026), with volume and PR size also up. The only measured review-latency number in this batch.
2. Uber, EL123UNokkI [00:10:02]: 25,000 AI review comments a week, 67% addressed, about three quarters of high-severity ones addressed, 4% of PRs with negative feedback.
3. Palmie/Factory, exiwa9QbQXI [00:04:32] and [00:05:10]: "coding was the easy part. This actually was never the bottleneck", with code-to-production time (DORA) said to dwarf coding time. This is a vendor claim ("I would bet"), with no data, and it argues against review alone being the constraint.
4. Litt/Notion, WkBPX-oDMnA [00:02:56] and [00:10:57]: correctness checking is shrinking as a human job; the lasting constraint is understanding. His own rule is to pass a quiz on the agent's code before sending it to a reviewer. No numbers.
5. Gallon, dYh7TQkuYFE [00:00:00], [00:03:31]: a heavy single-user case of removing himself as reviewer, with agent-based review catching a contract auto-renewal that the author agent's own check missed. Cost 6 to 16 million tokens per review. Outcome is anecdotal only.
6. Ironclad, dSg0pu8d6qg [00:13:39] and [00:15:46]: a typical company's claim that the bottleneck moved to review and CI, with flaky tests and CI queue time pushing engineers into large PRs, and the "reviewing AI slop" morale cost. Opinion, no numbers.

---

## Quote verification

Files: /home/evgeny/src/att-pitch/research/text/talks/tessl/ and /home/evgeny/src/att-pitch/research/text/talks/aie/.

| ID | Claim | Result |
|---|---|---|
| jCVvVVXcxbQ (tessl) | 5,000-line PR | Found at [00:25:39], verbatim: "This is a 5,000 line PR. I would never let an engineer write a single PR that's that big." The author is a colleague who told Claude Code to port an MCP client from Go to Hacklang, left it for two hours; the speaker does not say "Claude wrote it" in those words but says he "asked cloud code please convert all of this to to hack" [00:25:02]. |
| jCVvVVXcxbQ (tessl) | big PRs get no comments | Found at [00:30:00], verbatim: "talking about that 5,000 line PR, why does it not get any comments? Because you just kind of run out of steam as you're reading it and it becomes kind of challenging." The words "run out of steam" are in the transcript, "because you just kind of run out of steam" is verbatim. |
| -aVBe6SlPTw (tessl) | Microsoft AI reviewer, >90% of ~800k PRs/month | Differs. [00:01:02]: "more than 800k PRs created and reviewed on a monthly basis". [00:03:20]: "Today we review more than 90% of the pull requests in the company impacting more than 95% of the developers." The word "Microsoft" does not appear in the transcript. The company is not named in the text; "100k engineers, product managers and designers" and "150k repositories" are given. |
| -aVBe6SlPTw (tessl) | 10-20% faster PR completion; 50-60% usefulness | Found at [00:03:20], verbatim: "10 to 20% improvement in PR completion time and also our usefulness rating is between 50 to 60%." Said to be from "different experiments". |
| TswQeKftnaw (aie) | ~50% of human comments lead to a change | Found at [00:08:43]: "only about 50% of human comments lead to changes" (measured on open source repos and repos Graphite has access to). |
| TswQeKftnaw (aie) | AI reviewer 52% | Found at [00:09:47]: "as of March, we're at 52%". |
| TswQeKftnaw (aie) | nitpicks "technically correct" but "really frustrating" | Partly differs. "technically correct" is at [00:05:15]: "a human can pretty much always leave this comment and it be technically correct." "really frustrating" is not used for nitpicks; the nearest words are at [00:03:00]: "you find it pedantic, frustrating, annoying when it comes from LLM", and at [00:01:41] "a really really frustrating experience" (about AI bug-finding in general). |
| RQerOLmFiiE (tessl) | review is 60-70% of PR cost at three to five rounds | Found at [00:09:23]: "if you're starting to do like three, four, five review rounds, your cost per PR ratio is like 60 70% in review". Context: normal is "around half", target 30 to 40%. The speaker says three, four, five, not "three to five". |
| RQerOLmFiiE (tessl) | large PRs get "less rigor" | Differs slightly. [00:19:02]: "people maybe start reviewing PRs with a little bit less rigor or just like a larger PR where more can go more can slip through." The words "less rigor" are verbatim, with "a little bit" before them. |
| v-0JZTX7Kzg (tessl) | an agent removed a check so 35 tests went green | Found at [00:15:36]: "it essentially just removed the check uh for cancellation with a double L where linear was using cancellation with a single L, which just started making 35 tests green". Spelling mismatch between Linear and the team's fixtures. |
| DFDyRt4cU1Q (tessl) | Meta test-slop check | Found at [00:04:41] (intro: "Ian Thomas at Meta ... an anti-test slop initiative using AI to judge whether the AI's tests are worth having") and [00:05:52] (speaker: "an anti-test flop initiative ... on CI ... using a different AI tool to judge the quality"; "flop" is a caption error for slop). [00:06:40]: still runs "pretty much on every diff that's got significant volume of AI generated tests in it". |
| DFDyRt4cU1Q (tessl) | 7,000-line PR | Found at [00:06:40] (host intro: "what you do when a 7,000-line pull request lands") and [00:07:13] (speaker Christopher Baity: "maybe a pull request is going to land which is, you know, maybe 7,000 7,000 changes"). The 7,000 is a hypothetical, not a measured PR. |
| _mi3alkqy4s (aie) | 741% more code, 30% more software shipped | Found at [00:01:37]: "wrote 741% more code but only 30% more software shipped". Source: "three economists tracked more than 100,000 GitHub developers"; the authors "are blunt that review was the bottleneck". Study not named. |
| _mi3alkqy4s (aie) | Cisco 400 lines | Found at [00:03:53]: "reviewers stop finding defects effectively if they try to read more than 400 lines of code in one sitting" and effectiveness falls off past 450 lines in an hour. Study: "two decades ago at Cisco", 10 months, "2 and a half thousand reviews", "3.2 million lines of code" (said "3.2 2 million"). |
| _mi3alkqy4s (aie) | 10,000-line PR = 3-4 working days | Found at [00:03:53]: "a 10,000line agent pull request at that pace would take three or four working days to get a real human review." |
| MQiojLnK-E0 (aie) | Robinhood ~60% of data PRs merge with no human review | Found at [00:23:20]: "about 60% of the data pipeline PRs merged without a human review." The transcript text never names Robinhood; the name comes from the title list entry ("Chetas Joshi, Robinhood"). Figures are "as of August 31st, 2026". |
| MQiojLnK-E0 (aie) | review effort down ~75%; incidents down ~30% | Found at [00:23:20]: "about 75% less manual review effort", "Incidents tied to these PRs are down about 30%", plus "about 132 engineering hours a month" saved. |
| MQiojLnK-E0 (aie) | ~2% miss rate | Found at [00:20:56]: "As of August 31st, 2026, our miss rate was about 2%. Mostly from the gaps in the rules rather than the failures of the judgment." No clean false-escalation number is given. A "miss" is a bad PR the agent approved. |
| 4_VQBbs2iQA (aie) | Intercom 17.6% auto-approved | Differs in wording. [00:15:53]: "we have this like 17.6% uh approval rate of our automatic code approval". Speaker is Brian Scanlan, Intercom (named in intro, title list). The sentence is unfinished ("and it's like a lot more"). |
| 4_VQBbs2iQA (aie) | "our current bottleneck is code review" | Found at [00:15:53]: "we're starting to move into like our current bottleneck is code review and but you can see...". Verbatim, in the middle of a broken sentence. Same paragraph: "doubling PR throughput in faster than 1 year". |
| AnsXWH2_EBU (aie) | 2,500 to 30,000 merges a day | Found at [00:05:09] and [00:05:58]. Said by Manish Kapur (Sonar) citing an Anthropic post: "about 30,000 code changes every single day. They used to do about 3,000 or so, 2,500 or so". Addy Osmani (Anthropic) confirms only the earlier figure: "we were merging about 2,500 changes all the way back in May". He does not restate 30,000 in the passage. |
| AnsXWH2_EBU (aie) | Sonar 76% figure | Found at [00:03:49], garbled: "75%of the the 76%of the developers that generate AI code, uh they are saying that it it's being code is being produced at a speed that is impossible for them to verify it." Source is Sonar's State of Code survey, "more than a thousand developers" [00:08:10]. Self-corrected from 75% to 76%. |

## O_zcc6Xl12g — All Code Is Slop (Except Mine) — Lauren Tan, SpaceX — AI Engineer, 14 November 2026

Fetched 7 December 2026. Maturity: level 4 (agents merge most of their own pull requests).
The speaker's company sells the agent tool she describes ("Graph Bot is a great way to
build that outer loop", 00:16:07). All figures are self-reported, with no baseline before
agents.

- [00:00:35] "I shipped 3,000 pull requests to production" in one month; it took six months
  to get there (00:01:23). Tag: own experience.
- [00:03:12] "I remember going into work in 2024 and reviewing the three pull requests that
  my colleagues wrote ... today, that number is more like 300." Tag: own experience. Tree: E1.
- [00:04:18] Workarounds, anti-patterns and debt are "likely to be just copied by the next
  agent since it looks like the established pattern in your codebase". Tree: C20.
- [00:08:41] "every time we correct our agents, it turns into one of these deterministic
  checks"; [00:09:23] "at some point you'll realize there's there's nothing left to review.
  And you can just let agents merge their most of their own pull requests." Tree: R3
  (counter-case); `research/frt-candidates.md`.
- [00:09:23] Review "shrunk into looking at verification artifacts": videos, screenshots,
  diagrams, formal verification (TLA+, Lean). Tag: own team.
- [00:13:37] 11,000 pull requests in a month; a stable release about once a day; about 227
  people contributed at least one pull request in October. Tag: company data, unaudited.
- [00:14:14] "the number of PRs that get reverted has actually gotten lower on a relative
  basis and is steady at about half a percent"; startup, typing and chat switching got
  faster. Tree: U11 (against, level 4). A revert share is not a change failure rate.
- [00:16:07] Release fuzzing by agents opens fix pull requests and auto-merges them; "most
  product code that we land no longer really requires deep human review". Tree: R3.

Bearing on the claim: at level 4, with heavy investment in lint rules, tests and
verification over six months, one team reports review no longer being the gate and
reverts steady. It says nothing about levels 0 to 2, where the tree's entities apply.

## M7DZS0WnrGA — SpaceX Engineer Explains: The New Rules of Building With AI — Nate Herk — YouTube, 5 December 2026

Fetched 7 December 2026. Secondhand: a summary of Lauren Tan's talk (above), Laurie Voss
(_mi3alkqy4s), Armin Ronacher, Matt Pocock and Anthropic's Claude Code docs, with the
presenter's own experiments. Nothing in it is primary data for the tree.

- [00:02:00] "developers who turn on coding agents write about eight times as much code,
  but they only ship about 30% faster", attributed to Voss. This garbles NBER w35275
  (741% more lines and 20% more releases for sync agents; 180% more commits falls to 30%
  more releases); see `research/notes-primary-sources-2026.md` section 2.
- [00:02:00] "one big change from your agent can take a person about a week to review
  properly", attributed to Voss. Not found in the Voss transcript; not used.
- [00:05:36] Presenter's own run: an agent added a feature 100 times and reported
  "everything works" 73 times; a second agent checking after each round found bugs the
  first never mentioned. One run, no counts of bugs. Tag: anecdote.
- [00:06:42] Matt Pocock's one-way door test for where human review is still needed; an
  agent emailed "about 150,000 people a discount code that nobody actually approved"
  (presenter's company). Tag: anecdote.

Bearing on the claim: none new; use the primary talks.

## Se8jHLliLXE — The State of AI in Software Development: Data from 400+ Orgs — Justin Reock, DX — AI Engineer, published 30 September 2026

Recorded before DX's Q2 2026 report (he says it comes out "by midish end of July"). The
captions spell his name "Justin Rio". DX sells the measurement platform; all figures are
from its customers. Primary write-ups, saved as `research/text/sources/getdx-*.txt`; the
full PDF reports need an email to download and are not saved.

- [00:06:57] PR size 44 to 72 lines in a year. DX's newsletter says median, July 2025 to
  June 2026 (`getdx-pr-size.txt`); the talk says average. Used on U2.
- [00:07:40] With a 45-minute to one-hour build, an engineer crams four AI-written
  functions into one PR instead of four. First direct source for C23 > U2.
- [00:08:26] Survey item on working in small incremental changes down 10%. Used on U2.
- [00:15:28] PR throughput: median +7.76%, mean 13.1%, November 2024 to February 2026,
  AI usage up 65% (`getdx-velocity-longitudinal.txt`). The talk's "70% range" for top
  performers does not match the report's 90th percentile of about 44%. Used on U12, E1.
- [00:04:37] Change failure rate moves both ways by company; up to 2 points against a
  benchmark near 4%. The Q1 2026 post says the same (`getdx-q1-2026.txt`). Used on U11.
- [00:06:12] Code Maintainability up, Change Confidence down. Q2 post: +3.8% and -6.1%
  from Q1 2026 (`getdx-q2-2026.txt`). Evidence table only; no entity says it.
- [00:14:38] Code generation is 14 to 16% of the value stream; [00:16:14] cites Goldratt:
  an hour saved at a non-bottleneck is worthless. Used on U12.
- [00:17:01] Zapier automates about 3,000 code reviews a week, superficial checks, humans
  still review, agent comments stay in the PR. Secondhand. Used on C6.
- Not used: Morgan Stanley 300,000 hours, Zapier standups 5 to 2 a week, Spotify SRE
  agent (secondhand, not about review); juniors use AI most, seniors save the same time
  with fewer tokens (the Q1 2026 post says juniors now save 4.9 hours a week, Staff+ 4.8).
