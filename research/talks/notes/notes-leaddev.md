# LeadDev channel notes

Triage: 30 candidates in /tmp/aie/other-leaddev.tsv. Dropped on description (generic, no review or AI-productivity content): rjUMaNQsqO8 (developer productivity metrics webinar), yjQQUfL4rVg (DORA, SPACE, DevEx frameworks webinar), sOsSaK90j5w (monolith design and developer productivity, Shopify). 27 kept and read.

Source: /home/evgeny/src/att-pitch/research/text/talks/leaddev/ID.clean.txt. Timestamps are from the clean transcripts. Captions are auto-generated; mis-hearings are flagged inline.

## w5Ykk_Bf1Ec — How to kill the code review — speaker not named in captions (author of the Latent Space essay "Code Reviews Are Dead", runs a company selling a review replacement; I think this is Ankit Jain of Aviator, not confirmed in the transcript), 2026
Maturity: vendor selling the practice (speaker says so: "I also run a company that sells their replacement. So please be suspicious of me").
- [00:03:34] Cites a 2013 Microsoft study: 44% said they review to find defects, only 14% of comments were defect-related. Tag: cited data (Microsoft 2013, not named further; the Google 9-million-change study is cited as "same finding"). Caption/speaker error possible: "Google did the same study on 9 million changes".
- [00:05:12] "31% of PRs today are merged without reviews", "no human or agentic reviews". Source given as "Pharaohs" (caption mis-hearing; probably a vendor/analytics report, not identified). Tag: cited data, source unclear.
- [00:05:12] DORA report 2026: AI adoption raises delivery throughput and delivery instability at the same time. Tag: cited data (DORA).
- [00:05:44] Quotes Gergely (Orosz): devs putting the same effort into review "feel overloaded by AI sloppy send their way". Tag: cited opinion.
- [00:06:16] A Reddit post where one dev voted to stop reviewing code. Tag: anecdote.
- [00:07:29] Reviewers: "I have definitely approved many PRs in less than 60 seconds." Tag: opinion/self-report.
- [00:10:02] Cites a post from August saying "in the AI era, human review has become the bottleneck." Speaker: "nobody should rip out human review on Monday because of this talk. Because the replacement does not exist."
- [00:08:02] Review loop described as theater: agent writes, agent reviews, agent revises; "Human is the only participant not doing the thing the loop is all about."
- [00:20:06] Review is "the only scheduled moment engineers talk today to each other about the system". Knowledge sharing was the product of review.
- Proposal: run a second reviewer agent before the PR, publish intent and acceptance criteria on the PR, turn the last 1,000 review comments into deterministic rules ("AI slop register").
Quotes:
- "Code review is not about finding bugs. AI can find bugs much faster, much better than humans can. Code review is to build mental models."
- "We automated the reading. We kept the accountability."
- "31% of PRs today are merged without reviews." (cited, source unclear)
- "nobody should rip out human review on Monday because of this talk. Because the replacement does not exist."
Against the bottleneck claim: mixed. He cites the claim and does not endorse it; says review's purpose was never bug finding, and that most PRs already get no review.

## iUdVYR2XuWI — 30 to 70 PRs a day: How we managed to not wreck our systems — Liz Fong-Jones (name from context, not stated in the clean text), Honeycomb, 2026
Maturity: frontier/AI-native team (observability vendor, small, restructured toward greenfield work). Speaker says results differ from a typical org.
- [00:03:01] Own data: 30 PRs/day average on Wednesdays (no-meeting day) rose to 70/day over the past month. Other days vary a lot.
- [00:04:57] About 25-30 PRs/day are still fully by hand; the increase of 44 is mostly bot-written PRs.
- [00:08:30] Own data: the August mandate to use AI did not raise PR count. Velocity took off in February, when Opus 4.6 came out ("Opus 46" in captions); sessions per user rose 3x.
- [00:13:59] Own data: CI was changed from CircleCI to RWX around the same time. "we don't think that was a cause, but we think it prevented us from running into a bottleneck". Target: under 5 minutes to test and deploy a change that AI writes in 5 minutes.
- [00:12:35] Own data: 70 PRs/day, "maybe one to three of them every day would be reverts or reworks". Hourly deploy train, feature flags, fix-forward.
- [00:22:12] Own data: "about 25 to 30% more incidents, 2x the number of PRs", non-linear, and "a load on my team"; "some heroics going on".
- [00:17:09] Review changed purpose: "we're no longer as individual humans trying to find bugs. It turns out the robots are pretty good at finding the bugs." Humans review architecture and style.
- [00:17:09] "informal economy now at Honeycomb of I will review your AI written PR if you review my AI written PR". Reviews are "not just rubber stamps"; purpose is learning the code and accountability.
- [00:17:56] A principal engineer rejected an AI-heavy PR ("too much AI in this PR"); they found the 10% that gave 80% of the benefit.
- [00:02:29] Says Intercom Fin auto-approves and merges 20% of changes (cited, Intercom blog); speaker finds it "a little bit scary" and thinks it undersells review's knowledge-sharing value.
- [00:24:50] "that one-line PR doesn't need a human review", but with 70 PRs/day the job is to help humans pick which PRs need attention.
Quotes:
- "if it's going to take 3 hours to get that into production, 3 days, 3 months to get that feature into production, you have just created an enormous mess for yourself"
- "we're no longer as individual humans trying to find bugs. It turns out the robots are pretty good at finding the bugs."
- "I will review your AI written PR if you review my AI written PR"
- "we're seeing about 25 to 30% more incidents um, 2x the number of PRs."
Against the bottleneck claim: yes, partly. Honeycomb doubled PR throughput with human review still in place; the constraint they name is CI speed, deploy safety, and incident load. No time-to-review numbers given.

