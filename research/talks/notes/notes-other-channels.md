# Notes: GOTO, Latent Space, Pragmatic Engineer, Matt Pocock, ThePrimeagen

Source: auto-captions (en-orig), converted with vtt2clean.py. Transcripts are in `research/text/talks/other/<ID>.clean.txt`. Timestamps are the start of the 30-second paragraph that contains the line. Quotes are copied from the captions as they are, including stutters. Caption mis-hearings are flagged, not fixed.

Not captured: GOTO fYCKMxa59w8 (Cole Medin, "Validation-First Loop", GOTO 2026). Members-only video, YouTube returns "Join this channel to get access". No transcript.

Videos with no review content, read and kept only as filed text: IRUyeTJMBXU (learning by doing small things), a08FsiUbXqI (git server internals).

## CeOXx-XTYek — Extreme Harness Engineering: 1M LOC, 1B toks/day, 0% human code or review — Ryan Lopopolo, OpenAI — Latent Space, 2026
Maturity: frontier/AI-native team (OpenAI internal team, greenfield repo, desktop app).
Caption mis-hearings: host calls him "Ruby" at 00:08:34; "Frantic" at 00:35:26 is probably the team name or a product name, unclear. "Codex CLI", "Symphony" (their Elixir ticket-to-PR orchestrator) are as heard.
Outcome of removing human review: no outcome reported. No defect rate, incident count, or revert rate is given. Stated limits: native app with a human-cut release branch and a human smoke test before distribution; "not building infrastructure with nines of reliability"; greenfield repo.
- [00:08:34] Host summary of the article: team of three, "a million line of code, like 1,500 PRs". Host's number, not Lopopolo's. Tag: cited from his article.
- [00:09:20] Human review has moved after merge. Tag: own practice, no data.
- [00:09:20] The scarce resource is synchronous human attention, not model capacity. Tag: opinion.
- [00:15:03] Review agents on every PR synchronization; the authoring Codex must respond. Early on the author agent "was willing to be bullied by the PR reviewer", so changes did not converge. Fix: reviewer prompts told to bias toward merging, authors allowed to push back. Tag: own experience.
- [00:16:38] Review agent can merge autonomously. Agents also write CI config, release tooling, dashboards, and review comments. Tag: own practice.
- [00:17:25] Human gates that remain: release branch cut and a human smoke test. Tag: own practice.
- [00:35:26] After GPT-5.2: "five to 10 PR's per day per engineer", engineers "pretty tapped out at the end of the day" from context switching between agent terminal panes. Tag: own, anecdotal.
- [00:37:00] Symphony: the human step is a "cheap review", mergeable or not; if not, the work tree and PR are thrown away and restarted. Tag: own practice.
- [00:50:38] His only GitHub web UI use is a glance at the diff ("Sure thing, send it").
Quotes:
- "We we've moved beyond even the the humans reviewing the code. Uh as well, most of the human review is uh post-merge at this point." [00:09:20]
- "The only fundamentally scarce thing is the synchronous human attention of my team." [00:09:20]
- "we were up in the five to 10 PR's per day per engineer." [00:35:26]
- "We require a blessed human approved smoke test of the app before we promote it to distribution" [00:17:25]
Bearing on the claim: supports "human attention is the constraint" and removes review from the pre-merge path, but gives no quality outcome. Not evidence for typical companies.

