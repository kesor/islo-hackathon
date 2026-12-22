# Skill audit, merged (7 December 2026)

Eleven agents applied all 24 project skills to every item each skill covers. Each agent
checked against the tree at commit 179c3, after another session's overnight pass, which
also ran a skill loop (`loop-report.md`). Reports were then re-checked against that tree.
The total is 460 findings: 236 fix, 200 consider, 24 question. They cover 269 distinct
entities, links, open reservations, cloud boxes, pitch sections and page areas. The
per-file reports have the rule broken and the exact replacement text for each finding.
The index at the end lists every key with its findings.

| Report | Skills | fix | consider | question |
|---|---|---|---|---|
| `entities.md` | entity-formulation, split-symptom-by-cause | 16 | 19 | 3 |
| `links-a.md`, `links-b.md` | clr-audit | 68 | 31 | 6 |
| `measurements.md` | prediction-first, settling-measurement, metric-design | 50 | 39 | 2 |
| `evidence-entities.md`, `evidence-links.md` | evidence-grading, citation-verify | 24 | 19 | 5 |
| `structure.md` | crt-construction, narrowest-point, toc-reasoning, diagnosis-discipline, crt-data-check | 27 | 34 | 2 |
| `cloud.md` | evaporating-cloud | 11 | 3 | 1 |
| `pitch.md` | pitch-claims-table, tree-pitch-sync, pitch-diagnosis, spin-video-script, short-video-hook | 0 | 41 | 0 |
| `page.md` | causal-graph-html, crt-graph-layout, crt-reservation-round-trip | 5 | 5 | 1 |
| `research-gaps.md` | research-fold-in, source-extraction | 35 | 9 | 4 |

## Applied on 7 December 2026

These were factual errors checked against the source before editing, plus three
settling measurements whose drop rule pointed at the wrong link.

- Octoverse: merged PRs "more than tripled" against two years earlier, not one year
  (`research/html/octoverse-2026.html`). Fixed on C2, the Story, the Evidence table, and
  pitch lines 28, 119 and 262.
- Anthropic skills trial: the control group scored 67%, not 65%. The lowest pattern was
  iterative AI debugging at 24%; delegation scored 39%. Read on Anthropic's page through
  a summarising fetch; the page is not saved in `research/`. Fixed on E16, C2 > E16,
  E17's evidence, E18's evidence and the Evidence table.
- Bacchelli and Bird 2013: 798 is the count who agreed (91%), not the sample. 716 (82%)
  said the second thing. The managers numbered 165, not 915. Fixed on C5, the Evidence
  table and the pitch table.
- E21: the review's words are "can nitpick ad infinitum", not "will always find
  something" (`reviews/2026-12-03-evgeny-partial.md:197`).
- Quote corrections: R10 ("as soon as they are funded", handbook 3966); U11 (the DORA
  sentence now parses); C24 > E8 (CodeRabbit timestamp 00:26:57).
- Holt and Boyd (handbook 34812) on E24 > E22: "six months or longer" and 15
  engineer-hours. On O:E24 > E22, Kendall is removed as a source of the waiting-for log.
- E1 and the Evidence table: CircleCI covers "thousands of teams", not 22,000
  organisations.
- Accelerate: 23,000+ responses from 2,000+ organisations.
- U9 > U12: replaced the removed Faros 2025 claim with Faros's own 2026 wording.
- O:E1 > E11: replaced the Honeycomb podcast figures with the blog's (2.5x PRs, incidents
  1.7x then 2.9x).
- Drop rules: O:C3 > E11 and O:E1 > E11 named the wrong link. O:E22 > U1 dropped the link
  on the result that supports it.

## The owner's decisions, ranked

