---
name: diagnosis-discipline
description: Keep a diagnosis deliverable free of fixes, and state the boundary between what the system controls and what is imposed on it. Use when the task is to explain why a problem persists, when a reader pushes for solutions early, or when a causal analysis is drifting into a proposal.
---

# Diagnosis discipline

If the ask is "explain why this keeps happening", the deliverable is an
explanation. A fix attached to it changes the argument: the reader starts
judging the fix, and the diagnosis stops being tested.

## Rules

1. **No injections, no recommendations, no "what a solution would have to do".**
   The last one is a fix in disguise. It narrows the option space before the
   problem is accepted.

2. **Stop at the conflict.** A causal map ends where the symptoms converge on two
   needs that cannot both be met as currently implemented (`evaporating-cloud`).
   That is the output.
   Breaking an assumption is the next project.

3. **State the boundary.** Separate:
   - what the team chooses (a metric, a definition of done, a review practice);
   - what is imposed (an audit requirement, a tool's limits, the labour market);
   - what is physical (how many people know the code).
   A diagnosis that treats an imposed requirement as a free choice produces a
   recommendation nobody can execute.

4. **Say what the diagnosis does not claim.** At minimum:
   - it does not claim the trigger is the cause;
   - it does not claim published numbers are the reader's numbers;
   - it does not claim every arrow's direction is settled.

5. **Keep the open reservations visible.** A diagnosis with five untested links
   is normal. Hiding them makes it look stronger and makes it fail faster.
   See `clr-audit`.

6. **Separate "where the constraint is" from "where it should be",** and report
   policies left over from an old constraint as a finding about the system, not
   a fault of its people. Both are in `toc-reasoning`.

## Test before you ship

Read the document and ask: would a fix change how the reader reads the map?

- If yes, the fix is doing work the diagnosis should do. Move it out.
- If no, it is probably context, and it can stay.

## When the reader asks for solutions

Say what the diagnosis supports: it names the assumptions that would have to
break, and which links are still open. It does not say which assumption to break
first. That is a separate analysis with its own evidence standard, and it starts
from the accepted diagnosis.

## Failure modes

- A slide titled "what we should do" at the end of a diagnosis. The audience
  remembers the slide, not the map.
- A "core cause" that is really the author's preferred fix, stated backwards.
- A recommendation that depends on authority the reader does not have.
- A diagnosis that lists only the parts the team controls, and omits the
  requirement that actually holds the policy in place.
