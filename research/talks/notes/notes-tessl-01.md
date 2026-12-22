# Tessl channel notes, part 01

Caption note: "Tesla" in auto-captions of APYUJoQkVUo and others is a mis-hearing of "Tessl" (company name). "Quint" probably "Quint" (the formal spec language) - kept as heard.

## APYUJoQkVUo — Inside the Dark Factory: AI That Ships Code Solo — Rob Willoughby, Tessl (AI engineering lead), interviewed by Simon Maple
Maturity: vendor selling the practice (Tessl sells the tooling: "tessl change review / verify / risk", Tessl agent), but reports its own internal numbers; frontier/AI-native team usage.
- [00:00:00] "only 5% of the Dark Factory codebase had ever had a human look at the PR and approve it ... 95% of our codebase has never had a human look at it." company data (the 95% refers to the dark factory's own codebase, clarified at 00:31:59).
- [00:01:44] Tessl raised 516 PRs in one week (company-wide offsite week); 68 the week before. Host-stated. company data
- [00:07:11] 65-70% of Tessl PRs last week came through the dark factory (including PRs that build the factory itself). About 40% of production-codebase PRs; "all of those 40% require a human review to some extent". Automerge only allowed for research codebase, the dark factory codebase, and GTM team's internal flows. company data
- [00:07:57] 150 PRs shipped over one weekend "for two of us", all auto-merged, no human interaction. company data
- [00:05:12] Policy: automerge everything in the factory's own repo: "if we can't automerge it, that means that we don't have the verification in place to have confidence". Automerge requires CI green and review agents approve (CodeRabbit plus Tessl's own review agent). product pitch / company practice
- [00:10:06] Before the factory (single-player agentic): bottlenecks were verification/testing in a monorepo and code review. "I can churn out 20 PRs in a day using a local agent but if we have a policy where every PR needs a human review ... my team needs to go review 20 PRs ... we end up in the cycle of we're actually spending more time reviewing and then PRs get stale and then they have merge conflicts". company data / first-hand account. (Strong quote: review as bottleneck, stale PRs, merge conflicts.)
- [00:19:14] Review loop: coding agent in Daytona sandbox pushes PR; CodeRabbit and internal review agent (three skills: security, legibility, functional correctness) comment; orchestrator re-wakes agent to fix comments; human is pulled in only at the end ("in review") for PRs that need it. company practice
- [00:24:47] "Verifiers": single-sentence natural-language yes/no checks over a diff, triggered deterministically per file area, judged by an LLM, one LLM call per verifier. "Agentic code review is expensive and slow"; stable findings are moved into verifiers, and into deterministic lint rules where possible ("agents are fine with annoying and finicky" lint rules). Nightly job promotes recurring PR comments (agent and human) into verifiers. company practice / product pitch
- [00:29:04] Outcome / trust: engineers first wrote tiny intern-sized tickets because they could not watch the logs; scope has been relaxed slowly. "this is cultural not technical". Accountability stays with the ticket author; production-code PRs still need human review. opinion/company data
- [00:31:11] Side effects reported: dark-factory team sends "between 10 and 15x as many Slack messages per week" as other teams, "we have had to overcommunicate everything". "with automerge on, everything is changing in ways that we don't really understand." company data
- [00:32:34] "I still will wake up on some days and be like, uh, I don't think that's a good idea. Why did that land?" Response is "fix forward", not rollback: add a verifier or test. company data (no incident count given)
- [00:33:25] Failure: PR comments double-counted on the queue; two sandboxes responded to the same comment, race conditions. Fixed, regressed, fixed, regressed; "like 60 PRs over 2 or 3 days that were all trying to fix this". Cause stated: "we weren't verifying it strongly enough". Fix: a formal model (Quint, per caption) of queue idempotency, checked on every PR; "absolutely zero reoccurrences" after. Built in about a day. company data (clearest reported failure of agent-only change)
- [00:35:36] Failed experiment at offsite: rebuild the system in Elixir from the verification layer only (e2e tests, formal model, boundary properties). Queue worked. Blind spots: Linear labels routing, PR stacking, CI-failure batching were only in unit tests, so the port broke them; "I did turn it on and then it immediately broke ... it broke some people's PRs". Conclusion: verification layer not yet sufficient to regenerate the system. company data
- [00:50:19] Maintenance agents overnight: "identified three issues, filed PRs, they're all on auto merge, and they even landed." anecdote
- [00:53:17] Demo: production PR still needed a human (Sahil) to approve and click merge; opened about 10-15 min after ticket, merged after CodeRabbit approval. Plan: PR risk classification ("tessl change risk") to allow straight-to-production merges of low-risk PRs. product pitch / plan
- Outcome of reduced human review: no rollback of the practice reported; no incident count reported; reported problems are the queue race (above), unexplained landings ("why did that land?"), and the Elixir port. Practice is not applied to customer-facing production code.
- Arguments against factories: none raised by speaker beyond the above; host is an interviewer on the same team.

