# Why engineers hand work to AI (causes of C1)

Asked by the owner on 17 December 2026: engineers do not delegate work to AI for no reason;
something unblocks them. The sources below explain C1 (nearly every engineer writes code with
an assistant or an agent) and E48 (starting costs less effort than finishing). Each one says
what it does not show.

Plain-text copies are in `text/sources/`. They were fetched on 17 December 2026 with `curl`
and stripped with `tools/extract.py`.

| Source | File | What it supports | Limits |
|---|---|---|---|
| Anthropic, "How AI is transforming work at Anthropic" (2 December 2025) | `anthropic-ai-transforming-work-2025.txt` | C50, C51, C52, C50 > E45. Engineers delegate tasks that are "easily verifiable", low-stakes or boring: "The more excited I am to do the task, the more likely I am to not use Claude. Whereas if I'm feeling a lot of resistance… I often find it easier to start a conversation with Claude about the task." 27% of Claude-assisted work would not have been done otherwise; 8.6% of Claude Code tasks are "papercut" fixes. "Full-stack": "I don't know Git or Linux very well… Claude does a good job covering for my lack of experience in these areas." "Absolutely amazing for everything where validation effort isn't large in comparison to creation effort." | One company, which builds the tool; 132 surveyed staff, far beyond typical maturity |
| GitHub, "Research: quantifying GitHub Copilot's impact on developer productivity and happiness" (September 2022) | `github-2022-copilot-productivity-happiness.txt` | C50. Of more than 2,000 surveyed users, 73% said Copilot helped them "stay in the flow" and 87% said it helped "preserve mental effort during repetitive tasks" | Vendor surveying its own users; self-report; autocomplete era |
| METR, "Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity" (10 July 2025) | `metr-2025-experienced-os-devs.txt`, `metr-2026-02-update.txt` | C53. With AI allowed, 16 experienced developers took 19% longer on 246 tasks in their own repositories; they had expected a 24% speed-up and afterwards believed in a 20% one. METR: developers may use AI because "they may find it a more pleasant/enjoyable experience". The February 2026 update: developers declined to join the follow-up because they did not want to work without AI | 16 developers, early-2025 tools; the follow-up estimates are inconclusive |
| LeadDev, 2026 | `leaddev-2026-engineer-paradox.txt` | C51, C51 > C49. "You no longer ask the colleague who knew; you ask the model, which answers in seconds without the social cost of interrupting anyone." | Opinion, no measurement |
| DORA 2025 | `dora-2025-full-report.txt` | C52. Student developers used AI for boilerplate and installing packages, and not where deeper understanding was needed | Students, eye-tracking study cited in the report |
| Atlassian State of DevEx 2025 and 2026 (via InfoQ) | `atlassian-devex-2025.txt`, `infoq-atlassian-devex-2026.txt` | R13 > C1: 60% say AI use is treated as a productivity signal; 41% sometimes use AI more than necessary because they feel expected to. 2025: coding is 16% of developers' time and has never been a top friction point; finding information is | Vendor survey |
| Shopify CEO memo (7 April 2025), via Digital Commerce 360 | `dc360-2025-shopify-ai-memo.txt` | R1 > C1: "Reflexive AI usage is now a baseline expectation at Shopify." Teams have to justify why AI cannot do a task before asking for headcount | One company; the memo is quoted by a news site, the original is an image on X |
| TechCrunch, "Coinbase CEO explains why he fired engineers who didn't try AI immediately" (22 August 2025) | `techcrunch-2025-coinbase-ai-firing.txt` | R1 > C1: engineers had to onboard to the AI tools within a week; of those without a good reason, "they got fired" | One company, the CEO's own account on a podcast |
| Stack Overflow Developer Survey 2025, AI section | `stackoverflow-2025-survey-ai.txt` | Against C52 at scale: "almost right, but not quite" is the top frustration. 52% of developers do not use agents or use only simpler AI tools | Survey of 49,000+ respondents, self-selected |

## Starting and finishing

The owner's note: "Stop starting, start finishing." The phrase is not in the saved Goldratt
transcripts. David Anderson used it at TOCICO 2004 (36:29) about one of his software
projects, and a 2020 TOCICO Critical Chain talk uses it (3:48). Goldratt, "Freezing
projects" (Critical Chain talks, 2008, 0:11 to 1:15), says that cutting open projects by
delaying new ones "is too slow" and that "Freezing open project is required". In the tree:
E48 (starting costs less effort than finishing), R20 (nothing holds back new starts) and R24
(open work is not cut back). The freeze itself is a cure and stays in `frt-candidates.md`.

## What the sources do not show

- How much of C1 each reason explains. No study ranks them.
- Whether starting has got cheaper relative to finishing in any measured team. E48 has no
  measurement; its links say what to count.