## U-SZ_7LE134 — Chainguard - How to take the pressure off code review (LeadDev online panel) — host Sarah Wells; panelists Tom Lewellen (sales engineer, Chainguard), Gwen Berthel (Cloudsmith), Ben (platform engineer, Moonfire Ventures), 2026
Maturity: vendor panel (Chainguard sponsored); one frontier-style tiny team (Ben), one typical-ish company (Gwen), one vendor automation case (Tom).
- [00:03:53] Audience poll: some people review everything, more do "some" review, "No one is doing a fully automated check." Numbers not given. Tag: own data (poll, small).
- [00:05:18] Ben: 2,000-3,000 commits a year five years ago, "closer to six or seven" this year. "the thing that was slowing me down was the CI step, the review step, waiting on someone else to review it." Tiny team, "nobody dies if I make a mistake." Tag: own data/anecdote. He has not reviewed PRs for about 9 months ([00:06:32]); front-loads checks before pushing.
- [00:11:07] Tom: Chainguard processes 10x the CVE remediations vs a year ago; "78% of PRs are merged with no human in the loop and the remaining 22% are the ones that break the automation." Tag: own data (vendor, automated dependency/CVE PRs, not general feature work).
- [00:25:09] A product-decision PR at Chainguard had top engineers and the CEO in comments for "couple of days"; "the other 10,000 a day or whatever PRs" close without that. Tag: own anecdote.
- [00:08:12] Gwen (Cloudsmith): still reviews by hand plus Claude, Cursor, Copilot under shared rules; same AI prompt on the same PR can give "slightly different response"; wants to keep humans on auth/security code. Risk-based start: dependency bumps.
- [00:09:46] Host: "I would wonder how many humans are looking at the dependabot PR and actually doing very much really deep thinking about it. I know personally I'm not." ("independent bot" is a caption mis-hearing of dependabot.)
- [00:13:19] Host: three-line reviews get a lot of comments, "2000 line code review is just yeah yeah it's fine." Tag: opinion/anecdote (pre-AI baseline: big PRs get rubber stamped).
- [00:21:25] Gwen: keeps PRs small ("14,009 PR and nobody's going to be able to review that"), moves review upstream to design.
- [00:18:57] Ben: GitHub Actions slow; faster runners cut builds from "15 20 minutes to 30 seconds"; "far eclipsed my year as far as engineering time". CI time was a bigger constraint than review.
- [00:35:35] Audience member: a data security audit did not accept a change going to prod without "a second pair of eyes" (human sign-off). Panel: regulatory frameworks block removing review.
- [00:36:23] Ben on moving evidence first: a link opened a screenshot showing each check passed; "made the human reviews quick first and then we trusted it enough that we took the human out."
Quotes:
- "I don't think it's reasonable for us to expect a human to review you know 400 PRs a day anymore." (Ben, [00:20:50])
- "78% of PRs are merged with no human in the loop and the remaining 22% are the ones that break the automation." (Tom, [00:11:07])
- "the thing that was slowing me down was the CI step, the review step, waiting on someone else to review it." (Ben, [00:05:18])
Against the bottleneck claim: Ben says CI wait is as big as review wait; regulated industries (audit, power) keep review mandatory so it is a compliance requirement there, not just a throughput issue. Panel is vendor-sponsored.

## 7U1-_NJj-9k — Harness - Code quality is the new bottleneck (LeadDev panel) — host Mode (ex-Cursor); Rohan (PM, Harness), Tom (EM, Harness), Roshni Hatti (EM, MaxMind), Jerome Hardaway (ExecuCode), 2026
Maturity: vendor panel (Harness sponsored). Despite the title, almost nothing about review wait times or PR counts.
- [00:21:54] Roshni (MaxMind, typical company): when AI writes both code and tests, "the tests just test the thing that is wrong"; recommends defining test scenarios and acceptance criteria in the prompt first. Tag: opinion/experience.
- [00:20:22] Rohan: enterprises treat code quality as risk management; "add agents, velocity increases. Like that's the bet. If there is more velocity, that means there's a greater need to manage risk." Tag: opinion.
- [00:42:13] Jerome: against prototype-to-production: "we have to make sure that we are having multiple reviewers... We can't let the human that wrote it with their bias be the person that is the only human that reviews and approves". Tag: opinion; uses anecdote about a Reddit rewrite pushed to main on a Friday.
- [00:35:26] Jerome: "the human are still the biggest like review gate"; adds review gates at every agent step. Tag: opinion.
- [00:07:23] Host (ex-Cursor): "I do not remember the last time I manually wrote a line of code."
- [00:15:46] Host: has fixed many unit tests that "mocked out literally every single component and tested basically nothing" (pre-AI baseline for weak tests).
Quotes:
- "when the AI is writing both the code and the tests, it's easy for the tests to share some misunderstanding." (Roshni, [00:21:54])
- "if there is more velocity, that means there's a greater need to manage risk." (Rohan, [00:20:22])
Against the bottleneck claim: the title claims quality is the bottleneck; the panel offers no measurements. No review-queue data.

## QtpmUGXrls4 — You're already building a software factory — speaker not named in captions (dev-tooling background, former CTO), 2026
Maturity: opinion from a dev-tooling vendor/practitioner; no company data. Hand poll in room: about 10-15% said they are building software factories.
- [00:10:52] "Your PR volume's going to go up. So can your CI system keep up with that?" CI clogging limits the factory. Tag: opinion.
- [00:16:05] "code review that's 90% good... just doesn't work" if you want to turn the lights off; asks for thorough, nitpicky automated review because agents fix nits for free. Tag: opinion.
- [00:17:21] Humans never reviewed well: "how many looks good to me's have stamped on you know a 500 line change um without real thinking." "if you don't design your factory where you're like I don't need to review everything, you're going to always be the bottleneck." Tag: opinion.
- [00:14:39] Junior engineers "producing lots and lots of crappy PRs because you've told them not to do the thinking."
- [00:15:20] Cites Bun's Zig-to-Rust rewrite: verification built first, then agents wrote "1,300 lines of code a second" (speaker's figure, as captioned; not checked).
Quotes:
- "you can't review everything. There's no world in which you can read thousands of lines of code."
- "you're inspecting evidence, not output."
- "autonomy is limited by how much you can verify."
Against the bottleneck claim: no. The speaker assumes review is the bottleneck and proposes inspecting evidence instead of code.