## 4Cjb7691GJ8 — Software factories and code reviews with Harjot Gill — Harjot Gill (CEO, CodeRabbit), host Gergely Orosz — The Pragmatic Engineer, 2026
Maturity: vendor selling the practice (AI code review product), also an AI-native team of about 40 engineers.
Caption mis-hearings: "Cold Rabbit" = CodeRabbit (00:00:44), "Harjit" = Harjot, "her why" = "here why", "Cloud" = Claude (00:38:05), "Devon" = Devin.
Outcome of removing human review: partial. CodeRabbit lets "review exempt" engineers (including interns) ship to production without human review; others keep it. He says defects are down but "I still have to measure it". No numbers.
- [00:00:44] Host intro: Gill "merges 5,000 pull requests in a single month". Tag: host-reported.
- [00:04:08] Host: commits went from 100-200 per week before July to over 1,000 in July. Tag: host reading Gill's repo data.
- [00:11:46] Before generative AI, "code review was already a bottleneck"; they built an open-source stacked-PR tool, SPR. Tag: own history, baseline.
- [00:21:45] "Each flaky test resets the merge queue", so agents continuously remove flaky tests. Tag: own practice.
- [00:26:11] Human code review is dead, human review is not. The review gate moves to the pull request because planning upstream is gone; a unit of review is now a release, not a PR. Tag: opinion.
- [00:30:18] Human judgment is the scarce resource; engineers should review risk and blast radius, not code. Tag: opinion.
- [00:30:51] Trust list: engineers with enough past performance skip human review; regressions are traced back to the PR that introduced them; "strikes" send you back to review. Tag: own practice. No counts given.
- [00:45:01] Defect rate "going down", "fewer outages". Tag: own claim, admitted not measured.
- [00:58:51] "Code review is not the only bottleneck": customers next hit CI. Tag: vendor observation of customers.
- [00:40:45] Their own CI replaced a vendor quote of "13 million" a year. Tag: own, unaudited.
- [01:26:01] Host's outro: outside AI dev-tool startups, he does not see spending massively on AI to be slightly faster to market making sense. Tag: opinion, counterweight.
Quotes:
- "humans were writing slop, not AI. That's what I'm realizing. AI is actually writing less slop at this point if it can validate against something." [00:00:00]
- "code review is dead, but the human review is not dead." [00:26:11]
- "I think the human judgment is scarce now, right?" [00:30:18]
- "We let people ship if they are in the like review exempt list." [00:30:51] (caption: "So we let people ship if they are in the like review exempt list.")
Bearing on the claim: a vendor that sells review says review was a bottleneck before AI and still gates work, then argues for removing human review for trusted people. Host (who says he sees quality dipping and "a lot less review") is the independent voice here.
Reread 7 December 2026, against the tree after the wait-time branch was added:
- [00:25:24] Host: teams still doing human review find it "kind of theater … "LGTM" (looks good to me), but people no longer add comments; they no longer read it". Added to U6.
- [00:34:43] Gill: "your defect rates maybe are not going down, but now you're shipping more defects … because the volume has gone up". Contradicts his own unmeasured claim at 00:45:47 that defects fall. Added to U11 with the host's "quality seems to have dipped across the industry" (00:31:35).
- [00:27:44] SOC 2 met by treating a release as the change; humans approve releases in Slack against per-PR risk indicators. Self-reported, no auditor statement. Added to R6 and to the open reservation on R6 → R3.
- [00:23:18], [01:13:37] Agents stop to ask questions, "every hour like one or two agents are going to get stuck", and wait for a human's next free moment; he wakes at 3 a.m. and wants a second shift to "unblock the agent while I'm sleeping". The C22 wait applies to agent-to-human hand-offs too. Added to C22. Host's outro (01:26:01) rejects running agents at 100%.
- [00:23:18] Development limited by agent sessions per laptop (three or four on 24 or 48 GB) and by PRs landed per release. [00:58:51] customers who fixed review next hit CI. Added to U12's bottleneck surveys.
- [00:21:45], [00:40:08], [00:41:28] Flaky tests reset the merge queue; CI about 4 minutes against a 3-minute target; CI spend about equal to token spend. Added to C23.
- Not added, proposed entity: [00:26:11] the planning step before work is gone, so pull requests now arrive from support tickets handed to agents, designers, product managers and monitoring bots, and the reviewer also decides whether the change should exist at all ("is this something I need to ship? Is it slop I need to close?"). That would be a new condition feeding review demand (E2) and review time per PR, near C19. One vendor's account of a frontier team; how common it is elsewhere is not known.
- Not added, solution side: the "review exempt" list with strikes (00:30:51), rollback in 10 to 15 minutes and limiting exposure time instead of preventing every outage (00:28:28, 00:34:08), and war rooms where people build together in one room in real time (01:11:39), which removes hand-off waits by putting everyone's free moments at the same time.

