# Notes, part-02

Transcripts: /mnt/data/Videos/AIEngineer/ID.clean.txt. Captions are auto-generated; likely mis-hearings are flagged inline.

## tbDDYKRFjhk — Does AI Actually Boost Developer Productivity? (100k Devs Study) — Yegor Denisov-Blanch, Stanford
Maturity: research group measuring many typical companies (600+ firms, enterprise to startup); speaker is not selling a practice. Reduced or removed human review: not discussed; no outcome reported.
Little on review. Productivity is measured from git commits (model scores code changes per commit), not from PRs or review events.
- [00:10:24] Own study data: AI raises output "roughly 30 40%", but rework cuts the net to "roughly about 15 to 20%". Rework = edits to recently written code.
- [00:09:38] Own data, one team of ~120 devs: "by implementing AI, you get a bunch more of rework... you feel like you're delivering more code because there's just like more volume of code being written, more commits".
- [00:13:21] Gains by task: low complexity greenfield 30 to 40%; high complexity greenfield 10 to 15%; low complexity brownfield 15 to 20%; high complexity brownfield 0 to 10%. Sample: 136 teams, 27 companies.
- [00:11:03] Distribution of gains starts at minus 20%; some teams lose productivity.
- Does not mention review queues, merge time or reviewer load. Weak support for "review is the bottleneck"; the net gain is lower than raw output because of rework, which is one downstream cost.

## TJPInBjhE4Q — ReviewDebt: a practical framework for scoring every pull request — Sachin Gupta, eBay (caption: "Ebay")
Maturity: practitioner at a typical large company (eBay) presenting his own scoring framework, analysing public repos; not an AI-native team. Reduced or removed human review: he argues against it (no outcome reported from anyone who did it; cites Faros figure that 31% more PRs merge with no review, no outcome tied to it).
Mixes third-party statistics with a product/framework pitch (deterministic PR scoring tool). His own scan: 524 PRs in 3 public repos.
- [00:00:37] Third-party (GitHub, Oct 2025 report): commits up 25% year over year, "comments on the comments dropped 27%" (likely mishearing of "comments on commits"; he calls it a proxy for review activity). "Code production volume actually went up, but the review attention went down."
- [00:01:11] Third-party (Faros AI 2026 benchmark): "Median PR review time is up by 441.5%"; reviewed PRs take "5.4 times longer"; "31% more PR are now merged with no review at all." Quote: "AI is producing the pull request very fast, but humans cannot responsibly review them at that pace. This gap is called as review debt."
- [00:01:59] Third-party (Faros, April 2026, 22,000 devs, 4,000 teams): PRs per developer up 16%; median PR size up 63%. [00:02:34] "44 lines to 72 lines per pull request" (DX 2026 study, 400 orgs). Open-to-merge cycle time "modestly down"; PR throughput up ~8% with AI usage up ~65%.
- [00:03:22] Opinion: "Cycle time going down when reviewers stop pushing back." Count and cycle time are "vanity metric[s]"; "They tell you the speed of production. They do not tell you the speed of trust."
- [00:03:54] Opinion/anecdote on reviewer behaviour: "PRs are sitting unreviewed for 3 days, 4 days, and then they suddenly get a thumbs up at 11:00 p.m. before a Friday deadline." Also reviewer fatigue; tests that "assert what the code did, not what the code should do"; incident lag (bug surfaces weeks after merge, not linked to AI change).
- [00:05:19] Opinion: "Once leadership sees the new throughput, you don't get to hire reviewers in proportion. There is no slack left to pay the debt back." When most of a PR is generated, "attention contracts to syntax and obvious bugs."
- [00:08:56] Cross-team review: count of distinct code-owner teams in a diff; "You need multiple approvals from multiple engineers in multiple different context. The coordination overhead easily exceeds the time the agent save producing the code." Agents "reach into many files" instead of fixing at root cause [00:07:08].
- [00:17:22] Own scan (3 public repos, 524 PRs, 27 to 90 day windows): AI-authorship markers on 5 to 20% of PRs weekly; review burden tracked volume, not AI share. One repo: "186 senior reviewer hours in 27 days", another 43. 228 senior reviewer hours total (estimated by his tool, not measured). One repo sustained "nine PR per day" merge rate. One PR estimated at 5,036 minutes (84 hours) of review. Only 4 of 524 landed in high-burden bands, all large migrations/SDK rewrites/multi-team refactors. AI detection relies on co-author footers, branch names, PR text, so it undercounts (one repo 0%).
- [00:24:26] Anti-patterns he lists: "approve with comment merges", "We'll catch it in QA", "PRs smaller now", "Stop writing LGTM on the PRs."
- Mild counterpoint (own data): AI-authored PRs did not land disproportionately in the high-burden band; PR volume and complexity drove burden.

