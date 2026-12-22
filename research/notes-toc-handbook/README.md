# TOC Handbook notes

Source: Cox and Schleier (eds.), *Theory of Constraints Handbook* (McGraw-Hill 2010),
text in `../text/cox-schleier-2010-toc-handbook.txt`. Line numbers in all notes refer to
that file. Six readers covered the chapters on projects, the thinking processes, daily
management, measures and buy-in, services, and strategy and complex organisations,
7 December 2026. Chapters 7–12 (production and supply chains), 22, 26–27 and 31–32 were
not read.

| File | Chapters |
|---|---|
| `part1-projects-multitasking.md` | 1–6: project management, critical chain, multitasking |
| `part2-thinking-processes.md` | 23, 25: CRT and cloud method, CLR appendix, 17 defects found in the tree |
| `part3-daily-mgmt-personal.md` | 24, 38: daily management, personal productivity |
| `part4-measures-buyin.md` | 13–15, 20, 21: measures, layers of resistance, flow in sales |
| `part5-services.md` | 28–30: services, professional services, customer support |
| `part6-strategy-complex.md` | 16–19, 33–37: strategy, complex organisations |

All evidence in these chapters is practitioner opinion, worked examples or consultant
case reports without control groups. None is about software review. The book has no
measured data on multitasking alone.

## Where the readers agree

- Multitasking is an effect of policy, not a root cause and not a UDE: utilisation
  measures (Walker, 2904), releasing work as soon as it is funded (Budd and Cerveny,
  3966), no limit on open work, being measured on one's own tasks (Realization, 5126).
  Nobody can tell people to stop multitasking; the policies have to change.
- The damage in a review setting is the wait at each hand-off, not longer work: a review
  takes minutes, and the returned request waits behind whatever the person picked up
  meanwhile (Herman and R. Goldratt, 21121; relay-runner rule, 36731).
- One measurement settles the capacity branch against the scheduling branch: for every
  late PR, record what it was waiting for and count the reasons weekly (Scheinkopf 26888,
  Barnard 16154, Kendall 19540–19546).

## Applied to the tree, 7 December 2026

- E24 (several items open at once, moving between them), R9 (reviews live only in
  GitHub or GitLab, own tickets in the tracker and at stand-up; reworded the same day as a
  condition, because the owner says filing every review by hand is too much ceremony, a
  reasonable trade-off and not a policy to reverse), R10 (each engineer decides alone how much to
  keep open). Links R9 > R2, R10 > E24, R10 > E13, E13 > E24, E24 > E22, E24 > E18. Loop
  U1 > E13 > E24 > E22 > U1. All new links carry open reservations; E24 > E22 carries the
  waiting-for log as its settling measurement.
- Method citations: reversal is the "house on fire" reservation in Cox, Blackstone and
  Schleier (2003, handbook Appendix B, 28470); Scheinkopf's core-problem threshold is 80%
  in 1999 and "say 70 percent or more" in 2010 (27376).

## Proposed, not applied (owner's decision)

Ranked by how much they change what a reviewer sees.

1. Core conflict cloud fails Scheinkopf's check "If D exists, then C cannot" (26962):
   its D and D′ coexist today. Rewrite both around the same people's hours: producing
   changes vs reviewing every change (part 2, defect 13). Cross-check with a three-cloud
   derivation from U1, U11 and U14 (part 2, 5.3). The reviewer's dilemma "review now vs
   finish my own task" (part 3) is the U1 cloud.
2. UDE set: 14 is above Scheinkopf's 6–12 (27364). U3 is not undesirable on its own merit;
   U2, U4, U5 are intermediate; U12 overlaps U9 and U11. Target 9–10 (part 2, defects 1–4).
3. Entities with causes written inside them ("so", "because"), compound entities, and
   absence wording (part 2, defects 5–9): E13, E22, C22, C11 with R2, C8, C16, C19, E2.
   E2 could split into a ratio case and a reading-volume case, matching review 2.
4. 28 entry points for 14 UDEs; most reach nearly every UDE through one 17-entity cycle,
   so the 70–80% rule cannot pick a core problem. Merge C1+C2+C12 and C3+C20+C21; move
   C18 and C19 outside the tree (part 2, defect 10).
5. A communication CRT for the pitch: the cloud's objective, the core conflict, and 6–10
   UDEs through the fewest entities (Mabin and Davies, 22838).
6. Review page: Goldratt-Ashlag's finer list (ch 20) has a layer "the problem is out of my
   control" that the page never asks about (part 4).
7. Ronen and Pass (ch 28): entries for work arriving without a full kit (review spent on
   intent questions) and "he who shouts louder, wins" (30394) as the rule that orders the
   review queue, which is U4 (part 5).

## Applied later the same night (skill loop pass)

- The multitasking cluster (E24, R9, R10 and six links) is committed, given reverse
  checks, a drop rule on every open reservation, and a Review session, so a reviewer
  now sees it.
- Defect 13 (the cloud's D and D′ coexist) is recorded on the Core conflict tab with
  the corrected pair and the three-cloud cross-check. It is still the owner's call.
- Defect 5 (entities carrying their cause) is largely fixed. Fourteen entities were
  split and the mechanism moved into the link's `su` or `ad` field.
- Defect 17 (the stale link count) no longer applies: counts in prose are computed.
- `research/skill-audit/loop-report.md` has the full pass, including which proposals
  from this folder were applied and which wait for the owner.
