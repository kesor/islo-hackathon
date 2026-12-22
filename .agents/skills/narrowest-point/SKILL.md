---
name: narrowest-point
description: Report where a dense, loop-heavy causal tree narrows when the 80% core-cause rule picks every entry point or none. Use when computing a core cause and the result does not discriminate, or when someone asks "so what is the core problem" of a tree with reinforcing loops.
---

# Narrowest point of a dense tree

Step 9 of `crt-construction` uses Scheinkopf's rule. In 1999 she writes that an entry point responsible for 80% or more of the pertinent entities is a core cause; her 2010 chapter says "the majority (say 70 percent or more) of the UDEs" (`research/text/cox-schleier-2010-toc-handbook.txt` line 27376). Both count pertinent entities, the ones left after the so-what test, so an entity your own so-what table marks as an indicator is not in the denominator. If reinforcing loops connect nearly every cause to nearly every symptom, every entry point passes. The rule then tells you nothing.

Both books give the same next step: take the few entry points that together reach most of the UDEs and look for a common cause; if there is none, the cloud is what clarifies the core problem (27376).

## What to compute instead

1. **Reach without loop links.** Drop the links flagged `loop` and compute each entry point's reach again. If one stands out, report both numbers.
2. **Pass-through count.** For each intermediate entity, count the symptoms (UDEs) that sit downstream of it through forward links. In this tree, 12 of 13 UDEs are downstream of E2 (review demand exceeds capacity). U3 is the exception.
3. **Report the entity most UDEs depend on.** Name it, give the count, and name the exceptions. Call it the narrowest point, not the core cause. It is an effect, and its causes are a combination.

## Write it plainly

- Say the 80% test does not discriminate on this tree, and why: the loops.
- Do not choose a core cause because it makes a better story. If the tree claims that a combination of causes is the problem, say that.
- The narrowest point is where the conflict sits. Use it to write the cloud (`evaporating-cloud`), not to name a product.
