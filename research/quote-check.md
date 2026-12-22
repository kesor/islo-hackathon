# Quotation check

Every quoted span of four words or more in `index.html`, checked against the texts in
`research/` by `research/skill-audit/verify-quotes.py`. A row that fails means a
quotation no local source supports and no attribution declares.

| Verdict | Where | Field | Quotation | Source |
|---|---|---|---|---|
| verbatim | C3 | ev | almost right, but not quite | text/sources/linearb-review-bottleneck.txt |
| column-split | R6 | ev | documented change approval by authorized parties | pci-dss-4.0.1.txt:5280 |
| secondary | R7 | ev | require that all pull requests receive a specific number of approving reviews before someo | the vendor page is not in research/ |
| verbatim | E15 | ev | Diff only tells you what was changed, but never why. | text/talks/aie/Hs6nyeN5-bw.clean.txt |
| verbatim | E2 | ev | load per reviewer doubled | text/sources/arxiv-2607.01904-msft-2x.txt |
| secondary | E8 | ev | no other code review challenge emerged as clearly as understanding the submitted change | the paper is not in research/ |
| secondary | E8 | ev | the most difficult thing when doing a code review is understanding the reason of the chang | the paper is not in research/ |
| verbatim | E17 | ev | Code review is about knowledge sharing … It’s not about finding bugs. | text/talks/aie/Hs6nyeN5-bw.clean.txt |
| verbatim | E17 | ev | there are drifts that nobody flags | text/talks/aie/Hs6nyeN5-bw.clean.txt |
| secondary | C8 | ev | higher communication bandwidth | the paper is not in research/ |
| verbatim | C9 | ev | they should be active, public, effortful, and freely chosen | text/cialdini-influence.txt |
| verbatim | C9 | ev | viewed as internally motivated (voluntary) | text/cialdini-influence.txt |
| verbatim | E19 | ev | we determine what is correct by finding out what other people think is correct... We view  | text/cialdini-influence.txt |
| verbatim | E19 | ev | a given level of service comes to be seen as normal | notes-software-factory-guide.md |
| verbatim | R8 | ev | greynet, content apps, and utility tools | branch-9-software-proliferation.md |
| verbatim | E14 | ev | PRs get stale and then they have merge conflicts | text/talks/tessl/APYUJoQkVUo.clean.txt |
| verbatim | E14 | ev | tens to hundreds of open PRs | text/talks/aie/D_4Rn6uLdQM.clean.txt |
| verbatim | C13 | ev | over 90% of PRs across the company impacting more than 600K pull requests per month | text/sources/msft-prassistant-blog.txt |
| verbatim | C13 | ev | about a 30% bump in PR velocity | text/talks/leaddev/KKfM5Eiuguc.clean.txt |
| interview | C17 | ev | would dangle forever | reviewer interview, 3 December 2026 |
| interview | C18 | ev | security researchers | reviewer interview, 3 December 2026 |
| verbatim | C19 | ev | discovery, planning and design | text/talks/devinterrupted/9EoR151niMY.clean.txt |
| verbatim | C19 | ev | looking for the next thing which is how do I solve my CI bottleneck | text/talks/other/4Cjb7691GJ8.clean.txt |
| interview | E21 | ev | will always find something | reviewer interview, 3 December 2026 |
| verbatim | E21 | ev | always giving you feedback | text/talks/tessl/qLVbCFGcABU.clean.txt |
| verbatim | E21 | ev | you’re going to learn to not read that feedback | text/talks/tessl/qLVbCFGcABU.clean.txt |
| verbatim | E21 | ev | extremely painfully defensive code | text/talks/aie/4UtrRVtUN_g.clean.txt |
| verbatim | E21 | ev | these efficiency gains do not translate into better review quality | notes-primary-sources-2026.md |
| verbatim | E22 | ev | sizing complexity accounted for maybe 5 to 10% the slowdown … 70 to 80% something like tha | text/talks/devinterrupted/A6MTGtC90rE.clean.txt |
| verbatim | E22 | ev | half of all pull requests are idle for half the time a third of all pull requests are idle | text/talks/devinterrupted/MXW4i_0UWes.clean.txt |
| verbatim | E22 | ev | minutes hours days I’ve seen teams where this can take weeks | text/talks/other/UQrlEXU6RM8.clean.txt |
| verbatim | E22 | ev | I will review your AI written PR if you review my AI written PR | text/talks/leaddev/iUdVYR2XuWI.clean.txt |
| verbatim | E22 | ev | How to Kill the Code Review | text/sources/latent-space-reviews-dead.txt |
| verbatim | E22 | ev | PRs sitting for days, rubber-stamp approvals, and reviewers skimming 500-line diffs becaus | text/sources/latent-space-reviews-dead.txt |
| verbatim | C20 | ev | way less present in the … 6 months ago models than they are in today’s models … the slop i | text/talks/aie/-NFMsM2y0Vk.clean.txt |
| verbatim | C20 | ev | automerge no code review at all | text/talks/other/0fgJPhYcbVk.clean.txt |
| verbatim | C20 | ev | implemented in like 10 different places | text/talks/other/0fgJPhYcbVk.clean.txt |
| verbatim | C20 | ev | We tried not reading the code for like six months. It did not end well. | text/talks/aie/_mi3alkqy4s.clean.txt |
| verbatim | C21 | ev | We saw agents editing production code to make a failing test pass. We also saw them modify | text/talks/aie/D_4Rn6uLdQM.clean.txt |
| verbatim | U14 | ev | A queue presents as a personality conflict, because a queue is invisible and a person is n | notes-software-factory-guide.md |
| verbatim | U14 | ev | the less accommodative teams are just criminal at how long they take | notes-software-factory-guide.md |
| verbatim | C22 | ev | every hour like one or two agents are going to get stuck | text/talks/other/4Cjb7691GJ8.clean.txt |
| verbatim | C22 | ev | unblock the agent while I’m sleeping | text/talks/other/4Cjb7691GJ8.clean.txt |
| verbatim | C23 | ev | if it takes an hour to run all of your regression test and submit it I don’t want to break | text/talks/aie/dSg0pu8d6qg.clean.txt |
| verbatim | C23 | ev | the thing that was slowing me down was the CI step, the review step, waiting on someone el | text/talks/leaddev/U-SZ_7LE134.clean.txt |
| verbatim | C23 | ev | prevented us from running into a bottleneck | text/talks/leaddev/iUdVYR2XuWI.clean.txt |
| verbatim | C23 | ev | Each flaky test resets the merge queue | text/talks/other/4Cjb7691GJ8.clean.txt |
| verbatim | C23 | ev | we’re probably spending as much on on CI as tokens | text/talks/other/4Cjb7691GJ8.clean.txt |
| verbatim | C24 | ev | is this something I need to ship? Is it slop I need to close? | text/talks/other/4Cjb7691GJ8.clean.txt |
| verbatim | E24 | ev | shuttling between tasks without finishing either | text/cox-schleier-2010-toc-handbook.txt |
| verbatim | E24 | ev | As these wait times accumulate … Priorities keep changing and people are forced to multita | text/cox-schleier-2010-toc-handbook.txt |
| verbatim | E24 | ev | bad multitasking is unavoidable | text/cox-schleier-2010-toc-handbook.txt |
| verbatim | R9 | ev | Tell me how you measure me and I will tell you how I will behave. | text/cox-schleier-2010-toc-handbook.txt |
| verbatim | R9 | ev | resources tend to drive behavior around how they perceive they are measured | text/cox-schleier-2010-toc-handbook.txt |
| verbatim | R10 | ev | only when we are not bad multitasking | text/cox-schleier-2010-toc-handbook.txt |
| verbatim | U1 | ev | Back in 2024, we were seeing that engineers would get their first review within 3 hours. N | text/talks/aie/EL123UNokkI.clean.txt |
| verbatim | U1 | ev | five and a half days … is spent waiting for prs to be picked up … and then doing the ping  | text/talks/devinterrupted/MXW4i_0UWes.clean.txt |
| verbatim | U1 | ev | a pickup time that is more than five times longer | text/talks/devinterrupted/9aRcukdqGOc.clean.txt |
| verbatim | U1 | ev | basically waiting idle | text/talks/devinterrupted/9aRcukdqGOc.clean.txt |
| verbatim | U13 | ev | reviewed 2x faster once picked up | text/sources/linearb-benchmarks-2026.txt |
| verbatim | U13 | ev | reviewed in about 194 minutes | text/talks/devinterrupted/9aRcukdqGOc.clean.txt |
| verbatim | U6 | ev | because you just kind of run out of steam | text/talks/tessl/jCVvVVXcxbQ.clean.txt |
| verbatim | U6 | ev | If Graphite gives me a five out of five … it doesn’t matter as much to look at the code. | text/talks/aie/geMAe-PLJF4.clean.txt |
| verbatim | U6 | ev | kind of theater … “LGTM | text/talks/other/4Cjb7691GJ8.clean.txt |
| verbatim | U6 | ev | the PR is just too big and people just sign it off | text/talks/leaddev/zECLHcSnIoI.clean.txt |
| verbatim | U6 | ev | seemingly … the only quality gate we have | text/talks/leaddev/zECLHcSnIoI.clean.txt |
| verbatim | U8 | ev | one of the 10 of you | text/talks/aie/rT2Del5pwg4.clean.txt |
| verbatim | U9 | ev | Teams with faster code reviews have 50% higher software delivery performance. | text/sources/dora-2025-ai-capabilities-pdf.txt |
| verbatim | U12 | ev | despite significant investment in AI tools, the expected productivity gains were not mater | text/sources/faros-2026-report-pdf.txt |
| verbatim | U12 | ev | AI Productivity Paradox | text/sources/dora-2025-faros-takeaways.txt |
| verbatim | U12 | ev | a ballpark impact of 13% on cycle time | text/talks/leaddev/66MSLYmcILg.clean.txt |
| verbatim | U11 | ev | 30 to 70 PRs a Day | text/sources/honeycomb-30-70.txt |
| verbatim | U11 | ev | in roughly the proportion you’d expect | text/sources/honeycomb-30-70.txt |
| verbatim | U11 | ev | 1.5 times as many incidents | text/sources/tessl-fongjones.txt |
| verbatim | U11 | ev | your defect rates maybe are not going down, but now you’re shipping more defects … because | text/talks/other/4Cjb7691GJ8.clean.txt |
| verbatim | U11 | ev | I still have to measure it | text/talks/other/4Cjb7691GJ8.clean.txt |
| verbatim | U11 | ev | quality seems to have dipped across the industry … there’s a lot more things going on and  | text/talks/other/4Cjb7691GJ8.clean.txt |
| column-split | U11 | ev | it continues its detrimental relationship with software delivery stability | sources/dora-2025-full-report.txt:2288 |
| verbatim | E2>E3 | ca | as we approach 100 percent utilization, queues become exponentially large | text/reinertsen-2009-flow.txt |
| verbatim | C3>E8 | en | almost right, but not quite | text/sources/linearb-review-bottleneck.txt |
| verbatim | U2>E9 | en | in part, because it is harder to review larger batches of code | text/sources/dora-2025-full-report.txt |
| verbatim | C3>E11 | en | almost right, but not quite | text/sources/linearb-review-bottleneck.txt |
| interview | U13>U6 | en | someone starts yelling and pressuring people | reviewer interview, 3 December 2026 |
| interview | U13>U5 | en | game the system because the system is broken for them | reviewer interview, 3 December 2026 |
| interview | E1>E14 | en | a major reason for delays | reviewer interview, 3 December 2026 |
| verbatim | E14>E11 | en | two branches, one file, a hand resolution nobody reviewed | notes-software-factory-guide.md |
| verbatim | R2>U14 | en | the route has no customer | notes-software-factory-guide.md |
| verbatim | R10>E13 | en | the earlier we start, the earlier we finish | text/cox-schleier-2010-toc-handbook.txt |
| verbatim | R10>E13 | en | only when we are not bad multitasking | text/cox-schleier-2010-toc-handbook.txt |
| verbatim | E24>E18 | en | hurts the quality of work because people lose concentration | text/cox-schleier-2010-toc-handbook.txt |
| verbatim | Silic and Back, Shadow IT (2014) | f | greynet, content apps, and utility tools | branch-9-software-proliferation.md |
| verbatim | Faros AI, AI Productivity Paradox 2025 | f | despite significant investment in AI tools, the expected productivity gains were not mater | text/sources/faros-2026-report-pdf.txt |
| verbatim | Faros AI, AI Productivity Paradox 2025 | f | AI Productivity Paradox | text/sources/dora-2025-faros-takeaways.txt |
| secondary | Stack Overflow, 2025 Developer Survey | f | AI solutions that are almost right, but not quite | the survey page is not in research/ |
| column-split | PCI DSS v4.0.1, requirement 6.5.1 | f | documented change approval by authorized parties | pci-dss-4.0.1.txt:5280 |
| secondary | ISO/IEC 27001:2022, Annex A 8.32 | f | Changes to information processing facilities and information systems shall be subject to c | the standard is not in research/ |
| secondary | Software Engineering at Google, chapter 9 | f | At Google, essentially every change is reviewed before being committed, and every engineer | the book is not in research/ |
| verbatim | Forsgren, Humble and Kim, Accelerate (2018) | f | It is, in fact, worse than having no change approval process at all. | text/forsgren-accelerate.txt |
| verbatim | Reinertsen, The Principles of Product Development Flow (2009) | f | As we approach 100 percent utilization, queues become exponentially large. | text/reinertsen-2009-flow.txt |
| verbatim | Reinertsen, The Principles of Product Development Flow (2009) | f | In product development, our greatest waste is not unproductive engineers, but work product | text/reinertsen-2009-flow.txt |
| warning | Mark, González and Harris, No Task Left Behind? (CHI 2005) | l | 23 minutes 15 seconds | quoted in order to warn against it |
| verbatim | Markey, Bystander intervention in computer-mediated communication (2000) | f | virtually eliminated | text/cox-schleier-2010-toc-handbook.txt |
| column-split | Sadowski et al., Modern Code Review: A Case Study at Google (2018) | f | The overall (all code sizes) median latency for the entire review process is under 4 hours | sadowski-2018-modern-code-review.txt:418 |
| verbatim | Cialdini, Influence: The Psychology of Persuasion (1984; new and expanded edition 2021) | f | should be active, public, effortful, and freely chosen | text/cialdini-influence.txt |
| verbatim | Cialdini, Influence: The Psychology of Persuasion (1984; new and expanded edition 2021) | f | viewed as internally motivated (voluntary) | text/cialdini-influence.txt |
| verbatim | Cialdini, Influence: The Psychology of Persuasion (1984; new and expanded edition 2021) | f | we determine what is correct by finding out what other people think is correct | text/cialdini-influence.txt |
| secondary | Bacchelli and Bird, Expectations, Outcomes, and Challenges of Modern Code Review (ICSE 2013) | f | From interviews, no other code review challenge emerged as clearly as understanding the su | the paper is not in research/ |
| secondary | Bacchelli and Bird, Expectations, Outcomes, and Challenges of Modern Code Review (ICSE 2013) | f | the most difficult thing when doing a code review is understanding the reason of the chang | the paper is not in research/ |
| secondary | Bacchelli and Bird, Expectations, Outcomes, and Challenges of Modern Code Review (ICSE 2013) | f | higher communication bandwidth | the paper is not in research/ |
| secondary | GitHub docs, About protected branches | f | require that all pull requests receive a specific number of approving reviews before someo | the vendor page is not in research/ |
| verbatim | page | prose | Your life is diffs | text/sources/shapiro-2026-five-levels.txt |
| verbatim | page | prose | no qualified reviewer | branches.md |
| verbatim | page | prose | no qualified reviewer | branches.md |
| verbatim | page | prose | the majority (say 70 percent or more) of the UDEs | text/cox-schleier-2010-toc-handbook.txt |
| verbatim | page | prose | If D exists, then C cannot. If D′ exists, then B cannot | text/cox-schleier-2010-toc-handbook.txt |
| verbatim | page | prose | are mutually exclusive | text/cox-schleier-2010-toc-handbook.txt |
| verbatim | page | prose | the people who can judge area X spend their day producing changes | notes-toc-handbook/part2-thinking-processes.md |
| verbatim | page | prose | the expected productivity gains were not materializing in delivery outcomes | text/sources/faros-2026-report-pdf.txt |
| verbatim | page | prose | The Five Levels: from Spicy Autocomplete to the Dark Factory | text/sources/shapiro-2026-five-levels.txt |
| verbatim | page | prose | Tell me how you measure me and I will tell you how I will behave | text/cox-schleier-2010-toc-handbook.txt |
| verbatim | page | prose | say 70 percent or more | text/cox-schleier-2010-toc-handbook.txt |
