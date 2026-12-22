---
name: evaporating-cloud
description: Build and test a conflict diagram (evaporating cloud) and connect it to a causal map. Use when two legitimate needs produce opposing actions, when a problem keeps returning despite effort, or when a diagnosis needs to end at the conflict rather than at a fix.
---

# Evaporating cloud

A cloud states one conflict in five boxes and five arrows. It answers "what keeps
this system from solving its own problem".

## The five boxes

- **A, objective**: what the system is trying to achieve.
- **B and C, needs**: the two things required to get A. Both are legitimate.
- **D and D', wants**: the current way of getting B, and the current way of
  getting C. These two contradict.
- The fifth arrow is the conflict: D and D' cannot both hold.

Read every arrow upward: "in order to have A, B must exist". If the arrow points
down, the diagram is drawn backwards.

## Procedure

1. **State A and get agreement.** If the reader rejects the objective, stop. The
   rest of the diagram is about how to reach an objective they do not hold.
2. **State B and C as requirements, not actions.** "Change keeps flowing" is a
   need. "Review in the gaps" is a want.
3. **State D and D' as the current implementation.** They should be observable
   practices, not attitudes. Write them so that it is obvious they are mutually
   exclusive (Scheinkopf, TOC Handbook 2010, line 26896).
4. **Write the assumption under each of the four necessity arrows.** The
   assumption is why the arrow holds. It is the only part that can be argued
   with.
5. **Write the assumption behind the conflict.** Why can the two wants not
   coexist. "The same hours cannot both produce and judge."
6. **Test each assumption for strength.** An assumption that is merely true does
   not make the arrow necessary. Test the strong form: *only if X, then Y*.
   "Review is cheap enough for the gaps" is true in a quiet week and false in
   the week with fourteen open pull requests. The second week is the one the
   arrow has to survive.
7. **Map the cloud onto the causal map.** D and D' must be entities in the tree,
   or the policies that implement them. If they are not, the cloud is invented.
   The tree is where the conflict came from. In a dense tree, start from the
   narrowest point (`narrowest-point`).

## Checks before you show it

Scheinkopf's blank-filling tests (TOC Handbook 2010, lines 26926–26964):

- "B won't happen without D" and "In order to have B, we must D". Same for C
  and D'.
- "If D exists, then C cannot. If D' exists, then B cannot." A cloud whose D
  and D' hold at the same time today fails the first half and is not a conflict
  yet. The handbook lists this as one of the five places the invalid assumption
  can sit: "D and D' are not really contradictions to each other and could
  actually coexist" (26866).
- Read the whole cloud aloud as necessity sentences, in both directions. Cox and
  Schleier use the same test for their own clouds (37849).

## What makes a cloud wrong

- **A want presented as a need.** Needs are things any answer must satisfy;
  wants are one way to satisfy them. If you cannot state an alternative way to
  meet it, it is a want.
- **A conflict between people.** If the two wants are held by two named people,
  the diagram will read as blame. Restate both as rules the system follows.
- **An assumption nobody holds.** Ask which assumption the system actually
  believes. Delete the ones that are only true of the diagram.
- **Both wants are not really exclusive.** Look for overlap. If they can coexist
  in some regime, the conflict is narrower than drawn.

## Do not jump to injections

An injection is a change that breaks an assumption. It belongs to the future
reality tree, after the diagnosis is accepted. See `diagnosis-discipline`.

## Presenting it

Start from A. Then the two needs, then the two wants, then the conflict. That
order makes the conflict look like a property of the system rather than a
disagreement between people. If the reader agrees with A and the needs, the
wants are the only thing left to argue about.