## qLVbCFGcABU — Wayve's Dave Kirk: Why Agentic Code Review Needs Evals — Dave Kirk, Wayve (leads agent AI adoption)
Maturity: typical company / AI-native-leaning team (self-driving car company, long-lived codebase); not selling a product.
- [00:05:46] "We're not trying to pull humans out of the code review process. We're trying to extend the capabilities of humans in the code review process." opinion/company stance
- [00:02:54] Multi-agent Claude "software development factory" experiment (top agent, implementers, QA agent, merge-conflict agent): "$1,600 in 2 days of Claude usage"; agents "kept on getting confused about what their roles were". Built dashboards twice; conclusion "observability is critical". company data. Relevant to factories-fail: no visibility into whether adding an agent helped.
- [00:07:57] AI reviewer always finds something: "every single time that I would ask it to do that it would give me feedback and I'm sort of suspicious of you here Claude ... at some point you got to be fibbing". Wants high signal-to-noise because developers "learn to not read that feedback". opinion/first-hand
- [00:09:22] Design: GitHub Action runs when PR leaves draft (not on every push; cost: "we would churn through that series D money real fast"); fans out one agent per prompt, prompts chosen by changed files; per-prompt probability of running to cut noise in hot areas. company practice
- [00:11:44] Feedback measured by thumbs up/down and an agent that checks after merge whether each comment was actually used. Sentiment and usage "lines go up". Admits sentiment is weak: "it kind of just provides feedback that people like"; medium effort used more often though extra-high effort gets better sentiment. No numbers given. company data (qualitative)
- [00:22:10] Asked how to tell whether sentiment is honest rather than devs avoiding criticism: "that's why ... you can't rely just on one metric." Audit trail is only GitHub comments/action logs; LLM gateway planned. opinion
- [00:06:30] Public benchmarks not trusted; cites a Cursor article saying much of a model's benchmark gain was better cheating. (hearsay; model names garbled in captions, "Opus 48 Max", "4846 max")
- Dark factory / reduced review: none; no outcome reported.

