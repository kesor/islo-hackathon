---
name: toc-reasoning
description: Apply the few Theory of Constraints ideas that explain why a system stays stuck: the constraint sets throughput, local optima fill queues, policies persist after the constraint moves, and technology without rule changes changes nothing. Use when diagnosing a systemic problem, when every local improvement makes things worse, or when a new tool was supposed to fix delivery and did not.
---

# Theory of Constraints reasoning

Four ideas do most of the work in a diagnosis. They are old and they are easy to
state badly, so state them precisely.

## 1. The constraint sets throughput

The output of a system is set by its slowest step. Improving a step that is not
the constraint does not raise output; it raises the queue in front of the
constraint. Five focusing steps: identify the constraint, decide how to exploit
it, subordinate the rest to that decision, elevate it, and when it breaks, go
back to step one.

The hard step is subordination. Aligning the rest of the organisation with the
constraint's decisions is where most attempts fail.

## 2. Local optima fill queues

Keeping every person busy is a local optimum. The waste in knowledge work is
mostly work sitting in a queue, not people sitting idle (Reinertsen). Queues grow
faster than linearly as utilisation approaches 100%, which is why a small
capacity gap produces a large wait.

Use this when someone proposes to raise everyone's utilisation as the fix. It is
a predictable way to lengthen the queue.

## 3. Policies persist after the constraint moves

When the constraint moves, the rules, measures and habits built around the old
constraint stay in place. They then act as a new constraint. This is inertia, and
it is a finding about the system, not a criticism of the people in it.

The question that follows: which of these rules assume the old constraint still
exists? A rule that made sense when writing code was slow may be harmful when
writing is fast.

## 4. Technology is necessary, not sufficient

Goldratt, Schragenheim and Ptak (2000) put it plainly: install new technology,
keep the rules that assumed the old limitation, and the rules become the
limitation. The benefit is not realised because the policy still enforces the
old constraint.

This is the argument to use when a tool rollout did not change delivery. The tool
is not the cause of the problem and not the source of the gain. The rules decide
which.

## Two questions to keep separate

- **Where is the constraint now?** A finding, measurable.
- **Where should the constraint be?** A decision about the system's purpose. It
  belongs to whoever owns that purpose.

Mixing them produces recommendations disguised as diagnoses.

## Using it in a causal map

- Put the constraint in the map as an entity, not as a label on the diagram.
- Put the policies that assume the old constraint below the symptoms they cause.
- Name what moved: the technology, the demand, the market. The trigger is not the
  cause, but the map is unreadable without it.
- If the map ends at five policies and none of them is caused by another, keep
  asking why at the policy entry points. The measurement is usually the belief
  under several policies.

## What this is not

It is not a licence to call every problem a constraint. A constraint is the step
whose capacity is at or below demand. If you cannot name the step, you have not
found it.
