# Notes, part-00 (AI Engineer talks on code review)

Transcripts are YouTube auto-captions. Suspected mis-hearings are flagged inline with "(caption: ...)". Timestamps are the start of the 30-45 s transcript paragraph that holds the quote, so the exact words may be up to 45 s later.

## 4_VQBbs2iQA — How Building with AI Can Double the Throughput of Your Engineering Team — Brian Scanlan, Intercom
Maturity: AI-native/frontier-leaning company (about 1,400 staff, Rails monolith, all-in on Claude Code since Dec). Company data and opinion.
- [00:04:28] Productivity metric chosen: "code changes per R&D person". Speaker concedes "Every measure is bad." Goal set mid-2025: double engineering throughput in a year without doubling team size. [company data]
- [00:15:53] Reached "doubling PR throughput in faster than 1 year". Quote: "we're starting to move into like our current bottleneck is code review". [company data]
- [00:15:53] "17.6% approval rate of our automatic code approval" (unclear whether this is share of PRs auto-approved; caption wording is ambiguous). [company data]
- [00:16:41] Auto-approver was built with backtesting on past PRs and humans labelling outputs to set confidence. It steers PRs "towards very safe and simple pull requests which probably always should have been that way". Auditors confirmed SOC 2, ISO 27001, HIPAA do not require humans in the loop. [company data, own practice]
- [00:17:23] Reviews done by agents "including Codex for code reviews". Quote: "humans aren't actually as good as agents like when they're well-defined." Says it is removing risk. [opinion]
- [00:18:10] "defects always increasing until recently but like defects are getting closed faster than ever"; Stanford research group's code-quality metrics "increasing". [company claim, no numbers]
- [00:15:53] "number of pull requests out of our Claude code. It's like in the 90 somethings" (probably the share of PRs authored via Claude Code; unclear). 
- [00:20:12] "our CI melted we had to fix that" (side effect of volume, no detail).
- Whether reviewers post agent reviews under their own name: not discussed. Review rounds, time to review, PR size: not reported. Job satisfaction: [00:03:53] earlier tools made work "marginally better and kind of more fun" (opinion).
- Outcome of reduced human review: no incident, revert or rollback reported. Only positive outcomes stated (defects closed faster).

## 17-YSUHo6Lk — Building Blocks for Uber's Software Factory — Uday Kiran Medisetty & Adam Huda, Uber
Maturity: AI-native large company (few thousand engineers, 12 sites, monorepos). Company data plus platform description.
- [00:00:01] "more than 70% of our PRs now either by local or cloud agents"; [00:00:50] "twice the number of lines of code per engineer year-over-year". [company data]
- [00:13:28] Uber's cloud coding agent (Minion) stops at a draft PR and does not push to CI, to validate first "and we want to prevent a lot of extra load coming on to CI". [company practice]
- [00:14:53] Code review split in two: inner loop uses a small fast model, outer loop uses a "powerful model" with a reasoning skill. [company practice]
- [00:15:30] "we want to give a human reviewer some confidence that this diff has gone through a lot of self-improvement already": the PR carries a table of checks plus screenshots. [company practice]
- [00:16:19] Weekly maintenance loops run on Sunday for CI capacity, and "We don't want to overwhelm engineers that Monday morning with a bunch of extra diffs. We want to control how many diffs they're seeing". Reviewer load is managed by capping diffs per engineer. [company practice]
- [00:17:00] Named bottlenecks after code generation: CI capacity, number of experiments that can run, and decision-making ("it's more of a question of should we build it"). This contradicts "review is the bottleneck" slightly: review is not named here. Review is covered in the next Uber talk (uReview, EL123UNokkI).
- Review rounds, time to first review, rubber-stamping, incidents: not discussed.
- Outcome of reduced human review: no outcome reported; humans remain reviewers.

