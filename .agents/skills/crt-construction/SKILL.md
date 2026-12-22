---
name: crt-construction
description: Build a current reality tree that traces undesirable effects down to root causes with sufficient-cause logic. Use when mapping a systemic problem, deciding which symptom causes which, finding a core cause, or checking whether a causal map is complete and honest.
---

# Current reality tree

A CRT is a causal map of a system as it is now. Symptoms sit at the top, causes
below, and every arrow reads "if the lower entity exists, then the upper entity
exists" plus an assumption. The map is built to answer one question: what few
things, if changed, would remove most of the symptoms.

## Procedure

1. **Scope.** Name the system and its purpose in one sentence. "One team's path
   from a change being written to that change running in production." The tree
   will be judged against that boundary, so write it down.

2. **List 5 to 10 pertinent entities.** Statements of what exists, not what is
   missing. See `entity-formulation`. Scheinkopf writes "between 5 and 10" in
   1999 and "not fewer than six or more than twelve" UDEs in her 2010 chapter
   (TOC Handbook line 27364). The range is a starting point, not a limit on the
   tree: she then adds causes until the picture is complete (27368–27372).

3. **Connect one entity at a time.** Two kinds of connection:
   - **V connection**: two entities share a cause. Draw the cause below both.
   - **Linear connection**: one entity causes another.
   Write each link as an "if ... then ..." sentence and record the assumption
   underneath. If you cannot state the assumption, you do not have a link.
   Test each link with `clr-audit`.

4. **Place symptoms where their causes put them.** A symptom that causes another
   symptom sits below it. Do not put every UDE in one row. Flattening forces
   duplicate entities for the same fact and hides the order in which the damage
   happens. Example: "time to first review is days" is a symptom, and it causes
   "requests move to chat". They cannot be siblings.

5. **Label every join.** A node with more than one inbound arrow is one of:
   - **joint** (conceptual AND): every cause is required;
   - **sum** (magnitudinal AND): each cause adds to the degree, none is required;
   - **either** (exclusive OR): any one cause is enough, in a different regime.
   In `index.html` the field values are `joint`, `contrib` and `alt`.
   The handbook's Appendix B reads two un-joined arrows as the magnitudinal
   "and" — each cause contributes independently, and "all causes must be
   eliminated to eliminate the effect" (28448); insufficiency is answered by the
   conceptual "and" (28468). It has no name for the exclusive OR. Dettmer has
   one, and `research/text/dettmer-2007-logical-thinking-process.txt` covers it
   in the section "Ellipses, Magnitudinal ANDs, and Exclusive ORs" (p. 112); the
   extract stops at p. 30, so that section is in the printed book, not in the
   text file.
   Prefer a named intermediate entity over an OR when the causes act in
   different regimes. An unlabelled OR is the most common defect in a tree.

6. **Draw the loops.** A reinforcing loop is a cycle that keeps the system where
   it is. Mark one edge of each cycle as the closure, ignore it when computing
   layers, and draw it dashed. A loop is the answer to "why did nothing settle
   after the trigger left".

7. **Read it back, bottom up.** Every path should read as a chain of sentences.
   If a link needs a paragraph to defend, the entity is unclear or the link is
   missing.

8. **So-what test.** Covered in `entity-formulation`.

9. **Find the core cause.** Entry points are the entities with nothing below
   them. For each, compute the share of UDEs it reaches.
   - Scheinkopf's rule: an entry point responsible for 80% or more of the
     symptoms is a core cause (Scheinkopf 1999). His TOC Handbook chapter
     (2010, `research/text/cox-schleier-2010-toc-handbook.txt` line 27376) says
     "say 70 percent or more". If none passes, find the common cause of the few
     entry points that together reach most UDEs, then build the cloud.
   - If every entry point passes, the tree is dense. Say that instead of picking
     one by preference, and report the narrowest point (`narrowest-point`).
   - Goldratt's rule: a finished tree lands on one or two core problems. Five
     means you stopped asking why. Push the policy entry points down until the
     answer leaves the system boundary, then state the boundary.
     `toc-reasoning` covers why policies outlive the constraint they were
     built around.
   - Trim shooters: entities that connect no entry point to a symptom.

## Checks before you call it done

`crt-data-check` runs the mechanical ones on `index.html`.

- Every entity reaches at least one UDE.
- Every entity traces down to an entry point, or is one.
- No two entities state the same fact.
- Every multi-cause node is labelled joint, sum, or either.
- Every loop is closed, marked, and explained in one sentence.
- Each entry point is a policy, a condition, or a constraint, and you say which.
- The tree states what the team controls and what it does not.

## Failure modes seen in practice

- **Symptoms flattened into a row.** This produced five duplicate entities in
  one tree: a wait and its threshold, a size and its trend, a behaviour and its
  observed result. Each pair counted one fact twice.
- **A policy treated as a root** when an external requirement causes it. The
  audit requirement and the repository tooling were the actual entry points;
  the uniform approval was their product.
- **A core cause chosen for narrative comfort.** If the 80% rule does not
  discriminate, the honest answer is "the tree claims a combination", not a
  name.
- **Solutions drawn in.** An injection is not an entity. Keep the diagnosis
  separate; see `diagnosis-discipline`.
- **Loops drawn but not explained.** A loop is a claim about why the system
  persists, so say what feeds it and what closes it.

## Sizing

20 to 40 entities is normal. Past that, reading needs a focus mode and the
overview is only for shape. See `causal-graph-html`. There is no size rule in the
handbook: Scheinkopf's worked examples are small — the lamp is a handful of
entities and the simple cause-effect tree is 12 (26598) — and her advice is
against polishing rather than against size: "it is quite inappropriate to spend
an exorbitant amount of time to map out 'the perfect CRT'" (27471). A larger tree
is a working model; the communication CRT is the small one.

## Reading the diagram

- Arrows point from cause to effect, upward. Read each one as a sentence, with the
  assumption underneath.
- Symptoms are not a row. A symptom that causes another sits below it.
- A node with more than one inbound arrow carries a join label: joint, sum, or either.
- Dashed edges are loop closures or open reservations. The legend says which.
- The base holds policies, conditions and constraints, not people.
