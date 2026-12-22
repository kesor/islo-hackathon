# Project management and priorities in software organisations (R25, R26)

Asked by the owner on 17 December 2026: is there research showing that rigorous project
management, Critical Chain and the strategy around it, is absent in software organisations?
And who sets the focus on what should or should not be worked on?

Plain-text copies of the sources that can be read for free are in `text/sources/`. They were
fetched on 17 December 2026 and converted with `pdftotext -layout` or `tools/extract.py`.
Paywalled sources are cited but not copied.

## Is rigorous project management absent?

No survey was found that counts which methods software teams use. The evidence is indirect.

| Source | File | What it shows | Limits |
|---|---|---|---|
| Ghaffari and Emsley, "Current status and future potential of the research on Critical Chain Project Management", *Surveys in Operations Research and Management Science* 20(2), 2015 | not copied (paywalled) | Case reports are 13% of the Critical Chain literature since 1997; the rest is theory and simulation. Quoted through a 2018 paper in the *International Journal of Project Organisation and Management* | Counts papers, not companies; not software-specific |
| PMI, *Pulse of the Profession* 2018 | `pmi-2018-pulse-of-the-profession.txt` | 9.9% of every dollar invested in projects is wasted; 29.1% for organisations that neglect project management | All industries; PMI is the project-management association |
| Flyvbjerg and Budzier, "Why Your IT Project May Be Riskier than You Think", *Harvard Business Review*, 2011 | `flyvbjerg-budzier-2011-it-risk.txt` (arXiv preprint) | 1,471 IT projects: average cost overrun 27%; one in six overran cost by 200% on average and schedule by almost 70% | Large IT projects, mostly before agile; shows outcomes, not methods |
| Weinberg, *Quality Software Management*, volume 1, 1991, pp. 284–285 | not copied; read through secondary sources | Rule of thumb: with two projects at once, 20% of productive time goes to switching | His own estimate, not a measurement |
| TOC Handbook notes | `notes-toc-handbook/part1-projects-multitasking.md` | Critical Chain schedules a project plan and its longest path. A stream of tickets and pull requests has no such plan | The Critical Chain chapters are written by software vendors |

Not used: the McKinsey and Oxford study of 5,400 IT projects (Bloch, Blumberg and Laartz,
2012; large projects 45% over budget, 56% less value than predicted). The site did not
answer on 17 December 2026, so the figures could not be checked.

In the tree: R25, software teams plan work as a stream of small items with no project-level
schedule that shows what limits delivery. It leads to R22 (no queue of chosen work in front of
the constraint) and R24 (open work is not cut back).

## Who sets the focus?

| Source | File | What it shows | Limits |
|---|---|---|---|
| ProductPlan and Product-Led Alliance, *State of Product Management 2026* | `productplan-2026-state-of-product-management.txt` | 250 product professionals. Final approval on priorities: product leadership 31.2%, CEOs and founders over a quarter, no clear decision-maker 7.4%. Leadership escalations are the most frequent override of agreed priorities (60.2%) | Product people describing their own function; self-selected |
| Sull, Homkes and Sull, "Why Strategy Execution Unravels—and What to Do About It", *Harvard Business Review*, March 2015 | not copied (paywalled) | Nearly 8,000 managers in more than 250 companies: "Only 55% of the middle managers we have surveyed can name even one of their company's top five priorities." Managers are four times more likely to cite too many priorities than unclear communication | All industries; middle managers, not engineers |
| John Cutler, "12 signs you're working in a feature factory", 2016 | `cutler-2016-feature-factory.txt` | "Product managers view velocity and output as their key performance indicator." "Roadmaps show a list of features, not areas of focus and/or outcomes" | Opinion from practice |

In the tree: R26, leadership escalations and new directives often override agreed
priorities, leads to R22 and E24. Sull's figure is evidence on R21. It fits the owner's answer
22a, that the strategy itself is missing: where many priorities compete, nobody can say which
one the work serves. ProductPlan's figures are on C43, and Cutler's on R23.

## What the sources do not show

- How many software organisations use Critical Chain, buffers or limits on work in progress.
- Whether priorities are set apart from engineering's capacity. The surveys say who approves
  priorities, not what the approver can see.