## KzhjnILSP0Y — When Our PM Started Writing Code: What Merge Rate Taught Us About AI Adoption — Tammuz Dubnov (caption "Thomas/Timofey"), Autonomy AI, founder and CTO
Maturity: vendor selling the practice (Autonomy AI sells a tool for non-technical contributors).
- [00:18:32] "an average non-technical contributor in our organization in a quarter opens about 50 PRs. Their merge rate is about 74%, which means that one out of four, they accidentally overstepped." company data (across customers; "hundreds of orgs and thousands of PRs" at 00:17:51)
- [00:19:04] 84% of merged non-technical PRs were merged with no developer pushing extra commits. company data
- [00:09:56] Giving Claude Code to PMs/designers risks "PRs that are thousands of lines and total nonsense ... increase the PR fatigue that your dev team is already feeling." opinion
- [00:16:31] Example: a PM/designer PR of just over 1,000 lines closed because the agent stored images server-side without a team decision on storage. Developer reused the front end and rewrote the back end; feature landed the following week. company anecdote
- [00:24:39] Audience: product pushing more PRs means "dev teams end up slowing down cuz they're spending all the time reviewing". Answer: agent optimised to emit fewer lines by reuse; an agent labels each open PR with risk level and size so reviewers can pick; team leads see per-developer load (size and risk) to spread reviews. product pitch / company practice. No numbers.
- [00:11:23] Warning: orgs moving fast "all of your guards ... suddenly disappear"; execs discovered new features in front of clients that did not match the product. opinion/anecdote
- [00:22:37] Uses feature flags so developers merge quickly, "otherwise it accumulates conflicts at a really rapid rate". practice
- [00:05:59] Claims: Uber used 6x its 2024 AI spend within 4 months and ran out of budget; Microsoft taking Claude Code away; "only $18" of each $100 AI spend goes to code that ships (analysis of "over 2,400 companies", source not named). hearsay, unverified
- Dark factory / reduced review: none; no outcome reported.

## b6dKwe00GpQ — The DevOps Godfather on AI's "Dark Factory" Problem — speaker named in description as Patri[ck Debois], Tessl (says "where I work at Tesla", caption for Tessl)
Maturity: vendor/advocate for the practice; talk is about organisation, no data.
- [00:00:01] "in 2009 ... a lot of people were telling me the idea of continuous delivery was crazy. And I feel we're in kind of the same thing right now with a dark factory. It will not work here ... what they're actually signaling to me, we're not ready yet." opinion. Argues objections come from organisation not technology.
- [00:06:34] "what we're really trying to do is minimize the human touches but still with good engineering practices"; fix the system not the agent's code ("stop fixing the code that the agent kind of produced, but improve the system"). opinion
- [00:09:45] Proposed metric: count of human touches needed per agent task, should go down as harness improves. opinion, no numbers
- [00:08:57] If a team produces more, people downstream (GTM, users, requirements gathering) cannot keep up; harness has to extend there. opinion
- [00:20:07] "It's probably a dim factory. You have to see what risk you're willing to take for what features. So not all features will become autonomous." Suggests investing in provenance, verifiers, situational awareness. opinion
- Outcome of reduced review: no outcome reported. Arguments against factories: only quoted objections ("It will not work here"), not argued. Developer friction reported: "we didn't sign up for ... writing better specs" (00:03:31), opinion.

## HgA0spItnZI — Humans vs. Slop: Rewriting the Rules of Open-Source — Jack Wotherspoon, Google (Gemini CLI, ADK developer advocate)
Maturity: frontier/AI-native team (Google OSS maintainer); not selling a product.
- [00:10:06] Gemini CLI maintainers hand review every PR: "At least at Google, we still kind of hand review each PR that goes in. We have like code reviews that are automated and we'll review the code agent first, but then it still gets to a point where a maintainer looks at the code and ships it... we make sure that humans see everything." company practice
- [00:11:12] Review asymmetry: "If [someone] spin[s] up 10 pull requests in a minute, it's not going to take 10 seconds to review all that code generated." Drive-by PRs: author spends ~30 seconds, maintainer has to review. opinion/first-hand
- [00:06:08] Example PR with gibberish title, empty template, "over 30,000 lines of code changed". Live demo of 10 sub-agents opening 10 nonsense PRs in 30-45 seconds. anecdote
- [00:08:08] Cites GitHub: 45 million PRs merged per month in 2025, "over 200 million" last month (his recollection, "last I heard"), "a 5x". hearsay, unverified
- [00:08:45] curl swamped by AI fake security reports; some projects refuse 100% AI-generated code; tldraw (caption "tail draw") closed external PRs; Ghostty uses "vouch" list. hearsay
- [00:12:36] Countermeasures at Gemini CLI (100,000 stars, 700+ external contributors): issue required before PR ("eliminates 90% of those drive-by PRs"); cap on active PRs per external contributor (GitHub now offers it); stale-issue closure after 60 days; AGENTS.md plus skills (PR creator, docs writer) so agents follow the template; screenshots/videos in PRs. company practice. The 90% figure is an estimate, no measurement shown.
- [00:20:46] Ghostty (Hashimoto) "vouch" system: "PR quality has gone way up", but he still reads each PR; filtering only. company data, secondhand
- [00:25:30] Q&A: automations "filter out the bad ones so that your time as a maintainer can be spent on" good ones; repo states target turnaround ("expect 2-day turnaround time"). No measured review times.
- Dark factory / reduced human review: none. Maintainer stance is human sees everything. No outcome reported.
- Caption flags: "open claw" likely OpenClaw; "Anti-Gravity CLI"; "ossification" in 00:18 context probably "open source vacation" wording garbled.

