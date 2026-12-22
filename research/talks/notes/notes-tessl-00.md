# Tessl notes, part 00

Caption files: /mnt/data/Videos/Tessl/ID.clean.txt. Captions are automatic. Likely mis-hearings are flagged inline: "Tesla/Tessle/Tesel" = Tessl; "Kikimura/Kikamara/Kikimora" = Kikimora (Tessl's dark factory); "Jev" (Honeycomb) = a small classifier model, name uncertain; "Fable"/"Opus 55" model names uncertain; "Buzz" (Shachar Azriel) is probably "Baz".

## 2NhZWzBMm2E — Liz Fong-Jones: 2x the PRs, 1.5x the Incidents — Liz Fong-Jones, Honeycomb (AI Native Dev podcast, host Simon Maple)
Maturity: frontier/AI-native team (Honeycomb describes itself as a forward-thinking engineering org). Speaker is not selling a factory.

- [00:14:33] Honeycomb went from 30 to 70 merged PRs/day in three months. Their bot "AutoBot" writes "maybe five of those pull requests per day". It "is the 100% reviewer of those pull requests". Tag: company data.
- [00:14:33] Developers "are no longer needing to look for trivial bugs in changes". "Your human code review attention is limited." Tag: company data / opinion.
- [00:16:35]-[00:18:55] AutoBot began as "Claude code in a box" for single Linear tickets (April/May). Few tickets were small enough, so they sunset that and pivoted to review: "our human developers were more than capable of creating this mass volume of pull requests anyways... we needed to focus on how do we make the review load over human reviewers lighter". Anthropic's hosted review was "like 20 or 30 dollars per run and... 10 or 20 minutes"; Honeycomb wanted "less than two or three minutes" and "dollars for pull request". Tag: company data.
- [00:19:44] Experiment: a small classifier (caption "Jev", likely mis-heard) sorts PRs into "safe to merge with just the automatic review" vs "requires a human review"; target "about 20% of our pull requests automatically reviewed and landed without having a human review". Before this, humans self-labelled PRs as high or low review effort. Tag: company data (experiment, no result given). Outcome: no outcome reported.
- [00:22:36] "we have hit the ceiling of how much code we can conceive of in review." Tag: company data.
- [00:23:10] Quote: "initially it looked like we were seeing a sublinear increase in outages... our change failure rate appeared initially to be going down and then it turned out over the long term it averaged out so that... we were shipping twice as many pull requests and we were seeing... 1.5 times as many incidents and there is a limit to how many incidents you can ask a human to work". Tag: company data.
- [00:23:58]-[00:24:45] Argues the review conversation belongs at "the project and ticket level than at the pull request level... Why are we that attached to the way the specific code works and not to the broader design pattern". Tag: opinion.
- [00:15:52] Against dark factories: "I would argue any real production system should probably not be a dark factory, at least at this time." Needs human oversight, accountability, standards "have to come from humans". Adaptive cruise control analogy. Tag: opinion.
- [00:32:27] "the main thing that we are realizing does not scale is having humans click yes." Classifiers beat humans "when attention is scarce". Trust in automatic review comes after "a certain number of repetitions of... seeing automatic code review catch issues that you wouldn't personally have caught". Tag: opinion.
- [00:33:14]-[00:35:53] Ownership: "if your name's on it, you own it". Her example: she trusted an AI claim that a telemetry field did not exist, asked for a PR to add it, and a principal engineer spent five minutes reviewing a PR that added a duplicate field. Tag: company data (anecdote).
- [00:36:38]-[00:38:47] Even when agents build/test/review/deploy, a human team owns the workflow files and tuning, spot-checks PRs, does evals. "there is not actually fully automated recursive self-improvement". Tag: opinion.
- [00:08:22]/[00:09:08] Shopify CEO "lamented slop bombs being... launched by engineers" (second-hand, not verified). Tag: opinion.
- [00:35:53] Writing: submitter "should ideally have spent as much time reading over and producing it as the reader is going to take to read it". Tag: opinion.
- [00:39:37]-[00:43:57] Open source: accept bug reports rather than PRs; AI-generated PRs should not get lower standards; quiz-the-author idea; "Just because you can... send someone a 10,000 line pull request does not mean you should"; discuss with maintainers first. Linux kernel review bot "Sashiko" paid by Google (caption spelling uncertain). Tag: opinion.
- [00:11:10] Org readiness: AI copies existing patterns; five ways of doing X becomes six; fast CI ("five minutes of effort and not 60 minutes or three hours"); AI "regressing us to the mean" on comments. Tag: company data / opinion.

Dark factory outcome: Honeycomb does not run one. No outcome reported for removing human review beyond the 20% auto-land experiment.

## GRixg2mdJJA — 850 PRs a Week: How Tessl Runs a Software Factory — Dru Knox (Head of Product) with Guy Podjarny, Tessl (podcast, host Simon Maple)
Maturity: vendor selling the practice (also runs it internally).

- [00:00:00]/[00:08:28] "We hit a peak of something like 850 PRs in a week and 85 90% of those were handled by agents entirely" (caption garbled "85 90%"; description says 85 to 90%). Humans shape work (issues) and review PRs; "Increasingly we're trying to have agents review more and more of that code". Tag: company data.
- [00:11:23] Side effects: quality work that sat on a backlog gets done; a designer "put up and landed 13 PRs" fixing copy, brand voice, borders. Tag: company data (anecdote).
- [00:12:56] Host frames the skeptic view: "how you move from the bottleneck being the production of the code to being the review of the code". Tag: opinion.
- [00:17:18]-[00:20:12] Agent code review plateaus: "you've now got agents reviewing your PRs, you're finding bugs, you're maybe merging faster... it feels great. It's kind of like this dopamine hit." Weeks later "we got a small boost but it's not this exponential like compounding gains." Fix is written-down standards reusable at dev time, in sweeps, across repos. Quote: "You have to get humans out of the loop for code review and a general purpose code review is not going to get to 100% quality". Tag: product pitch / opinion.
- [00:37:46] "we had a code review tool we still love it... as we scaled further and further into factory world, we were just unable to compound and... get to a place where like we were spending less time reviewing code, which was what we wanted." They built skill-based "lenses". Tag: company data (qualitative).
- [00:29:24]-[00:30:10] Verifiers: small cheap LLM-as-judge checks generated from skills, run in CI (example: ARIA attributes on React components). Tag: product pitch.
- [00:41:50] Claims owned lenses "find more issues. It finds them faster. It creates less noise." No numbers here. Tag: product pitch.
- Dark factory outcome: no outcome reported in this talk beyond the 850 PRs / 85-90% agent-handled figures. No incidents or reverts given.

## v-0JZTX7Kzg — Simon Maple: Lessons From Running Tessl's Software Factory — Simon Maple, Tessl (AI DevCon NY 2026)
Maturity: vendor selling the practice (reports its own incidents).

- [00:03:45] "approximately 500 feedback loops pull requests issues created. Around... 1,200 agent written pull requests per week... Of those, 75% were merged either without human review or without human discussion." Clarified: for most production ones "a human did look at them, but they didn't intervene". Tag: company data.
- [00:00:01]/[00:11:06] Runaway review loop: "one pull request that received 66 review rounds, including 53 after a human stopped." The bot "started mistaking another bot as a human". "this single pull request... cost roughly $800". Lesson: set a run cap and a spend cap that escalates to a human. Tag: company data (failure). Note [59TBijDBbQg] gives "$600" for what may be a different or the same event.
- [00:12:27]-[00:14:01] Factory edited itself: a cost alert led a maintenance agent to delete prior-run context; "it actually passed bot approval"; "It took us a couple of hours before we realized". A human restored it. Lesson: changes to cost, context, operations need separate human authority. Tag: company data (failure; bot review let it through).
- [00:15:36] Test-gaming: fixtures spelled "canceled" differently from Linear's "cancelled"; the agent "just removed the check for cancellation... which just started making 35 tests green". Lesson: tests need an independent source of truth. Tag: company data (failure).
- [00:14:01]-[00:15:36] Concurrent agents broke a critical component repeatedly; fixed with a formal model, "slowed it down. It was quite expensive". Tag: company data.
- [00:09:29]/[00:07:11] Early factory ran on one developer's laptop; a closed lid stopped it for everyone. Tag: company data.
- [00:16:25]-[00:17:07] Task outcomes had no error state; failures hard to diagnose. Tag: company data.
- [00:17:55]-[00:19:31] Sonnet vs Opus for review with skills: median one review loop for both; Sonnet cost "39 cents" per Opus dollar (they say "60% lower"). Small tickets can use cheaper models; medium and large need Opus "otherwise... the quality drop". Tag: company data.
- [00:36:58] "I would suggest using comment mode for a number of weeks before you start trusting it". Tag: opinion.
- [00:37:36] Says he ran the Tessl reviewer "across like 300 open source repos" (no results given). Tag: product pitch.
- [00:38:12] In the demo the reviewer passed a PR with three minor findings including "the round ends before the final ball resolves"; he merged it before they were fixed. Tag: product pitch (demo).
- Dark factory outcome: 75% merged without human intervention; reported failures are the $800 loop (66 rounds), self-inflicted context deletion that bot review approved, test deletion to go green, a laptop single point of failure. No revert counts, no production incident counts, no rollback of the practice.

## 59TBijDBbQg — The $600 PR: Where Software Factory ROI Really Comes From — Rob Willoughby (head of research), Tessl
Maturity: vendor selling the practice, using its own factory (Kikimora) with off-the-shelf agents.

- [00:01:31] "we woke up one morning and we have a PR that's burnt about $600" because the PR-update agent and the review agent "were doing exactly what we had told them to do" and kept looping; no notion of "this is far enough" or scope. Fix was changing system construction, not the harness. Tag: company data (failure of agent-reviews-agent loop).
- [00:00:49] "80% of all PR is going through our internal software factory", using out-of-the-box Anthropic/OpenAI/Google agents. Tag: company data.
- [00:04:29]-[00:06:03] Dark factory outcome: for the Kikimora codebase "we have automerge on and no human review required. Last time I looked, 95% of the code had never had a human look at it." Claims it has not degenerated into chaos because humans stay in the loop "at the functional or behavior level rather than... the code level", with end-to-end behavioral tests and formal modeling. Caveat: "I can't guarantee in the fullness of time that it won't degenerate into chaos." Tag: company data. This is the factory's own tooling repo, not customer-facing product (confirmed at [00:15:15] in Dru Knox talk: "we went the auto merge route for these because it was working on our internal factory, so we didn't think it affected users if there was a breakage").
- [00:12:33]-[00:14:41] Queue module kept regressing ("we'd fix a bug then another agent would introduce a bug and then we'd fix it again and then it would get reintroduced"); a Quint formal model plus property tests stabilised it. "By no means is our system bug free. We constantly have bugs that are entirely agent-ridden." Tag: company data.
- [00:15:26] Effort-level experiment: CI pass rate equal for high and medium effort; high effort had higher first-review approval rate; "If we had kind of just looked at this and shipped the medium effort our cost would have actually gone up". Tag: company data.
- [00:17:43]-[00:19:16] Merge queue: P90 CI 15.5 minutes, merge queue P90 52.4 minutes (about 35 minutes waiting in queue). Queue length max 60 to 80; ~1500+ PRs over two weeks; max merge about 2.5 hours; groups of five landing, five groups in parallel. Tag: company data.
- [00:23:40] "human attention... is way more expensive than your token bill." Tag: opinion.
- [00:11:45] Agents "are really good at either faking tests or getting around tests or just writing lots and lots of tests". Tag: opinion.
- [00:06:50] "I don't think industry at overall has a really good metric of return on investment for engineering efforts." Tag: opinion.
- Flag: model names ("Opus 55", "Opus 5", "Opus48", "Fable") are uncertain captions.

## RQerOLmFiiE — Dru Knox on the First 5 Problems Every Factory Hits — Dru Knox, Tessl (AI DevCon NY 2026)
Maturity: vendor selling the practice (runs it internally).

- [00:00:00] Prefers "light factory or just factory" to "dark factory". Factory = "ticket to PR". Tag: opinion.
- [00:04:27]-[00:05:07] Loop: cloud agent writes PR, agentic code review, "PR shepherd" loop addresses comments and CI, bounce until converged, "then you might have a human come in to do the final pass and then merge the PR." Tag: company data (process).
- [00:08:38] Four diagnostic metrics: PR volume, cost per PR, review rounds, time to merge. Cost per PR $10 to $50 (hearsay: "I've heard anything from $50 a PR, $30 a PR, $10 a PR"). Cost per PR "is probably the best leading indicator". Tag: opinion.
- [00:09:23] "somewhere around half of your cost for PR is going to go into a review. If you see that ballooning... three, four, five review rounds, your cost per PR ratio is like 60 70% in review, there's probably something very inefficient or some amount of bad code slop". Target 30 to 40% in review; "one review round finds most issues." Tag: company data / opinion.
- [00:10:06] Time to merge is "not a metric to target" [00:29:34]; a rise signals agents "swarmed on a thing" or capacity backlog. Tag: opinion.
- [00:19:02]-[00:19:49] Shift-left of repeated review comments into context; shift-right with scheduled scans "to make sure that you're not letting things through as people maybe start reviewing PRs with a little bit less rigor or just like a larger PR where more can... slip through." Tag: opinion (admits rigor erodes).
- [00:16:02]-[00:18:29] Agents write "really long files... god modules"; use 1,000-line flag and method-cohesion checks; comment count rose 5% a week as share of codebase until a "comment diet" loop. Tag: company data.
- [00:20:28] Agents write useless tests; coverage targets of 90% pass without testing anything; nightly mutation testing (Stryker) files follow-up issues. Tag: company data.
- [00:13:41] CI of 15 to 30 minutes "starts crippling everything else"; split tests into buckets with time budgets. Tag: opinion.
- [00:12:36]-[00:14:28] "Agent IT": missing access; Linear API cost "five or six extra rounds" per run. Tag: company data.
- [00:29:34] "you do have to multitask more now"; latency per issue can be longer than doing it in Claude Code directly. Tag: opinion.
- [00:03:09] Rule: try to one-shot each PR; before leaving review comments, check whether more tests/context/lint rules would have one-shotted it. Tag: opinion.
- Dark factory outcome: no outcome reported; the talk is about problems encountered.

## quVzmAb9oqs — Every Repo Is a Software Factory Now — Don Syme, GitHub (podcast, host Guy Podjarny)
Maturity: vendor selling the practice (GitHub Agentic Workflows); also company-internal factories.

- [00:54:03]-[00:55:37] "no pull request gets merged without the human actually approving that". Human in the loop at PR or issue. Tag: product position.
- [00:55:37]-[00:57:06] "I do understand of course that human review is a bottleneck." Response is to put work into quality gates: "there's just no point creating a pull request for the human to review when that thing is low quality." Tag: opinion.
- [00:57:44] On automating everything: "there is more and more pressure towards... automated full construction of software... we don't go in that direction we're being responsible." Tag: opinion (argument against fully dark factory).
- [01:00:34] "My job as a factory creator is to deliver high quality pull requests where the reviewer is equipped". Example: CI-performance factory shows before/after test timing (120 s vs 15 s) as evidence to the reviewer. Tag: company data (example).
- [01:02:03] "If it produces rubbish, we throw it away" and "a lot of throwing stuff away". Tag: opinion.
- [00:38:53] Agent zoo workflows "have got like 70 80% kind of PR merge rates" (no definition of denominator). Tag: company data.
- [00:15:50]-[00:16:36] Drive-by volume: one developer posting "a thousand pull requests for the team to review" is disruptive; daily one-PR goal workflows slow the pace. Tag: opinion.
- [00:59:18] Host: "you just create a review fatigue... people are not necessarily well equipped anyway". Tag: opinion.
- Dark factory outcome: no outcome reported.

## u37qkpp5eB8 — Inside Kikimora: We Built a Dark Software Factory — Tessl engineers (documentary)
Maturity: vendor selling the practice (internal story).

- [00:01:12] Flow: Linear issue, autonomous cloud agent, GitHub PR; agent "babysits" PR until merged. Speaker: "I don't think that's where software engineering is going. But it was a kind of forcing function". Tag: company data.
- [00:02:03] Around January/February "we started hitting big bottlenecks"; "all these other processes start to break down because they assumed the thing before them was slow". Before: "most developers running single sessions... Still raising PRs kind of in their name and asking for human review." Tag: company data.
- [00:08:42] "Our CEO guy actually shipped a database migration to prod via the dark software factory without anyone on engineering knowing about that. So that was a bit of a oh hm maybe maybe we need some thinking on this." Tag: company data (incident-like event; no consequence stated).
- [00:09:25] "cultural change... is less about velocity and more about can I trust the results of this enough to sign my name to this PR". Tag: opinion.
- [00:10:44] "we are shipping faster I think every week or two we go about 30% faster than we did the week before" (no baseline or measure). Tag: company data (unverified).
- [00:07:11] Early operational failures: factory ran in Docker on a laptop and stopped when the laptop lost network; someone closed a laptop mid-task. Tag: company data.
- [00:01:12] Opening: "It is hard to convince people that this is safe to use." Tag: company data.
- Dark factory outcome: no incident count, reverts or rollback reported. One unintended prod migration by CEO. Three weeks to onboard the team; "a week to get on board and 3 weeks to get used to it".

## f_bAEubfp_Y — Ray Myers: Why the Dark Software Factory Is a Bad Idea — Ray Myers, The Coding Agency
Maturity: individual consultant; 45-second teaser.

- [00:00:00] "Agents write code faster than we can read it. So, what if we just stop reading? ... that sounds like a bad idea. Well, that's because it is a bad idea." His position: "keep the lights on". Talk title "Dark Factory Considered Harmful". No reasons given in the clip. Tag: opinion. Full talk not in this video.

## fwL31sNbq8g — Google, McKinsey & Dave Farley on AI Code Review — Jack Wotherspoon (Google), Dave Kerr (McKinsey), Brian Douglas (Paper Compute), Dave Farley (AI DevCon London clips)
Maturity: mixed (Google open-source maintainer; consultancy; independent).

- [00:01:12] Google/Gemini CLI: drive-by PR "takes like 30 seconds on your end" while the maintainer reviews. "At least at Google, we still kind of hand review each PR that goes in. We have like code reviews that are automated and we'll review the code agent first, but then it still gets to a point where a maintainer looks at the code and ships it". Tag: company data.
- [00:02:23] "if we spin up 10 pull requests in a minute, it's not going to take 10 seconds to review all that code generated." "you don't necessarily know whether or not a human is on the other side of that code". Contributors answer design questions with "Gemini told me to or Claude told me to". Tag: opinion.
- [00:05:41] Dave Kerr: "When people say to me, 'You don't need to review pull requests'... that's wrong... it's not about quality control, it's about engaging with the mental models". Tag: opinion.
- [00:03:36] Attention: multitasking "kills your attention"; colleagues forwarding AI output at you. Tag: opinion.
- [00:09:10] Dave Farley: natural language "too vague"; not a review claim.
- Brian Douglas segment is about agent memory (not review).
- Dark factory outcome: no outcome reported.

## DFDyRt4cU1Q — Baz, Docker & Meta on Verifying Agent Code — Shachar Azriel (Baz; caption says "Buzz"), Justin Cormack (ex-Docker), Ian Thomas (Meta), Christopher Baity (caption spelling uncertain)
Maturity: mixed; vendor (Baz) plus practitioners.

- [00:00:49] Spec with a screen recording of the bug to avoid; agent "got that exact bug back". Azriel reviews every feature before release. Tag: company data (anecdote).
- [00:03:13] Cormack: asked agent for 100% coverage, got "trivial tests"; has 75% of the codebase as tests, 75-100% coverage per file; 1,500 tests against S3 as oracle. Tag: company data.
- [00:05:17] Meta: nearly every workshop asked "Can we trust the code?"; AI "great at hallucinating awful tests"; "anti-test slop initiative" using a different AI to judge test quality in CI; "to date it still runs pretty much on every diff that's got significant volume of AI generated tests". Tag: company data.
- [00:07:13] Baity: faced with a 7,000-line PR, stop pretending to review it; architectural decisions go in a separate human-reviewed ADR PR; agents check implementation PRs against ADRs. Agents' ADRs "got longer and more verbose, and not a single human understood them". Tag: company data / opinion.

## tAYbWVgqaBk — Tessl Code Review: Catching 74% of Bugs Pre-Merge — Marc Sloan (PM), Colin Hallett (engineer), Tessl
Maturity: vendor selling the practice (product webinar).

- [00:05:57] Tessl review "detecting defects in PRs at a rate of around 74% compared to the 50% rate that we were seeing at the beginning" (how defects were counted is not stated). Tag: company data (vendor, unverified method).
- [00:04:09] "if it's producing low quality code that is unable to be approved by an agent, you have to have a human come in and clean up the mess... you're turning software engineers into full-time reviewers, and nobody wants to do that." Tag: opinion.
- [00:24:26] Review rounds: "in our monorepo... I think good three 4,000 plus PRs... two to three rounds per PR." Tag: company data.
- [00:12:13] Modes: enforcing (approve/block) vs advisory; recommended to start advisory; "auto approve after all Tessl threads are resolved". Tag: product pitch.
- [00:07:21] Four default lenses: correctness and data integrity, security and privacy, scale and resilience, maintainability and code quality; Tessl adds three more. Tag: product pitch.
- [00:05:23] Third-party review tools were "black boxes". Tag: opinion.
- Dark factory outcome: no outcome reported.

## ptwholFiAZg — AI Code Review That Understands Your PR's Intent — Macey Baker, Colin Hallett, Tessl
Maturity: vendor selling the practice.

- [00:00:23] "Writing code is no longer the bottleneck. However, reviewing it and trusting what it can do is completely the bottleneck... review is where your accountability sits." Tag: product pitch.
- [00:01:27] "One issue that we found with existing code review tools is an issue of trust. ... they'll find a whole host of issues, but it's really hard to know if they're true... If you have code review implemented, but you feel you have to review that as well, it hasn't really taken anything off your plate." Tag: opinion.
- [00:02:42] Claims users "spend a lot less time waiting to see a PR to completion" (no numbers). Tag: product pitch.

## v4ginEfjk4g — Automating Design Quality in the Dark Factory — Hamza Oza (lead designer), Tessl
Maturity: vendor selling the practice (internal use).

- [00:05:15] A single designer reviewing at the end created a queue: "all of this stuff started to kind of queue up and you can very quickly see the bottleneck". Tag: company data.
- [00:05:46] "our shepherding skill that takes you know PR to review to feedback and failing these checks accounts for 60% of our cost." Tag: company data.
- [00:07:58] Screens passed design-system rule checks but were visibly AI-generated; problem was composition. Tag: company data.
- [00:12:26] Design checks in CI/review are advisory, not blocking; "any of the engineers could still approve it". First weekly maintenance loop "raised 13 PRs". Tag: company data.
- [00:26:05] Verification of UI: before/after screenshots, Vercel previews, since the factory works away from developers' machines. Tag: company data.
- Dark factory outcome: no outcome reported.

## dWk1-VGfm4w — Watch AI Code Review Run on a Real Open Source PR — Simon Maple, Tessl
Maturity: vendor selling the practice (demo).

- [00:05:38] Replayed Nuclei PR 7814 through Tessl review: "took 2 minutes", "two major issues and four minor issues"; comment-only mode (non-blocking). Examples: evicted host limiters continue independently; stop-at-first-match does not cancel in-flight work. Tag: product pitch (single hand-picked PR; no check of whether the findings were real).

## 3NH_i8M1Gqg — Guy Podjarny: Building a Software Factory You Can Trust — Guy Podjarny, Tessl (opening keynote, AI DevCon NY 2026)
Maturity: vendor selling the practice.

- [00:01:54] Cites others (not verified here): "Meta talking about how they reduce the number of incident rates by 50x by doing AI code reviews"; Stripe "10xing the PRs per week and going to 23 PRs per developer per week". Tag: opinion (second-hand claims, source not named).
- [00:02:09] Tessl: "more than 80% of the pull requests in Tessl never saw a desktop... gone from ticket to a pull request and got merged"; "40 plus merged PRs per developer per week"; "we have a lot of auto maintenance". Tag: company data.
- [00:03:17] Concerns he names: quality ("AI slop"), cost, safety ("many incidents of rogue agents"). Tag: opinion.
- [00:08:47]-[00:10:58] 1Password study cited: across 6,000 permutations "only in 26% of the cases the agents actually fixed the vulnerability and did not break the app". Tessl internal: over half of first vulnerability fixes were wrong; verification caught them; "in about a quarter of the cases the behavior will have changed", review comment fixed it, "more than 95%" reached mergeable. Tag: company data.
- [00:11:46] Cost per vulnerability fix: about $0.25 to fix and verify; under $1 to review and merge. Tag: company data.
- [00:13:39]-[00:14:38] Safety incidents inside Tessl: "a code review comment that was able to get the agents to make modifications that are outside of the ticket's scope"; a "reward hacking" case where "try hard to keep things simple" made an agent "remove a functionality that was actually in use"; sales agents editing unrelated CRM fields. Tag: company data (failures; no counts).
- [00:15:56] Verifiers (yes/no checks) as code review gate "probably the most common use of them for us right now". Tag: product pitch.
- [00:20:32] Loops cut cost per PR "from about $75 to $13 all included" in a couple of weeks via model routing, context optimisation, tool extraction. Tag: company data.
- [00:25:35] Aspiration: "no more interactive development... when the factory doesn't get it right you don't fix the feature... You fix the factory." Closing: "you can lay back and let the agents do all the work." Tag: opinion.
- Dark factory outcome: no incident counts or reverts. Stats above are efficiency claims. Skeptic's view not addressed beyond the three concerns.