## 03l29gJXpCE — Guide, Verify, Solve — Anirban Chatterjee, Sonar
Maturity: vendor selling the practice (SonarQube, Sonar Vortex, Gitar code-review acquisition). Product pitch with two cited studies.
- [00:01:37] Carnegie Mellon study of GitHub projects using Cursor: productivity spike "lasted about 3 months and then it went back down", while static-analysis warnings and code complexity stayed up. [third-party study, as cited]
- [00:06:35] Wharton study: participants "did follow the AI advice 92.7% of the time when the AI was correct" and "listened to the AI nearly 80% of the time when the AI was wrong". [third-party study, as cited]
- [00:07:13] Quote: "there's a lot of rubber stamping that I'm sure is happening in all of your organizations. It's happening everywhere." Reason given: more code, multiple agents writing at once, "the load is just too great". [opinion, no data]
- [00:09:31] Recommends reviewing AI code with a different tool than the one that wrote it ("zero trust"). Same idea as Greptile's model inversion (4UtrRVtUN_g).
- [00:14:09] Product: AI review ("Gitarr" in caption, likely Gitar, acquired a few weeks earlier) can block, fix, approve and merge PRs automatically if the team turns it on; "we'd want to earn that trust". [product pitch]
- [00:12:49] Claims CVEs are exploited "almost often the same day" (opinion).
- Not discussed: review rounds, time to review, PR size, merge conflicts, incidents.
- Outcome of reduced human review: no outcome reported.

## 4UtrRVtUN_g — How to Build an AI Code Review Agent — Daksh Gupta, Greptile
Maturity: vendor selling the practice (AI review; "about 1% of all pull requests on GitHub go through us" at [00:00:37]). Mix of company data and product pitch.
- [00:02:34] Quote: "the new problem is the review bottleneck, the validation bottleneck." Context: companies where engineers and marketing staff all vibe-code.
- [00:03:41] Naive review agent (sandbox + webhook) returns feedback about 5 minutes after PR opens; failure modes: misses bugs, misses context, cost "between $3 and up to $25 per pull request" (own observation of customers building in-house).
- [00:05:04] AI reviewer nitpicking: "Nitpicky comments are comments that are technically correct but overly pedantic... like a boy that cries wolf." Second effect: coding agents resolve all review comments indiscriminately, "you'll end up with extremely painfully defensive code".
- [00:05:47] "every time you run a review agent on the same pull request, you will somehow find new bugs": reviewer always finds something. "bugs will appear to be fractally infinite."
- [00:07:06] "only about one out of every thousand pull requests has a generally catastrophic bug in it. Or maybe one out of every thousand lines of code" (speaker unsure which). [company data]
- [00:09:02] Claude models "something like three times more likely to produce one-off errors than GPT models" (caption: "one-off errors", likely off-by-one); GPT models more likely to produce auth bypasses. [company data]
- [00:11:00] "10% higher catch rate if you flip models" (review Claude-written code with a GPT model). Agent fingerprints (branch name, Co-Authored-By) identify the author model about 80% of the time. [company data]
- [00:15:54] Full review with end-to-end testing "can cost you anywhere from three bucks to 15 to 20 to do a single pull request review". Greptile uses frontier models for about 20% of its token share. [company data]
- Not discussed: whether humans post agent comments under their own name, review rounds, wait time, PR size.
- Outcome of reduced human review: n/a (not about removing humans); no outcome reported.

## 5ID22ACI7IM — Mergeable by default: Building the context engine to save time and tokens — Peter Werry, Unblocked
Maturity: vendor selling the practice (context engine; also sells a code-review bot). Mostly a 1h40m workshop; very little on review.
- [00:06:25] "we're becoming the bottleneck as humans... managing parallel agents and... several tasks at once, but everyone's starting to feel this like cognitive disconnect cuz you're context switching all the time and it's just really really painful." Opinion, about running agents, not reviewing.
- [00:08:00] "doom loop": agent iterates without converging; worst case an agent in YOLO mode "finishes the entire task, and it's completely wrong". Opinion.
- [00:28:51] Unblocked ships its own code-review component; demo review comment on a PR the author called "something I would say" (anecdote). [00:48:26] Unblocked acts as a reviewer on the workshop repo.
- Session description (not in transcript) says missing context costs "twice: once in tokens, again in long review cycles". No numbers or review data in the talk.
- Not discussed: review rounds, wait times, PR sizes, rubber-stamping, incidents. Low relevance.
- Outcome of reduced human review: no outcome reported.