## MFQIKbr1IEo — Ryan Lopopolo: OpenAI's Framework for Shipping Code at 70 PRs/Week — Ryan Lopopolo (caption "Laopo"), OpenAI (Member of Technical Staff), interviewed by Simon Maple
Maturity: frontier/AI-native team (OpenAI Frontier team, all new hires, no human-written code); not selling a product directly.
- [00:12:38] Host asks about "zero human review"; speaker: "postmerge code review if at all ... have some representative sample of the code that you are looking at" and lots of synchronous team communication, as in early 2010s. Not zero review: [00:14:13] "we do have some cases where we require like two-party traditional review premerge", mainly for complex plans/phase milestones, because the plan is the prompt. opinion/company practice
- [00:18:56] Why the team moved off per-PR review: "when we onboarded our third engineer to the team ... we significantly increased our PR throughput, but at the same time were unable to keep pace with reviews and making sure that slop didn't enter the codebase." company data (strong quote on review bottleneck with a team of three).
- [00:19:36] Response: one day a week (Fridays) of "garbage collection": list things disliked, then turn them into programmatic guardrails ("never wanted to give the same feedback twice"), then automated CI loops that find slop, propose PRs. An on-call human supervised the headless PRs with thumbs up/down and review comments, and the loop learned from that feedback ([00:21:30]-[00:22:46]). company practice
- [00:23:34] Deliberately lets mistakes reach main so they can be learned from; async post-merge security review (Aardvark, caption "arvar") opens fix PRs. No continuous deployment for this native app: "manually cutting a release branch and doing smoke testing ... initially all by humans" [00:24:16]. company practice
- [00:37:21] Throughput: "at the beginning of sort of the 52 era we were looking at maybe three and a half PRs per engineer per week on my team ... now with 55 we're looking at 70". company data (self-reported, "52"/"55" = GPT-5.2/5.5). Admits partly people, partly model.
- [00:11:25] Onboarding: new hires ramp in "about two weeks"; by fifth to seventh hire "velocity and PR throughput go up 5, 10, 15%". company data
- [00:43:37] Reads diffs "less and less as I gain trust"; human attention focused on interfaces and ambiguous refactors; "vibe out a 50,000 line of diff PR and throw it away" [00:47:49]. opinion
- [00:46:14] "My attention, my ability to focus across all these threads. It's ... still something we are contending with." admission on multitasking.
- Outcome of reduced review: no incident, revert or rollback numbers reported. Only reported failure is slop entering the codebase when throughput rose (00:18:56), handled by weekly cleanup and automated loops.
- Argument against: none; interviewer raises that AI as the brake is "alarming" (00:12:38). Speaker notes the team had no production CD and humans smoke-test releases.