1. **Core conflict.** The cloud fails "If D exists, then C cannot": its D and D′ both
   hold today. The note added overnight offers a pair that fails the same test. A
   three-cloud check from two independent UDE sets (U1, U11, U14 and U8, U11, U14) gives
   one generic cloud. In it, the same person's hour goes to their own planned work
   first, or to a teammate's change first. C5 (review capacity) becomes an assumption.
   Replacement text is in `cloud.md`. This matches the owner's ranking of scheduling over
   capacity.
   **Decided 7 December 2026.** The owner chose a narrower want 2: before starting new
   work, or a new agent session on existing work, engineers do the pending reviews; nobody
   is expected to drop work in progress. Need 1 became one task with full attention from
   start to finish. Applied to `CLOUD` and the Core conflict tab. Open: no tree entity for
   want 2 yet, and "who is doing the reviews?" is left to the solution. Later the same day:
   C25 added for want 2, C8 reworded (the views exist but are drowned in noise), C26
   added (requests by direct message to one person), links C8 > C15, C25 > E22, C26 > U1.
2. **No core cause; E3 is the narrowest point.** With U3 counted as an indicator, 13
   UDEs remain. 16 of 29 entry points reach 80% of them even with loops removed. E3, the
   queue, is where the capacity and scheduling branches meet. The page still divides by
   14 (`structure.md`).
3. **Joins.**
   - E3 and E8 are `joint`, but their link texts call single causes sufficient.
   - E8 joint would make it absent at maturity levels 0–2, because C24 is level 3.
   - Nine links say a cause works only together with another entity, while their
     targets are `contrib` (`links-a.md`, `links-b.md`).
4. **Splits.**
   - U13 into rounds per PR and wait per round. He et al. measured rounds flat while
     the time from first review to merge rose about 20% (`entities.md`,
     `research-gaps.md`).
   - U11 into a rate and a count, with a falsifier of E11's own.
   - E18 per the handbook notes.
5. **Level or trend in U1, U13 and E3** (question 1 below).
6. **Rewordings that did not reach their links.**
   - E14 (now "branch stays open longer"): E1 > E14, E14 > U13 and E14 > E11 still
     argue through conflicts.
   - C23: C23 > U9 and its falsifier still cite the merge queue.
   - E13: E13 > E2 still calls it a branch count.
   - E2: the ifText of three links.
   - R2 > E3 still says "no cap".
7. **R2 and its cluster still describe R2 by the fixes it lacks** (owner, turnaround,
   cap, rota). C5 > U8 names a rota as an injection. R2's rewording from review 2 is
   still pending.
8. **People-scoring measures.** Eleven measurements still read named people, mostly
   around U8. So does the `metric-design` skill's own load measure
   (`measurements.md`).
9. **R6 > R3.** Intercom (4_VQBbs2iQA 00:16:41) and CodeRabbit both report passing SOC 2
   without per-PR human approval. Nobody reports this for PCI DSS 6.5.1
   (`research-gaps.md`).
10. **Faros 2025 "+91% review time" is elapsed time, used as reviewer effort** on five
    links. The only touch-time figure, from LinearB, runs the other way: 194 minutes for
    AI PRs against 252 for manual ones (`research-gaps.md`).
11. **Review tab change list** mixes the 3 December and 7 December baselines. 15 newer
    entities show as "reworded" with wording the reviewer never saw (`page.md`).
12. **Pitch and Story** still tell the capacity version. Four steps of Version A are not
    tree links. Faros 2025 figures are used where 2026 exists (`pitch.md`, 41 items).
13. **Loop flag.** U2 > E19 is flagged as a loop but closes no cycle.

## Questions for the owner

1. U1, U13 and E3 each say both "measured in days" and "rose against last year". At
   level 0 nothing makes the wait rise. Keep the level (waiting predates AI) or the
   trend?
2. U12 covers paying for AI without a gain. Should the tree hold the level-0 case
   (tools paid for and unused, like the $600 budget used at 10%)? Today U12's causes are
   all level 2.
3. Three quotes attributed to review 1 are not in the review file: "someone starts
   yelling and pressuring people" (U13 > U6), "a major reason for delays" (E1 > E14;
   the file says "a major cause of delay") and "many pings" (C14 > U4). Your words from
   elsewhere, or remove?