## 0fgJPhYcbVk — Devin's 80% Moment: Background Agents, 7x PRs, & End of Hand-Held Coding — Walden Yan (Cognition) and Cole Murray — Latent Space, 2026
Maturity: vendor selling the practice (Devin), plus one consultant/open-source author (Cole Murray, "Open Inspect").
Caption mis-hearings: "Devon" = Devin throughout; "Dan fixes" at 00:26:07 = "Devin fixes". Speaker labels are not in the captions; attribution below is by context.
Outcome of removing human review: reported in one internal experiment. Products built with "automerge no code review at all" lasted about two weeks, then became unworkable; the team went back to review.
- [00:03:49] Merged PRs grew 7x over "2 months, 3 months" while engineering headcount grew about 10%. Tag: own data (Cognition internal chart), vendor.
- [00:03:49] Devin's share of commits on Devin repos "was 16% in January and now 80% in March". Tag: own data, vendor.
- [00:26:07] Devin Review comments on Devin's own PRs and Devin fixes them; comments tuned for "high signal" to avoid loops. Tag: product.
- [00:45:25] No-review experiment (see Outcome). Failure example: a button implemented in 10 places, one slightly different color. Tag: own experiment, no numbers beyond "about two weeks".
- [00:46:12] Cole Murray: "your codebase regresses to your worst engineer"; fix with scheduled cleanup. Tag: consultant opinion from client work.
- [00:44:45] Host calls reviewer-on-top-of-agent stacking "a bottleneck" and says Lopopolo "thinks he's completely solved it". Tag: host opinion.
- [00:54:01] Pattern list of AI-code slop: `getattr`-style defensive calls, backwards-compat re-exports, untyped tuples, `any`. Tag: practitioner observation.
Quotes:
- "just by purely like vibe coding on top of each other automerge no code review at all" [00:45:25]
- "the state-of-the-art in December was you could probably run this for about two weeks." [00:45:25]
- "the idea of like you don't have to look at code I think is generally a bad idea" [00:46:12]
- "this is Devon commit percentages on all Devon repos uh was 16% in January and now 80% in March." [00:03:49]
Bearing on the claim: the 7x merged-PR growth against about 10% headcount growth is a throughput number that makes review load larger; the same source reports review removal failing after two weeks. Contradicts "just remove review".

## LzCUYNP5UTI — The Agent-Native Cloud: 3M Users, 100K Signups/Wk, Data Centers, & Death PRs — Jake Cooper, Railway — Latent Space, 2026
Maturity: frontier/AI-native team and infrastructure vendor.
Speaker labels are missing; the "pull request is dying" line may be the host, not Cooper (the sentence begins "my one of my thesis or it's not my thesis").
Outcome of removing human review: no outcome reported.
- [00:00:00] Cold open: engineers should review the agent's code, not write it by hand. Tag: opinion.
- [01:11:55] Railway has "a growing number of pull requests" not yet merged; the question is how fast code can be built and deployed. Tag: own observation, no count.
- [01:11:55] "it's the pull request is dying ... It's going to be the prompt request." Tag: opinion.
- [01:12:30] Code review "also kind of dying" if other systems are in place. Tag: opinion.
Quotes:
- "you should be reviewing the code that you are writing instead of trying to go and write it by hand." [00:00:00]
- "we have a growing number of pull requests that like >> are are like haven't yet been merged" [01:11:55]
- "code review is also kind of dying because do you really need to uh if you have all the other systems in place?" [01:12:30]
Bearing on the claim: a growing unmerged-PR pile is the review/merge queue symptom, said in passing and without numbers. The cold open says review stays.

