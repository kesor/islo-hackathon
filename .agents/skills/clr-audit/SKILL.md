---
name: clr-audit
description: Audit a causal claim or a whole tree against the categories of legitimate reservation, and track the reservations still open. Use when checking whether "if A then B" holds, reviewing a causal map, preparing answers to objections, or deciding whether a link is evidence or story.
---

# Categories of legitimate reservation

A reservation is an objection to a causal claim. The categories are the order in
which to raise them, so that a weak entity does not get argued about as if it
were a weak link.

## The three lists

Three sources, three lists. Say which book a list comes from, and which year.
Do not call the eight "Scheinkopf's"; the attribution is wrong.

- **Scheinkopf (1999)**: six, in two levels. Level one: entity existence,
  causality existence, clarity. Level two: additional cause, cause
  insufficiency, predicted effect. This book has no reversal and no tautology.
- **Cox, Blackstone and Schleier (2003, pp. 83–88)**, reprinted as Appendix B of
  chapter 25 in the TOC Handbook (2010): seven, in three levels, clarity first.
  Level 1: clarity. Level 2: entity existence, causality existence. Level 3:
  additional cause, cause insufficiency, house on fire (the cause-effect
  reversal), predicted effect existence. No tautology.
- **Dettmer (2007)**: eight, clarity first, cause sufficiency before additional
  cause, reversal sixth, tautology eighth. "To be logically sound, a tree must
  be able to pass the first seven of these tests."

`index.html` follows the handbook's order and levels and carries Dettmer's
tautology as an eighth check. The edge fields stay `en ca cl ad su pe rv ta`;
the badge on each check shows its position in Scheinkopf 1999 (S), in Dettmer
2007 (D) and its level in the handbook (H).

## The list

| # | Category | Level | Question | What a good answer contains |
|---|---|---|---|---|
| 1 | Clarity | 1 | Would two readers measure it the same way? | A unit, a threshold, a data source |
| 2 | Entity existence | 2 | Do the cause and the effect exist as stated? | Two independent observations, not one inference |
| 3 | Causality existence | 2 | Is there a mechanism, or only a sequence? | Named mechanism: hours, rates, queues, costs, attention |
| 4 | Additional cause | 3 | What else produces this effect? | Each alternative named, then added or ruled out |
| 5 | Cause insufficiency | 3 | Is this cause enough on its own? | An honest "not enough", naming what else must be present |
| 6 | House on fire (cause-effect reversal) | 3 | Could the arrow point the other way, or is the cause only how we know the effect? | Time order or a control test, then rejected or turned into a loop |
| 7 | Predicted effect existence | 3 | What else should we see if the cause is real? | A second observable consequence and where to look |
| 8 | Tautology | extra | Is the effect just the cause restated? | Two measurements from two different systems |

Number 5 has two names. Scheinkopf names the reservation (the cause is
insufficient); Dettmer's overview names the check (cause sufficiency). Both
headings say insufficiency. The position swaps between the books: Scheinkopf and
the handbook have additional cause before insufficiency, Dettmer the other way
round.

## Order matters

The handbook's rule: clarity "is always the first reservation used", and "Level
3 challenges should only be used after applying the previous two levels." If the
presenter's explanation of a level 1 or level 2 challenge is unsatisfactory, the
level 3 checks are how you pinpoint the disagreement.

Arguing about additional causes when the entity does not exist is wasted work.

## What each check must produce

- **Clarity**: the sentence a second reader would measure the same way.
- **Entity existence**: a data source and a query, not "we all know".
- **Causality existence**: a mechanism with a quantity in it. "It takes minutes
  out of a fixed stock of hours" passes. "It stands to reason" fails.
- **Additional cause**: the alternatives, named. If an alternative is real and
  not in the tree, add it or say why not. The handbook ties this check to the
  magnitudinal "and": each cause contributes on its own, and "all causes must be
  eliminated to eliminate the effect."
- **Insufficiency**: what else must be present for the effect. This is where
  joint causes are discovered, and the handbook ties it to the conceptual "and".
- **House on fire**: two forms. The arrow may run the other way: test time
  order, a control group, or a before/after; if both directions run, the link is
  a loop and is drawn as one. Or the cause may be evidence for the effect rather
  than its cause: "smoke is billowing from a house, then the house is on fire"
  states how we know, not why. Ask "why" to find the cause.
- **Predicted effect existence**: the strongest check, and the handbook puts it
  last. A second consequence the cause must produce, and the place to look. It
  has two forms: against the cause entity (the predicted effect is absent, so
  the cause is not there) and against the causality (both entities exist, but
  the cause came after the effect). Write the prediction before seeing the data
  (`prediction-first`).
- **Tautology**: two different measurements from two different systems. "The
  queue is long because open PRs accumulate" is one fact stated twice.

## Open reservations

A reservation that cannot be closed is not a failure. Record it:

- the category,
- the objection in one sentence,
- the measurement that would close it (see `settling-measurement`).

Keep them visible on the claim. A tree that hides its open reservations is
weaker than one that shows them, because the reader cannot tell which link to
test.

## Rules

- Never write "N/A". If a check does not apply, say why in one sentence.
- Never cite a source you did not open. If you only have the abstract, say so in
  the evidence field.
- Do not use a predicted effect as proof of the cause when the prediction is
  also explained by a rival cause.
- The handbook is not consistent about the count. Mabin and Davies (chapter 23)
  write "the seven Categories of Legitimate Reservation" and cite Scheinkopf
  1999, chapter 4 among the sources; that chapter lists six. Cite the list you
  actually read.