## TlOAhw9t5DA — Merge Is the Bottleneck — Prasanna Sankar, Vorflux (captions spell it "Warflex"/"Worxflex"; transcript mis-hears the product name)
Maturity: vendor selling the practice (cloud agents, merge queue, bots); founder runs 20-30 parallel agents himself. Reduced or removed human review: advocates 'approve approve approve' and bots that learn confidence [00:16:12]; no outcome reported (no incidents, reverts or rollbacks given). Only negative reported: Sentry-flood automation produced PRs nobody had time to merge [00:12:40], attributed to others.
Product pitch. Despite the title, he names project management and starting tasks as the current bottleneck; merge/review are earlier stages.
- [00:07:44] Product: "Post that code review becomes a big bottleneck. Often times people ask multiple models to do reviews for you and we bake that in inside the harness." Reviewers are sub-agents (e.g. build with Claude, review with GPT).
- [00:08:17] Product: "when agents are opening a lot of PRs in parallel... you need something like a merge queue which we built which constantly like rebases, keeps you mergable with master and like lands the PR by itself." (Merge conflicts across parallel PRs.)
- [00:08:55] Own experience: desktop agents ran "three to five things in parallel"; cloud agents "20 30 things". "now the bottleneck changed from writing code to project management." Past ~10 parallel tasks it gets hard to track [00:09:40].
- [00:12:40] Anecdote: pointing an automation at all Sentry alerts yields "a flood of PRs just hit you that nobody has times to time to merge."
- [00:16:12] Example flow: bot drafts PR, tags the responsible engineer, "The engineer approved it. It got merged." Opinion: "the future is just like approve approve approve."
- Contradiction to the title: the stated bottleneck moved past review and merge to starting and tracking work.

## TswQeKftnaw — AI powered entomology: Lessons from millions of AI code reviews — Tomas Reimers, Graphite
Maturity: vendor selling the practice (AI code review product). Reduced or removed human review: not claimed; bot is an added reviewer. No outcome reported on removal.
Company data on its AI reviewer (Diamond) plus product pitch.
- [00:00:14] "the amount of code being written by AI was going up and up and up, but so was the amount of bugs."
- [00:01:41] Early LLM review gave comments like "update this code to do what it already does" and "revert this code to what it used to do because it used to do it"; "lost us a lot of confidence".
- [00:02:13] Nitpicks: LLM leaves "You should add a comment describing what this class does... extract this logic out into a function, or ... make sure this code has tests." "technically correct to developers, they're really frustrating." Developers find the same comment "pedantic" from an LLM but accept it from a human [00:03:00].
- [00:05:15] "a bot can pretty much always leave this comment." (LLM reviewer always has something to say; they restricted prompts to comment types humans want.)
- [00:08:10] Own data: downvote rate "less than a 4%".
- [00:08:43] Own data: "only about 50% of human comments lead to changes" (within the same PR); the bot reached "52%" as of March. So a human reviewer's comments are acted on about half the time.
- [00:06:47] Tracks 10,000 review comments categorised by LLMs (bug, accidental commit, performance/security, doc mismatch, style, tribal knowledge). LLMs miss tribal knowledge ("we used to do it this way").
- Nothing on review rounds, wait times, or reviewers posting agent output under their own name.

## U92J5mCDLMc — 40x More Merged PRs With 2.7x the Engineers — Walden Yan, Cognition
Maturity: frontier/AI-native team that is also the vendor (Devin). Reduced or removed human review: PRs 'without a single human involved' by default [00:01:29], humans see video evidence in Slack [00:03:31]. Outcome: claims quality is 'just as high... if not higher' [00:00:57] with no measure; no incidents, reverts or rollbacks reported. Outcome beyond that: no outcome reported.
Own company data; product-adjacent (Devin). Counter-evidence to "review is the bottleneck", but quality claim is unsupported.
- [00:00:12] "this 40x is a 40x in the number of merged PRs we are producing on our engineering team" over ~12 months; headcount grew 2.7x. [00:00:57] "I would dare to say that these PRs are just as high quality, if not higher quality" (opinion, no measure given).
- [00:01:29] "We have PRs that go from initial bug report to final merge and monitoring and maintenance without a single human involved. Often time, human judgment is needed, though, and that's where we have escalations."
- [00:03:31] Humans verify by evidence (video the agent sends back) in Slack, "without having to open an IDE or even GitHub most of the time."
- [00:07:23] Mentions "AI code review" as a CI stage before human involvement; agent posts ideas such as lint changes to "catch 20% more of these bugs before they ever hit AI code review".
- [00:12:26] Android port: "merging upward of like 40 50 PRs a day"; "most days there's not a single human message going to this agent"; escalation only on key decisions. Hits human "final approval" only for things like GPU kernel work [00:10:19].
- Small pods of 2-3 engineers own bug reports, QA and PM [00:02:49] (no cross-team review hop).
- Contradicts: here merge throughput is raised by removing human review from the default path. No data on who reviews, review time, or incidents.