## 30HGYUklINo — Beyond CI/CD: How platform abstractions unlocked developer productivity at scale — Gaurav Nanda, Databricks, 2026 (year not stated in captions)
Maturity: large tech company internal platform talk; low relevance to review.
- [00:13:12] Own data: connecting two services took "up to four weeks"; after the internal connectivity abstraction ("DBNs" in captions, name uncertain) it took "about five minute".
- [00:15:38] Own data: "about 70 to 80% of our migrations were done by running central programs" using AI. The platform team creates the PRs (non-trivial client-side changes) and "we will ask the product teams to still review it", plus central verification and rollout metrics.
- Relevance: AI-generated migration PRs are still reviewed by owning teams. No review wait or throughput numbers.


## 9vwISRj3V9s — Harness - What breaks when AI opens pull requests (GitOps panel) — Shamala (Zalando), Larry Garfield (Snyk), Martin Reynolds (field CTO, Harness), host not named, 2026
Maturity: vendor panel (Harness sponsored) with one large-company practitioner (Zalando).
- [00:09:45] Own data (audience poll, small sample, mostly people "still learning" GitOps): about 2/3 say "AI opens PRs, but a human reviews every one before merge"; about 22% say "AI opens PRs and some get merged with light or no review"; some have no AI PRs in the GitOps repo.
- [00:11:53] Zalando: many PRs now from agents; "four eyes principle" review, lint, end-to-end tests, traffic switch; an LLM gives the PR a first pass and a risk label (high/low). "the influx, yeah, is actually now higher."
- [00:13:22] Zalando engineer distrusts LLM low-risk labels: "sometimes a low risk PR is actually not low risk." Mitigation: staged rollout across four stages, 250+ clusters, revert by PR.
- [00:15:31] Larry: LLM PRs change nothing in the workflow: tests run, "a human is going to review it"; "If the pull request is too large to review effectively... push back... break it up".
- [00:17:28] Martin (Harness): "test generation piece is one of the biggest bottlenecks with the kind of code explosion side that we get from LLMs today." Tag: vendor claim, "certainly from my own experience and actually a lot of our customers".
- [00:29:37] Martin cites a stat: about 45% of code from LLMs has security vulnerabilities, Java about 70%, "more than 100 LLMs" tested. Source not named in the panel (likely Veracode's 2025 report; not confirmed).
- [00:23:22] Zalando: scale-up experience: "suddenly, you have a lot more people who are raising PRs, and then you have merge conflicts... the same question we are asking right now, only that the scale is much higher."
- [00:43:29] Larry: measure time from PR pushed to production; "if that is a month, then you got a problem."
Quotes:
- "AI opens PRs, but a human reviews every one before merge" (about 2/3 of poll respondents, [00:09:45], paraphrase of poll option read aloud).
- "test generation piece is one of the biggest bottlenecks with the kind of code explosion" (Martin, [00:17:28]).
- "If the pull request is too large to review effectively, then it doesn't matter if it's coming from a human or from an LLM, you can push back" (Larry, [00:15:31]).
Against the bottleneck claim: partly. Panelists name test generation, trust in tests and CI as the limits. Larry says review rules do not change with AI.

## 6MTu4DqZXes — LaunchDarkly - Controlling your AI software factory (LeadDev panel) — host Jen Riggins; Johnny Austin (Recursive Funk, fractional CTO), Claire (senior engineering manager, "Away's" in captions, probably Awaze; not confirmed), Kieran (solutions engineer, LaunchDarkly), 2026
Maturity: vendor panel (LaunchDarkly sponsored); Claire is a typical-company engineering manager.
- [00:15:15] Own data (audience poll, read aloud): about 24% "coding with AI", about a third "coding with agents", about 10% planning a factory, almost a third on first steps, about 7% at advanced stages.
- [00:08:32] Host's informal poll at FastFlow Conf: more than half of the room said they enjoy their work more with AI; "very few raised their hand and said that they are delivering faster value. They believed like three in a full audience."
- [00:42:23] Claire: "we talk a lot about moving the bottleneck elsewhere, which you know, is happening quite a bit as well in terms of like reviews and things." Tag: opinion/observation, no numbers.
- [00:27:01] Kieran: agents "writing 10 to 100 x more code than any single engineer could write. That needs to be guardrail... audited." Wants senior and staff engineers to check it; says review is mundane for some and could be removed. Tag: vendor opinion.
- [00:36:04] Johnny: industry split between humans at strategic points and "have the agent review the agent's work and then another agent review... merge it"; for regulated industries "a disaster kind of waiting to happen". Use adversarial agents for low-level review, humans on critical code.
- [00:31:36] Claire: juniors learn through code review; keep them in reviews of agent output.
- [00:41:35] Kieran: some customers find cost per feature with agent loops "probably higher than if they just had an engineer do it".
Quotes:
- "we talk a lot about moving the bottleneck elsewhere, which you know, is happening quite a bit as well in terms of like reviews and things." (Claire, [00:42:23])
- "very few raised their hand and said that they are delivering faster value. They believed like three in a full audience." (host, [00:08:32])
Against the bottleneck claim: weak mention for it; the host's poll (3 hands for faster value) is evidence against a productivity gain at all.

## 0dbMKGS7uWk — What to do when there's too much code to review (LeadDev panel) — moderator Delia Havens (SVP engineering, "LUSK" in captions); James (staff engineer, Tilt, fintech); a CodeRabbit enterprise engineering lead (name garbled in captions: "Hit/Hass/Hasset"); Pete Hodgson (Tribe AI), 2026
Maturity: vendor panel (CodeRabbit sponsored); James is a typical mid-size company; Pete is a consultant working with large enterprises.
- [00:05:54] CodeRabbit lead: "the staff engineers the lead engineers become the bottleneck after some point because the amount of volume that they see they cannot effectively context switch between all of these amongst all these different PRs". Tag: vendor observation from customers, no numbers.
- [00:05:06] James: biggest problem is "keeping up with the code review volume while also maintaining the same focus that we did at lower velocity levels."
- [00:07:06] Pete: junior "agentic meat puppet" hands AI output to a senior reviewer, creating "a slot cannon"; "the staff engineer is suffering at the end of it." Fix: move feedback to design before code. Tag: opinion/consulting observation.
- [00:13:32] Moderator's global team: "not so much that the code is wrong but we're actually building the wrong thing because the conversations we would have had when it took 10 times as long to build the code... are just not happening." Siloed duplicate code. Tag: own anecdote.
- [00:15:44] James: abandoned its in-house AI PR review tool for a commercial one; refined the CODEOWNERS file "to make sure that the most knowledgeable people are doing the reviews"; AI is "one of the reviewers but not all of the review". QA also "couldn't keep up" with velocity, "no different than the staff engineers keeping up with code review." Tag: own experience.
- [00:28:46] James: reviews the AI bot's rules every couple of weeks using thumbs-up and whether developers act on comments; removes unused rules; uses cloud agents to unify code patterns so nit comments stop. Notes juniors get review feedback that reflects decisions made in meetings they were not in.
- [00:31:12] CodeRabbit lead: acceptance rate of its review comments "64 65% across all companies", up from "lower 20s" in early days. Tag: vendor own data, unaudited.
- [00:31:12] Same speaker steers away from time-to-merge: "you could be merging fast because you're just like LGTMing".
- [00:33:26] James: asked peers how to measure AI ROI; answers were lines of code, token burn, time to merge, "they all kind of have the same downsides"; likes a metric from a named article by Steven Tobe (10 months of AI use on .NET runtime; caption "net runtime") that counts agent PRs merged with no extra commits vs human commits vs review-round commits. Tag: cited (source named, not verified).
- [00:34:47] Pete: other teams track code review churn.
- [00:19:22] Pete: most teams only get lint/test feedback after creating a PR; push it into the agent loop. ESLint rules are cheaper than LLM review.
Quotes:
- "the staff engineers the the lead engineers become the bottleneck after some point because the amount of volume that they see they cannot effectively context switch" (CodeRabbit lead, [00:05:54])
- "that's just kind of creating what one of my colleagues calls a slot cannon... and the staff engineer is suffering at the end of it." (Pete, [00:07:06])
- "QA just couldn't keep up. No different than the staff engineers keeping up with code review." (James, [00:16:31])
- "we're actually building the wrong thing because the conversations we would have had when it took 10 times as long to build the code... are just not happening." (moderator, [00:13:32])
For the bottleneck claim: supports it (reviewer concentration on staff engineers) but all three practitioner claims are anecdotal and two speakers sell or consult on review tooling.

## A5GjRAS9rhw — Your AI coding spend is soaring, but can you prove its ROI? (LeadDev panel, Harness sponsored) — host Amanda Sopkin (Datadog); Martin Reynolds (field CTO, Harness); Claire (director of engineering, company name garbled "10 10" in captions); Lawrence (product engineer, incident.io), 2026
Maturity: vendor panel; incident.io is a frontier-style team of about 50 engineers; Claire is a typical company.
- [00:08:39] Lawrence, own data (about 50 engineers, cohorted by tenure): "for about every $1 that we would go put into AI spend for engineering AI tools, we would have otherwise had to spend about $3.5" on hiring an engineer. Some engineers ship "two maybe three times as much". Defect rate "actually going down" and time to ship down. He calls PR throughput "a very blunt measure" ([00:10:51]).
- [00:07:51] Lawrence checked whether average PR size grew with AI (he did not state the result in this panel).
- [00:13:04] Martin (Harness, vendor): CEO says "up to 10 a week major features delivered now where we used to talk about maybe one or two a month". Tag: vendor claim, no source.
- [00:04:13] Claire: "most people have gone through this experiment of doing more AI of yes, we've had more defects even if we've been shipping quicker"; the "Git AI option isn't useful": it just reports everything as AI-generated.
- [00:19:28] Audience poll: about 53% could not prove ROI of AI tools to leadership, 32% proved significant ROI, 21% some small ROI (read aloud; percentages as given, they sum to over 100%, so caption or reading error possible).
- [00:23:11] Martin: "we're shipping more code, but it's all stuck in test", testing is the bottleneck he sees most often.
- [00:32:36] Claire: "now there's all these review bots... we're playing whack-a-mole with where the bottleneck is." Proposes redesigning the whole lifecycle instead of adding AI at each step.
- [00:38:08] Lawrence: a developer can burn "about a grand a day" on a frontier model, "contract rate for an engineer".
Quotes:
- "for about every $1 that we would go put into AI spend... we would have otherwise had to spend about $3.5" (Lawrence, [00:08:39])
- "we're shipping more code, but it's all stuck in test" (Martin, [00:23:11])
- "I feel like we're playing whack-a-mole uh with where the bottleneck is." (Claire, [00:32:36])
Against the bottleneck claim: yes, partly. The named bottleneck is testing; incident.io shows throughput up with defects down and no review-wait complaint; 53% of the audience cannot prove ROI.

## zECLHcSnIoI — The Shift's Big Interview #2: Thoughtworks CTO Rachel Laycock doesn't believe in code review — Rachel Laycock (CTO, Thoughtworks), interviewer Scott Carey (LeadDev editor), 2026
Maturity: consultancy leader; observations from a summit of engineering leaders in Utah plus Thoughtworks clients; vendor-ish (sells engineering services and harness engineering ideas).
- [00:04:22] Summit finding (opinion/anecdote, no numbers): "the code review process just can't handle it... you've got your most senior engineers doing code reviews... the PR is just too big and people just sign it off." She says "there's statistics around this around like the bigger the PR, the less chance somebody's going to really look at it" (no source named).
- [00:08:45] A regulated client has "too much code now" and "so much of their rigor was built into the code review that they're trying to... pull that rigor back in"; proposes risk profiling software so internal tools get less rigor.
- [00:12:33] "I don't believe in code review"; review was designed for open source with unknown contributors; teams adopted it internally. Thoughtworks has argued for trunk-based development, pair programming and automated checks instead.
- [00:14:56] Pre-AI baseline: "if the PR was too big, it wasn't well reviewed and it was kind of hit and miss"; reviews "weren't consistent" because each senior engineer has different views.
- [00:22:12] "a lot of senior engineers are bogged down with the code review."
- [00:27:21] "if you make an individual 10 times more productive but the system around them [isn't]... it's just a new bottleneck and then they get stalled... we've proved that with the code review." Next bottleneck after that: what to build and who decides.
- [00:11:44] Interviewer: open source maintainers "are physically unable to review everything" because the barrier to contribute dropped. Cites a Thoughtworks piece on abandoned open source (not detailed).
- [00:33:22] Interviewer fears "huge tech debt security cost and human burnout crisis kind of all hitting at the same time"; "honeymoon period".
Quotes:
- "I don't believe in code review." ([00:12:33]) and "it's rigger theater honestly at this point." ([00:17:48]; caption mis-hearing of "rigor theater")
- "code review was intended for the open-source community... And then people adopted it internally into organizations." ([00:12:33])
- "the PR is just too big and people just sign it off." ([00:04:22])
- "if you make an individual 10 times more productive but the system around them [not]... it's just a new bottleneck" ([00:27:21])
Against the bottleneck claim: she agrees review is the current bottleneck. She also says the next bottleneck is deciding what to build, and that review was weak before AI.

## uVke00-_OBk — AI won't fix developer productivity (unless you fix context first) — Peter Werry, Unblocked (vendor), StaffPlus New York 2025
Maturity: vendor selling the practice (context engine; says so at [00:21:58]).
- [00:03:33] Own data (vendor): "nine out of 10 teams will say that their documentation is out of date, scattered, or straight up non-existent."
- [00:04:20] Cites Stack Overflow developer survey (year not given): 53% feel slowed down waiting for answers; 63% spent up to two hours a day looking for answers; about 50% spent the same time answering questions.
- [00:05:09] Anecdote heard "last week": "big banks have introduced more technical debt in the last six months than their entire history." Tag: hearsay.
- [00:13:25] Product idea: learn from an organisation's PR history to "get ahead of the human reviewer even before the PR is submitted for review. Helps clean up a lot of the noise."
- [00:03:33] Anecdote: a senior engineer took five days to write 12 lines of code because of finding context.
Relevance to review: indirect. Claims the constraint is finding context, not code generation or review. Product pitch; no review wait or throughput data.

## 5S6LF9wUj_M — Un-becoming the bottleneck — Alex Poulos, Spotify, StaffPlus New York 2025
Maturity: typical large company, personal talk, no data.
- [00:00:57] Staff-plus engineers become "the biggest barrier to growth for those around you" by being the hero in migrations and incidents. Fix: knowledge transfer, tools for others to diagnose production, invest in 2-3 engineers, take leave.
- No mention of code review in the transcript (checked by reading in full). Reviewer-concentration angle only by analogy.
Dropped from the findings list; kept in notes for completeness.

## N9iyfEXsfME — How Collectors learnt to assess AI coding tools (Augmented Engineering in Action, session 2) — Dan Vantran (CTO) and Alex (staff engineer), Collectors; hosts Scott Carey (LeadDev) and Matt (Augment Code), 2025 (LeadDev New York week; year not stated)
Maturity: typical company (collectibles grading, about 220 engineering staff, about 100 software engineers) on a vendor-sponsored (Augment Code) series.
- [00:03:32] Own data: tech org grew from 22 people (11 software engineers) to 220+ engineers; grading volume up to 1.5 million cards a month; earlier backlog of 12-14 million cards.
- [00:54:03] Own data via Weave (analytics vendor, workweave.dev): "6% of our code base written by these AI tools" (speaker's figure, as captioned); used to justify spend to the CFO.
- [00:19:13] Skit/script claim: augmenters "make reviews faster"; "Always treat AI output like junior engineer output. Review, test, monitor."
- [00:42:27] Own anecdote: new engineers become effective "within days" with a context-aware tool, on undocumented code where one engineer understood each area.
- No review wait times, PR size, or review-load numbers. Mostly a tool-evaluation process (static review, case studies, scorecards, 6-month trials).
Relevance: low. Evidence on review: none beyond the skit line.

## KKfM5Eiuguc — How Tilt's review bot transformed its code reviews, with Augment Code (Augmented Engineering in Action, session 1) — James (staff engineer, Tilt; about 100 developers across US, Philippines, Mexico, New Zealand, Australia), hosts Scott Carey (LeadDev) and Matt (Augment Code), 2025
Maturity: typical mid-size company (fintech, .NET monolith) on a vendor-sponsored series (Augment Code); numbers are Tilt's own, computed from the GitHub API.
- [00:20:50] Own data, before/after a review bot, compared over 2-3 months before and after: "about a 30% bump in PR velocity"; "23 1.5% drop in the number of comments on the PR if we excluded the augment bot" (caption garbled; probably 23.5% or 21.5%, flag); "merge time drop about 40%".
- [00:20:50] Mechanism: with reviewers in the US and Australia, "that first PR review was more likely to be approved". Time zones are a main cause of wait; experiments "could take 2 to 8 weeks to bake in".
- [00:23:41] Pre-AI baseline: small convention errors (foreign key naming) are easy to miss in review; "we do require multiple PR reviewers... once you get that first check mark... the secondary reviews, just human nature is so and so reviewed it. I trust them. I'm just going to rubber stamp it."
- [00:24:27] Wants the bot to run "before the first human looks at it" for consistency.
- [00:53:56] Caveat on own numbers: "maybe PRs have become smaller and so we're skewing the metrics... we could debate over that like 30% bump in velocity is completely real or not. Even if we consider it 15% over 100 developers that's pretty significant."
- [00:19:25] Tone: bot feedback "just feels less abrasive"; human feedback every day "can tear that down" team bonding.
- [00:09:39] Reframes "AI slop": "a lot of the times it was actually just higher throughput of unknowns on the developer side" (developers did not know the quality expectations).
- [00:35:46] Rules built from team docs took 2-3 weeks of PR comments ("hundreds of comments"); a "hypercare" channel treated wrong bot comments as bugs; CODEOWNERS file so rule changes need approval from core group.
- [00:53:10] Setup took "several months" of iteration; ran a prior review tool for about a year.
- [00:37:54] Bot confusion: calling the QA notes checker "review this PR" made it approve/reject PRs.
- [00:41:36] Expectations rising: estimating is harder; "context switching honestly is something that's gotten a lot more difficult for me with AI."
- [00:40:02] Does not measure beyond the review metrics: "I know it's helping, but getting an exact number, I don't know how to do that."
Quotes:
- "about a 30% bump in PR velocity... the merge time drop about 40%" ([00:20:50])
- "once you get that first check mark, I think the secondary reviews, just human nature is so and so reviewed it. I trust them. I'm just going to rubber stamp it." ([00:23:41], rubber stamping before AI)
- "a lot of the times it was actually just higher throughput of unknowns on the developer side" ([00:09:39])
- "we could debate over that like 30% bump in velocity is completely real or not" ([00:53:56])
Against the bottleneck claim: no. It supports review wait as a real cost (merge time 40% shorter once a bot gave first-pass feedback), at a company with time-zone-spread reviewers, and adds that the comparison may be skewed by smaller PRs.

## 66MSLYmcILg — From autocomplete to agents: AI coding assistance state of play — Birgitta Böckeler, Thoughtworks, LDX3 London 2025
Maturity: consultancy practitioner (hands-on user, observes client teams); not selling a tool.
- [00:03:49] Own back-of-envelope model: if coding is 40% of cycle time, the assistant helps in 60% of tasks, and is 55% faster when used, cycle time improves about 13%. The 55% is GitHub's 2023 task-completion figure ("not the team is 55% faster"). She saw teams estimate "5 to 10%" in practice ([00:04:38]). Tag: own estimate plus cited GitHub marketing number.
- [00:13:55] With agent mode at 80% faster task completion she says you still have to look at cycle time and the whole team.
- [00:17:47] Cites GitClear study: added lines rising, "churn" (changed or reverted within two weeks) rising, moved lines (refactoring proxy) falling, copy-pasted lines rising. Tag: cited data (GitClear).
- [00:20:37] Own practice: "you have to review, review, review"; reviewing "doesn't feel productive" so people skip it; she reverts to a last comfortable point when control is lost.
- [00:15:28] Failure modes she sees: brute-force fixes (raise memory limit), unneeded backwards compatibility, redundant or over-mocked tests, extra constructor parameters ("more spaghetti code").
- [00:16:16] Impact radius: some mistakes caught in days by teammates, "the most insidious ones" hit long-term maintainability.
Quotes:
- "when we're just reviewing it or doing these little improvements, that doesn't feel productive, right?" ([00:21:24])
- "this AI teammate who is eager to help, very well read but inexperienced, stubborn and overconfident." ([00:15:28])
Against the bottleneck claim: yes. Her estimate puts end-to-end cycle-time gain at about 5-13% because coding is a minority of cycle time, so faster code generation alone cannot move the system much.

## bgGpPWBy3pc — How to master the perfect pull request (LeadDev webinar) — moderator Ailie Maxweeni (engineering manager, name spelled as captioned), Ren Daniels (tech lead, cloud platform team; company "Mattbox" in captions), Hila Fish (solutions architect, AWS), year not stated (about 2024, mentions Amazon Q Developer)
Maturity: typical companies; mostly pre-AI practice. Useful as a baseline.
- [00:08:43] Review wait is set by team norms: "I've worked on teams where the expectation was like everyone is kind of looking at their GitHub notifications live... within a few minutes. I've worked on teams where as long as it was within the week". Ren reviews in the morning; time-zone teams review while the author sleeps. Tag: opinion/anecdote.
- [00:16:48] Audience question: engineers in an R&D department "expect immediate PR reviews and obviously this causes friction". Answer: ask why; "relatively few times when something has to be reviewed immediately"; if the author is blocked once the PR is in review, "that feels like kind of you know a management problem or a planning problem" (no queue of other work).
- [00:19:39] Audience question: team members "only ever reply with looks good. Ship it."
- [00:39:06] Hila: people write "please approve" instead of "please review"; a stamp is what that asks for.
- [00:43:40] Hila: monorepo CI ran 30-37 minutes for all languages ("go test... seven minutes", other languages "half an hour"); "the pull request was long reviewed all good but they're still waiting for the CI to finish". Fix: run only tests for changed file types.
- [00:45:12] Ren on PR size: "when the PR gets big, you run the risk of people's eyes glazing over and they're just like, yep, looks good to me. I'm going to lunch now."
- [00:29:27] Ren: early-career reviews that made him "feel bad about myself"; nitpicking patterns ("who is doing the nitpicking and who is getting nitpicked"). [00:40:42] Lint and CI should absorb cosmetic comments.
- [00:25:38] AI: Hila uses Amazon Q Developer in the IDE and PR-bot tools "so the review should be more simple because it already went through a review by AI"; Ren warns about "people who will just take whatever the AI spits out and kind of just shove it into production".
Quotes:
- "when the PR gets big, you run the risk of people's eyes glazing over and they're just like, yep, looks looks good to me. I'm going to lunch now." (Ren, [00:45:12])
- "the pull request was long reviewed all good but they're still waiting for the CI to finish the running the tests because it ran all the tests." (Hila, [00:44:31])
- "that feels like kind of you know a management problem or a planning problem" (Ren, [00:18:58])
Against the bottleneck claim: pre-AI evidence that review waits were partly caused by CI time and by authors with no other work queued, so review delay existed before agents.

## ipton3qu7zM — Making code reviews more inclusive and productive — Shifalika Kanwar, Bloomberg (Trading and Analytics), LeadDev San Francisco 2022
Maturity: typical large company, pre-AI baseline. No data, practitioner opinion.
- [00:04:57] Frames review as a trade-off between review speed and feedback value; her team picks high value, lower speed for a mature product ("we choose to be in in the value quadrant").
- [00:12:19] Common frustrations: reviewers lack background (fix: PR template), reviews take time because "doing code reviews is not part of their job", feedback drags on for big PRs ("small PRS are beautiful").
- [00:17:13] "does anybody actually estimate time for code review and add it in?" and says most do not; asks authors to request a deadline and pick a replacement if the expert has no time: "find somebody who has time for you".
- [00:20:25] Team SLA: about one week for a decent-sized project; she knows her PRs "will get looked at quickly".
- [00:21:11] Self-reported rubber stamp: she has said "looks good to me" under production pressure and "it creates bigger issues in Productions".
- [00:24:26] For a 10,000-line PR she books meetings; "Beyond one hour if I stare at the code I will not find any issues."
- [00:16:25] Asks for two or more reviewers because a single reviewer who has already seen the design will likely agree.
Quote: "does anybody actually estimate time for code review and add it in" ([00:17:13])
Relevance: pre-AI baseline: review took up to a week on her team's SLA and was not scheduled into project plans.

## xCksbK3FGVY — Increasing code habitability by using AI coding assistants — Paul Sobocinski, Thoughtworks, LeadDev New York 2024
Maturity: consultancy practitioner; demo with GitHub Copilot.
- [00:02:25] Cited data: Stack Overflow developer survey: 74% say they can focus on more satisfying work, 72% favorable toward AI tools, 81% say increased productivity is the biggest benefit; GitHub Next research: 88% say more productive and tasks completed 55% faster in a controlled experiment.
- [00:03:15] Cited data: GitHub Octoverse 2023: 4.5 billion contributions, 988 million new projects, 81% of activity in private repos.
- [00:03:15] "80% of developers are not happy at their job, roughly two-thirds say it's because of tech debt" (source not named in the talk).
- [00:19:49] On review load: "has anyone come across a PR that's too large to review properly... this is essentially happening all the time continually when you're using the coding assistant, it's just an onslaught of code. Consequently we fall into this cognitive trap of review fatigue very quickly." Fix: ask the assistant for baby steps; pass output back for self-interrogation; pair with a human.
- [00:08:02] Test code habitability "is as important as that of implementation code if not more important".
Quote: "it's just an onslaught of code right uh consequently we fall into this cognitive trap of review fatigue very quickly" ([00:19:49]).
Against the bottleneck claim: no data; reports review fatigue from within the author's own session, not at the pull-request stage.

## RHopPN6_NfQ — Using clinical science to tackle code review anxiety — Carol Lee (clinical scientist, Pluralsight), StaffPlus New York 2024
Maturity: researcher at a developer-analytics vendor; own randomized trial.
- [00:03:13] Defines code review anxiety as "a fear of judgment, criticism and negative evaluation while giving or receiving code reviews". Not a junior-only issue: her sample had 1 to 65 years of coding experience ([00:03:13]).
- [00:04:01] Room poll: many hands for feeling anxious about reviews; far fewer for having talked about it with teammates.
- [00:15:15] Consequence: avoidance (of giving and receiving reviews) makes anxiety worse and blocks the benefits of review (quality, security, learning, trust).
- [00:08:49] Own data: path analysis model; low anxiety self-efficacy and inflated cost bias raise anxiety; anxiety and probability bias raise avoidance.
- [00:16:47] Own data: randomized controlled trial with 59 developers who had code review anxiety; a single cognitive-behavioral Zoom workshop lowered anxiety, raised self-efficacy and self-compassion versus control. Effect sizes are not given in the talk.
- [00:12:47] Real participant thoughts: "this code review is how I die" and a staff engineer: "I have too much experience to be freaked at this kind of thing. I feel really ashamed" (caption: "freezed").
Quote: "anxiety isn't merit based" (transcript: "I like to say that anxiety isn't Merit based um it's not something you deserve and it's not something you earn your way out of") ([00:08:01]).
Relevance: the review-anxiety culture item; pre-AI (2024 research). Nothing on AI or throughput.

## EgubKzJkGlQ — Using clinical science to effectively tackle code review anxiety — Carol Lee, LeadDev New York 2024
Same talk as RHopPN6_NfQ with different wording (word-level overlap about 58%, read in part from [00:07:58] to the end). Same numbers: 59 developers, randomized control trial, 1 to 65 years of experience, single-session workshop. Differences: here she says she started at "the dev success lab" (Developer Success Lab; caption in the other version says "plural site", Pluralsight) ([00:00:49]); closing line "it's not a junior developer thing" ([00:19:55]); thanks Kristen Foster-Marks and Cat Hicks ([00:20:44]).

## j9KF85nwN5Y — 50 shades of PR dark matter — Avishag Sahar (team leader), LinearB, LeadDev Berlin 2023
Maturity: analytics vendor with multi-company data (LinearB) and selling the practice ("continuous merge", their product concept). Pre-AI baseline.
- [00:06:37] Vendor data: LinearB's quarterly research shows "your code is getting stuck in the PR"; the PR stage "is the longest part out of all of the process" and "takes 23 out of the whole cycle time" (caption garbled: "it takes 23 out it the time of it it takes 23 out of the whole cycle time"; the unit is not stated in the audio, likely 23% or a slide figure; flag, do not cite without checking the slide). Tag: vendor own data, no sample size given.
- [00:07:26] PR time = pickup time (PR submitted until someone starts the review) plus review time. Pickup is slow "because of communication... people that are not always attending to work".
- [00:08:15] Review time is short "in the happy path" but "in most of the cases which are not the happy path... the review consists a lot of cycles and a lot of refinement". Both phases are mostly idle time.
- [00:09:04] Reviewer overwhelm: PRs arrive unexpectedly mid-day; "context switch is the most expensive thing that we are now suffering from".
- [00:10:43] Proposal ("continuous merge"): classify PRs by risk (typo, docs, image change = low), auto-add context, dynamic code owners, so not every PR gets the same review.
Quote: "your code is getting stuck in the pr actually the PR is the longest part out of all of the process" ([00:06:37])
Relevance: pre-AI evidence that PR wait (pickup plus review rounds) was already the largest single stage in LinearB's cycle-time data. Supports review being a constraint before AI.

## LLJCut3VwwQ — Where we're going wrong with developer productivity — Catherine (Cat) Hicks, Developer Success Lab (Pluralsight Flow), LeadDev London 2023
Maturity: researcher at an analytics vendor; own survey data. Pre-AI.
- [00:02:27] Own data: 465 experienced engineering managers; 88% agreed that making their team's technical work visible is a critical part of their job; only 24% of developers agreed their manager had enough visibility into their technical work ([00:03:14]).
- [00:07:11] Review as unvalued work: a developer said she is "not necessarily a real engineer" because "the thing I mostly do at work is I make other people's code better, that doesn't count". Tag: interview anecdote.
- [00:09:35] Anecdote: a laid-off quiet staff engineer who "answered everybody else's questions" was a linchpin; "about six weeks later everything is broken and five or six different teams can't deliver". Tag: anecdote (her own estimate).
- [00:13:33] Own data: 1,282 developers; "developer thriving" (agency, learning culture, self-efficacy, belonging) predicts productivity; visibility of work correlated with thriving.
- [00:05:36] Developers believe managers "are probably counting my commits".
Quote: "the thing I mostly do at work is I make other people's code better that doesn't count" ([00:07:11], transcript: "you know the thing I mostly do at work is I make other people's code better that doesn't count")
Relevance: indirect. Review work is invisible in how developers think they are measured, which affects who does reviews and how senior reviewers are credited.

## 5ULfg1XY0BI — Level up your code reviews — Denise Yu, senior engineering manager at GitHub (GitHub Sponsors), LeadDev New York 2022
Maturity: large company, pre-AI baseline; opinion, no data.
- [00:03:13] Reasons teams review: code quality, compliance (GDPR), knowledge sharing. Should not spend review time on formatting and test coverage: "let the robots do the nitpicking".
- [00:02:25] GitHub is fully distributed; review is a main touchpoint, so asynchronous review gets "thoughtful" about tone.
- [00:04:00] Four review lenses (readability, performance and scale, UX, convention) so junior engineers can contribute; "the less context you have on the work being done the more effective you are" for readability.
- [00:07:58] Convention knowledge should live in docs "rather than incidentally in the brains of your most prolific code reviewers" (reviewer concentration, pre-AI).
- [00:08:45] Teams use emoji prefixes on review comments to mark blocking versus non-blocking.
- [00:00:49] A junior engineer said they find it hard to contribute in review because they are new (review anxiety angle).
Quote: "let the robots do the nitpicking" ([00:03:13]; transcript: "let the robots do the nitpicking and better yet leverage your code editors and tools like oncommit hooks")
Relevance: low; baseline that formatting and nit comments were already meant to be automated before AI.

## hrglWdu9HiA — Recognizing and removing project bottlenecks (LeadDev webinar, Pluralsight sponsored) — moderator Smriti Patel (Stripe), Syed (New York Times), Sarah Hicks (Mailchimp), TJ McNichols (Pluralsight Flow, EMEA), Victor (Credit Karma), year not stated (remote-work era, about 2021-2022)
Maturity: vendor panel (Pluralsight Flow, an analytics vendor) with typical companies; pre-AI baseline. Names as spelled in captions.
- [00:22:05] TJ: Flow tracks "PR cycle time right long running pull requests things that seem to just drag on for days", more important in remote work because you cannot "turn around and say hey what's going on with this one". No numbers.
- [00:23:36] TJ: knowledge silos: "nobody can review your code you're the only person who knows that area of the code base". Tag: observation from customers.
- [00:31:26] Victor (tech lead): day-to-day slowdowns are small things such as "code reviews aren't getting done fast enough"; "if someone needs a code review... drop what you're doing and go and help them and unblock them" within a reasonable time.
- [00:45:45] TJ: "if they're the ones approving every single pr or responsible for commenting on every single pr what you end up doing is actually putting all of your code through that filter" and that person gets "too much influence" on the code base (reviewer concentration, pre-AI). Mentions a Pluralsight book "20 patterns to ..." (caption garbled).
- [00:20:29] Mixed: tech debt, shared goals, early stakeholder talks, and cross-team dependencies are named as bottlenecks more often than review.
Quote: "if they're the ones approving every single pr or responsible for commenting on every single pr what you end up doing is actually putting all of your code through that filter" ([00:45:45])
Against the bottleneck claim: weak support; review delay is one of several day-to-day blockers named, the panel focuses on planning, alignment and tech debt.

## xT3oFHBDEZY — Code reviews, for the culture — Erica Stanley, engineering manager, SalesLoft (about 350 people), LeadDev Austin 2018
Maturity: typical startup, pre-AI baseline; opinion, no review timing data.
- [00:10:38] Process at SalesLoft: branch, pairing, PR, automated tests, then "another engineer must thumbs-up it", then a designer review ("paintbrush emoji"), then QA ("star emoji"), then merge. Three review gates on every PR.
- [00:13:02] Reasons for review: readability, architecture and design, catching bugs before QA, knowledge transfer.
- [00:14:40] CODEOWNERS used so only the architecture team approves database-schema changes.
- [00:15:28] Shows a chart of hours to fix a bug by stage introduced (the standard cost-of-late-defects chart, no source named) to argue review saves time.
- [00:17:05] Asks for reviews from outside the team to reduce silos; "being the most senior person on a team does not imply that your code does not need review".
- [00:25:08] Avoid "monster PR"; split along functional lines; if not possible, add context or a pairing session.
Quote: "avoid asking a teammate to review a monster PR" (transcript: "you want to avoid asking a teammate to review a monster PR") ([00:25:08])

## XY6eA2_2hOg — The Art of Giving and Receiving Code Reviews Gracefully — Alexandra Hill, LeadDev London 2018
Maturity: practitioner, pre-AI baseline.
- [00:00:14] Informal Twitter survey: almost no one "never" feels defensive during review (no numbers given).
- [00:01:01] Comments sorted by reward and conflict; whitespace, typos and style preferences "don't need to come up in code review at all", use a style guide and a linter ([00:01:47]).
- [00:03:22] Dysfunctions: avoidance or yielding shows as "code reviews are getting approved with absolutely no comments on them perhaps code review feels more like a formality"; competition shows as a reviewer showing off.
- [00:05:45] "being deluged with comments on a code review is not going to be an effective training mechanism".
- [00:04:58] Everyone reviews, juniors can review seniors, "all code should be reviewed".
Quote: "perhaps code review feels more like a formality" ([00:03:22]); rubber stamping described before AI.

