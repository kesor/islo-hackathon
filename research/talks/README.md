# Conference talks on code review and software factories

Collected 4 December 2026 from two YouTube channels: AI Engineer (@aiDotEngineer,
1,546 videos listed) and Tessl (@tessl-ai, 461 videos, which runs AI Native DevCon).
Candidates were picked by title keyword, triaged on their descriptions, and only the
captions were downloaded. No video was downloaded.

- Channel listings: `talks/aie-channel-list.tsv` and `talks/tessl-channel-list.tsv`
  (`id`, duration in seconds, title).
- Transcripts: `text/talks/aie/` and `text/talks/tessl/`, one `ID.clean.txt` per talk,
  in paragraphs of about 30 seconds each, every paragraph starting with `[hh:mm:ss]`.
  They were made from YouTube's automatic captions (`en-orig`) with
  `tools/vtt2clean.py`. The `.vtt` originals stay in `/mnt/data/Videos/AIEngineer/` and
  `/mnt/data/Videos/Tessl/`.
- Notes per talk: `talks/notes/notes-0N.md` (AI Engineer) and
  `talks/notes/notes-tessl-0N.md` (Tessl). Each note is a list of claims with
  timestamps and exact numbers, tagged as company data, opinion or product pitch. Each
  talk also has a `Maturity:` line, and an outcome line for any talk that reduced or
  removed human review. Five agents running Sonnet wrote the notes. Check a quote
  against the transcript before it goes into the tree.

## Read these with three limits in mind

1. **Most speakers are vendors or frontier teams.** Of the talks with notes, most are
   "vendor selling the practice". A speaker who says "we stopped human review" is
   describing one team at a maturity level few companies have reached. Their claim is
   not a rate, and it does not show that the practice worked.
2. **Outcomes are rarely reported.** Almost no talk that removed or reduced human
   review reports incidents, reverts or a rollback of the practice. Where an outcome
   exists, it is listed below.
3. **Captions mis-hear names and numbers.** For example, "Tesla" for Tessl, "Reptile"
   for Greptile and "Warflex" for Vorflux. Numbers such as Intercom's 17.6% are
   ambiguous. The notes flag these. Re-read the transcript before using a figure.

## Findings by tree entity

IDs refer to `../index.html`. Each source is a video ID with a timestamp. The tag
records where the claim comes from: own data is the speaker's company, cited is
someone else's data, vendor means the speaker sells the practice, and opinion is
neither.

**U1 and U13 (waits for review).**
- eBay (TJPInBjhE4Q 00:01:11, cited from Faros 2026): "Median PR review time is up by
  441.5%"; "31% more PR are now merged with no review at all". In the Faros report,
  441.5% is time in review, the wait before pickup is +156.6%, and 31.3% is a relative
  rise in unreviewed merges, not a share (`../notes-primary-sources-2026.md`, item 1).
- Aviator (YgEv7IQzGdM 00:01:28, vendor, no source): "four x the time... waiting for
  the reviews".
- Uber uReview (EL123UNokkI 00:00:50, own data): first review "within 3 hours" in 2024
  "has grown to 9 hours" in 2026.
- Jellyfish (WqZq8L-v9pA 00:07:38, analytics vendor, about 1,000 companies): cycle time
  down 24%. Evidence against the tree.

**E3, E14, E1 → E14 → U13 (queues and conflicts).**
- Uber (hX140a5klW0 00:05:19, own data): merge requests rose from about 90 to 130 per
  hour between January and March 2026, and p95 land time went from 30 minutes to 3–4
  hours. Relaxing the conflict checks reached about 300 an hour, but main can break and
  recovery is manual.
- Tessl (APYUJoQkVUo 00:10:06): "PRs get stale and then they have merge conflicts".
- Duolingo (D_4Rn6uLdQM 00:07:21): "tens to hundreds of open PRs that nobody could
  manage by hand". They auto-close PRs that have conflicts or have been open about 3
  weeks.
- Tessl merge queue (59TBijDBbQg): adds about 35 minutes; p90 is 52.4 minutes, against
  15.5 minutes for CI alone.

**E21 (agent reviewers comment every round).**
- Wayve (qLVbCFGcABU 00:07:57): the AI reviewer gives feedback "every single time", and
  developers "learn to not read that feedback".
- Greptile (4UtrRVtUN_g 00:05:04, vendor): coding agents fix every nitpick, which gives
  "painfully defensive code". Re-running the review on the same PR keeps finding new
  bugs.
- Tessl (v-0JZTX7Kzg): one PR went through 66 review rounds, 53 of them after a human
  said stop, costing about $800. Another talk (59TBijDBbQg) describes a $600 PR from a
  loop between a review agent and a PR-update agent; it may be the same event.
- Graphite (TswQeKftnaw 00:08:43, vendor own data): about 50% of human review comments
  lead to a change, against 52% for its AI reviewer. Nitpicks are "technically correct"
  (00:05:15); "pedantic, frustrating, annoying" (00:03:00) is about AI review comments
  in general.
- Sneha Tuli (-aVBe6SlPTw 00:03:20; the talk does not name her company): "10 to 20%
  improvement in PR completion time and also our usefulness rating is between 50 to
  60%". A small filter model cut the noise.

