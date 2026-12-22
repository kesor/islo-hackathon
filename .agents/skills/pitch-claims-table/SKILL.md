---
name: pitch-claims-table
description: Keep a table of every number and factual claim in a pitch with its source and what the source cannot support. Use when writing or revising a pitch, before a pitch is read to investors or customers, and when someone challenges a number.
---

# Claims table

Every number in a pitch gets one row: the claim as it is said, the source with date, and the limit. `evidence-grading` covers how to grade a source. This table holds the result for each line that is spoken.

| Claim in the script | Source | Limit |
|---|---|---|

## Writing the limit

The limit is the answer to the first objection a skeptic will raise. Check each of these:

- **Who measured it, and do they sell something?** GitHub sells Copilot; Faros, LinearB and CircleCI sell tooling.
- **What does it cover?** All of GitHub is not the listener's team. High vs low adoption groups show association, not cause.
- **Is there newer data that cuts against it?** CircleCI's main-branch success rate of 70.8% recovered to 78.3% in a later quarterly update. Expect someone in the room to know.
- **Do the authors themselves warn against a reading?** The Stanford study on 22–25-year-old developer employment says AI probably doesn't fully explain the drop. Use it for the hiring pipeline, not as a loss caused by AI.
- **Sample and setting:** 52 developers, learning a new library, with a chat assistant.
- **Is the claim about the tail or the median?** LinearB's 5.3x figure is at p75. Octoverse shows agent PRs merging at similar rates within two weeks, so lead with volume, not "AI PRs are slow".

## Rules

- Use the source's number with its precision ("154% larger", not "about 150%").
- If the limit makes the line misleading as spoken, change the line, not the limit.
- Re-check the table whenever the tree removes a link (see `tree-pitch-sync`).
