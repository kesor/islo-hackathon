# How earlier thinkers explained these effects: notes of 16 December 2026

Request from the owner: use the books in the Calibre library directly, and explain the
tree's effects the way the original authors explained large problems in manufacturing.

The authors explain how an effect arises. None of them measured software teams with AI, so
nothing here raises or lowers a number in the tree. Each quotation is in
`book-quotes.tsv`, and `python3 research/tools/verify-book-quotes.py` checks all of them
against the books in `/mnt/data`. The books are not copied into this repository.

| Effect in the tree | Author and case | The explanation | Where the comparison stops |
|---|---|---|---|
| U12: more spent on AI, no gain in delivery | Goldratt, *The Goal*: robots raise one department's efficiency by 36%, and the plant ships no more product | A gain at a step that is not the constraint does not raise the output of the whole | A novel |
| E40, R20, R13 > E45: more work than product asked for | Ohno: "Why are we making too many parts?" "Because there is no way to hold down or prevent overproduction." Goldratt: *The Goal*, *Production the TOC Way*, and the 2006 article | People are kept busy because idle time looks like waste, and nothing says when to stop | Factory cases. The owner agrees the missing mechanism is the cause (answer 19, 16 December); cheap work (answer 17c) is what it fails to hold back |
| C27: product cannot specify as fast as engineering builds | Reinertsen, 2009: marketing is "a common source of queueing at the front end of the development process" | Few people spread over many opportunities, high demand, and a queue nobody measures | He writes about marketing, not product management |
| C46 > U12: more features than the organisation can sell | *The Goal*: "The constraint is marketing's ability to sell" | Spare capacity run flat out becomes stock | Unsold features take no warehouse space, so the stock is harder to see |
| U1 > U5: unrelated fixes added to an open pull request | Shingo: long changeovers led factories to larger lots | A high fixed cost per batch makes large batches look cheap | The review wait is a delay for the author, not machine time; the comparison is ours |
| R13 > E13 and E24 > E22: many items open at once, and longer waits | Goldratt, *Critical Chain*: three ten-day steps in five-day turns; "The lead time of each step doubles" | Multitasking is allowed so that nobody runs out of work | The example assumes one person and equal steps |
| C13 > U6 and E3 > E9: approval without reading | Deming: five signatures on one part, and only the first inspector looks | "each inspector depends on the other to do the job" | His inspectors were all people; here the first one is often an agent |
| E11 > E12, and E28: rework in the same queue | Seddon: failure demand | The service creates part of its own demand, and more staff only serves more of it | Council offices with a customer on the phone |
| U1 > U14: people blamed for a queue | Deming: "94% belong to the system (responsibility of management)" | Most trouble comes from how the work is set up | His own estimate |
| C49 > E43: a colleague's work done again | Brooks: "the left hand doesn't know what the right hand is doing". Spear: solutions "remain contained where they were found" | What one person learned does not reach the next person | Neither is about agent sessions |

## Direction, release and noise (added the same day, from the owner's answer to question 19)

| Box | Goldratt's explanation | Source |
|---|---|---|
| R21: no shared strategy says which work moves the company toward its goal | Strategy answers "What for?" and tactic "How?", as a pair at every level down to the last detail; the Strategy and Tactic tree writes both down with the assumptions between them | TOC Handbook ch. 1 (2483) and ch. 15 (16588 to 16670); talk `AboutTOC/en/Strategy_and_Tactics_512` |
| R22: no queue of chosen work in front of the constraint | The buffer: work is released in "the type and quantities the constraints need" | *Production the TOC Way*, drum-buffer-rope |
| R20: nothing holds back work the constraint cannot absorb | The rope: "we choke the release of material to the gating operations". For projects: fewer open at once | Same; Goldratt 2006; `CCPM-2008` parts 1 and 2 |
| E24: several items open at once | "Bad multitasking is unavoidable" with too many projects open, and it prolongs all of them. Completion rises with open projects, levels off, then falls | `CCPM-2008/01`, main talk and "Freezing projects" |
| E46: improvement aimed at steps that do not limit delivery | "trying to optimize within the noise not only doesn't help, it hurts" | *Necessary but Not Sufficient* (508), where he credits Deming; "Freezing projects" (7:15); 2006 article |

"Within the noise" has two uses in these sources. Deming's is about adjusting a stable
process in reaction to ordinary variation, which increases the variation. Goldratt extends it
to planning and scheduling: precision finer than the variation is wasted, so optimise only
the constraint. E46 uses Goldratt's. The step to AI tools and code review is ours.

The talk transcripts are machine-made (Whisper) and write "bed" for "bad" in places. Only
sentences without such errors are quoted.

## Which conflict is the core (decided by the owner, 16 December, question 20)

The core is the first row below. The owner's conflict of 7 December is unchanged and sits
under it as the reviewer's version. The second row is drawn as a separate conflict about the
approval rule; that drawing is an adaptation, and the owner has not worded it.

| Conflict | Goldratt's words | Fit with the tree |
|---|---|---|
| Judge by local impact, or don't | He calls it "the core conflict that we found true for any organization today", from the managers' point of view. Control cost: "I must judge according to local impact". Protect sales: "you cannot anymore judge by local impact". In production it becomes efficiencies against flow (`NandS/03`, 0:00 to 8:15) | R13 judges the team by output and R11 judges each engineer by their own work. Both are local measures |
| Change fast, or stay reliable | The software vendors' core conflict: implement what customers want "as soon as possible", and "don't implement changes that will jeopardize the ability to deliver" (`NandS/07`, 15:50 to 17:00) | The approval gate (R3), and the objective "ship more value per week without shipping more breakage" |

He gives both as a core conflict: the first for any organization, the second for ERP vendors
and integrators in the 1990s. He also says analyses of one company from different points of
view must give the same answer (`NandS/03`, 0:24 to 0:40). These passages do not show how the
two would merge for a software company.

In "How to change organizations holistically" (20:42 to 22:20) he names three levels of a core
problem: the cause of the symptoms, the conflict that keeps the cause in place, and the wrong
assumption under the conflict. R23 (each part is judged by its own numbers), which causes R13
and R11, is the candidate for the first level. The assumption he
attacks in production is that an idle resource is a major waste.

## Not explained by these authors

- C48, agent-written code being more complex than an engineer would write.
- C47 and E41, old technical debt becoming cheap to clear.
- Code produced faster than any person can read it. The nearest case is Deming on routine
  inspection, and his answer is to stop depending on inspection.

## Not used, and why

- The Poppendieck books, *This is Lean* and Ohno's *Workplace Management* are in the library
  as `.kfx-zip` files that `ebook-convert` does not open here.
- Little (1961), Kingman (1961) and Goodhart (1975) are not in the library folders checked.
  The tree uses Reinertsen for the queueing argument.
- The owner's SilverBullet library (`Areas/TOC Library`) was read in part on 16 December:
  the pages on conflicts and four talks, a keyword search of nine insight topics, and the
  opening of the *Agile Management for Software Engineering* page. Its summaries are written
  by a bot, so anything used here was checked against the transcript first.
