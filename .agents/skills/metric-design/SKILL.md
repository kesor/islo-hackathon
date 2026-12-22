---
name: metric-design
description: Define a metric so it measures what it claims, split compound waits, and check the gaming path before anyone adopts it as a target. Use when designing a flow or quality metric, when a number looks good but the system does not, or when a dashboard hides which part of a process is broken.
---

# Metric design

A metric is a definition first and a number second. If the definition can be
satisfied by an action that does not produce the outcome, the metric measures the
action.

## Define the stopping event

Write down the exact event that stops the clock. Then write the cheapest action
that produces it.

Example: "time to first review" stopped by any human comment. The cheapest action
is a one-word reply. That reply is not a review. If the metric is only for
observation, fine. If it becomes a target, the target is the reply.

Tighten the definition until the cheap action no longer qualifies: a comment that
changes the reviewer's or the change's state, from someone who can judge the
area, or a review that carries a verdict.

## Split compound waits

One number hides which part is broken. Split the wait at the handoff:

- request to first action by a qualified person;
- first action to approval;
- approval to merge.

The causes are different. The first is queue position and attention. The second
is review depth and iteration. A single "review latency" number cannot tell you
which to work on.

## Check what the source can observe

Before promising a metric, check the data:

- GitHub records review events, comments, approvals and merges with timestamps.
- GitHub has no read receipts. It cannot tell you when someone opened the pull
  request, or whether a reviewer who never acted ever looked.
- So "time until seen" is not measurable. "Time until acted" is.
- Chat has message timestamps but no link to the review unless the team writes
  the PR number.

State the gap in the metric's definition. A metric that claims to measure
awareness and measures action is wrong by construction.

## Denominators and distributions

- Give the denominator: per 100 merged lines, per 100 pull requests, per
  engineer-week.
- Report median and p90 for waits. A mean is moved by a few old pull requests.
- Check the population. Agent-authored pull requests are bimodal: a large mass
  near ten lines and a tail near 240. A median across the mixed population
  describes neither.

## The gaming path

For any metric, ask in order:

1. Who is measured by it?
2. What is the cheapest action that improves it?
3. Does that action improve the outcome the metric stands for?
4. What does the cheapest action cost somewhere else?

If the cheap action moves the cost to another team or to a later stage, the
metric is a local measure and should be labelled as one.

## Keep a paired measure

Latency alone rewards shallow review. Depth alone rewards slow review. Pair them:

- time to first review with comments per 100 changed lines;
- throughput with change failure rate;
- review coverage with escaped defects.

A pair is not a proof of quality. It removes the single-number failure mode.

## What not to do

- Do not average across populations that behave differently.
- Do not compare a team's number with a vendor benchmark without the same
  definition and the same population.
- Do not adopt a metric as a target before writing the cheap action that beats
  it.

## A worked split: review latency

One place this matters is code review, where "review time" hides two waits:

- **T1**: from the review request to the first review decision. A decision is an
  approval or a change request, not a comment. A comment stops a clock without
  providing a verdict, which makes it the cheapest way to game the metric.
- **T2**: from the first decision to approval. This is the cost of rounds, not of queue
  position.

Report p50, p85 and p95 for each. Split both into touch time and idle time: the source
records waits exactly, but not reading time, so have a few reviewers log start and end
for two weeks and use that as a sample. Divide each reviewer's daily touch time by their
available hours to get their load.

Then the interpretation:

| Observation | Reading |
|---|---|
| Count up, changed lines flat | Work was split into more items; volume did not rise. |
| Count up, lines up, wait flat | The system absorbed the extra volume. |
| Wait up, size up, approvals quiet | A reinforcing loop is running. |
| Long waits with low reviewer load | The queue comes from when review happens, not from capacity. |

The last row is the one most dashboards get wrong: low load plus long waits is a
scheduling problem, and adding capacity does not fix it.