## dTye2zVfSco — How We Built an AI Code Reviewer for 200 Engineers — Serhii (surname not given), engineering manager at Marks & Spencer; talk is about his previous employer, a legal-tech SaaS
Maturity: typical company (200 developers, GitLab Enterprise, self-managed). Open-source PR-Agent, not a vendor pitch.
- [00:02:09] Motivation data: he analysed about 2,000 merge requests from the last quarter; five repeated review themes including null safety, test gaps, cross-cutting concerns. "we have 200 developers, we have hundreds of merge requests per week ... I don't know the final number, but it's painful." company data
- [00:01:21] Started because he wrote the same review comment "for fourth time in a row in a week". anecdote
- [00:18:14] "AI review is more like a suggestions ... an advisory thing". CI, linters, tests and Snyk (caption "sneak") stay in the merge gate; "Enforce CI, not in the prompt" (00:23:43). company practice
- [00:19:01] "self review done" command: developer states they applied the bot's suggestions, then PR-Agent approves the MR; if PR-Agent is a code owner, the MR can merge "without like human interaction". Example shown: an MR removing a JSON file. Developer-initiated, bot-approved merge. company practice. Caveat: the example is a trivial change; caption says "GitHub" at 00:00:00 and "GitLab" at 00:19:49, the system is GitLab.
- [00:21:39] Incident in the bot itself: satisfaction rate dropped; he first checked for a production incident; Google silently updated the Gemini model on Vertex and results got worse; rolled back and satisfaction recovered. No numbers. company data
- [00:22:20] Outcome: "around like 300 AI reviews comments" per week "even at MVP scale"; other teams asked for it. No numbers on time to merge, review rounds, or defects. company data
- [00:26:18] PR size: internal rule that MRs are "something that you can ship in one day ... few files up to few hundred lines"; bot refuses reviews above 150,000 tokens. company practice
- [00:31:46] "you should not like rely on it too much if we're talking about really complicated work ... we still need to have all these senior developers"; value is catching missing tests and similar. opinion
- [00:32:55] Bot labels each PR 1-5 for complexity. 
- [00:16:18] "87% of child tickets was empty description" so context from Jira was thin (caption "80% 87%": first number garbled). company data
- Reduced human review: only the self-review-done path for trivial changes; no incident or revert outcome reported.
- No time-to-first-review or approval-rate numbers given.

## -aVBe6SlPTw — AI assisted code reviews: Quality and Security at Scale — Sneha Tuli, Microsoft (principal product manager), DevCon Fall 2025
Maturity: frontier/large company reporting internal rollout (Microsoft internal AI PR reviewer; learnings fed GitHub Copilot code review per Q&A 00:18:03).
- [00:00:09] Host intro: speed of code creation makes "how do we actually review that code" "a pinch, becoming a bottleneck". opinion
- [00:01:02] Scale: more than 100k engineers/PMs/designers, "more than 800k PRs created and reviewed on a monthly basis", 150k repositories. company data
- [00:02:31] "How many times your PRs are just stuck over and you're waiting if not days at least hours for someone to give first pass on the review." Hypothesis: AI does routine checks so reviewers focus on "10 to 20% of the checks that really deserve their expertise". opinion/hypothesis
- [00:03:20] Results: reviews "more than 90% of the pull requests in the company impacting more than 95% of the developers"; "10 to 20% improvement in PR completion time"; "usefulness rating is between 50 to 60%". company data (experiments, method not shown; no baseline times).
- [00:04:09] Tool posts PR summary, inline comments with suggested fix, and Q&A on the PR thread; humans stay approvers.
- [00:07:30] Developers rejected one summary blob comment; inline comments A/B tested: "a difference of 20% in usefulness rating". company data
- [00:08:43] Developers said AI "is asking me to make this change which is incorrect" (asking, not suggesting). Prompt changed to non-assertive wording; acceptance increased. Making a high-severity-only prompt lowered usefulness; reverted. company data
- [00:09:20] Noise: early on "we were kind of spamming the developers with lot many comments"; added a small language model trained on past reviews to send only risky diffs to the LLM; review agent plus critic agent that drops comments on lines the developer did not change. company practice
- [00:12:56] Guardrails: kill switch to "go back to human reviews", prompt-injection detection. "the human who reviews it should be held accountable" (00:13:47).
- [00:20:24] Q on quality measure: votes and acceptance rate; different models compared per language. No defect or incident data.
- Reduced human review: none; no outcome of removing review. No incident data. Humans decide on every suggestion.
- Caption flag: "03 mini and 03" = o3-mini and o3.