**C13 and U6 (agent review in place of a human read; rubber stamps).**
- WorkOS (geMAe-PLJF4): if Graphite's bot scores a PR 5 out of 5, "it doesn't matter as
  much to look at the code".
- Slack (jCVvVVXcxbQ 00:25:39–00:30:00): a 5,000-line PR written by Claude; big PRs get
  no comments "because you just kind of run out of steam".
- eBay (TJPInBjhE4Q 00:03:54, opinion): PRs sit unreviewed for 3–4 days, then get
  approved at 11 pm before a Friday deadline.
- Capital One (rT2Del5pwg4, opinion): predicts rubber-stamp approvals.
- No speaker says reviewers post agent output under their own name. C13 rests on
  review 1 alone.

**C11, U8 and C14 (who reviews).**
- Capital One (rT2Del5pwg4 00:11:16, opinion from teams he observed): when the request
  is "can one of the 10 of you review my PR", one person does the reviews. Counts look
  like 50 for one reviewer against 2–7 for each of the others. This is evidence for
  diffusion of responsibility on C11 → U1, and against pooling.
- Cursor (rnDm57Py54A 00:27:34, own practice): code owners blocked merges about 20% of
  the time, partly because of time zones. They built an agent code owner for low-risk
  PRs. No outcome reported.
- Duolingo (D_4Rn6uLdQM): assigns reviewers by git blame.

**U2 (size).**
- Jellyfish (WqZq8L-v9pA 00:08:30): PRs are 18% larger.
- Arize (_mi3alkqy4s 00:03:53, cited): the Cisco study's 400-line limit, so a
  10,000-line agent PR is 3–4 working days of review.

**U11 and E11 (incidents).**
- Honeycomb (2NhZWzBMm2E 00:23:10, own data): "we were shipping twice as many pull
  requests and we were seeing... 1.5 times as many incidents". Honeycomb's own blog
  gives higher figures: 1.7x baseline incidents in Q1 2026 and 2.9x in Q2, on about 2.5x
  PR throughput (`../notes-primary-sources-2026.md`, item 5). Merged PRs went from 30
  to 70 a day in three months, and a bot reviews 100% of PRs.
- Jellyfish (WqZq8L-v9pA 00:09:59): no significant link between AI adoption and bug
  tickets or reverts. Evidence against the tree, measured on typical companies.
- Robinhood (MQiojLnK-E0 00:23:20, own data): PR-related incidents down about 30%
  after agent review on data pipelines. See below.

**U12 (no gain visible).**
- Arize (_mi3alkqy4s 00:01:37, cited): "741% more code but only 30% more software
  shipped". The source is Demirer, Musolff and Yang, NBER w35275. Their 741% is lines
  of code from interactive agents, next to +20% releases; the 30% is releases from
  autonomous agents, next to +180% commits. Review is not measured
  (`../notes-primary-sources-2026.md`, item 2).
- Stanford (tbDDYKRFjhk): research on 600+ companies; see notes-02 for rework.

**E18 and E15 (author attention, evidence of checking).**
- METR (k1t2xyWMUdY 00:45:45): median time after review on its study PRs was zero
  minutes. The slowdown it found was on the author's side, in checking and cleanup.
- Duolingo (D_4Rn6uLdQM 00:09:27) and Tessl (v-0JZTX7Kzg): agents edited production
  code or removed checks to turn tests green.
- Arize citing METR (_mi3alkqy4s 00:06:11): only about half of PRs that pass
  SWE-bench would be merged.

## Teams that reduced or removed human review, and what they report

| Team | What they did | Outcome reported |
|---|---|---|
| Robinhood (MQiojLnK-E0) | about 60% of data-pipeline PRs merge with no human review | manual review down about 75%, PR-related incidents down about 30%, about a 2% miss rate, one miss described. Humans keep sensitive grants and migrations that change intent. Narrow scope: rule-bound data pipelines. |
| Intercom (4_VQBbs2iQA) | automatic approval of 17.6% of PRs (figure ambiguous), with an approver tested on past PRs | none reported |
| Tessl (APYUJoQkVUo, 59TBijDBbQg, v-0JZTX7Kzg) | about 95% of its own factory tooling merges with no human review; customer-facing PRs keep a human | failures reported: a queue race took about 60 fix PRs, an agent removed a check to turn 35 tests green, a cost cut was approved by the bot, the CEO shipped a production migration unnoticed (u37qkpp5eB8). No incident or revert counts. |
| OpenAI, Ryan Lopopolo (MFQIKbr1IEo) | review moved to after merge, with a weekly cleanup day | 3.5 to 70 PRs per engineer per week, self-reported; no incident data |
| Cognition (U92J5mCDLMc) | PRs "without a single human involved" | quality "just as high", with no measure |
| Boundary (AMiyLItEtLA) | "We do no code reviews" | none |
| Honeycomb (2NhZWzBMm2E) | testing auto-landing about 20% of PRs | no result yet; the speaker argues no production system should be a dark factory |
| SpaceX Grokbot, Lauren Tan (O_zcc6Xl12g) | every correction of an agent becomes a lint rule or test; review moved to verification artifacts; agents merge most product PRs and auto-merge fix PRs from release fuzzing | 11,000 PRs a month from about 227 contributors, revert share steady at about 0.5%, app performance improved; self-reported, the speaker's company sells the tool, no baseline before agents |
| Dex Horthy, quoted in _mi3alkqy4s 00:19:02 | stopped reading the code | "We tried not reading the code for like six months. It did not end well." |
| GitHub, Don Syme (quVzmAb9oqs) | kept human approval: "no pull request gets merged without the human actually approving that" | n/a |
| Duolingo (D_4Rn6uLdQM) | kept human approval on 700+ agent-written test PRs | merge rate in the pilot about 50% |