4. C6: GitHub's current docs show no "1 September 2026" preview for Copilot approvals.
   They say approvals are off by default and configurable. Where did the date come from?
5. Team-addressed review requests on your teams: do they wait longer (diffusion of
   responsibility) or get picked up faster (pooling)? (C11 > U1)
6. Does your pending answer on E1 > E2 (holds only where reviewers read every line) also
   apply to C7, E7, E13, C14 and C24 > E2?
7. Review 1 said reviewer minutes per PR fell where agents review. E7 (reviewer minutes
   rise) and U2 > E7 claim the opposite. What does E7 measure on your teams?
8. Do teams at maturity 0–1 treat "own planned work first" as a need, or do some
   already plan review time? This decides whether the replacement cloud applies to them.
9. Agent PRs that nobody picks up, or that reviewers avoid ("then it becomes my
   problem", LinearB). Add an entity?
10. Manual QA and testing as a second bottleneck (four sources). The tree has CI but no
    QA stage. Add one?
11. Which file versions did reviews 1 and 2 read? The page audit assumed 8c9c4 for
    review 1.

## Index of findings by key

| Key | Findings | Reports |
|---|---|---|
| `N:C1` | 1 consider | entities |
| `N:C11` | 1 consider | structure |
| `N:C12` | 1 consider | entities |
| `N:C13` | 1 fix, 1 consider | evidence-entities, structure |
| `N:C14` | 1 consider | structure |
| `N:C15` | 1 fix, 1 consider | measurements, structure |
| `N:C16` | 1 fix, 1 consider | structure |
| `N:C17` | 1 consider | structure |
| `N:C18` | 1 consider | structure |
| `N:C19` | 1 consider | structure |
| `N:C2` | 1 fix, 1 consider | evidence-entities, measurements |
| `N:C21` | 1 consider | structure |
| `N:C23` | 1 fix, 4 consider, 1 question | entities, evidence-entities, measurements, research-gaps, structure |
| `N:C3` | 1 fix, 1 consider | measurements, research-gaps |
| `N:C5` | 4 fix | evidence-entities, measurements, research-gaps, structure |
| `N:C6` | 1 fix, 1 consider, 1 question | entities, evidence-entities, structure |
| `N:C7` | 2 consider | entities, structure |
| `N:C8` | 2 fix, 1 consider | measurements, structure |
| `N:C9` | 1 fix | measurements |
| `N:E1` | 1 fix | evidence-entities |
| `N:E10` | 2 consider | entities, structure |
| `N:E11` | 1 fix | entities |
| `N:E12` | 2 fix, 1 consider | entities, measurements, structure |
| `N:E13` | 1 fix, 2 consider | entities, measurements, structure |
| `N:E14` | 1 fix, 2 consider | evidence-entities, measurements, structure |
| `N:E15` | 1 fix | entities |
| `N:E16` | 3 fix, 2 consider | entities, evidence-entities, measurements, research-gaps |
| `N:E17` | 2 fix | entities, research-gaps |
| `N:E18` | 2 fix | entities, research-gaps |
| `N:E19` | 2 fix, 2 consider | entities, research-gaps, structure |
| `N:E2` | 1 fix, 1 consider | entities, measurements |
| `N:E20` | 1 consider | entities |
| `N:E21` | 2 fix, 1 consider | entities, evidence-entities, research-gaps |
| `N:E22` | 1 consider | measurements |
| `N:E23` | 1 fix, 1 consider | entities, structure |
| `N:E24` | 1 fix, 1 consider | measurements, research-gaps |
| `N:E3` | 1 fix, 1 consider | entities, links-a |
| `N:E7` | 3 fix | entities, measurements, research-gaps |
| `N:E8` | 3 fix, 1 consider | entities, links-a, research-gaps, structure |
| `N:E9` | 1 fix, 1 consider | entities, measurements |
| `N:R1` | 1 fix, 1 question | research-gaps, structure |
| `N:R10` | 1 fix | evidence-entities |
| `N:R2` | 5 fix, 1 consider, 1 question | entities, evidence-entities, research-gaps, structure |
| `N:R3` | 2 fix | entities, structure |
| `N:R6` | 3 fix | evidence-entities, research-gaps |
| `N:R7` | 1 fix, 3 consider | entities, evidence-entities, research-gaps, structure |
| `N:R8` | 1 fix | research-gaps |
| `N:R9` | 1 fix, 1 question | research-gaps, structure |
| `N:U1` | 1 fix, 1 consider, 2 question | entities, measurements, research-gaps |
| `N:U10` | 2 fix, 1 consider | entities, measurements, research-gaps |
| `N:U11` | 2 fix, 2 consider | entities, evidence-entities, measurements, research-gaps |
| `N:U12` | 1 consider, 1 question | entities, measurements |
| `N:U13` | 2 fix, 1 consider | entities, measurements, research-gaps |
| `N:U14` | 1 consider | measurements |
| `N:U2` | 1 fix, 3 consider | entities, measurements, research-gaps, structure |
| `N:U3` | 1 fix, 1 consider | entities, measurements |
| `N:U4` | 1 fix, 2 consider | entities, measurements, structure |
| `N:U5` | 3 consider | entities, measurements, structure |
| `N:U6` | 2 fix, 1 consider | entities, measurements, research-gaps |
| `N:U7` | 2 fix, 1 consider | entities, measurements, research-gaps |
| `N:U8` | 3 fix | entities, measurements, research-gaps |
| `N:U9` | 2 fix | entities, measurements |
| `L:*` | 1 fix, 1 question | measurements |
| `L:*Reviewer report (21 links), O:*Reviewer (7 texts)` | 1 consider | evidence-links |
| `L:C11>U1` | 1 question | links-b |
| `L:C12>E20` | 1 consider, 1 question | evidence-links, links-a |
| `L:C13>E21` | 1 fix | links-b |
| `L:C13>U6` | 1 consider | research-gaps |
| `L:C14>U4` | 1 question | evidence-links |
| `L:C15>U4` | 1 fix, 1 consider | links-b, measurements |
| `L:C16>U2` | 1 fix | structure |
| `L:C17>U5` | 1 fix | measurements |
| `L:C18>U11` | 1 fix | links-b |
| `L:C19>U12` | 1 fix | links-b |
| `L:C1>E1` | 1 fix | links-a |
| `L:C1>E23` | 1 consider | links-b |
| `L:C1>U5` | 1 consider | measurements |
| `L:C20>E11` | 1 consider | links-b |
| `L:C20>U13` | 1 fix | measurements |
| `L:C21>E11` | 1 fix, 2 consider | evidence-links, links-b, measurements |
| `L:C22>U1` | 1 fix | links-b |
| `L:C22>U13,C23>U9,C14>U4,C20>U13` | 1 consider | links-b |
| `L:C23>U9` | 1 fix, 1 consider | evidence-links, links-b |
| `L:C24>E2` | 1 fix | links-b |
| `L:C24>E8` | 2 fix | evidence-links, links-b |
| `L:C2>E1` | 1 fix, 1 consider | links-a, measurements |
| `L:C2>E16` | 2 fix, 1 consider | evidence-links, links-a |
| `L:C2>E17` | 2 consider | evidence-links, links-a |
| `L:C2>E18` | 1 fix | links-b |
| `L:C2>U2` | 1 consider, 1 question | links-a, measurements |
| `L:C3>E11` | 1 fix | links-a |
| `L:C3>E8` | 2 consider | links-a, research-gaps |
| `L:C5>E2` | 2 fix | links-a, measurements |
| `L:C5>U8` | 2 fix | links-a, structure |
| `L:C7>E18` | 2 fix | links-b, measurements |
| `L:C7>E2` | 3 fix, 1 consider | evidence-links, links-b, measurements, research-gaps |
| `L:C7>E2,E7>E2,E13>E2,C14>E2,C24>E2` | 1 question | links-b |
| `L:C8>E22` | 2 fix, 1 consider | links-b, measurements, structure |
| `L:C8>U4` | 1 fix | structure |
| `L:C9>U4` | 2 fix | links-a, measurements |
| `L:E11>U11` | 1 fix | links-a |
| `L:E12>U7` | 1 fix, 1 consider | links-a, measurements |
| `L:E12>U9` | 1 consider | measurements |
| `L:E13>E14` | 1 fix | links-a |
| `L:E13>E18` | 1 fix, 1 consider | links-a, structure |
| `L:E13>E2` | 1 fix | links-b |
| `L:E13>E22` | 1 fix, 1 consider | links-b, measurements |
| `L:E14>E11` | 2 fix | links-b, measurements |
| `L:E14>U13` | 2 fix | links-b |
| `L:E14>U7` | 1 fix | links-a |
| `L:E14>U9` | 1 fix | links-a |
| `L:E15>E8` | 1 fix, 1 consider | links-a, structure |
| `L:E17>C5` | 1 fix | links-a |
| `L:E18>E11` | 1 fix, 1 consider | links-b, measurements |
| `L:E18>E15` | 2 fix | links-b, structure |
| `L:E18>E16` | 1 consider | links-b |
| `L:E19>U6` | 1 consider | links-b |
| `L:E1>E11` | 1 fix | links-a |
| `L:E1>E14` | 1 fix, 1 question | evidence-links, links-b |
| `L:E1>E2` | 1 fix | links-a |
| `L:E1>E2,L:E3>U1,L:U5>U2,L:U2>E7,L:C3>E11,L:U1>E13,L:E1>U3,L:` | 1 consider | evidence-links |
| `L:E1>U3` | 1 fix | links-a |
| `L:E20>E1` | 1 consider | links-a |
| `L:E21>U13` | 1 consider | research-gaps |
| `L:E22>E3` | 1 fix | links-b |
| `L:E22>U1` | 1 fix, 1 consider | evidence-links, structure |
| `L:E22>U13` | 1 consider | structure |
| `L:E23>U10` | 1 consider | links-b |
| `L:E24>E18` | 1 fix | links-b |
| `L:E24>E22` | 1 fix | evidence-links |
| `L:E3>E9` | 1 consider | links-a |
| `L:E3>U1` | 2 fix, 1 consider | links-a, measurements, research-gaps |
| `L:E7>E2` | 2 fix, 1 consider, 1 question | evidence-links, links-b, research-gaps |
| `L:E7>U13` | 2 fix | links-b, research-gaps |
| `L:E7>U8` | 2 fix | links-a, measurements |
| `L:E8>E7` | 2 consider | measurements, structure |
| `L:E8>U13` | 1 fix | links-b |
| `L:E9>E10` | 2 consider | links-a |
| `L:E9>E11` | 1 fix, 1 question | research-gaps |
| `L:E9>U6` | 1 fix | links-a |
| `L:R10>E13` | 1 fix | links-b |
| `L:R10>E24` | 1 fix, 1 consider | links-b, structure |
| `L:R1>E1` | 1 fix, 1 consider | links-a, research-gaps |
| `L:R1>E13` | 1 consider | links-a |
| `L:R2>E22` | 2 fix | measurements, structure |
| `L:R2>E3` | 2 fix, 1 consider | links-a, measurements, structure |
| `L:R2>U14` | 2 fix | links-b, structure |
| `L:R3>E2` | 2 fix | links-a, measurements |
| `L:R3>U8` | 2 fix, 1 consider | links-a, measurements, structure |
| `L:R4>E15` | 1 consider, 1 question | links-a, structure |
| `L:R4>U2` | 1 fix, 1 consider | links-a, measurements |
| `L:R6>R3` | 1 consider, 1 question | links-a, research-gaps |
| `L:R7>R3` | 1 consider | links-a |
| `L:R8>E20` | 1 fix, 1 consider | evidence-links, links-a |
| `L:R9>R2` | 2 fix | links-b, structure |
| `L:U11>U12` | 1 fix | links-a |
| `L:U13>U4` | 1 consider | links-b |
| `L:U13>U5` | 1 consider | links-b |
| `L:U13>U6` | 1 fix, 1 consider, 1 question | evidence-links, links-b, research-gaps |
| `L:U13>U9` | 1 consider | measurements |
| `L:U1>E13` | 1 fix | links-a |
| `L:U1>E14` | 1 fix | links-a |
| `L:U1>U10` | 1 fix | links-a |
| `L:U1>U14` | 1 fix, 1 consider | evidence-links, structure |
| `L:U1>U4` | 2 fix | links-a, structure |
| `L:U1>U5` | 1 fix | links-a |
| `L:U2>E19` | 2 fix | links-b, structure |
| `L:U2>E19,U6>E19,E19>U6` | 1 consider | links-b |
| `L:U2>E7` | 2 fix, 1 question | links-a, measurements, research-gaps |
| `L:U2>E9` | 1 consider | links-a |
| `L:U2>U6` | 1 consider | links-a |
| `L:U4>U10` | 2 fix | links-b, measurements |
| `L:U5>U2` | 2 fix | links-a, research-gaps |
| `L:U5>U2,L:U2>E7,L:U2>E9` | 1 consider | evidence-links |
| `L:U6>E19` | 1 consider | links-b |
| `L:U8>E17` | 1 fix | links-a |
| `L:U9>U12` | 1 fix, 2 consider | evidence-links, links-a, measurements |
| `O:*` | 1 fix | measurements |
| `O:13 reviewer-report-only links` | 1 consider | links-b |
| `O:16 links with undrawn reversals` | 1 fix | links-b |
| `O:C11>U1` | 1 fix, 1 consider | links-b, measurements |
| `O:C13>U6` | 1 consider | measurements |
| `O:C21>E11` | 1 consider | measurements |
| `O:C22>U1` | 1 consider | measurements |
| `O:C22>U13` | 1 consider | measurements |
| `O:C23>U13` | 1 fix | measurements |
| `O:C23>U13,O:C24>E2,O:C20>E11,O:C20>U13,O:R3>E2` | 1 consider | evidence-links |
| `O:C23>U2` | 1 fix | measurements |
| `O:C24>E2` | 1 fix | research-gaps |
| `O:C24>E8` | 1 fix | measurements |
| `O:C3>E8` | 1 fix | measurements |
| `O:C8>E22` | 1 fix | measurements |
| `O:E13>E22` | 1 fix | measurements |
| `O:E14>E11` | 1 fix | measurements |
| `O:E15>U13` | 2 consider | measurements, research-gaps |
| `O:E16>U13` | 1 fix | measurements |
| `O:E1>E11` | 1 fix, 1 consider | evidence-links, measurements |
| `O:E22>E3` | 1 consider | measurements |
| `O:E22>U1` | 1 fix | measurements |
| `O:E24>E18` | 1 fix | measurements |
| `O:E24>E22` | 1 fix, 1 consider | evidence-links, measurements |
| `O:E7>U13` | 1 fix | measurements |
| `O:E7>U8` | 1 fix | measurements |
| `O:E8>U13` | 1 consider | measurements |
| `O:R10>E24` | 1 consider | measurements |
| `O:R2>E22` | 1 fix | measurements |
| `O:R2>U14` | 1 consider | structure |
| `O:R3>E2` | 1 fix | measurements |
| `O:R4>U2` | 1 consider | measurements |
| `O:U13>U6` | 1 consider | measurements |
| `O:U1>U14` | 1 consider | measurements |
| `O:U8>E17` | 1 fix | measurements |
| `O:conference-only links` | 1 consider | links-b |
| `CLOUD` | 7 fix, 2 consider | cloud |
| `EV:Anthropic, How AI assistance impacts the formation of cod` | 1 fix | evidence-entities |
| `EV:Bacchelli and Bird, Expectations, Outcomes, and Challenge` | 1 fix | evidence-entities |
| `EV:CircleCI, 2026 State of Software Delivery` | 1 fix | evidence-entities |
| `EV:Early-Stage Prediction of Review Effort in AI-Generated P` | 1 consider | evidence-entities |
| `EV:Forsgren, Humble and Kim, Accelerate (2018)` | 1 fix | evidence-entities |
| `EV:GitHub Octoverse 2026` | 1 fix | evidence-entities |
| `EV:Maddila et al., Nudge: Accelerating Overdue Pull Requests` | 1 question | evidence-entities |
| `EV:Silic and Back, Shadow IT (2014); EV:Brynjolfsson, Chanda` | 1 fix | evidence-entities |
| `PITCH:A-close` | 1 consider | pitch |
| `PITCH:A-implication` | 4 consider | pitch |
| `PITCH:A-need-payoff` | 1 consider | pitch |
| `PITCH:A-problem` | 4 consider | pitch |
| `PITCH:A-situation` | 3 consider | pitch |
| `PITCH:B-implication` | 2 consider | pitch |
| `PITCH:B-obvious-answers` | 2 consider | pitch |
| `PITCH:B-problem` | 4 consider | pitch |
| `PITCH:C-implication` | 1 consider | pitch |
| `PITCH:Why the obvious answers don't close it` | 1 fix | research-gaps |
| `PITCH:delivery-notes` | 1 consider | pitch |
| `PITCH:header` | 1 consider | pitch |
| `PITCH:live-meeting` | 1 consider | pitch |
| `PAGE:EDGES` | 1 fix | links-a |
| `PAGE:Evidence` | 1 fix, 1 consider | research-gaps |
| `PAGE:checks-base` | 1 fix | structure |
| `PAGE:checks-core-cause` | 2 fix | structure |
| `PAGE:checks-loops` | 1 consider | structure |
| `PAGE:checks-narrow-point` | 1 consider | structure |
| `PAGE:cloud` | 4 fix, 1 question | cloud |
| `PAGE:evidence Anthropic` | 1 fix | evidence-links |
| `PAGE:evidence Bacchelli` | 1 fix | evidence-links |
| `PAGE:evidence Octoverse` | 1 fix | evidence-links |
| `PAGE:loop names` | 1 fix | links-a |
| `PAGE:review` | 1 consider | cloud |
| `PAGE:review-changes` | 2 fix, 1 question | page |
| `PAGE:review-export` | 1 consider | page |
| `PAGE:review-glossary` | 1 fix | page |
| `PAGE:review-layers` | 1 consider | page |
| `PAGE:review-sessions` | 2 consider | page |
| `PAGE:story-conflict` | 1 consider | pitch |
| `PAGE:story-cost` | 1 consider | pitch |
| `PAGE:story-does-not-claim` | 1 consider | pitch |
| `PAGE:story-not-settled` | 1 consider | pitch |
| `PAGE:story-objective` | 1 consider | pitch |
| `PAGE:story-problem` | 1 consider | pitch |
| `PAGE:story-review-first-reading` | 1 consider | pitch |
| `PAGE:story-same-person` | 1 consider | pitch |
| `PAGE:story-scope` | 1 consider | structure |
| `PAGE:story-sidebar` | 2 consider | pitch |
| `PAGE:story-triage` | 1 consider | pitch |
| `PAGE:story-what-changed` | 1 consider | pitch |
| `PAGE:story-what-we-see` | 2 consider | pitch |
| `PAGE:story-why-some-teams` | 1 consider | pitch |
| `PAGE:story-why-system-responded` | 1 consider | pitch |
| `PAGE:tree-layout` | 2 fix, 1 consider | page |
| `SKILL:narrowest-point` | 1 consider | structure |