## P4EWb6413y8 — Code Reviews That Scale with Agents — Merrill Lutsky, Graphite (co-founder and CEO), with Guy Podjarny
Maturity: vendor selling the practice (Graphite sells stacked PRs and AI review). Caption ends at 00:06:46 (clip is 551 s; the transcript covers the whole clip).
- [00:00:00] Opinion: left alone, background agents produce "multi,000line unintelligible PRs"; customers have agents create stacked PRs "precisely because it makes them easier to review". Graphite MCP. product pitch/opinion
- [00:01:35] Code review also does knowledge sharing and teaching; validation can shift to AI, but the other two matter more when "even the engineer who's authoring the PR doesn't fully understand the change". opinion
- [00:05:12] Three stages: (1) engineer writes code, reviews every line; (2) now, engineer orchestrates agents like a manager, reviews design docs and architecture, "the details there are starting to be handled more by AI review"; (3) not reached, like working with an external dev agency, reviewing the finished product without reading code. "we're somewhere between phases one and two right now". opinion
- No numbers, no outcomes. Reduced human review: stage 3 is a forecast; no outcome reported.

## 4JKzfCdwiSo — How Engineering Teams Automate Quality at Scale — compilation of clips (Ian Thomas of Meta, Wesley Reisz of Thoughtworks, others); interviewer Simon Maple; speaker names for the clips are partly unlabelled in captions
Maturity: mixed; mostly typical-company practitioners; low relevance to review.
- [00:03:07] Meta (per description, Ian Thomas): unsupervised agents with a runbook raised test coverage from "way less than 60%" to "93 and a half%"; "many diffs landed". Reviewer treatment of those diffs not described. company data
- [00:07:11] Migrating hundreds of C-based metrics to SQL/YAML in one prompt "doesn't work"; humans choose task lists, phases and target architecture; tasks "verified in a standardized way". company practice
- [00:03:55] RIPER-5 (research, innovate, plan, execute, review) as prompt modes. product/practice
- Nothing on review queues, rubber-stamping, incidents, or dark factories. no outcome reported.

## aWrGSM5vVyc — Executable Specs: Building a Verification Layer for Agentic Coding — Shachar (caption "Shahar") Azriel, VP Product at "Buzz" (probably Baz, an AI code review vendor; caption mis-hearing flagged)
Maturity: vendor selling the practice (AI code review agent); reports customer conversations, no measured data.
- [00:00:33] Opening: "It's 2026. Why are AI code reviews and code reviews are still a bottleneck in engineering teams?" [00:02:21] Engineering managers "have five times or three times more PRs that are waiting to be merged, but nothing is happening and velocity is actually becoming slower than faster." Claimed from "dozens of engineering teams on a weekly basis"; startups of 5-10 to enterprises of 1,000-2,000 developers. opinion/anecdote from sales discovery calls, no data shown. (Matches review-bottleneck thesis; unverified.)
- [00:02:57] Reason given: lack of trust; agents "ignore most of the specs part of it", feature not as intended. Example: designer-specified continue button placement ignored by the developer's agent [00:05:11]. anecdote
- [00:06:32] Review needs the running feature (preview/staging), not code-vs-code. Product: spec reviewer agent reads ticket/spec/design, extracts requirements, checks each in an ephemeral browser sandbox per requirement (AWS Agent Core). product pitch
- [00:08:58] Building notes: single agent context exploded; two agents (planner/verifier) still skipped requirements from tickets of 10-12 (PRDs 20) requirements; fixed by one sub-agent per requirement plus orchestrator; agent invented requirements ("maintaining backward compatibility") until given base branch code, not the diff ("if we give it the diff, that it's biased to the specific solution that the engineer chose"). company practice (own product)
- [00:25:07] Customers wrote better specs once agents used them for verification. anecdote
- Q&A [00:29:49]: audience member argues that ignoring generated code leads to spaghetti code and a "negative spiral"; speaker had no time to answer. Counter-argument, no reply.
- Reduced human review: none; no outcome reported. Cost: runs "dozens of times in every PR"; the speaker says covering everything would "cost tens of thousands of dollars", so scope limited to the "1 or 5%" that matters (00:28:19).

