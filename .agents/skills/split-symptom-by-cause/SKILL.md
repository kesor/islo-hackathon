---
name: split-symptom-by-cause
description: Split one symptom entity into two when different parts of it have different causes, and define each part as a separate metric. Use when a symptom such as "review takes days" collects causes that act on different phases, or when research shows a single number hides two mechanisms.
---

# Split a symptom by cause

`metric-design` covers how to split a compound wait as a metric. This skill covers the tree: when one entity has to become two, and what to rewire.

Split an entity when two groups of its causes act on different parts of what it measures. Leaving it whole lets causes for one part pose as evidence for the other.

## Test

For each inbound link, ask which part of the measured interval or quantity it acts on. If the answers fall into two groups, split the entity.

Example: "review wait is measured in days" had two kinds of causes.

- Queue causes (demand over capacity, team-addressed requests) act **before anyone looks**.
- Understanding causes (rebuilding intent, reviewer as first reader, minutes per PR) act **after the first look, across rounds**.

The split:

- **U1, T1:** review request → first qualified review action.
- **U13, T2:** first qualified action → approval (more rounds, longer gaps between them).

Define the stopping event of each half so it can't be met with a one-word reply. See `metric-design`.

## After the split

- **Re-point every link.** Some go to one half and some go to both. Effects of the wait (escalation to chat, fatigue) may follow both halves.
- **Add both halves to the so-what list and the core-conflict table,** and update any symptom count (see `crt-data-check`).
- **Give the reader the diagnostic the split makes possible.** If only T1 rose, the problem is the queue. If T2 rose too, part of it is understanding the change. It is a measurement a customer can take this week.