## Fetched after the agents finished

These four were refused with HTTP 429 during the run and were fetched later. They have
transcripts but no agent notes:

- EL123UNokkI (Uber uReview). Checked at 00:00:50: first review "within 3 hours" in
  2024 "has grown to 9 hours" in 2026. This is now on U1.
- -NFMsM2y0Vk (Dex Horthy, "12 Rules for a Software Factory That Doesn't Ship Slop").
  At 00:08:26 he says patterns marked as not great are more present in newer models,
  and "the slop is amplifying over time". This is now on C20.
- WkBPX-oDMnA (Geoffrey Litt, "Understanding is the new bottleneck").
- YIVkERhy8xo.

gbeuC0ud1p4, dYh7TQkuYFE, dSg0pu8d6qg and exiwa9QbQXI were fetched on the first retry.
They also have transcripts and no notes.

## Other channels, fetched 4 December 2026

Notes are in `notes/notes-devinterrupted.md` (17 talks), `notes/notes-leaddev.md` (27)
and `notes/notes-other-channels.md` (26: GOTO, Latent Space, Pragmatic Engineer, Matt
Pocock, ThePrimeagen). These are the findings that changed the tree, each checked
against its transcript:

- **Waiting, not reading.** Kraken (A6MTGtC90rE 00:24:06): size explains "maybe 5 to
  10%" of review slowdown; time zones, silos and reviewer availability "70 to 80%".
  LinearB 2026 (9aRcukdqGOc): AI PRs wait more than five times longer for pickup, then
  are "reviewed in about 194 minutes" against 252 for manual PRs. That figure is
  elapsed time, not reading time.
- **Older than AI.** LinearB 2022 (MXW4i_0UWes): 5.5 of an 8-day cycle time is spent
  waiting for pickup and review; half of PRs are idle for half their life. Farley, GOTO
  2022 (UQrlEXU6RM8): pickup takes "minutes hours days ... weeks". A GOTO 2019 talk
  (ly86Wq_E18o) describes 1,000–5,000-line PRs getting "quick skims".
- **Removing review failed twice.** Cognition (0fgJPhYcbVk 00:45:25): automerge with
  no review lasted "about two weeks". Dex Horthy (_mi3alkqy4s 00:19:02).
- **Other bottlenecks.** Newsela's CTO (9EoR151niMY) puts the bottleneck in discovery,
  planning and design. Böckeler, Thoughtworks (66MSLYmcILg 00:03:49) estimates "a
  ballpark impact of 13% on cycle time" from coding assistants.

## Added 5 December 2026: Ankit Jain (Aviator), article and follow-up talk