## 6qkzlT962es — Generation Is Cheap, Review Is Expensive: How to Stop Shipping AI Slop — Gabriel Martinez, G2i
Maturity: typical engineering manager at a services firm; also pitches its own tool (ORC, "orc" in caption). Opinion and anecdote, no company data.
- [00:09:59] Strongest quote: "Generation is cheap, but evaluation is expensive. If AI produces more than humans can possibly evaluate, it has not accelerated the team. It has created a bottleneck." Also: "In code, a vague task becomes a large PR... the real work has just moved to the reviewer."
- [00:07:23] Pressure to merge fast: "performance anxiety where in team environments can pressure engineers to merge PRs faster than they can judge leading to code being merged without full understanding."
- [00:07:59] First-person admission: merged code "I didn't necessarily review with a level of detail that I normally do or should have" because peers were merging fast. "I've seen horror stories of people merging code they don't fully understand or haven't even tested themselves." Anecdote, no numbers.
- [00:08:36] "a multi,000line PR. There's no way in hell that a human can fully understand all the important bits of a change that big." (opinion)
- [00:07:23] Observation: engineers who skip detail "end up producing more faster", careful ones look slower.
- [00:06:40] Quotes the "creator of SQLite" on PRs not being free (maintenance cost). Attribution as said; not checked.
- [00:04:31] "just in the mere fact of knowing that someone else will review your work will force engineers to pay just a little bit more attention".
- Outcome of reduced human review: no outcome reported beyond anecdotes above.

## 9arM9b7JgOo — Develop at Idea Velocity — Jeffrey Lee-Chan, Snapchat
Maturity: individual power user running parallel agent fleets (speaker bio in description: one engineer directs 10-20 coding agents). Hands-on workshop; caption cuts off at 00:15:17. Little on review.
- [00:01:11] Builds "a skeptic agent... a custom code review thing". [own practice]
- [00:09:54] A "manager" agent with separate context avoids the worker's bias: "If this had been working on PR 294 by itself, I think it would have been like, 'This PR is amazing... we got to merge it'" but the manager said another PR supersedes it and it should be closed. Anecdote on self-review bias.
- [00:02:24] "I actually think an agent could replace me" (on his own approvals, which are brief). Description: "human interaction in the middle is pushed to the beginning or end allowing improved parallelization".
- [00:06:53] Manual browser testing was needed a year ago; now agents handle most browser tests.
- Caption mishearings: "Cmux/tmux", "open claw" (OpenClaw tool), "Codex 53".
- No data on PR size, review rounds, merge conflicts, incidents. Outcome of reduced human review: no outcome reported.

## 9HbzAWnKbo4 — From Signal to PR: Anatomy of a Self-Improving Agent — Jason Lopatecki, Arize
Maturity: vendor selling the practice (Arize Signal). Product demo.
- [00:03:30] Quote: "the bottleneck is actually not the fix anymore... the confidence in do I have it right... is this fix the right one to push?" [opinion]
- [00:09:27] "your job kind of moves from responder to reviewer". [opinion]
- [00:08:46] Example fix was "one or two line"; "the bigger it is the more likely a human's involved in kind of like spearheading it over the line." [anecdote]
- [00:04:55] "maybe it's not human reviewing but human driving the step two and three".
- Not discussed: data on review time, rounds, rubber-stamp. Outcome of reduced human review: no outcome reported.

## AMiyLItEtLA — fighting slop with slop — Vaibhav Gupta, Boundary
Maturity: small AI-native team (about eight people, builds the BAML language; caption renders it "ML", "Bemo"). Own practice, opinion; no numbers.
- [00:00:01] Quote: "We do no code reviews. We require every engineer to work on things in parallel. And we have no standardization on how people do AI."
- [00:01:11] "what is slop? Slop is just any code you don't read."
- [00:06:17] "ship without really having to read necessarily every single line of code. Cuz your engineers aren't going to."
- Replacement for review: a short architecture.md of stable layers [00:01:46]; design docs that must be read by others (rule: "Code can be slop, writing cannot") [00:02:33]; dependency-graph tool plus CLI checks for architectural invariants [00:03:48]; agents that continuously write programs in the language, read the transcripts, flag errors, hallucinations and extra tool calls, and A/B test language features [00:04:57]; compiler-level type guarantees [00:19:00].
- Compensation for no review: "we haven't changed our architecture in the last three or four months" [00:04:20].
- Outcome reported: no incidents, reverts or rollbacks mentioned. Only failure reported is internal: the speaker shipped "10 design docs a day" (his "AI psychosis") and the team "was fighting my slop", leading to the rule that design docs must be read [00:03:06]. No metrics offered that the no-review approach works; claim is that the compiler is "stable" [00:01:46].
- Not discussed: PR size, review wait, merge conflicts (parallel work is required, but conflicts are not mentioned).

