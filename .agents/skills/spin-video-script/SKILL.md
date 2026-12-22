---
name: spin-video-script
description: Write a read-aloud problem pitch from a current reality tree using Rackham's SPIN (Situation, Problem, Implication, Need-payoff), for customers or investors, stopping before the solution. Use when turning a causal tree into a script, talk or video pitch.
---

# SPIN script from a tree

`pitch-diagnosis` covers SPIN as a live conversation and Rackham's evidence for it. A script or video cannot hear answers, so this skill adapts it: ask each question aloud, then mark a pause, so the listener answers with their own numbers. There is no commitment step. The script ends where the solution would start.

## Build

1. **Pick one branch of the tree** and follow it bottom to top. Version A here follows U1 → E13 → E18 / U5 → U2 → E16 → E9 → E11 → E12 → U8 → E17 → U12. Write the branch in the delivery notes, so that "how do you know?" can be answered by opening that link in the CLR audit tab.
2. **Situation:** two or three facts the listener already accepts, each with one number. State them; don't ask them.
3. **Problem:** questions about symptoms the listener has, in their words ("How many 'can someone look at my PR?' messages are in your Slack this morning?"), each followed by *(pause)*.
4. **Implication:** most of the words go here. Walk the causal chain: the wait leads to more branches open at once, then bundled fixes, bigger diffs, shallower review, incidents, and the fixes join the same queue. Each step is one sentence, with a number from a named source.
5. **Need-payoff:** questions that let the listener say what a fix would be worth to them ("What would it be worth if a first review took hours again?"). Don't state the value for them.
6. **End on the asymmetry the solution must answer** (writing a change got cheap, understanding one did not), then `[SOLUTION]`. The product stays unnamed until the future reality tree is done.

## Audiences

- **Customers (engineering leaders), about 5 minutes:** their own Slack and PR queue, then their CFO's question about AI spend.
- **Investors, about 3.5 minutes:** market-wide numbers, who the buyer is, and a section on why the obvious fixes (hiring, review bots, PR size rules) don't close the gap. Leave market size, traction and team as marked placeholders; don't invent them.
- **Short video:** see `short-video-hook`.

## Checks

- At 150 words a minute, give the word count and duration for each version.
- Every number is in `pitch-claims-table`.
- Every causal sentence matches a link that is still in the tree (see `tree-pitch-sync`).
- Don't let any sentence describe or hint at the product.