- **Article:** "How to Kill the Code Review", Latent Space guest post, 2 March 2026
  (`text/sources/latent-space-reviews-dead.txt`, https://www.latent.space/p/reviews-dead).
  It argues for moving the human checkpoint upstream to specs and acceptance criteria,
  then stacking five layers: competing agents, deterministic guardrails, human-written
  acceptance criteria, permission scoping, and adversarial verification. It is opinion
  from a vendor, and the Latent Space editor notes he does not agree yet. Its numbers
  are Faros 2025 (98% more PRs, 91% more review time), already in the tree. It says
  reviewers skim "because they have their own work to do" (on E22).
- **Talk:** "Fighting Slop", AI Engineer, 4 December 2026 (Hs6nyeN5-bw,
  `text/talks/aie/Hs6nyeN5-bw.clean.txt`). It is his account of the ten months
  since the article. He opens with "we also sell a tool … So please be suspicious of
  me." Own data from a 9-engineer team:
  - Merges went from about 100 to 400 PRs a week (00:00:46).
  - The spec-only attempt was abandoned because specs went stale and "there are drifts
    that nobody flags", so they went back to reviews (00:02:08). That is a third failed
    attempt to drop code review, after Cognition and Horthy.
  - In one PR of his, 8 of 14 review threads were about bugs and one was a real bug
    (00:05:48).
  - Mining a year of review comments gave 200 candidates and 64 rules, of which 19
    became deterministic checks (00:11:53, 00:13:11).
  - Median time to merge went from 2.1 days to 3.4 hours; reverts and review threads
    fell (00:19:32). He gives no revert counts.
  - The rest is the solution side: agents arguing before a PR exists, capturing intent
    and decisions, and humans owning the rules instead of the code. It belongs in the
    future reality tree.

## Every talk with notes

| Channel | Video | Title | Speaker | Maturity (from the notes) | Transcript | Notes |
|---|---|---|---|---|---|---|
| AI Engineer | [4_VQBbs2iQA](https://www.youtube.com/watch?v=4_VQBbs2iQA) | How Building with AI Can Double the Throughput of Your Engineering Team | Brian Scanlan, Intercom | AI-native/frontier-leaning company | `text/talks/aie/4_VQBbs2iQA.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [17-YSUHo6Lk](https://www.youtube.com/watch?v=17-YSUHo6Lk) | Building Blocks for Uber's Software Factory | Uday Kiran Medisetty & Adam Huda, Uber | AI-native large company | `text/talks/aie/17-YSUHo6Lk.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [03l29gJXpCE](https://www.youtube.com/watch?v=03l29gJXpCE) | Guide, Verify, Solve | Anirban Chatterjee, Sonar | vendor selling the practice | `text/talks/aie/03l29gJXpCE.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [4UtrRVtUN_g](https://www.youtube.com/watch?v=4UtrRVtUN_g) | How to Build an AI Code Review Agent | Daksh Gupta, Greptile | vendor selling the practice | `text/talks/aie/4UtrRVtUN_g.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [5ID22ACI7IM](https://www.youtube.com/watch?v=5ID22ACI7IM) | Mergeable by default: Building the context engine to save time and tokens | Peter Werry, Unblocked | vendor selling the practice | `text/talks/aie/5ID22ACI7IM.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [6qkzlT962es](https://www.youtube.com/watch?v=6qkzlT962es) | Generation Is Cheap, Review Is Expensive: How to Stop Shipping AI Slop | Gabriel Martinez, G2i | typical engineering manager at a services firm | `text/talks/aie/6qkzlT962es.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [9arM9b7JgOo](https://www.youtube.com/watch?v=9arM9b7JgOo) | Develop at Idea Velocity | Jeffrey Lee-Chan, Snapchat | individual power user running parallel agent fleets | `text/talks/aie/9arM9b7JgOo.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [9HbzAWnKbo4](https://www.youtube.com/watch?v=9HbzAWnKbo4) | From Signal to PR: Anatomy of a Self-Improving Agent | Jason Lopatecki, Arize | vendor selling the practice | `text/talks/aie/9HbzAWnKbo4.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [AMiyLItEtLA](https://www.youtube.com/watch?v=AMiyLItEtLA) | fighting slop with slop | Vaibhav Gupta, Boundary | small AI-native team | `text/talks/aie/AMiyLItEtLA.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [AnsXWH2_EBU](https://www.youtube.com/watch?v=AnsXWH2_EBU) | How Anthropic Merges 30,000 Code Changes a Day | Manish Kapur (Sonar) & Addy Osmani (Anthropic) | Addy Osmani speaks for a frontier lab team | `text/talks/aie/AnsXWH2_EBU.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [CDqzWpwkSls](https://www.youtube.com/watch?v=CDqzWpwkSls) | Build AI Systems for Discernment, Not Approval | Angel Ortmann Lee, Duolingo | typical company, but the data is about human proctors reviewing cheati | `text/talks/aie/CDqzWpwkSls.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [D_4Rn6uLdQM](https://www.youtube.com/watch?v=D_4Rn6uLdQM) | 225,000 Lines of Tests, Written and Merged by Agents | Kush Agrawal, Duolingo | AI-forward typical company | `text/talks/aie/D_4Rn6uLdQM.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [bU5gDVyu_28](https://www.youtube.com/watch?v=bU5gDVyu_28) | Does Code Quality Still Matter? It Depends on This | Max Kanat-Alexander, Capital One | large enterprise engineer, opinion | `text/talks/aie/bU5gDVyu_28.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [H6MrR5NbTZA](https://www.youtube.com/watch?v=H6MrR5NbTZA) | Don't get one-shotted: Use AI to test, review, merge, and deploy code | Tomas Reimers, Graphite | vendor selling the practice | `text/talks/aie/H6MrR5NbTZA.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [geMAe-PLJF4](https://www.youtube.com/watch?v=geMAe-PLJF4) | I Made a Fruit Fly Review My Code | Nick Nisi, WorkOS | engineer at an AI-forward vendor | `text/talks/aie/geMAe-PLJF4.clean.txt` | `talks/notes/notes-00.md` |
| AI Engineer | [hX140a5klW0](https://www.youtube.com/watch?v=hX140a5klW0) | AI Writes Code Faster Than Uber Can Merge It | Preetam Dwivedi & Manjari Akella, Uber | typical large company with heavy AI use | `text/talks/aie/hX140a5klW0.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [_mi3alkqy4s](https://www.youtube.com/watch?v=_mi3alkqy4s) | The Death of the Code Review: What the Data Actually Says | Laurie Voss, Arize AI | vendor | `text/talks/aie/_mi3alkqy4s.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [LlgiOCmFG_w](https://www.youtube.com/watch?v=LlgiOCmFG_w) | Fixing the PR Bottleneck | Matt Pocock, AIHero | independent educator selling a skills repo | `text/talks/aie/LlgiOCmFG_w.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [rT2Del5pwg4](https://www.youtube.com/watch?v=rT2Del5pwg4) | Developer Experience in the Age of AI Coding Agents | Max Kanat-Alexander, Capital One | typical large enterprise | `text/talks/aie/rT2Del5pwg4.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [MQiojLnK-E0](https://www.youtube.com/watch?v=MQiojLnK-E0) | 60% of Our Data PRs Now Merge With No Human Review | Chetas Joshi, Robinhood | typical large company | `text/talks/aie/MQiojLnK-E0.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [s-aixZYJG4c](https://www.youtube.com/watch?v=s-aixZYJG4c) | The Last Human Code Review: Building Trust in AI-Generated Code | Itamar Friedman, Qodo | vendor | `text/talks/aie/s-aixZYJG4c.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [nKjPBAw_N_0](https://www.youtube.com/watch?v=nKjPBAw_N_0) | How to Build a Software Factory That Improves Itself | Zach Lloyd, Warp | vendor | `text/talks/aie/nKjPBAw_N_0.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [qdAkxLoYNI8](https://www.youtube.com/watch?v=qdAkxLoYNI8) | How to Generate Mergeable Code with a Context Engine | Peter Werry, Unblocked | vendor | `text/talks/aie/qdAkxLoYNI8.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [rnDm57Py54A](https://www.youtube.com/watch?v=rnDm57Py54A) | Building your own software factory | Eric Zakariasson, Cursor (workshop, 1 h 23 min) | vendor | `text/talks/aie/rnDm57Py54A.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [k1t2xyWMUdY](https://www.youtube.com/watch?v=k1t2xyWMUdY) | How METR measures Long Tasks and Experienced Open Source Dev Productivity | Joel Becker, METR | research organisation | `text/talks/aie/k1t2xyWMUdY.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [RjfbvDXpFls](https://www.youtube.com/watch?v=RjfbvDXpFls) | Building pi in a World of Slop | Mario Zechner | individual open-source maintainer and tool author | `text/talks/aie/RjfbvDXpFls.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [Kz4QJmNrVXU](https://www.youtube.com/watch?v=Kz4QJmNrVXU) | Velocity Sickness: What Happens When Your Whole Team Gets 10x Faster | Matt Dailey, Ref. | vendor | `text/talks/aie/Kz4QJmNrVXU.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [O_zcc6Xl12g](https://www.youtube.com/watch?v=O_zcc6Xl12g) | All Code Is Slop (Except Mine) | Lauren Tan, SpaceX | frontier, tool vendor | `text/talks/aie/O_zcc6Xl12g.clean.txt` | `talks/notes/notes-late.md` |
| AI Engineer | [Se8jHLliLXE](https://www.youtube.com/watch?v=Se8jHLliLXE) | The State of AI in Software Development: Data from 400+ Orgs | Justin Reock, DX | vendor data, aggregate | `text/talks/aie/Se8jHLliLXE.clean.txt` | `talks/notes/notes-late.md` |
| Nate Herk | [M7DZS0WnrGA](https://www.youtube.com/watch?v=M7DZS0WnrGA) | SpaceX Engineer Explains: The New Rules of Building With AI | Nate Herk (summary of other talks) | secondhand | `text/talks/other/M7DZS0WnrGA.clean.txt` | `talks/notes/notes-late.md` |
| AI Engineer | [JNexz3Tbiu8](https://www.youtube.com/watch?v=JNexz3Tbiu8) | Build the Workshop Before the Software Factory | Armin Ronacher, Earendil | small tool vendor/AI-native team | `text/talks/aie/JNexz3Tbiu8.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [so9l_MwS2yg](https://www.youtube.com/watch?v=so9l_MwS2yg) | Your Attention Is the Bottleneck, Not Your Agents | Zack Proser, WorkOS | individual engineer on WorkOS Applied AI team | `text/talks/aie/so9l_MwS2yg.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [rgjF5o2Qjsc](https://www.youtube.com/watch?v=rgjF5o2Qjsc) | The State of AI Code Quality: Hype vs Reality | Itamar Friedman, Qodo | vendor | `text/talks/aie/rgjF5o2Qjsc.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [lRa9sPaMyy4](https://www.youtube.com/watch?v=lRa9sPaMyy4) | Your Code Has Bugs. Lean4 Has Proofs: Formal Verification for Engineers | Varun Pant, AWS | vendor | `text/talks/aie/lRa9sPaMyy4.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [HvboD89DyQ8](https://www.youtube.com/watch?v=HvboD89DyQ8) | No, That's Not a Software Factory | Ryan Cooke, WorkOS | AI-native product company building an internal agent | `text/talks/aie/HvboD89DyQ8.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [IoiHI7p12Ao](https://www.youtube.com/watch?v=IoiHI7p12Ao) | No More Slop | swyx | conference curator | `text/talks/aie/IoiHI7p12Ao.clean.txt` | `talks/notes/notes-01.md` |
| AI Engineer | [-NFMsM2y0Vk](https://www.youtube.com/watch?v=-NFMsM2y0Vk) | 12 Rules for a Software Factory That Doesn't Ship Slop | Dex Horthy, Factory | vendor | `text/talks/aie/-NFMsM2y0Vk.clean.txt` (no agent notes) | `talks/notes/notes-01.md` |
| AI Engineer | [tbDDYKRFjhk](https://www.youtube.com/watch?v=tbDDYKRFjhk) | Does AI Actually Boost Developer Productivity? (100k Devs Study) | Yegor Denisov-Blanch, Stanford | research group measuring many typical companies | `text/talks/aie/tbDDYKRFjhk.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [TJPInBjhE4Q](https://www.youtube.com/watch?v=TJPInBjhE4Q) | ReviewDebt: a practical framework for scoring every pull request | Sachin Gupta, eBay (caption: "Ebay") | practitioner at a typical large company | `text/talks/aie/TJPInBjhE4Q.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [TlOAhw9t5DA](https://www.youtube.com/watch?v=TlOAhw9t5DA) | Merge Is the Bottleneck | Prasanna Sankar, Vorflux (captions spell it "Warflex"/"Worxflex"; transcript mis-hears the product name) | vendor selling the practice | `text/talks/aie/TlOAhw9t5DA.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [TswQeKftnaw](https://www.youtube.com/watch?v=TswQeKftnaw) | AI powered entomology: Lessons from millions of AI code reviews | Tomas Reimers, Graphite | vendor selling the practice | `text/talks/aie/TswQeKftnaw.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [U92J5mCDLMc](https://www.youtube.com/watch?v=U92J5mCDLMc) | 40x More Merged PRs With 2.7x the Engineers | Walden Yan, Cognition | frontier/AI-native team that is also the vendor | `text/talks/aie/U92J5mCDLMc.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [u97zh6Rx8to](https://www.youtube.com/watch?v=u97zh6Rx8to) | Should This Merge? | Itamar Friedman, Qodo | vendor selling the practice | `text/talks/aie/u97zh6Rx8to.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [uuwDWRbxoYo](https://www.youtube.com/watch?v=uuwDWRbxoYo) | AI Writes More PRs. Who Validates Them? | Ali-Reza Adl-Tabatabai, Sonar (co-founder of Gitar, acquired by Sonar) | vendor selling the practice | `text/talks/aie/uuwDWRbxoYo.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [Ve2bAarPA2I](https://www.youtube.com/watch?v=Ve2bAarPA2I) | Better AI Models Won't Fix Your Engineering Team | Nicholas Arcolano, Jellyfish | analytics vendor reporting a mix of typical companies | `text/talks/aie/Ve2bAarPA2I.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [vGCJ7diEtrw](https://www.youtube.com/watch?v=vGCJ7diEtrw) | What It Actually Takes to Build a Software Factory | Tereza Tížková, Factory | vendor selling the practice | `text/talks/aie/vGCJ7diEtrw.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [VrpEyglYgeU](https://www.youtube.com/watch?v=VrpEyglYgeU) | In the Land of AI Agents, the Verifiers Are King | Tariq Shaukat, Sonar | vendor selling the practice | `text/talks/aie/VrpEyglYgeU.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [W76woOYHlvY](https://www.youtube.com/watch?v=W76woOYHlvY) | Software Engineering Is Becoming Plan and Review | Louis Knight-Webb, Vibe Kanban | AI-native startup/tool vendor | `text/talks/aie/W76woOYHlvY.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [WqZq8L-v9pA](https://www.youtube.com/watch?v=WqZq8L-v9pA) | What Data from 20m Pull Requests Reveal About AI Transformation | Nick Arcolano, Jellyfish | analytics vendor describing about 1,000 typical companies | `text/talks/aie/WqZq8L-v9pA.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [yUmS-F9IX90](https://www.youtube.com/watch?v=yUmS-F9IX90) | Don't Build Slop (4 Levels of AI Agent Maturity) | Ara Khan, Cline | vendor and AI-native team | `text/talks/aie/yUmS-F9IX90.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [zMiSRliEzv4](https://www.youtube.com/watch?v=zMiSRliEzv4) | Self Driving Products: Product Signals to Pull Requests | Joshua Snyder, PostHog | vendor/AI-native product team | `text/talks/aie/zMiSRliEzv4.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [YgEv7IQzGdM](https://www.youtube.com/watch?v=YgEv7IQzGdM) | How to Kill the Code Review | Ankit Jain, Aviator | vendor selling the practice | `text/talks/aie/YgEv7IQzGdM.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [X6l4lpA0_NY](https://www.youtube.com/watch?v=X6l4lpA0_NY) | Harness Engineering: How to Build a Software Factory | Dru Knox (caption "Drew Knox"), Tessl (caption "Tesselo") | vendor selling the practice | `text/talks/aie/X6l4lpA0_NY.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [-X3yXTwGs9A](https://www.youtube.com/watch?v=-X3yXTwGs9A) | AI Writes Code Faster Than Your Team Can Review It | Andrew Norrish, Sourcegraph | vendor selling the practice | `text/talks/aie/-X3yXTwGs9A.clean.txt` | `talks/notes/notes-02.md` |
| AI Engineer | [wP3P89YB9fA](https://www.youtube.com/watch?v=wP3P89YB9fA) | Catch the Bugs Your Code Review Misses | Killian Carlsen-Phelan & Taylor Luttrell-Williams, Sonar | vendor selling the practice | `text/talks/aie/wP3P89YB9fA.clean.txt` | `talks/notes/notes-02.md` |
| Tessl | [2NhZWzBMm2E](https://www.youtube.com/watch?v=2NhZWzBMm2E) | Liz Fong-Jones: 2x the PRs, 1.5x the Incidents | Liz Fong-Jones, Honeycomb (AI Native Dev podcast, host Simon Maple) | frontier/AI-native team | `text/talks/tessl/2NhZWzBMm2E.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [GRixg2mdJJA](https://www.youtube.com/watch?v=GRixg2mdJJA) | 850 PRs a Week: How Tessl Runs a Software Factory | Dru Knox (Head of Product) with Guy Podjarny, Tessl (podcast, host Simon Maple) | vendor selling the practice | `text/talks/tessl/GRixg2mdJJA.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [v-0JZTX7Kzg](https://www.youtube.com/watch?v=v-0JZTX7Kzg) | Simon Maple: Lessons From Running Tessl's Software Factory | Simon Maple, Tessl (AI DevCon NY 2026) | vendor selling the practice | `text/talks/tessl/v-0JZTX7Kzg.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [59TBijDBbQg](https://www.youtube.com/watch?v=59TBijDBbQg) | The $600 PR: Where Software Factory ROI Really Comes From | Rob Willoughby (head of research), Tessl | vendor selling the practice, using its own factory | `text/talks/tessl/59TBijDBbQg.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [RQerOLmFiiE](https://www.youtube.com/watch?v=RQerOLmFiiE) | Dru Knox on the First 5 Problems Every Factory Hits | Dru Knox, Tessl (AI DevCon NY 2026) | vendor selling the practice | `text/talks/tessl/RQerOLmFiiE.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [quVzmAb9oqs](https://www.youtube.com/watch?v=quVzmAb9oqs) | Every Repo Is a Software Factory Now | Don Syme, GitHub (podcast, host Guy Podjarny) | vendor selling the practice | `text/talks/tessl/quVzmAb9oqs.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [u37qkpp5eB8](https://www.youtube.com/watch?v=u37qkpp5eB8) | Inside Kikimora: We Built a Dark Software Factory | Tessl engineers (documentary) | vendor selling the practice | `text/talks/tessl/u37qkpp5eB8.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [f_bAEubfp_Y](https://www.youtube.com/watch?v=f_bAEubfp_Y) | Ray Myers: Why the Dark Software Factory Is a Bad Idea | Ray Myers, The Coding Agency | individual consultant | `text/talks/tessl/f_bAEubfp_Y.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [fwL31sNbq8g](https://www.youtube.com/watch?v=fwL31sNbq8g) | Google, McKinsey & Dave Farley on AI Code Review | Jack Wotherspoon (Google), Dave Kerr (McKinsey), Brian Douglas (Paper Compute), Dave Farley (AI DevCon London clips) | mixed | `text/talks/tessl/fwL31sNbq8g.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [DFDyRt4cU1Q](https://www.youtube.com/watch?v=DFDyRt4cU1Q) | Baz, Docker & Meta on Verifying Agent Code | Shachar Azriel (Baz; caption says "Buzz"), Justin Cormack (ex-Docker), Ian Thomas (Meta), Christopher Baity (caption spelling uncertain) | mixed | `text/talks/tessl/DFDyRt4cU1Q.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [tAYbWVgqaBk](https://www.youtube.com/watch?v=tAYbWVgqaBk) | Tessl Code Review: Catching 74% of Bugs Pre-Merge | Marc Sloan (PM), Colin Hallett (engineer), Tessl | vendor selling the practice | `text/talks/tessl/tAYbWVgqaBk.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [ptwholFiAZg](https://www.youtube.com/watch?v=ptwholFiAZg) | AI Code Review That Understands Your PR's Intent | Macey Baker, Colin Hallett, Tessl | vendor selling the practice | `text/talks/tessl/ptwholFiAZg.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [v4ginEfjk4g](https://www.youtube.com/watch?v=v4ginEfjk4g) | Automating Design Quality in the Dark Factory | Hamza Oza (lead designer), Tessl | vendor selling the practice | `text/talks/tessl/v4ginEfjk4g.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [dWk1-VGfm4w](https://www.youtube.com/watch?v=dWk1-VGfm4w) | Watch AI Code Review Run on a Real Open Source PR | Simon Maple, Tessl | vendor selling the practice | `text/talks/tessl/dWk1-VGfm4w.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [3NH_i8M1Gqg](https://www.youtube.com/watch?v=3NH_i8M1Gqg) | Guy Podjarny: Building a Software Factory You Can Trust | Guy Podjarny, Tessl (opening keynote, AI DevCon NY 2026) | vendor selling the practice | `text/talks/tessl/3NH_i8M1Gqg.clean.txt` | `talks/notes/notes-tessl-00.md` |
| Tessl | [APYUJoQkVUo](https://www.youtube.com/watch?v=APYUJoQkVUo) | Inside the Dark Factory: AI That Ships Code Solo | Rob Willoughby, Tessl (AI engineering lead), interviewed by Simon Maple | vendor selling the practice | `text/talks/tessl/APYUJoQkVUo.clean.txt` | `talks/notes/notes-tessl-01.md` |
| Tessl | [qLVbCFGcABU](https://www.youtube.com/watch?v=qLVbCFGcABU) | Wayve's Dave Kirk: Why Agentic Code Review Needs Evals | Dave Kirk, Wayve (leads agent AI adoption) | typical company / AI-native-leaning team | `text/talks/tessl/qLVbCFGcABU.clean.txt` | `talks/notes/notes-tessl-01.md` |
| Tessl | [KzhjnILSP0Y](https://www.youtube.com/watch?v=KzhjnILSP0Y) | When Our PM Started Writing Code: What Merge Rate Taught Us About AI Adoption | Tammuz Dubnov (caption "Thomas/Timofey"), Autonomy AI, founder and CTO | vendor selling the practice | `text/talks/tessl/KzhjnILSP0Y.clean.txt` | `talks/notes/notes-tessl-01.md` |
| Tessl | [b6dKwe00GpQ](https://www.youtube.com/watch?v=b6dKwe00GpQ) | The DevOps Godfather on AI's "Dark Factory" Problem | speaker named in description as Patri[ck Debois], Tessl (says "where I work at Tesla", caption for Tessl) | vendor/advocate for the practice | `text/talks/tessl/b6dKwe00GpQ.clean.txt` | `talks/notes/notes-tessl-01.md` |
| Tessl | [HgA0spItnZI](https://www.youtube.com/watch?v=HgA0spItnZI) | Humans vs. Slop: Rewriting the Rules of Open-Source | Jack Wotherspoon, Google (Gemini CLI, ADK developer advocate) | frontier/AI-native team | `text/talks/tessl/HgA0spItnZI.clean.txt` | `talks/notes/notes-tessl-01.md` |
| Tessl | [MFQIKbr1IEo](https://www.youtube.com/watch?v=MFQIKbr1IEo) | Ryan Lopopolo: OpenAI's Framework for Shipping Code at 70 PRs/Week | Ryan Lopopolo (caption "Laopo"), OpenAI (Member of Technical Staff), interviewed by Simon Maple | frontier/AI-native team | `text/talks/tessl/MFQIKbr1IEo.clean.txt` | `talks/notes/notes-tessl-01.md` |
| Tessl | [dTye2zVfSco](https://www.youtube.com/watch?v=dTye2zVfSco) | How We Built an AI Code Reviewer for 200 Engineers | Serhii (surname not given), engineering manager at Marks & Spencer; talk is about his previous employer, a legal-tech SaaS | typical company | `text/talks/tessl/dTye2zVfSco.clean.txt` | `talks/notes/notes-tessl-01.md` |
| Tessl | [-aVBe6SlPTw](https://www.youtube.com/watch?v=-aVBe6SlPTw) | AI assisted code reviews: Quality and Security at Scale | Sneha Tuli, Microsoft (principal product manager), DevCon Fall 2025 | frontier/large company reporting internal rollout | `text/talks/tessl/-aVBe6SlPTw.clean.txt` | `talks/notes/notes-tessl-01.md` |
| Tessl | [P4EWb6413y8](https://www.youtube.com/watch?v=P4EWb6413y8) | Code Reviews That Scale with Agents | Merrill Lutsky, Graphite (co-founder and CEO), with Guy Podjarny | vendor selling the practice | `text/talks/tessl/P4EWb6413y8.clean.txt` | `talks/notes/notes-tessl-01.md` |
| Tessl | [4JKzfCdwiSo](https://www.youtube.com/watch?v=4JKzfCdwiSo) | How Engineering Teams Automate Quality at Scale | compilation of clips (Ian Thomas of Meta, Wesley Reisz of Thoughtworks, others); interviewer Simon Maple; speaker names for the clips are partly unlabelled in captions | mixed | `text/talks/tessl/4JKzfCdwiSo.clean.txt` | `talks/notes/notes-tessl-01.md` |
| Tessl | [aWrGSM5vVyc](https://www.youtube.com/watch?v=aWrGSM5vVyc) | Executable Specs: Building a Verification Layer for Agentic Coding | Shachar (caption "Shahar") Azriel, VP Product at "Buzz" (probably Baz, an AI code review vendor; caption mis-hearing flagged) | vendor selling the practice | `text/talks/tessl/aWrGSM5vVyc.clean.txt` | `talks/notes/notes-tessl-01.md` |
| Tessl | [xHxfeWtkXrM](https://www.youtube.com/watch?v=xHxfeWtkXrM) | When Tests Lie: Using Observability to Keep AI Honest | Justin Cormack (employer not stated in talk) | single expert building a personal project with AI | `text/talks/tessl/xHxfeWtkXrM.clean.txt` | `talks/notes/notes-tessl-01.md` |
| Tessl | [jCVvVVXcxbQ](https://www.youtube.com/watch?v=jCVvVVXcxbQ) | How Slack AI Agents Accelerate Dev Productivity | Samuel Messing, Slack (VP Engineering, Search and AI; Salesforce), interviewed by Simon Maple | typical large company | `text/talks/tessl/jCVvVVXcxbQ.clean.txt` | `talks/notes/notes-tessl-01.md` |