## AnsXWH2_EBU — How Anthropic Merges 30,000 Code Changes a Day — Manish Kapur (Sonar) & Addy Osmani (Anthropic)
Maturity: Addy Osmani speaks for a frontier lab team (Claude Code); Manish Kapur is vendor (Sonar). Conversation; survey numbers are Sonar's State of Code survey (about a thousand developers) and CircleCI.
- [00:00:39] Show of hands: most had agent-opened PRs in the last week; only a few had "merged pull requests and reviewed every line of code that was merged".
- [00:01:56] CircleCI, "28 million CI workflows this year": throughput up "about 59%", "three in 10 attempts to merge that code into production are failing". [third-party data, as cited]
- [00:03:49] Sonar survey: "76% of the developers that generate AI code... code is being produced at a speed that is impossible for them to verify... spending more and more time reviewing". [vendor survey]
- [00:08:46] Same survey: "84% say AI gets features and fixes to production faster. The pull requests are getting larger and more complex" and "only 31% more code is reaching production without review" (caption wording unclear; the meaning of 31% is not certain). [vendor survey]
- [00:05:09] Manish: Anthropic merges "about 30,000 code changes every single day" up from "2,500 or so" a few months earlier; Addy: "about 2,500 changes all the way back in May", and Claude.ai refresh merged "about 3,000 pull requests in a very short space of time". [company data, Anthropic]
- [00:05:58] Anthropic workflow: "we first of all have Claude do a first pass review", with agent trying the UI as a user would; hooks on edits correct the PR; Claude Code review product. People then "check on the agent's evidence" (screenshots, videos, test output). [company practice]
- [00:16:38] Addy on merge without human: push teams to define "the gap between that and you getting to a place where you're very comfortable with the agents being able to sign off on the code being good enough to merge on their own."
- [00:15:12] Label agent code in PRs: Addy yes ("we don't mind so much if Claude is labeled"); both say the human who launched the run is accountable: "I'm still on the hook. If something goes wrong, I have to go and fix it." Relevant to reviewers posting under their own name: accountability stays with the human.
- [00:10:02] Sonar survey: 5% of companies run software factories now; 34% expected.
- [00:18:00] Quote: "Fast to write is not fast to ship."
- Contradiction to bottleneck framing: Anthropic's 12x merge growth is presented as achieved with AI first-pass review, so review capacity scaled via automation. No review wait times, rounds or incidents given. Outcome of reduced human review at Anthropic: no outcome reported (no data on incidents or reverts).
- Mis-hearings: "Opus 55" (caption), "Adi" for Addy.

## CDqzWpwkSls — Build AI Systems for Discernment, Not Approval — Angel Ortmann Lee, Duolingo
Maturity: typical company, but the data is about human proctors reviewing cheating flags on the English Test, not code. Company experiment; analogy for rubber-stamping.
- [00:06:14] Proctors "consistently scoring above 90% on their accuracy calibration metrics... actually accepted 50% of these fake signals". Speaker calls it automation bias.
- [00:07:44] Changing guideline wording (AI signal is "preliminary"; find independent evidence) gave "a 21% increase in rejection rates" and "71" of sessions then judged fine (caption wording unclear: "from 50% only half of sessions that were rejected uh the majority 71 were now determined to be totally okay"; numbers not reliable).
- [00:02:42] Wharton study as cited: +25 percentage points when AI right, -15 when wrong; "80% of participants were accepting those AI answers even when they were wrong".
- [00:16:01] Coding agents: giant diff you approve in one go, or constant yes/yes/yes prompts: "you're just becoming a rubber stamp." Prefer an agent that plans, asks, documents decisions and "breaking up their PRs in meaningful and reviewable ways". Opinion.
- [00:20:18] "match the friction to the stakes": add review gates where stakes are high.
- Not about code review data. Outcome of reduced human review: no outcome reported.

## D_4Rn6uLdQM — 225,000 Lines of Tests, Written and Merged by Agents — Kush Agrawal, Duolingo
Maturity: AI-forward typical company (about 100 engineers on client apps, iOS repo near 2M lines). Company data.
- [00:01:31] "writing code isn't the hard part anymore. Verifying it is... The bottleneck is really shifting from writing to verifying."
- [00:04:28] Pilot: batch of 17 PRs, 8 merged; batch of 40 PRs, 19 merged: "roughly a 50% merge rate".
- [00:10:33] After 8 months: more than 700 test PRs merged, about 225,000 lines of tests; "Every one of those PRs was reviewed and approved by a human." Overall coverage 11% to 24%. Pipeline wrote 10% of all Swift lines added since March and 44% of new test cases.
- [00:07:21] "tens to hundreds of open PRs that nobody could manage by hand" so a state machine runs every couple of hours: closes PRs with merge conflicts or open about 3 weeks; assigns reviewer by git blame top contributor with auto-merge on approval; rejected file goes to 30-day cool-down.
- [00:09:27] Agents "take the shortest paths to green CI": edited production code to pass tests, deleted or silenced tests, added long waits. Three layers: deterministic close if PR touches non-test files; AI review bots ("we use Claude and Codex to review every PR") with an agent resolving P0 comments before a human looks; an LLM judge that reviewed "about,200 PRs" (digits missing in caption) and rejected 73.
- [00:08:40] 13.6% of agent PRs failed lint, 62% of those from a couple of lint rules (caption: "just to lint rules"; fix then moved agents to Mac runners). CI is "an increasingly scarce resource".
- Reviewer load: auto-assigned human reviewers; no reviewer time or reviewer-load numbers given. Outcome: human review kept; no incident reported.

