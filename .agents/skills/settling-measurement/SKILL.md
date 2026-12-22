---
name: settling-measurement
description: Write the measurement that would settle an open reservation on a causal link, as a query a team can run on data it already has, ending with a rule for when to drop the link. Use when a link stays open, especially when its evidence comes from a different setting (chat rooms, office workers, another company).
---

# Settling measurement

`clr-audit` says to record each open reservation's category, objection and closing measurement. This skill covers how to write the measurement so someone actually runs it.

## Shape

One or two sentences, in this order:

1. **Where the evidence came from**, if it was a different setting. "Markey measured strangers in chat rooms."
2. **The comparison, on data the team already has.** Name the system and the events: GitHub review-request events, PR timelines, bot comment counts, the quarter before and after a tool was installed.
3. **What to hold equal.** At minimum PR size and time of day for anything about waiting.
4. **The drop rule.** "If T1 is the same, drop this link." Name the result that would remove the link from the tree.

Example, link C11→U1 (a request to a team waits longer than one to a named person):

> Markey measured strangers in chat rooms. From GitHub events, compare T1 for PRs whose first review request named a user with PRs requested from a team, at the same size and time of day. If T1 is the same, drop this link.

## Evidence from another setting

When the only evidence for a link comes from another population, keep its causality reservation (`ca`) open, even if the study is strong. A study of a different population supports the mechanism, not its size on this team. `evidence-grading` (rule 6, transfer) covers how to write the population into the evidence.

## Checks

- Could someone run it this week without new tooling? If not, name the tooling.
- Does a result exist that removes the link? A measurement that can only confirm the link settles nothing.
- Is the metric defined so it can't be met trivially? U1's "first qualified action" excludes a "looking" reply. See `metric-design`.