## u97zh6Rx8to — Should This Merge? — Itamar Friedman, Qodo
Maturity: vendor selling the practice (Qodo). Reduced or removed human review: proposes auto-approve for the low-risk lane, 'even if it's just 30%' [00:06:55]; no outcome reported.
Product pitch (Qodo's reviewer; transcript spells "Coto"/"Coder", likely mis-hearing of Qodo).
- [00:00:00] "we have a pile of PRs that we need to deal with and review. And the SLA are getting worse." [00:00:42] "we're still having humans needing to review that, and that's not good. We have to automate this bottleneck."
- [00:01:26] PRs arrive "nine of them in four different repos" and the team wants them all approved at once.
- [00:06:55] Proposal: three lanes by merge risk (blast radius, behavioral complexity, potential damage). Auto-approve the low-risk lane "even if it's just 30%". Medium: human reviewer on the PR; high: also review spec and plan.
- [00:09:11] "humans are not watching and making all the little annoying judgment points like reviewing every PR."
- [00:09:59] Using the coding agent to score its own risk is biased ("agents and LLMs love to comply").
- No numbers from own data.

## uuwDWRbxoYo — AI Writes More PRs. Who Validates Them? — Ali-Reza Adl-Tabatabai, Sonar (co-founder of Gitar, acquired by Sonar)
Maturity: vendor selling the practice (Gitar/Sonar). Reduced or removed human review: customers move to auto-approve and auto-merge [00:05:24 to 00:06:54]; no outcome reported, no figures.
Product pitch (Gitar).
- [00:03:10] "more PRs than before thanks to AI and bigger PRs, all of which can have defects... either you slow down and ask developers to review every PR very carefully or you rubber stamp PRs and you risk incidents in production." Opinion; no numbers.
- [00:01:48] Review/CI failures create outer loops "typically measured in hours and days"; async cross-timezone team review flows slow as teams grow.
- [00:05:24] Own observation of customers: they progress from reviews, to letting the agent block PRs, to auto-fix, to rules that auto-approve and auto-merge green PRs. "there's a clear trajectory towards fully automated PRs."
- [00:04:37] Can block merge on unresolved findings; auto-retries flaky tests.
- [00:09:37] Claims "less time spent on actually reviewing code" and better sentiment; no figures.

## Ve2bAarPA2I — Better AI Models Won't Fix Your Engineering Team — Nicholas Arcolano, Jellyfish
Maturity: analytics vendor reporting a mix of typical companies (447 firms); not an AI-native team. Reduced or removed human review: not discussed; no outcome reported.
Company data (50,000 engineers, 447 companies; Cursor and Claude Code users). Output metric is merged PRs per engineer per week; no quality or review metric (he says so at 00:07:14 in Q&A).
- [00:04:29] Natural experiment: Cursor pushed users to Grok; no change in merged PRs per engineer.
- [00:06:34] Variance in PR throughput explained by: tool under 1%, skill use 3%, token use 9%, company/team 12%, the individual the biggest share.
- [00:10:47] Top 10% of consumers vs median: "double your output" for ~10x tokens.
- [00:11:37] 2x spread between top and bottom 10% of companies at fixed consumption; "your code base, your review process, um your culture" are in the company factor. 3.5x spread between engineers.
- [00:09:02] Half of engineer-weeks have no skill use; heavy skill use (30+ runs per week) gives about a 30% bump.
- Review process is named as a company-level factor only; no data on it.

## vGCJ7diEtrw — What It Actually Takes to Build a Software Factory — Tereza Tížková, Factory
Maturity: vendor selling the practice (Factory, enterprise customers such as EY and Adobe). Reduced or removed human review: replaced by agent validators (40% of a 16-hour mission [00:12:28]); no incidents or rollbacks reported; no outcome reported.
Product pitch (Factory Missions). Little on human review.
- [00:12:28] Own customer example: a 16-hour mission where validation took "even 40% of the whole process". Validators ("scrutiny" and "user testing") review code they did not write; workers run in sequence not parallel for "fresh context".
- [00:03:14] "generating code writing code that's the easy part compared to all the others."
- [00:16:54] Opinion: adopting AI on an unstructured codebase "you either succeed big or you can fail big"; code degrades.
- No review-queue, PR-size or merge data.

## VrpEyglYgeU — In the Land of AI Agents, the Verifiers Are King — Tariq Shaukat, Sonar
Maturity: vendor selling the practice (Sonar code verification). Reduced or removed human review: not advocated; argues for agent verification layers. Customer-reported 44% fewer AI-derived outages and 92% fewer issues at one bank [00:12:42, 00:16:32] relate to adding verification, not removing review. No incidents from removal reported.
Product pitch with some cited research.
- [00:06:44] Cites a Carnegie Mellon study: "a three to 5x boost in productivity or in velocity. Um that dissipates in three months", with rising security, maintainability, reliability and complexity issues. "you're building the technical debt as quickly as you are generating the code."
- [00:04:25] Cites METR: 50% success time horizon ~16 to 18 hours for newest model; at 80% accuracy ~3.5 hours. (Caption "meter"/"Mythos" may be mis-hearings.)
- [00:12:42] Customer-reported (not independently shown): AI-derived production outages "44% less frequent" with multi-layered verification. [00:16:32] A bank test: "92% reduction in issues".
- [00:15:41] "the velocity of this has to go up massively so to review the code using agents".
- [00:11:06] Opinion: "zero trust" verification, use different models since "every model has biases". [00:17:22] "cognitive surrender among human reviewers" appears in the abstract, not clearly in the audio.

## W76woOYHlvY — Software Engineering Is Becoming Plan and Review — Louis Knight-Webb, Vibe Kanban
Maturity: AI-native startup/tool vendor (Vibe Kanban, shutting down, 30,000 monthly active users). Reduced or removed human review: says it will not be removed ('reading code is probably something most people in this room are going to still have to do' [00:13:13]); no outcome reported.
Opinion plus personal use; company is shutting down (announced on stage, [00:14:01]). No review statistics in the audio despite the abstract.
- [00:03:04] "It has displaced work... moved to planning and reviewing." About "20 minutes back for every half an hour" of coding time; the rest goes to planning and review.
- [00:07:26] Quote: "spending 5 minutes of planning saves you 30 minutes of reviewing AI-generated code."
- [00:04:28] Plan-first yields "fewer rounds of review".
- [00:10:10] Past ~5-minute agent runs, devs parallelise; "as soon as you finished, say reviewing one piece of work, another has finished". Multitasking cost: "you can't pull humans out of something and back into something else every 30 seconds cuz it just fries their brain."
- [00:13:13] "very few companies with money on the line are actually going to ship stuff that's fully Vibe coded without actually checking the code. So, reading code is probably something most people in this room are going to still have to do."
- [00:13:13] Wish list: tool should "monitor GitHub pull requests and just look for comments" and react.

## WqZq8L-v9pA — What Data from 20m Pull Requests Reveal About AI Transformation — Nick Arcolano, Jellyfish
Maturity: analytics vendor describing about 1,000 typical companies (most use interactive tools; autonomous agents are under 2% of merged PRs [00:05:19]). Reduced or removed human review: not discussed; no outcome reported. Reported quality outcome: no significant link between AI adoption and bug tickets or PR reverts [00:09:59].
Company data (about 20 million PRs, 200,000 developers, ~1,000 companies, June 2024 to present); analytics vendor.
- [00:06:54] Own data: PR throughput rises "about a 2x change as you go from zero to full adoption"; [00:08:30] cycle time (first commit to merge) down "24%".
- [00:08:30] PR size: "PRs that are 18% larger in terms of net lines of code added"; files touched about the same. (Compare with Faros 63% and DX 44 to 72 lines in the eBay talk, different datasets.)
- [00:09:59] Quality: "we haven't found any statistically significant relationship" between AI adoption and bug tickets or PR reverts. "there's no smoking gun on quality yet". Contradicts the claim that unreviewed AI code is producing more incidents. [00:16:38] "maybe we can all ease up on some extreme quality anxiety."
- [00:07:38] Cycle-time distribution: cluster under a day, cluster at about two days, long tail. No time-to-first-review figure.
- [00:05:19] Autonomous agents (Devin, Codex) are under 2% of merged PRs; 44% of companies tried them in the last 3 months. So the PR volume in this dataset comes from interactive tools; the agent-flood scenario is not yet in the data.
- [00:13:45] Centralized/balanced architectures reach ~4x throughput; highly distributed (many active repos per engineer) show no gain. [00:16:04] Cross-repo coordination and migrations raise PR counts.
- Abstract in the listing says "2x increase in PR throughput and 24% faster cycle times"; matches the audio.

## yUmS-F9IX90 — Don't Build Slop (4 Levels of AI Agent Maturity) — Ara Khan, Cline
Maturity: vendor and AI-native team (Cline). Reduced or removed human review: not claimed; says to still read the code [00:08:41]; no outcome reported.
Mostly about building agents; little on code review. Opinion and practitioner advice.
- [00:08:41] Opinion: "Don't be a slob [sic, 'slop']... it's really worth spending some time just like thinking through the architecture... and just like actually at least spend some time reading the code even if you don't write everything by hand."
- [00:11:37] Parallel agents: each runs 8 to 10 minutes, so you run "two or three agents running in parallel at all times because you're inference bound"; Kanban board makes you "an engineering manager" with agents as ICs [00:12:25]. Tasks move to a "review" column when they need input [00:18:19].
- [00:15:26] Cloud agent output arrives as a PR to "pull down".
- Nothing on review rounds, queue time, or merge conflicts.

## zMiSRliEzv4 — Self Driving Products: Product Signals to Pull Requests — Joshua Snyder, PostHog
Maturity: vendor/AI-native product team (PostHog), feature in alpha. Reduced or removed human review: planned for easy changes (agent approval behind a feature flag [00:13:58]); no outcome reported.
Product pipeline in alpha; no review data.
- [00:02:06] Goal: "instead of ever looking at your analytics dashboard... we just want you to look at PRs that are ready for you in GitHub... maybe you want to review that, or maybe we can just ship that immediately behind a feature flag if it's not a risky change."
- [00:08:28] The research agent uses git blame to pick the reviewer for each generated PR.
- [00:12:03] Own lesson: "if you just throw an agent at a problem, it will try to fix something... you end up with a lot of noisy PRs that aren't doing meaningful things." Specificity filter before PR creation.
- [00:10:42] Agent iterates on CI failures and "a comment from an agent who's reviewing it" until PR is green; "you wake up to just green PRs."
- [00:13:58] Plan: "instead of you reviewing changes, if the change is pretty easy, let's just approve it with an agent and deploy it behind a feature flag"; roll back the flag if it fails. Stated as future plan; "no outcome reported".
- Not about reviewer load. Marginal fit.

## YgEv7IQzGdM — How to Kill the Code Review — Ankit Jain, Aviator
Opinion plus product pitch (Aviator "Verify", pilot). Statistics are cited without sources.
Maturity: vendor selling the practice (AI code verification platform); not an AI-native engineering team's own data.
- [00:01:28] "the reality is we've already stopped reviewing it. There is 861% code churn... The incidents to PR ratio is increasing. That means even if you're doing reviews today, they're not effective." "We have just increased the bottleneck to from the coding now kind of like coding is solved to now reviewing... You're spending four x the time that you were spending before just waiting for the reviews."
- [00:02:08] "today, over 30% of changes are actually getting merged without a review at all." (Same 31% figure as the Faros number cited in TJPInBjhE4Q; source not named here.)
- [00:02:08] AI reviewing AI, human skims: "you're eventually just looking at, okay, if AI has reviewed it, most of the things probably found, let's just kind of like do a skimming of it and merge it. So, when AI reviews and nobody reads, we have configured the wrong thing." This is the rubber-stamp pattern, stated as opinion; he does not say reviewers post agent output under their own name.
- [00:03:19] Review also does alignment: "knowledge sharing, mentorship, architectural feedback, onboarding"; he corrects his earlier five-layer trust model for missing this.
- [00:06:32] Proposal: "AI slop registry" built from repeated review comments; homework: "mine your last 1,000 review comments" [00:13:48]. "Every recurring comment is now a guardrail that you don't have to review again."
- [00:13:08] "reviewers are reviewing the intent, not the diff."
- [00:14:37] "It does follow a J curve. So, pain is real."
- Reduced or removed human review: advocates replacing line-by-line review with intent/evidence review; no outcome reported (no incidents, reverts or rollbacks given, product still in pilot [00:15:27]).

## X6l4lpA0_NY — Harness Engineering: How to Build a Software Factory — Dru Knox (caption "Drew Knox"), Tessl (caption "Tesselo")
Product pitch plus method; no numbers from own data.
Maturity: vendor selling the practice (agent enablement platform); describes factory as a goal ("40% there" [00:16:10] is a hypothetical customer line).
- [00:03:23] Defines automation: "How much do you need to review or build trust in the solution before you accept it?... You can have high autonomy... but low automation because you don't trust it yet. And so you're reviewing all of the code directly."
- [00:07:43] Outer-loop checks "are taking away human review time", e.g. agentic QA, mutation testing.
- [00:11:47] Workflow: issue to headless agent to PR; "engineers engage with comments on the PR".
- [00:19:24] Metrics to drive down: "manual takeovers, driving down human PR comments"; more PRs "initiated without human input".
- [00:05:20] Opinion: factory removes backlog; quality should hold constant first and later rise.
- Reduced or removed human review: goal only; no outcome reported.

## -X3yXTwGs9A — AI Writes Code Faster Than Your Team Can Review It — Andrew Norrish, Sourcegraph
Mostly customer anecdotes and unsourced industry figures; product pitch (code search/context engine).
Maturity: vendor selling the practice; describes large enterprise customers (one with 5,000+ developers [00:15:46]), typical/regulated, not AI-native.
- [00:02:32] Opinion from customer conversations: "that bottleneck is now very clearly with how quickly humans can review the code that the AI is now writing."
- [00:03:08] "whether or not developers actually trust the code that they're pushing now matters a whole lot less than just getting ahead of an ever-growing list of PRs that they need to review." "gets merged into production without a human ever seeing it more often than not now."
- [00:07:19] Unsourced "some organizations" figures: "almost twice the number of PRs are being merged"; PRs "more than double the size"; developers "almost twice as much time just doing code review".
- [00:08:00] Developer survey figures (source not named): "Almost every developer will say that they don't trust everything that AI is writing"; "almost half of developers will say they don't always verify the code". Said AI code is "more difficult to review uh because it wasn't written by or necessarily always for a human."
- [00:06:01] "incidents increasingly have started tracing back to unreviewed AI code"; rollbacks, hot fixes, customer-impacting incidents up [00:08:31] (unsourced). Cites Anthropic reporting lower comprehension [00:09:06].
- [00:04:18] Hiring more SREs "as a band-aid"; incident rise outpaces hiring.
- [00:17:06] Customer built an internal code review agent used by thousands of developers; no figures.
- Reduced or removed human review: describes it as happening de facto (unreviewed merges leading to incidents), attributed to unnamed customers; no named incident, no measured outcome.

## wP3P89YB9fA — Catch the Bugs Your Code Review Misses — Killian Carlsen-Phelan & Taylor Luttrell-Williams, Sonar
Hands-on workshop for Gitar; the first 10 minutes contain the claims, the rest is a demo (read through [00:13:30] only; demo walkthrough not read closely).
Maturity: vendor selling the practice (workshop for own product).
- [00:05:11] Opinion: "an obvious review bottleneck. We have teams with a fixed number of members but which are now facing an increasing number of changes... queues are growing. Merges are sitting waiting and unattended to reviewing is essentially becoming a job a chore if you will that nobody wants to handle."
- [00:05:57] Claim without data: production incidents rise "as incidents scale with the rate of change" because agents ignore architecture and standards.
- [00:01:11] Audience show of hands: "a fair number" already use an AI reviewer in CI.
- [00:09:04] Reviewer-noise stance: "every false positive is a token spent and a fix attempt that risks an unintended change."
- Reduced or removed human review: auto-fix and auto-merge options; no outcome reported.

## Not transcribed (YouTube returned HTTP 429 on the subtitle download, 4 to 8 attempts with 60 to 360 s waits)
- WkBPX-oDMnA — Understanding is the new bottleneck — Geoffrey Litt, Notion. Description only: argues that understanding the agent's work, not only verifying correctness, limits speed. No transcript read.
- YIVkERhy8xo — We're the bottleneck, but we don't have to be — Ido Salomon, AgentCraft. Description only: says steering and reviewing agents at scale is exhausting. No transcript read.