## LL0YmIyBKSU — The 2026 Software Factory Infra Stack — Zach Lloyd, Warp — Latent Space, 2026
Maturity: vendor selling the practice (Warp's own factory, open source).
Outcome of removing human review: no outcome reported; no statement on whether humans still review.
- [00:08:24] Metric they track: for each merged PR, how many times a human had to act on it. Tag: product/own metric, no value given.
- [00:24:03] Cost per PR fell from "$80" to "like 20 bucks or 15 bucks". Tag: own data, vendor.
- [00:24:42] PR throughput up 40% in one month; revert rate "hasn't gone up". Tag: own data, vendor, no baseline revert rate.
- [00:25:31] "60% of our work is starting in Slack". Tag: own data.
Quote:
- "Over the last month, it's gone up by 40%. We measure like the revert rate, and it hasn't gone up." [00:24:42]
Bearing on the claim: revert rate used as the quality check; review is not discussed as a limit.

## 74Du4Ej_-yM — The AI Coding Factory — Eno Reyes and Matan Grinberg, Factory.ai — Latent Space, 2024 or 2025 (date not in captions)
Maturity: vendor selling the practice. Mostly product demo; low relevance.
Outcome of removing human review: no outcome reported.
- [00:33:22] Goal is to merge without checking the work, which needs tests that define done. Tag: product pitch.
- [00:37:38] They track "code churn" because more AI code makes it worth watching. Tag: product pitch.
- [00:09:53] Enterprises want delegation, "not like going 15% or 20% faster". Tag: opinion.
Quote:
- "ideally you don't even need to check their work and you just merge the PR. But how do you do that with confidence?" [00:33:22]

## WufjP_WRnPM — Developer productivity with Nicole Forsgren (the creator of DORA) — The Pragmatic Engineer, about 2024 (Copilot-era; exact date not in captions)
Maturity: typical company/practitioner researcher (analytics-side, DORA/SPACE).
Outcome of removing human review: not applicable.
- [00:04:54] Senior engineers show low PR and commit counts because they unblock, review, and mentor. Tag: opinion, baseline against counting PRs.
- [01:04:10] With AI tools "we're also now reviewing a lot more code ... almost a review exercise instead of just purely writing". Tag: opinion.
- [01:05:47] Cites a GitHub and Office of the Chief Economist study: experienced developers using assistants had easier-to-read code, good approval ratings, "over a 50% increase in unit tests getting passed", and reviewers said PRs were "nicer to work with". Tag: cited data (GitHub and Office of the Chief Economist; study not named in captions, check original).
Quote:
- "we're writing code but we're also now reviewing a lot more code than you know it's almost a review exercise instead of just purely writing" [01:04:10]
Bearing on the claim: early statement of the shift from writing to reviewing; the cited study found reviewers happier, which cuts against "AI code is worse to review" for that sample.

## UQrlEXU6RM8 — Why Pull Requests Are a Bad Idea — Dave Farley — GOTO, 2022
Maturity: practitioner/educator, pre-AI baseline.
- [00:01:41] Cites the State of DevOps (DORA) reports: not integrating at least once a day correlates with lower quality and slower delivery. Tag: cited data (DORA, "tens of thousands" of survey respondents; he says over 50,000 would be needed to counter).
- [00:07:21] Review wait is uncontrolled: "minutes hours days I've seen teams where this can take weeks". Even at a 10-minute pickup and 5-10 minute review, he waits 15-20 minutes before CI starts. Tag: opinion/experience.
- [00:10:34] Review at least once per day per author is the minimum for continuous integration; most teams batch changes into feature branches instead. Tag: opinion.
- [00:12:12] PRs were built to gatekeep open-source contributors, a poor fit for a team. Tag: opinion.
- [00:13:48] PRs lose the two-way conversation. Tag: opinion.
- [00:17:02] Pairs progress at "nearly but not quite twice the rate" of one person with fewer defects. Tag: cited without source.
- Alternatives: pair programming (his pick), pre-commit two-signature hooks, review gate in the pipeline (both "pretty horrible").
Quotes:
- "I think that code reviews are important but often not done very well and if I'm honest I think that pull requests are one of the ways that they're not done well" [00:04:08]
- "trouble is that people are slow" [00:07:21]
- "if you can't process my pull request at least once per day then by definition continuous integration is impossible" [00:10:34]
Bearing on the claim: review wait was a named bottleneck long before AI. Baseline.

## ly86Wq_E18o — Amazing Code Reviews: Creating a Superhero Collective — Alejandro Lujan (Senior Data Platform Engineer) — GOTO Berlin, 2019
Maturity: typical company/practitioner, pre-AI baseline.
Caption mis-hearing: "my frisbee I wear five hundred and a thousand lines" at 00:09:43 is "my PRs were between 500 and 1000 lines" (inferred).
- [00:00:47] Anecdote: three weeks of work, a 5,000-line PR, comments only on indentation and naming. Tag: anecdote.
- [00:10:33] A 100-line PR gets a skim in 5-10 minutes; 1,000 to 5,000 lines is too much effort to start. Tag: opinion.
- [00:11:22] Larger PRs get "quick skims instead of going deeper". Tag: opinion.
- [00:29:57] Reviews waiting block others; suggests a team policy that a review is not left "more than two or three days". Tag: opinion.
- [00:12:59] Split by concern, use stacked PRs; also revert cost: one big merged PR reverts all five components. Tag: opinion.
Quote:
- "the longer pieces you have to read the more elements you have to keep in memory as you're trying to figure out the different pieces right so you end up doing quick skims instead of going deeper" [00:11:22]
Bearing on the claim: large-PR rubber stamping and review wait are documented in 2019.

## AYUNI2Pm6_w — Small PRs, Big Impact: The Art of Code Reviews — Adrienne Braganza Tacke and Sasa Juric — GOTO, interview recorded January 2025
Maturity: typical company/practitioner (book author and Elixir consultant). Same talk as zFBEXnLNKC0 (not downloaded).
- [00:16:16] Sasa Juric: PRs of "a few hundred lines", reviewable in "five to 20 minutes". Tag: opinion/experience.
- [00:23:29] Tacke: when a PR is too large reviewers say "looks good to me ... I trust my colleague"; she has done it. Tag: self-reported.
- [00:25:05] Reviewers share responsibility for bugs they missed; "rubber stamped it through". Tag: opinion.
- [00:39:31] "January 2025": AI can summarize PRs and suggest, cannot replace review. Tag: opinion.
- [00:40:19] More AI-written code makes human review "more imperative". Tag: opinion.
- [00:41:07] Juric: he already reviews a lot of machine-generated code. Tag: own experience.
Quotes:
- "if it's too large that we're just like H okay looks good to me you know" [00:23:29] (caption: "if it's too large that we're just like H okay looks good to me you know we kind of and I know I've I've done it I will admit it")
- "for anybody listening at this moment in time still January 2025 I do not think AI can replace code reviews it can help it can do all of the mundane stuff" [00:39:31]
- "I think it's even more imperative that we do code reviews" [00:40:19]
Bearing on the claim: practitioners in early 2025 say review gets more important, not less. Contradicts "review should be removed".

## 3NdTNJyuWbA — "Looks Good to Me" Constructive Code Reviews — Adrienne Braganza Tacke and Paul Slaughter — GOTO, 2024
Maturity: typical company/practitioner, pre-agent baseline.
- [00:07:29] An inflexible process "facilitates rubber stamping". Tag: opinion.
- [00:14:03] Defend review to skeptics with change failure rate. Tag: opinion.
- [00:18:51] If review is slow, check PR size, confusion, and responders. Tag: opinion.
- [00:32:32] She skims and says "looks good to me" for sometimes good reasons; five more minutes would have found "the glaring issue". Tag: self-reported.
Quote:
- "it's almost facilitating this rubber stamping of the looks good to me that we want to avoid" [00:07:29]

## 7oIs4kNH65Y — Effective Code Reviews with Conventional Comments — Paul Slaughter and Adrienne Braganza — GOTO, 2025
Maturity: typical company/practitioner. Low relevance (comment labelling). One fact: Slaughter reviews locally and sends patches for "95% of my code review" [00:39:58]; sets a timer for reviews. Tag: self-reported.

## 4nVZ5tEUWfA — Code Review-Review is the Manager's Job — John Barton — YOW!, 2018
Maturity: typical company/practitioner, pre-AI baseline.
- [00:00:12] Managers should systematically read the team's PRs each day (a diary of good and bad PRs). Tag: opinion; he flags survivor bias.
- [00:11:25] Review of the code is the team's job, the manager's reading is for trends; commenting on everything is micromanagement. Tag: opinion.
- [00:22:35] Over-strict linting "often slow down velocity" with no link to quality. Tag: opinion.
Bearing on the claim: none direct.

## 5_rrQND3lpQ — How to Improve Developer Productivity — Jez Humble — YOW!, 2020
Maturity: typical company/practitioner (DORA co-founder), pre-AI baseline.
- [00:12:07] DORA's four delivery metrics: deploy frequency, lead time, change fail rate, time to restore. Tag: cited data (DORA).
- [00:13:44] Elite performers are faster and more stable; no speed-versus-stability trade-off. Tag: cited data (DORA).
- [00:20:03] Deming quote on stopping dependence on mass inspection. Tag: cited (Deming's 14 points).
Quote:
- "Cease dependence on Mass inspection to achieve quality improve the process and build quality into the product in the first place" [00:20:03]
Bearing on the claim: the DORA argument that downstream inspection (review gates) is the wrong place to put quality.

## 5VpBRmmWqg0 — My Response To The Nonsense McKinsey Article On Developer Productivity — Dave Farley — GOTO, 2023 (posted 2025 on GOTO)
Maturity: practitioner/educator, pre-agent baseline.
Caption mis-hearings: "door lead time" = DORA lead time; "mod programming" = mob programming; "McKenzie" = McKinsey.
- [00:10:31] McKinsey's "code review velocity" metric does not matter next to DORA lead time; irrelevant if review is done by pairing. Tag: opinion.
Quote:
- "code review velocity doesn't matter what is much more important is the door lead time" [00:10:31]

## 4vjSz108YdA — Developer Productivity at a Developer Productivity Startup — Robert-Jan Huijsman — GOTO, 2025
Maturity: typical company/practitioner (small distributed startup).
- [00:05:29] Async work: a code review can take a day and no one needs overlap time; fine when throughput-focused. Tag: own practice.
- [00:08:24] Agents tried so far need input every few minutes or produce two hours of work needing "a lot of work". Tag: own experience.
- [00:29:54] Easy-to-make AI mistakes are hard to catch in review ("you most likely won't catch it"); choose tools that prevent them. Tag: opinion.
Quote:
- "it's also a very easy a difficult mistake to review" [00:29:54] (caption as heard; meaning "difficult to review")
Bearing on the claim: review waiting is accepted and tolerated here, which cuts against "review wait is the bottleneck" at small async teams.

## UfzrF6Vwcy8 — Stop Doing Code Reviews — ThePrimeagen (reacting to a blog article, pre-AI) — YouTube, undated
Maturity: typical company/practitioner opinion (streamer, ex-Netflix); article author unnamed in captions.
Caption mis-hearing: "t are I at Netflix we can just uh merge without approval" at 00:05:30 is garbled; the claim about merging after a deadline without approval is his or a chat member's (unclear).
- [00:01:35] Pitfalls listed by the article: ping-pong review, ghost reviewer, waiting for approval, reviewers approving without reading because it was too long (Prime: "this happens constantly"), month-old PRs. Tag: cited article, no data.
- [00:14:09] Article conclusion: "code review creates more problems than it solves". Prime disagrees. Tag: opinion.
Quote:
- "I disagree with that I just simply disagree with this statement altogether" [00:14:09] (caption: "I disagree with that I just simply disagree with this statement altogether in my experience code review creates more problems than it solves" blends his reply and the article text.)

## 08NlhU4gzdY — STOP Nit Picking In Code Reviews — ThePrimeagen (reacting to a blog article, pre-AI) — YouTube, undated
Maturity: typical company/practitioner opinion.
- [00:04:00] A reviewer's dozen nits per major comment buried the real issues. Tag: article anecdote.
- [00:05:34] One-month no-nit experiment: cleaner code, better signal-to-noise, kept permanently. Tag: article anecdote, no numbers.
Quote:
- "the knits often overwhelmed the other comments for every major concerned I'd raised there could be a dozen nits" [00:04:00]

## rgiuaJbyUyU — AI Coding Sucks | Prime Reacts — ThePrimeagen reacting to a Coding Garden video — YouTube, 2025
Maturity: typical company/practitioner opinion.
- [00:10:25] Prime says Google's DORA report headline (2024 to 2025) is that software got "more unreliable and slower to ship since the introduction of AI"; he says he has only read headlines. Tag: second-hand, unverified; check the DORA reports directly.
- [00:15:23] Developers become QA and project managers of the AI. Tag: opinion.
- [00:29:18] Reviewing without writing erodes the skill needed to review. Tag: opinion.
Quotes:
- "I guess we're all QA and pro project managers now." [00:15:23]
- "if you give up the the task of writing code, you are more likely to not see bugs when you're reviewing code" [00:29:18]
Bearing on the claim: supports "review quality drops as writing drops" (opinion); DORA claim not checked.

## sQJlG_72rsQ — Measuring Software Developer Productivity??? | Prime Reacts — ThePrimeagen reacting to the McKinsey 2023 article — YouTube
Maturity: typical company/practitioner opinion. Low relevance.
- [00:04:43] Reads McKinsey's claimed outcomes: "20 to 30 percent reduction in customer reported product defects". Tag: cited vendor marketing (McKinsey), no data.

## mh5XZ-L5SFQ — Can Cursor's HARDCORE Review Skill Stop The Slop? — Matt Pocock — YouTube, 2026
Maturity: typical company/practitioner (educator and open-source author, one repo).
- [00:00:00] "Automated code review is one of the most impactful ways that you can improve the code quality coming out of your agent." Tag: opinion.
- [00:08:33] Ran Cursor's "thermonuclear code quality review" over his last five PRs to main: structural findings; he scores them "three out of four" good, with false positives ("two out of three" earlier). Tag: own trial, n=1.
Quote:
- "Automated code review is one of the most impactful ways that you can improve the code quality coming out of your agent." [00:00:00]

## E5-QK3CDVQM — I Open-Sourced My Own AFK Software Factory — Matt Pocock — YouTube, 2026
Maturity: typical company/practitioner (educator; product is his open-source Sandcastle).
Outcome of removing human review: no outcome reported; his template merges via an agent but a reviewer agent runs first.
- [00:07:38] "the implementer can make mistakes, but the reviewer generally picks it up". Tag: own experience, no data.
- [00:09:06] A merger agent resolves conflicts between parallel branches. Tag: product.
Quote:
- "This pattern has been incredibly powerful because the implementer can make mistakes, but the reviewer generally picks it up." [00:07:38]

## BsJGo1wFTvQ — New Skills! v1.3 brings /pr, /implement-spec, and /retro — Matt Pocock — YouTube, 2026
Maturity: typical company/practitioner (educator).
- [00:05:10] "PRs are still the main bottleneck for work getting to Main"; his /pr skill writes a PR body with a summary, evidence, "merge danger", and blast radius to make human review cheaper. Tag: own opinion/product.
- [00:06:46] Small blast radius on a two-way door needs little review. Tag: opinion.
- [00:12:34] Retro skill kept human-in-the-loop; automating it makes the agent chase false positives. Tag: own experience.
Quotes:
- "PRs are still the main bottleneck for work getting to Maine." [00:05:10] (caption "Maine" = main)
- "And my goal with this PR skill, kind of inspired by Show Me, is to make human review as easy as possible." [00:05:10]
Bearing on the claim: supports it, from a single practitioner's repo, with no numbers.

## 3MP8D-mdheA — How To De-Slop A Codebase Ruined By AI (with one skill) — Matt Pocock — YouTube, 2026
Maturity: typical company/practitioner (educator).
- [00:00:00] AI "has simply accelerated software entropy"; codebases fall apart faster. Tag: opinion.
Quote:
- "codebases are falling apart faster than they ever have before" [00:00:00]

## aUTUbCx2BUM — Livestream recording: Figuring Out Eng Leadership in 2027 — Aviv Ben-Yosef — YouTube, 16 December 2026 (42:05)
Maturity: typical company/practitioner. He is a paid adviser to CTOs and VPs of engineering. His sources are his clients and a closed round table of CTOs and heads of engineering held about a week before the stream, "tiny teams, huge enterprises and everything in between" [00:03:47]. No participant count is given, and all numbers are his recollection of that table.
Caption mis-hearings: "tech" for "tech debt" throughout; "programmatic engineer" = The Pragmatic Engineer [00:05:04]; "cloud messages" = Claude messages [00:06:04]; "ubistics" = heuristics [00:21:57]; "the RO AI" = the ROI of AI [00:32:46]; "per parent engineer" = per engineer [00:31:16]; "speed without stop" = speed without slop [00:31:16].
Outcome of removing human review: one CTO's case. He switched to automatic review because review felt like the bottleneck, and release dates did not get faster, "like maybe a bit", because the team kept waiting on product [00:14:42]–[00:15:31].
- [00:07:00] Old tech debt: migrations that took months or years now take weeks. Tag: opinion with named public examples. Bears on C47, E41.
- [00:08:37] New debt comes from "Architecture drift, context poisoning, and tools nobody owns", items round-table members told him. Tag: round table. Bears on E20, R16 and C48.
- [00:14:42] The bottleneck is felt both before review (product feeding work) and after it (product rolling work out). Some told him there is no single bottleneck because both ends wait. Tag: round table. Bears on C27, E37, E38.
- [00:14:42]–[00:15:31] The CTO who automated review saw release dates barely move, because the team was "starved by product" and waited for product to review, plan rollouts, and watch user reaction. Tag: one case, no numbers. Bears on E38 and on E38>U12.
- [00:15:31] "PMs now are overwhelmed all over the industry". Tag: adviser's observation. Bears on C45, E37.
- [00:21:57] The round table split about half and half: half still have humans review everything; about half already review many changes automatically, with rules that let simpler changes through. Tag: round table. Bears on R3, C13 and the approval conflict.
- [00:26:36]–[00:27:24] Product managers are too overloaded to prioritise, so teams feed engineers whatever is in the backlog. Tag: adviser's observation. Bears on R22, E44, E40.
- [00:28:41] Proposal: give each large feature a hypothesis, a success metric and a deadline, and have an alert report the result. Tag: solution. Filed in research/frt-candidates.md.
- [00:31:16] AI spend at the round table ranged from $100 to $15,000 per engineer per month. It "was not correlated with how much impact there they saw from AI". He saw the most impact at "a few hundred" [00:31:58]. Tag: round table, his recollection. Bears on U12.
- [00:32:46] A Wall Street Journal article "from a few days ago": companies see AI spend rising, and "a third to half, I don't remember the exact number" say they don't see the ROI. Tag: secondhand, number unconfirmed. Bears on U12.
- [00:33:24]–[00:34:13] "Soloification": each engineer works with their own agents, sees talking to colleagues as waste, and a team becomes "a collection of silos". He predicts gaps when someone leaves, work redone, and burnout from isolation, already seen in companies "which on paper are doing great". Tag: adviser's observation. Bears on C49, C51, E43, E17, U10.
- [00:39:16] "measure teams on shared outcomes"; "Don't treat people as individuals with their team of agents". Tag: advice. Matches the no-per-person-metrics rule.
- [00:22:47]–[00:25:07] Against C3 and C48: fear that AI code is slop is outdated; with tests written first, complexity limits and guidelines, agents write good code, and "slop is a leadership failure". Tag: opinion, no data.
Quotes:
- "what he saw that the release dates didn't get any faster during it like maybe a bit and why because they kept getting starved by product" [00:14:42]–[00:15:31] (crosses a paragraph break)
- "PMs now are overwhelmed all over the industry." [00:15:31]
- "No one has time to review. No one has time to prioritize. Just, you know, we need to feed the engineers." [00:26:36]–[00:27:24] (crosses a paragraph break)
- "it was not correlated with how much impact there they saw from AI." [00:31:16]
- "If they are communicating many see it as waste and that means there are poor engineers are now each in a silo." [00:33:24]–[00:34:13] (crosses a paragraph break)
Bearing on the claim: supports the product constraint (C27, E37, E38), the missing queue of chosen work (R22), U12 and the knowledge silos (C49, E43). He recommends human-review rules be relaxed for simple changes, which sits on one side of the approval conflict.