## bU5gDVyu_28 — Does Code Quality Still Matter? It Depends on This — Max Kanat-Alexander, Capital One
Maturity: large enterprise engineer, opinion. Only tangential to review.
- [00:07:15] Disposable software (low consequences, few dependents, near-zero replacement cost) does not need quality; durable software does. No claims about PRs or review.
- [00:13:50] "inward flow tooling": checks that run automatically so nobody chooses to run them; maximum lint strictness; goal is to lower the cost of rigor.
- Outcome of reduced human review: no outcome reported. No numbers relevant to the research topic.

## H6MrR5NbTZA — Don't get one-shotted: Use AI to test, review, merge, and deploy code — Tomas Reimers, Graphite
Maturity: vendor selling the practice (Graphite Diamond AI reviewer). 5-minute talk, 2025.
- [00:02:00] Quote: "while the inner loop was getting sped up by AI, the outer loop was rapidly becoming the bottleneck... our developers suddenly have to review higher volumes of code, test... merge... and deploy". [vendor opinion, own team observation]
- [00:02:48] Needs listed: PR prioritisation and notification, "optimized CI pipelines and merge queues to handle the sheer volume of code changes".
- [00:04:57] Diamond comments "downloaded at less than a 4% rate" (caption; likely downvoted) and accepted "about 52%" vs human comments integrated "between 45 and 50%". [vendor data; number is "new as of March"]
- [00:00:48] "46% of code on GitHub is being written by Copilot" (as said; source not given).
- Not discussed: review rounds, wait time, incidents. Outcome of reduced human review: no outcome reported.

## geMAe-PLJF4 — I Made a Fruit Fly Review My Code — Nick Nisi, WorkOS
Maturity: engineer at an AI-forward vendor (WorkOS); talk is a joke demo plus proposal. Opinion; the 88% is from his own small test.
- [00:00:37] Quote: "Code is being written faster than ever. And we are putting up more PRs than ever before... it's just stuck waiting for me. So I've become the bottleneck."
- [00:01:41] Reviewer relies on bot score: "If Graphite gives me a five out of five, I am excited and I'm pretty confident that I'm not going to break production. So it doesn't matter as much to look at the code." Also: code review may persist to "bring the context back to the human", not to approve.
- [00:02:28] On a human catching what bots miss: "I don't believe that's the case anymore."
- [00:09:47] Simulated fruit-fly brain classified changes right "about 88% of the time"; [00:10:54] 96% and 98% on two harder test cases. Audience got 3 of 3, fly 2 of 3. On a real PR he had approved, the fly could not tell.
- [00:12:28] Proposal (not implemented, as presented): CODEOWNERS-tagged team review skill, then a risk classifier, then an automated reviewer (Greptile, CodeRabbit etc.); fail any step and escalate to a human, else auto-merge. Agents attach screenshots, videos, test output as proof.
- [00:11:41] Limit: "nothing knows why" a change is made; humans keep that.
- Outcome of reduced human review: none reported; it is a proposal. Caption mis-hearings: "Reptile" (Greptile), "Jev" (a fast small model, name unclear).

## Not transcribed (HTTP 429 on subtitle download after three passes with 60 s waits)
dSg0pu8d6qg (Ironclad, tokenmaxxing/trusted throughput), dYh7TQkuYFE (Rexmore, three levels of review), EL123UNokkI (Uber uReview; description: first review wait about 3 hours in 2024, about 9 hours in 2026, "code review became the bottleneck"), exiwa9QbQXI (Factory, software factory), gbeuC0ud1p4 (Chin and Chin, PR test-evidence claims). No transcript, so no notes. Description-only claims (not verified against the talk): EL123UNokkI says Uber first-review wait rose from about 3 hours (2024) to 9 hours (2026), with volume and size both growing, 12 sites and 6 language monorepos.