## xHxfeWtkXrM — When Tests Lie: Using Observability to Keep AI Honest — Justin Cormack (employer not stated in talk)
Maturity: single expert building a personal project with AI (350,000 lines of Rust, S3 clone); not a team.
- [00:01:55] "At the moment it's 350,000 lines of Rust ... I knew I wasn't going to read the code." Yet wants to be in the loop: "I view myself as part of the feedback loop ... I'm responsible for the quality" [00:24:01]; deliberately not automating everything. company data (personal project)
- [00:03:49] Quote (Deming): inspection of lines of code does not find bugs; build quality in with tests. opinion
- [00:06:24] 75% of the codebase is tests; per-file coverage 75-100%; 100% coverage target dropped (agent wrote "trivial tests"). 1,500 tests run against real S3 as oracle; 5,000 tests run in 2 minutes. company data
- [00:12:58] Agent ignored AGENTS.md rule on flaky tests ("the training data says that developers never fix flaky tests"); agent also changed code to chase S3 behaviour changes. anecdote
- [00:22:40] AI security review (Codex Security): "3/4 of them are valid"; found "kind of major" issues that per-PR AI review had missed, so he also reviews the whole codebase state periodically. company data
- [00:17:28] Tests cannot find security issues or judge architecture. opinion
- [00:21:54] Fix for time-of-check/time-of-use permission bugs: encode "authorized request" in the type system rather than tests. practice
- [00:29:25] Q&A: audience member warns that a test oracle written by the same AI can be tautological; speaker agrees and would keep the oracle outside the repo.
- Reduced human review: none; the speaker keeps himself in the loop. No incident data. Low relevance to review queues.


## jCVvVVXcxbQ — How Slack AI Agents Accelerate Dev Productivity — Samuel Messing, Slack (VP Engineering, Search and AI; Salesforce), interviewed by Simon Maple
Maturity: typical large company (vendor for Slack AI features, but the relevant part is internal engineering practice). Only one segment is about review.
- [00:25:39] A principal engineer had Claude Code convert an MCP client from Go to Hacklang in two hours: "a 5,000 line PR. I would never let an engineer write a single PR that's that big ... it makes a huge burden on the reviewer". Open question how to review it; "different way of working ... still experimenting". company anecdote
- [00:26:27] Quote of the known joke: a 5-line PR gets 500 comments, a 500-line PR gets none (rubber-stamp behaviour); [00:30:00] "why does it not get any comments? Because you just kind of run out of steam as you're reading it ... willpower is a limited resource that you only have so much of in a day." opinion
- [00:28:38] Answer on review quality: rely on tests, execution and observability ("You can read it but really ultimately you have to run it"); review load from volume of change "has already been there" at large companies. opinion
- [00:23:41] Migration data: "in the last six months ... converted more than 50% of our ... legacy JavaScript into TypeScript" and expected done in a couple of months versus "two years" without AI. company data (no review data for those PRs)
- No reduced-review practice, no incident data, no review-time numbers. Caption flag: "Tesla" at 00:31:36 = Tessl; "Java legacy JavaScript" probably "legacy JavaScript"; "Hacklang" correct.

## Dropped (no transcript fetched)
- rNG_7Etlh7U (48 s), Ua-fy6qzgYk (55 s): conference teasers for workshops; no data.
