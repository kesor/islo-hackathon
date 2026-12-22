---
name: entity-formulation
description: Write and test the entities of a causal map so each one is a single measurable state, present tense, without missing-solution phrasing or duplicates. Use when drafting undesirable effects, causes, conditions, or when a tree has vague, compound, or duplicated nodes.
---

# Entity formulation

Step 2 of `crt-construction`.

An entity is one state of the system, written as a complete sentence, in the
present tense. The tree is only as good as its entities; most arguments about
arrows are arguments about wording.

## Rules

1. **One state per entity.** If it contains "and" joining two independent
   claims, split it. "Review is slow and PRs are big" is two entities. Cohen's
   rule is "It should contain one entity" and "should not include its cause in
   its verbalization" (TOC Handbook 2010, 25132–25134).

2. **Measurable by two readers.** A reader who has never met the team should be
   able to tell what to count, what threshold applies, and where the data is.
   "Review is slow" fails. "Median time from review request to first qualified review
   action is four days" passes. See `metric-design` for the stopping event.

3. **Present tense, no tentatives.** Delete might, maybe, possibly, could.
   A "maybe" is a causality reservation, not an entity. If you cannot state it
   as existing or not existing, go back to the evidence.

4. **No absence of a solution.** "We don't have a review bot" is a solution in
   disguise. Write what exists: "every change waits for one of four named
   approvers". The absence of your preferred fix is not a state of the system.

5. **No people as causes.** "Engineers are careless" cannot be tested and cannot
   be changed. Write the policy, metric, practice or gate that produces the
   behaviour: "the definition of done stops at it builds".

6. **No speculated cause inside the entity.** "We have no review rotation, so
   review waits until someone is free" states a cause inside the symptom. Write
   the two states and draw the arrow.

   Rule 6 is one line of the checklist Oded Cohen gives in his daily-management
   chapter of the TOC Handbook (2010, lines 25118–25138): present tense; a
   description of a state, not an action; within your area of responsibility;
   something can be done about it; "It must not blame someone"; "It must not be
   a speculated cause"; "It must not be a hidden solution to the problem"; "It
   should contain one entity"; "It should not include its cause in its
   verbalization"; factual, not subjective; a complete sentence. Rules 1, 3, 4
   and 5 above are four of those lines.

7. **Do not duplicate one fact.** A threshold and a trend are two measurements
   of the same state. Choose the one the reader needs. If both matter, keep the
   trend as the symptom and the threshold inside its definition.

8. **Evidence and falsifier.** Every entity carries two fields:
   - evidence: how to check it on this team, with a unit and a source;
   - falsifier: the observation that would show it is absent.
   An entity with no falsifier is an opinion.

9. **Type it.** Undesirable effect, intermediate effect, policy, condition, or
   constraint. The useful distinction is control: a policy is chosen, a
   condition is given, a constraint is physical. If a policy is caused by an
   external requirement, it is not a root; say so.

## The so-what test

Ask of each symptom: if this entity were caused by nothing and caused nothing,
would you still want it removed from the system?

- **Yes**: it is an undesirable effect.
- **No**: it is an indicator. Keep it if it carries the argument, label it as an
  indicator, and do not count it as a symptom.

Example: "merged pull requests per engineer doubled" fails. Doubling output at
the same quality is not bad. It stays because it is the supply side and the
number the team sees, and it is labelled as an indicator.

## Rewrites

| Weak | Why | Stronger |
|---|---|---|
| Review is slow | no unit | Time from review request to first qualified review action is four days, median |
| We have no review rotation | absence of a fix | Review happens in the hours left after project work |
| Engineers batch changes | blames a person | Authors add work to a branch already open rather than wait again |
| PRs are huge and reviews are shallow | two claims | Median change set is 900 lines; review comments per 100 lines fell |

## Check

Read every entity alone, without the tree. If you cannot say how to measure it
and what would disprove it, rewrite it before drawing another arrow.
