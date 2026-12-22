# CLR audit of links 63 to 123 (`clr-audit`)

Skill: `.agents/skills/clr-audit/SKILL.md`, with the CLR notes in
`research/notes-toc-handbook/part2-thinking-processes.md` §1.8 (CLR list, levels and order)
and §1.7 (loops). Data: `/tmp/crt-dump.json` regenerated from `index.html` at commit 179c3
(7 December 2026); EDGES index 62 to 122 (page ids L63 to L123). This version replaces the
first pass, which was written against the tree before commits ee961..179c3.

## Summary

61 links checked on all ten fields (if, because, and the eight CLR checks), the join of the
target entity, the loop flag, and the OPEN record. 46 of the 61 links carry an open
reservation; 15 have none. The commits since the first pass fixed 13 of its findings
(clarity definitions on E16>U13, E7>U13, U13>U9 and U4>U10; insufficiency text on E16>U13,
E7>U13 and R10>E13; the E13 split, which removes the tautology on E13>E24; the E21 split;
30 of 31 "none plausible" reversal texts). 50 findings remain or are new: 30 `fix`, 17
`consider`, 3 `question`. The three that matter most:

1. `L:U2>E19` still carries `loop:true` but closes no cycle: E19's only outgoing link is
   E19>U6, and no path leads from E19 back to U2. Its rv names "E19 to U5", which is not in
   EDGES.
2. Su texts that make a cause sufficient only together with another tree entity (C7>E2 with
   E13, C24>E2 with C5, C7>E18 with E2, R10>E13 with U1, R10>E24 with E13, R2>U14 with U1 or
   U13, U13>U4 with C8, C9 or C15, C21>E11 with E9) describe the handbook's "conceptual
   and" (28468), but every one of those targets has join `contrib`. In the other direction,
   E3 and E8 are `joint` while E22>E3 and C24>E8 call their cause sufficient.
3. The rewordings of E14 ("An open branch stays open for longer before it merges") and C23
   ("waits for a CI run", merge queue removed) left link texts that still describe the old
   entities: E1>E14, E14>U13 and E14>E11 still say "E14 is conflicts"; C23>U9 still argues
   from the merge queue.

Confirms the handbook notes: the E18 split (§4.1) would remove the tautology on C2>E18 and
E24>E18; the R2 split (§4.1) is needed for R9>R2; moving C18 and C19 out of the tree (defect
10) also removes a tautology (C18>U11) and a contradiction (C19>U12). §1.7's balancing-loop
note is confirmed by the rv of U13>U6. Contradicts nothing in those notes.

## Findings by link

### Loop flags

- **L:U2>E19** (fix). `loop:true`, but no path runs from E19 back to U2 (checked by
  traversal of EDGES at 179c3). rv: "the norm caused the size, which is E19 to U5. Both
  directions are the same loop"; E19>U5 does not exist. Rule: "if both directions run, the
  link is a loop and is drawn as one." Action: add E19>U5 with if "If a large pull request
  is what normal looks like, then authors add work to an open branch rather than open a new
  one", or remove `loop:true` and change rv to "Reverse: the norm keeps PRs large (E19 to
  U5). Not drawn; test by asking reviewers for a normal PR size two quarters apart and
  comparing with the median."
- **L:E7>E2** (fix). rv: "demand above capacity makes each review longer, because
  reviewers juggle more. Also true, and it is the same loop read backwards." The drawn loop
  runs E2>E3>U1>U5>U2>E7; juggling is a different arrow, E2>E7, not drawn. Replace rv with
  "Reverse: a reviewer with more requests than hours juggles them and takes longer per PR
  (E2 to E7). Not drawn. Test: reviewer active minutes per PR in weeks with a long and a
  short queue, at the same PR size; if minutes rise with the queue, draw E2>E7." pe "neither
  falls when hiring stops" has no measurement; replace with "If this loop runs, a quarter in
  which median PR size falls is followed by a shorter queue at the same arrivals."
- **L:E14>U13** (fix). rv "That is U1 > E14 in the other direction"; the reverse of E14>U13
  is U13>E14, not drawn. Replace with "Reverse: a long T2 keeps the branch open longer (U13
  to E14). Not drawn; U1>E14 is the same mechanism for the first wait. Test: branch age at
  merge against T2, at the same PR size."
- **L:E13>E22** (consider). Flagged loop. Its if ("a pull request handed to that person
  waits behind what they picked up") is nearly the if of E24>E22 ("waits behind whatever
  they picked up meanwhile"), and E13>E24>E22 is drawn. Two loops now carry one mechanism:
  U1>E13>E22>U1 (rv here) and U1>E13>E24>E22>U1 (rv on E13>E24). Delete E13>E22, or say in
  its ad what it carries that E24 does not.

### Joins and sufficiency

- **L:C7>E2** (fix). su "Contributing. It needs authoring per person to rise (E13) to cut
  capacity." Rule: insufficiency "is where joint causes are discovered, and the handbook
  ties it to the conceptual 'and'". E2 join is `contrib`. Action: mark C7 and E13 as a joint
  pair into E2 (the page has one join per node; add a per-pair join), or change su to "Not
  alone: lowers review hours only where new work starts while PRs wait (E13)."
- **L:C24>E2** (fix). su "Not alone: E2 also needs review capacity that did not grow (C5)."
  Same rule; same action with C5 as the partner.
- **L:C7>E18** (fix). su "without a queue (E2) there is nothing pulling the hours away"; no
  link from E2 or E3 into E18. ad "The queue grows for its own reasons (E2)" names no
  additional cause of E18. Rule (additional cause): "the alternatives, named." Action: ad
  "E13 and E24 (own work in progress) and C2 (agent-written diff) also lower attention per
  change." Add E3>E18 joint with C7, or su "Not alone: needs review requests waiting on the
  same person (E3)." rv "separate authors and reviewers would be a different structure.
  Check the roster" is an existence test of C7; replace with "Reverse rejected: an author
  who checks less does not become a reviewer; roles are set by the team before any given
  PR." pe tests C7, not the link; replace with "PRs opened in weeks when their author owed
  three or more reviews have fewer author commits after the agent draft than PRs of the
  same size opened in weeks with none (counted per PR, no names)."
- **L:R10>E13** (fix). su is now "Sufficient only where a wait already exists (U1)", a
  joint claim; E13 join is `contrib`. pe "new branches are opened on the same day an
  engineer's PR goes into review" is also produced by U1 alone. Rule: "Do not use a
  predicted effect as proof of the cause when the prediction is also explained by a rival
  cause." Replace pe with "Teams with a stated limit on open items open fewer new branches
  during a review wait than teams without one, at the same T1." No OPEN; add `{keys:['pe'],
  me:'Count new branches opened while the author has a PR awaiting first review, per week,
  for teams with and without a limit on open items, from code-host data, without names.'}`.
- **L:R10>E24** (fix). su "Sufficient together with E13"; E24 join `contrib`; E13>E24 su
  "Sufficient." Set E24 join to `joint`, and E13>E24 su to "Sufficient only while nothing
  caps open items (R10)."
- **L:R2>U14** (fix). su "Sufficient with U1 or U13"; U14 is `contrib`; U13>U14 is not
  drawn. ad names C8 ("hides the queue in the tool"); C8>U14 is not drawn (same on U1>U14).
  Rule: "If an alternative is real and not in the tree, add it or say why not." Action: add
  U13>U14; set U14 join `joint` for R2 with U1; add C8>U14 or state why not.
- **L:U13>U4** (consider). su "Sufficient with C8, C9 or C15 in place": conceptual and; U4
  is `contrib`. Reword to "Not alone: chat chasing needs the tool to hide the wait (C8) or
  chat to be where people look (C15)."
- **L:C21>E11** (consider). su "Sufficient where the change to the test is not reviewed" and
  ad "E9 (shallow review) lets the change through" make C21 and E9 a joint pair; E11 is
  `contrib`.
- **L:C8>E22** (consider). su "it multiplies E22 rather than replacing it": a multiplier is
  a conceptual and. ad "C15 ... is why reminders in chat partly work" is not a cause of E22;
  replace with "R2 (review after project work), E13 and E24 (own work in progress) are the
  other causes of E22."
- **L:E22>E3** (fix). E3 join `joint` (E2, R2, E22), but su "Sufficient with steady
  arrivals" and ad treats E2 as "the other route", which is the magnitudinal and. Set E3 to
  `contrib`, or change su to name what E22 needs with it. In ta, say how E22>E3 differs from
  E22 lowering E2's capacity: E22>U1's ca defines load against "the review time actually
  offered".
- **L:C24>E8** (fix). E8 join `joint` (E15, C3, E16, C24), but su "Sufficient for PRs started
  from an alert or a ticket" and ad "E15 ... adds to it". Set E8 to `contrib` or reword su.
  OPEN has only `pe`; C24 is NODE_LEVEL 3 and C24>E2's OPEN says "at maturity level 0 to 2
  the entity is expected to be absent". Add `en` with the same count of open PRs by who
  started the work.

### Text left behind by entity rewordings

- **L:E1>E14** (fix). E14 is now "An open branch stays open for longer before it merges".
  The link's cl ("Conflict: a rebase or merge from main that needs a manual edit"), ca
  ("Conflicts scale with the number of open PRs ..., not with how long each is open"), pe
  (conflict-resolution commits) and ta ("E14 is conflicts") still describe the old E14, and
  the ca contradicts the new one. if "If more pull requests are open at once" does not state
  E1 (output per engineer per day). Replace if with "If more PRs merge per day, then the
  base under each open PR moves more often, and a branch waits longer to merge while its
  author rebases"; ca "Each merge that touches the same files forces a rebase and a CI
  rerun on the others before they can merge"; ta "E1 is output. E14 is branch age.
  Distinct." en is the reviewer report only and the link has no OPEN; add `{keys:['en','pe'],
  me:'Branch age at merge per week against merged PRs per day, from code-host data.'}`.
- **L:E14>U13** (fix). because "each conflict needs a fix and a CI rerun" and ta "E14 is
  conflicts" no longer match E14. Replace ta with "E14 is branch age. U13 is time from first
  decision to approval. Distinct only if branch age is measured from first commit, not from
  first review." Rule (tautology): "Two measurements from two different systems"; branch age
  after first review contains T2.
- **L:E14>E11** (fix). ta "E14 is conflicts" stale. Replace with "E14 is branch age. E11 is
  defects. Distinct."
- **L:C23>U9** (fix). C23 is now "Every push, rebase and landing waits for a CI run that can
  take an hour or more"; the merge queue was removed. The link's if ("queue behind CI and
  the merge queue"), cl ("Merge queue: ...") and pe ("merge-queue arrivals") describe an
  entity that is no longer C23. Either restore the merge queue to C23 or rewrite the link
  around CI run time: if "If every landing waits for a CI run, then lead time rises by that
  run after approval"; pe "time from approval to merge is at least the CI run time".
- **L:E13>E2** (fix). ta "E13 is branch count" is stale; E13 is now starting new work. su
  "Parallelism raises the arrival rate of PRs even if each engineer produces the same amount
  of code" is wrong by Little's law (cited on E22>U1): more open branches at the same output
  raise work in progress, not arrivals. Replace su with "Not alone: starting instead of
  waiting adds arrivals only when the time that would have been spent waiting becomes new
  PRs (E1 rises). At a fixed number of PRs started per week it raises open branches, not
  arrivals." ta: "E13 is starting new work while a PR waits. E2 is a rate comparison."
- **L:U13>U5** (consider). cl defines "Nearly approved", which the reworded if no longer
  uses. Replace cl with "Round: one change request and the author's fix. Unrelated fix: a
  file outside the PR's stated scope."

### Tautology and clarity

- **L:C2>E18** (fix). ta "C2 is who wrote the diff. E18 is how much the author checked it.
  Distinct." E18 still includes "less of the diff was written by hand", which is C2. Rule
  (tautology): "'The queue is long because open PRs accumulate' is one fact stated twice."
  Action: the E18 split in handbook notes §4.1 (E18b "Authors read less of each diff before
  requesting review"); point this link at E18b. rv "Plausible for some changes; check ..."
  has no OPEN; add `{keys:['rv','pe'], me:'Compare author commits after the agent draft on
  agent-started and human-started PRs of the same size, counted per PR.'}`.
- **L:E24>E18** (fix). E18 includes "several agent threads run at once", E24 "their agent
  threads": same split needed. The new rv has a time-order test and passes. pe "more change
  requests per round" is also produced by size (U2); add "at the same size".
- **L:E18>E16** (consider). ca "The first full read has to happen somewhere. If the author
  skips it, the reviewer performs it" makes E16 a definition of E18 plus "a reviewer
  reads". The OPEN on E16>U13 records that reviewers often do not read either, so E16 is
  false for those PRs. Add `{keys:['en'], me:'Ask reviewers of 20 recent PRs whether they
  read the diff in full, and authors whether they did.'}`. pe "questions about what the code
  does" is also produced by E8 and C24; replace with "PRs whose author pushed no commit after
  the agent's last commit get more 'what does this do' questions than PRs of the same size
  the author edited."
- **L:C18>U11** (fix). C18 now reads "Externally reported vulnerabilities per month rise with
  the scanning effort ..."; cl counts "externally reported security issues" as U11
  incidents. The cause still contains the effect. Reword C18 to "Outside security
  researchers scan systems with AI agents", or take C18 out of the tree (handbook defect 10).
  su "not the change failure rate" shows U11 holds two facts.
- **L:C19>U12** (fix). U12 measures "lead time, stability and main-branch throughput";
  C19's ca is about value delivered, which U12 does not measure, and su "even with lead time
  fixed" contradicts U12's own measures. Confirms handbook defect 2: reword U12, or drop the
  link (defect 10 moves C19 out).
- **L:U4>U10** (fix). if "describe review as the least rewarding part of the job" is not
  U10 ("the job as less rewarding than it was, and name waiting and review among the worst
  parts"); use U10's words. en is a lab study of interrupted tasks (Mark, Gudith and Klocke
  2008, 48 participants), not of chat reminders; rv "Plausible" is not drawn. No OPEN; add
  `{keys:['en','rv'], me:'One survey question on review fatigue, compared with review pings
  received per person per week, reported by team without names.'}`.
- **L:E7>U13** (fix). rv "Both run" with no drawn loop and no `rv` in OPEN. Add `rv` to the
  OPEN keys; its measurement (active minutes against T2) settles it.
- **L:E8>U13** (fix). rv still ends "No mechanism." Rule: "Never write 'N/A'. If a check does
  not apply, say why in one sentence." Replace with "Reverse rejected: the intent is missing
  when the PR opens, before T2 starts."
- **L:E18>E15** (fix). ad cites "the old R5 claim"; there is no R5 in NODES. Replace with "A
  PR template with no field for intent pushes the same way; that entity was removed, so it is
  not a cause in this tree."
- **L:E18>E11** (fix). pe "no author test changes and a diff larger than the author's usual":
  the size half is also explained by U2 and E9. Replace with "At the same PR size, escaped
  defects are more frequent in PRs whose author made no commit after the agent draft."
- **L:C20>E11** (consider). because "each copy of a bad pattern is a new instance of the
  same defect", but cl defines a bad pattern as "one the team would not write today", which
  includes debt that is not a defect (E18>E11 cl: "behaviour differing from intent"). Replace
  because with "a copied workaround that hides a defect carries the defect with it; debt
  that is only untidy does not."
- **L:C1>E23** (consider). "writes code with an assistant or an agent" and "write less of
  the code themselves" are close to one fact. E23 also holds "many fear for their jobs",
  which has no cause in the tree. Split E23; drop the fear clause or give it its own entity
  with the predicted-effect test of handbook defect 15.
- **L:E23>U10** (consider). su "Sufficient on its own" covers "less rewarding" but not U10's
  second half ("name waiting and review among the worst parts"). Split U10.
- **L:U13>U6** (consider). rv "rubber stamps shorten rounds. True, and that is how the
  pressure releases" describes a balancing effect, not a reversal. Confirms handbook §1.7.
  Replace with "Not a reversal: rubber stamps shorten T2, a balancing effect that a
  sufficiency arrow cannot draw; described in the loop text."
- **L:C22>U13, L:C23>U9, L:C14>U4, L:C20>U13** (consider). The rv texts added since the
  first pass do not state a reversal. C22>U13: "rounds stretch across days because each
  person is free only in their own window" is the forward direction. C23>U9: "a merge
  backlog lengthens the queue wait for each PR" is the forward direction. C14>U4: "chat may
  simply be the only channel across teams" is an additional cause. C20>U13: "a reviewer who
  names a pattern may be describing the change" is a measurement caveat. Rule (house on
  fire): "Could the arrow point the other way, or is the cause only how we know the
  effect?" Proposed: C22>U13 "Reverse rejected: schedules are set by hiring and contracts,
  before any PR." C23>U9 "Reverse rejected: lead time does not set CI run time." C14>U4 "Reverse
  rejected: chat traffic does not create an approval rule; CODEOWNERS history shows the
  order." Move the C14>U4 and C20>U13 texts to ad and pe.
- **L:C11>U1** (fix). OPEN keys `ca`, `rv`; the objection in its me (diffusion of
  responsibility against pooling) is about whether and in which direction the mechanism
  works, not a cause-effect reversal. Change keys to `['ca','pe']`; the me sentence
  "reverse this link" should read "delete this link", because a sufficiency arrow cannot say
  "reduces". ad "E3, the queue, is the larger cause" has no measurement; replace with "E3
  (queue) and E22 (gaps) also lengthen T1; their relative size is unmeasured."
- **L:C22>U1** (fix). ad "C14 (cross-team approval) often comes with it": C14 has no link to
  U1 and "often" has no source. Replace with "E3 (queue), E22 (gaps) and C11 (team requests)
  are the other causes of U1."
- **L:C15>U4** (consider). su "Sufficient on its own": C15 explains where requests go, not the
  "day-1, day-2, day-3 reminders", which need a wait. Replace with "Sufficient for where
  requests go; the repeated reminders also need a wait (U1 or U13)."
- **L:R9>R2** (fix). R2 is type `root` with an inbound link; handbook defect 12 retypes R3 for
  the same reason. R9 explains only R2's first half ("scheduled after project work"); su
  "Sufficient with R2's other half" makes the effect a co-cause of itself. Confirms the R2
  split in §4.1: point the link at R2a and type R2a as effect, or retype R2. en cites Smith
  and Herman at line 14763, which is about missing formal metrics driving behaviour, not
  about where work is visible; say so in en.
- **L:U6>E19** (consider). ad "Management pressure for throughput sets the same reference" is
  R1, which has no link to E19. Add R1>E19 or say why not.
- **L:E19>U6** (consider). ad "Tool defaults also push this way" is not in the tree. Replace
  with "Tool defaults (one-click approval) push the same way; not drawn because they did not
  change when the AI tools arrived, so they cannot explain the rise." E19 holds two norms
  (size and approval); U2>E19 and U6>E19 each produce half. Split E19.
- **L:C13>E21** (fix). No OPEN, and en is the reviewer report only. Add `{keys:['en','pe'],
  me:'Share of review comments about naming and style, before and after an agent reviewer
  was installed.'}`.
- **L:U2>E19, L:U6>E19, L:E19>U6** (consider). No OPEN. en is Cialdini's social-proof chapter
  plus a team method with no data. Rule (entity existence): "a data source and a query, not
  'we all know'". Add `en` reservations: "Ask five reviewers what a normal PR size and a
  normal review look like; compare with the team median."

### Open reservations missing

- **16 links with a plausible reversal neither drawn nor in OPEN** (fix): C2>E18, E18>E16,
  E7>U13, U4>U10, C13>U6, E21>U13, C15>U4, C19>U12, U1>U14, E22>U1, E22>E3, C8>E22, C23>U2,
  E7>E2, R2>U14, E23>U10. Rule (house on fire): "Time order or a control test, then rejected
  or turned into a loop." Action: add `rv` to each link's OPEN keys with a time-order test in
  me, or reject in rv with the reason.
- **13 links whose existence rests on the 3 December reviewer report alone, with `en` not in
  OPEN** (consider): E21>U13, E13>E22, E22>U13, U13>U4, U13>U6, U13>U5, U5>U13, C14>U4,
  C17>U5, E23>U10, E14>U13, and the two with no OPEN, C13>E21 and E1>E14. Rule: entity
  existence needs "Two independent observations, not one inference". The existing me
  measurements would close `en` too; add `en` to the keys.
- **Links whose only published evidence is a conference talk** (consider): C23>U2 (Ironclad),
  C23>U13 (Uber, Chainguard), C23>U9 (Uber: p95 land time from 30 minutes to 3 to 4 hours),
  C22>U1 and C22>U13 (Kraken, Cursor), C21>E11 (Duolingo, Tessl, Meta). Owner's position:
  speakers are frontier or vendor cases. Their OPEN keys are `pe` only; add `en` and a
  maturity note as on C24>E2.
- **Links into E2 in this range: C7>E2, E7>E2, E13>E2, C14>E2, C24>E2** (question). Review 2,
  item R4 (`reviews/2026-12-06-evgeny-partial.md:118`), proposes a sufficiency reservation
  on E1>E2: it holds only where reviewers read every changed line. The same condition
  applies to these five links. The owner's answer on E1>E2 is pending; apply the same
  decision here.
- **L:E7>E2** (question). en cites LinearB 2026 "5.3x longer waits", which measures wait,
  not reviewer minutes, and Faros 2025 "91% more time in PR review", which may be elapsed
  time. The OPEN on E7>U13 says reviewer minutes fell where agents review. Is E7 measured
  anywhere as active reviewer minutes? If not, add an OPEN `en` on E7>E2 with the E7>U13
  measurement.
- **L:C11>U1** (question). Whether diffusion of responsibility (Markey 2000, chat rooms) or
  pooling (3 December reviewer) fits the owner's teams is the owner's call.

## JSON

```json
[
{"skill":"clr-audit","key":"L:U2>E19","severity":"fix","rule":"if both directions run, the link is a loop and is drawn as one","finding":"loop:true but no path from E19 back to U2; rv names E19 to U5, which is not in EDGES","proposed":"Add E19>U5 (if: 'If a large pull request is what normal looks like, then authors add work to an open branch rather than open a new one'), or remove loop:true and rv: 'Reverse: the norm keeps PRs large (E19 to U5). Not drawn; test by asking reviewers for a normal PR size two quarters apart and comparing with the median.'","source":""},
{"skill":"clr-audit","key":"L:E7>E2","severity":"fix","rule":"if both directions run, the link is a loop and is drawn as one","finding":"rv calls reviewer juggling 'the same loop read backwards'; that is E2>E7, not drawn. pe 'neither falls when hiring stops' has no measurement","proposed":"rv: 'Reverse: a reviewer with more requests than hours juggles them and takes longer per PR (E2 to E7). Not drawn. Test: reviewer active minutes per PR in weeks with a long and a short queue, at the same PR size; if minutes rise with the queue, draw E2>E7.' pe: 'If this loop runs, a quarter in which median PR size falls is followed by a shorter queue at the same arrivals.'","source":""},
{"skill":"clr-audit","key":"L:E14>U13","severity":"fix","rule":"Time order or a control test, then rejected or turned into a loop","finding":"rv calls U1>E14 the reverse; the reverse is U13>E14, not drawn","proposed":"rv: 'Reverse: a long T2 keeps the branch open longer (U13 to E14). Not drawn; U1>E14 is the same mechanism for the first wait. Test: branch age at merge against T2, at the same PR size.'","source":""},
{"skill":"clr-audit","key":"L:E13>E22","severity":"consider","rule":"Additional cause: the alternatives, named","finding":"if nearly identical to E24>E22; two loops (U1>E13>E22>U1 and U1>E13>E24>E22>U1) carry one mechanism","proposed":"Delete E13>E22, or state in ad what it carries that E24 does not","source":""},
{"skill":"clr-audit","key":"L:C7>E2","severity":"fix","rule":"Insufficiency: this is where joint causes are discovered, and the handbook ties it to the conceptual 'and'","finding":"su needs E13; E2 join is contrib","proposed":"Mark C7 and E13 as a joint pair into E2, or su: 'Not alone: lowers review hours only where new work starts while PRs wait (E13).'","source":"research/notes-toc-handbook/part2-thinking-processes.md:104"},
{"skill":"clr-audit","key":"L:C24>E2","severity":"fix","rule":"Insufficiency ... conceptual 'and'","finding":"su needs C5; E2 join is contrib","proposed":"Mark C24 and C5 as a joint pair into E2, or reword su","source":""},
{"skill":"clr-audit","key":"L:C7>E18","severity":"fix","rule":"Additional cause: the alternatives, named","finding":"su needs a queue (E2) with no E2/E3>E18 link; ad names no cause of E18; rv is an existence test; pe tests C7 only","proposed":"ad: 'E13 and E24 (own work in progress) and C2 (agent-written diff) also lower attention per change.' su: 'Not alone: needs review requests waiting on the same person (E3).' rv: 'Reverse rejected: an author who checks less does not become a reviewer; roles are set by the team before any given PR.' pe: 'PRs opened in weeks when their author owed three or more reviews have fewer author commits after the agent draft than PRs of the same size opened in weeks with none (counted per PR, no names).'","source":""},
{"skill":"clr-audit","key":"L:R10>E13","severity":"fix","rule":"Do not use a predicted effect as proof of the cause when the prediction is also explained by a rival cause","finding":"su is now joint with U1 but E13 join is contrib; pe also produced by U1; no OPEN","proposed":"Mark R10 and U1 joint into E13. pe: 'Teams with a stated limit on open items open fewer new branches during a review wait than teams without one, at the same T1.' OPEN {keys:['pe'], me:'Count new branches opened while the author has a PR awaiting first review, per week, for teams with and without a limit on open items, from code-host data, without names.'}","source":""},
{"skill":"clr-audit","key":"L:R10>E24","severity":"fix","rule":"Insufficiency ... conceptual 'and'","finding":"su 'Sufficient together with E13'; E24 join contrib; E13>E24 su 'Sufficient.'","proposed":"Set E24 join to joint; E13>E24 su: 'Sufficient only while nothing caps open items (R10).'","source":""},
{"skill":"clr-audit","key":"L:R2>U14","severity":"fix","rule":"If an alternative is real and not in the tree, add it or say why not","finding":"su 'Sufficient with U1 or U13' (joint; U14 contrib; U13>U14 not drawn); ad names C8 with no C8>U14 link (same on U1>U14)","proposed":"Add U13>U14; set U14 join joint for R2 with U1; add C8>U14 or state why not","source":""},
{"skill":"clr-audit","key":"L:U13>U4","severity":"consider","rule":"Insufficiency ... conceptual 'and'","finding":"su 'Sufficient with C8, C9 or C15 in place'; U4 contrib","proposed":"su: 'Not alone: chat chasing needs the tool to hide the wait (C8) or chat to be where people look (C15).'","source":""},
{"skill":"clr-audit","key":"L:C21>E11","severity":"consider","rule":"Insufficiency ... conceptual 'and'","finding":"su and ad make C21 and E9 a joint pair; E11 contrib","proposed":"Mark C21 with E9 as joint, or su: 'Not alone: needs the test change to pass review unread (E9).'","source":""},
{"skill":"clr-audit","key":"L:C8>E22","severity":"consider","rule":"Additional cause: the alternatives, named","finding":"su calls C8 a multiplier (conceptual and); ad names C15, not a cause of E22","proposed":"ad: 'R2 (review after project work), E13 and E24 (own work in progress) are the other causes of E22.'","source":""},
{"skill":"clr-audit","key":"L:E22>E3","severity":"fix","rule":"Additional cause ... magnitudinal 'and': each cause contributes on its own","finding":"E3 join joint, but su says sufficient and ad treats E2 as another route","proposed":"Set E3 join to contrib, or reword su to name the co-cause; in ta, say how E22>E3 differs from E22 lowering E2's offered capacity","source":""},
{"skill":"clr-audit","key":"L:C24>E8","severity":"fix","rule":"Additional cause ... magnitudinal 'and'","finding":"E8 join joint, but su says sufficient and ad says E15 adds; OPEN lacks en although C24 is maturity level 3","proposed":"Set E8 join contrib or reword su; add en to OPEN with the count of open PRs by who started the work","source":""},
{"skill":"clr-audit","key":"L:E1>E14","severity":"fix","rule":"Clarity: the sentence a second reader would measure the same way","finding":"E14 reworded to branch age; cl, ca, pe, ta still describe conflicts, and ca contradicts the new E14; if does not state E1; reviewer report only; no OPEN","proposed":"if: 'If more PRs merge per day, then the base under each open PR moves more often, and a branch waits longer to merge while its author rebases.' ca: 'Each merge that touches the same files forces a rebase and a CI rerun on the others before they can merge.' ta: 'E1 is output. E14 is branch age. Distinct.' OPEN {keys:['en','pe'], me:'Branch age at merge per week against merged PRs per day, from code-host data.'}","source":""},
{"skill":"clr-audit","key":"L:E14>U13","severity":"fix","rule":"Tautology: two different measurements from two different systems","finding":"because and ta still describe conflicts; branch age after first review contains T2","proposed":"ta: 'E14 is branch age. U13 is time from first decision to approval. Distinct only if branch age is measured from first commit, not from first review.'","source":""},
{"skill":"clr-audit","key":"L:E14>E11","severity":"fix","rule":"Tautology","finding":"ta 'E14 is conflicts' stale after the E14 rewording","proposed":"ta: 'E14 is branch age. E11 is defects. Distinct.'","source":""},
{"skill":"clr-audit","key":"L:C23>U9","severity":"fix","rule":"Clarity: Would two readers measure it the same way?","finding":"C23 no longer mentions the merge queue; if, cl and pe still argue from it","proposed":"Restore the merge queue to C23, or if: 'If every landing waits for a CI run, then lead time rises by that run after approval'; pe: 'time from approval to merge is at least the CI run time'","source":""},
{"skill":"clr-audit","key":"L:E13>E2","severity":"fix","rule":"Causality existence: a mechanism with a quantity in it","finding":"su claims parallelism raises arrivals at the same output; at constant starts it raises WIP, not arrivals (Little's law); ta 'E13 is branch count' stale","proposed":"su: 'Not alone: starting instead of waiting adds arrivals only when the time that would have been spent waiting becomes new PRs (E1 rises). At a fixed number of PRs started per week it raises open branches, not arrivals.' ta: 'E13 is starting new work while a PR waits. E2 is a rate comparison.'","source":""},
{"skill":"clr-audit","key":"L:U13>U5","severity":"consider","rule":"Clarity","finding":"cl defines 'Nearly approved', no longer used by the if","proposed":"cl: 'Round: one change request and the author's fix. Unrelated fix: a file outside the PR's stated scope.'","source":""},
{"skill":"clr-audit","key":"L:C2>E18","severity":"fix","rule":"Tautology: two different measurements from two different systems","finding":"E18 contains 'less of the diff was written by hand', which is C2; rv asks for a check with no OPEN","proposed":"Apply the E18 split (handbook notes 4.1) and point the link at E18b. OPEN {keys:['rv','pe'], me:'Compare author commits after the agent draft on agent-started and human-started PRs of the same size, counted per PR.'}","source":"research/notes-toc-handbook/part2-thinking-processes.md:178"},
{"skill":"clr-audit","key":"L:E24>E18","severity":"fix","rule":"Tautology; Do not use a predicted effect as proof ... rival cause","finding":"E18 contains 'several agent threads run at once' (E24's content); pe confounded by size","proposed":"Apply E18 split; pe: add 'at the same size'","source":""},
{"skill":"clr-audit","key":"L:E18>E16","severity":"consider","rule":"Tautology; Do not use a predicted effect as proof ... rival cause","finding":"ca makes E16 a definition of E18; E16 false where reviewers also skip (OPEN on E16>U13); pe also explained by E8 and C24","proposed":"OPEN {keys:['en'], me:'Ask reviewers of 20 recent PRs whether they read the diff in full, and authors whether they did.'} pe: 'PRs whose author pushed no commit after the agent's last commit get more what-does-this-do questions than PRs of the same size the author edited.'","source":""},
{"skill":"clr-audit","key":"L:C18>U11","severity":"fix","rule":"Tautology: Is the effect just the cause restated?","finding":"C18 states reported vulnerabilities rise; cl counts externally reported issues as U11 incidents","proposed":"Reword C18 to 'Outside security researchers scan systems with AI agents', or move C18 out of the tree (handbook defect 10)","source":""},
{"skill":"clr-audit","key":"L:C19>U12","severity":"fix","rule":"Clarity: Would two readers measure it the same way?","finding":"U12 measures delivery metrics; the link is about value and its su contradicts U12","proposed":"Reword U12 (handbook defect 2) or drop the link (defect 10)","source":"research/notes-toc-handbook/part2-thinking-processes.md:132"},
{"skill":"clr-audit","key":"L:U4>U10","severity":"fix","rule":"Entity existence: Two independent observations, not one inference","finding":"if misstates U10; en is a lab study of interruptions; plausible rv not drawn; no OPEN","proposed":"if uses U10's words. OPEN {keys:['en','rv'], me:'One survey question on review fatigue, compared with review pings received per person per week, reported by team without names.'}","source":""},
{"skill":"clr-audit","key":"L:E7>U13","severity":"fix","rule":"Time order or a control test, then rejected or turned into a loop","finding":"rv 'Both run' without a loop or rv in OPEN","proposed":"Add rv to the OPEN keys","source":""},
{"skill":"clr-audit","key":"L:E8>U13","severity":"fix","rule":"Never write 'N/A'. If a check does not apply, say why in one sentence.","finding":"rv ends 'No mechanism.'","proposed":"rv: 'Reverse rejected: the intent is missing when the PR opens, before T2 starts.'","source":""},
{"skill":"clr-audit","key":"L:E18>E15","severity":"fix","rule":"Never cite a source you did not open","finding":"ad cites 'the old R5 claim'; no R5 in NODES","proposed":"ad: 'A PR template with no field for intent pushes the same way; that entity was removed, so it is not a cause in this tree.'","source":""},
{"skill":"clr-audit","key":"L:E18>E11","severity":"fix","rule":"Do not use a predicted effect as proof of the cause when the prediction is also explained by a rival cause","finding":"pe size clause also explained by U2 and E9","proposed":"pe: 'At the same PR size, escaped defects are more frequent in PRs whose author made no commit after the agent draft.'","source":""},
{"skill":"clr-audit","key":"L:C20>E11","severity":"consider","rule":"Clarity","finding":"because treats every bad pattern as a defect; cl includes debt","proposed":"because: 'a copied workaround that hides a defect carries the defect with it; debt that is only untidy does not.'","source":""},
{"skill":"clr-audit","key":"L:C1>E23","severity":"consider","rule":"Tautology: Is the effect just the cause restated?","finding":"C1 and E23's first clause near one fact; job fear has no cause in tree","proposed":"Split E23; drop the fear clause or make it an entity with a predicted-effect test (handbook defect 15)","source":""},
{"skill":"clr-audit","key":"L:E23>U10","severity":"consider","rule":"Clarity","finding":"Link produces only U10's first half","proposed":"Split U10 into 'less rewarding than it was' and 'waiting and review named among the worst parts'","source":""},
{"skill":"clr-audit","key":"L:U13>U6","severity":"consider","rule":"House on fire: Could the arrow point the other way","finding":"rv describes a balancing effect, not a reversal; confirms handbook 1.7","proposed":"rv: 'Not a reversal: rubber stamps shorten T2, a balancing effect that a sufficiency arrow cannot draw; described in the loop text.'","source":"research/notes-toc-handbook/part2-thinking-processes.md:91"},
{"skill":"clr-audit","key":"L:C22>U13,C23>U9,C14>U4,C20>U13","severity":"consider","rule":"House on fire: Could the arrow point the other way, or is the cause only how we know the effect?","finding":"New rv texts state the forward direction (C22>U13, C23>U9), an additional cause (C14>U4) or a measurement caveat (C20>U13)","proposed":"C22>U13 rv: 'Reverse rejected: schedules are set by hiring and contracts, before any PR.' C23>U9 rv: 'Reverse rejected: lead time does not set CI run time.' C14>U4 rv: 'Reverse rejected: chat traffic does not create an approval rule; CODEOWNERS history shows the order.' Move the C14>U4 and C20>U13 texts to ad and pe","source":""},
{"skill":"clr-audit","key":"O:C11>U1","severity":"fix","rule":"Record the category, the objection in one sentence, the measurement","finding":"OPEN keys ca,rv but the objection is the sign of the mechanism, not a reversal; me says 'reverse this link'; ad 'larger cause' unmeasured","proposed":"keys ['ca','pe']; me: 'delete this link' in place of 'reverse this link'. ad: 'E3 (queue) and E22 (gaps) also lengthen T1; their relative size is unmeasured.'","source":""},
{"skill":"clr-audit","key":"L:C22>U1","severity":"fix","rule":"Additional cause: the alternatives, named","finding":"ad names C14, which has no link to U1; 'often' unsourced","proposed":"ad: 'E3 (queue), E22 (gaps) and C11 (team requests) are the other causes of U1.'","source":""},
{"skill":"clr-audit","key":"L:C15>U4","severity":"consider","rule":"Insufficiency","finding":"su 'Sufficient on its own' but repeated reminders need a wait","proposed":"su: 'Sufficient for where requests go; the repeated reminders also need a wait (U1 or U13).'","source":""},
{"skill":"clr-audit","key":"L:R9>R2","severity":"fix","rule":"Insufficiency: what else must be present","finding":"R2 is type root with an inbound link; R9 explains only R2's first half; su makes the effect a co-cause; line 14763 is about missing metrics, not visibility","proposed":"Split R2 (handbook notes 4.1), point the link at R2a and type R2a as effect, or retype R2; state in en what line 14763 says","source":"research/text/cox-schleier-2010-toc-handbook.txt:14763"},
{"skill":"clr-audit","key":"L:U6>E19","severity":"consider","rule":"If an alternative is real and not in the tree, add it or say why not","finding":"ad names management pressure (R1); R1>E19 not drawn","proposed":"Add R1>E19 or say why not","source":""},
{"skill":"clr-audit","key":"L:E19>U6","severity":"consider","rule":"If an alternative is real and not in the tree, add it or say why not","finding":"ad names tool defaults, not in tree; E19 holds two norms","proposed":"ad: 'Tool defaults (one-click approval) push the same way; not drawn because they did not change when the AI tools arrived, so they cannot explain the rise.' Split E19 into a size norm and an approval norm","source":""},
{"skill":"clr-audit","key":"L:C13>E21","severity":"fix","rule":"Entity existence: Two independent observations, not one inference","finding":"No OPEN; reviewer report only","proposed":"OPEN {keys:['en','pe'], me:'Share of review comments about naming and style, before and after an agent reviewer was installed.'}","source":""},
{"skill":"clr-audit","key":"L:U2>E19,U6>E19,E19>U6","severity":"consider","rule":"Entity existence: a data source and a query, not 'we all know'","finding":"No OPEN; en is a general book plus an unrun method","proposed":"Add en reservations: 'Ask five reviewers what a normal PR size and a normal review look like; compare with the team median.'","source":""},
{"skill":"clr-audit","key":"O:16 links with undrawn reversals","severity":"fix","rule":"Time order or a control test, then rejected or turned into a loop","finding":"Plausible reversals neither drawn nor in OPEN: C2>E18 E18>E16 E7>U13 U4>U10 C13>U6 E21>U13 C15>U4 C19>U12 U1>U14 E22>U1 E22>E3 C8>E22 C23>U2 E7>E2 R2>U14 E23>U10","proposed":"Add rv to each link's OPEN keys with a time-order test in me, or reject in rv with the reason","source":""},
{"skill":"clr-audit","key":"O:13 reviewer-report-only links","severity":"consider","rule":"Entity existence: Two independent observations, not one inference","finding":"en rests on the 3 December reviewer report alone and en is not open: E21>U13 E13>E22 E22>U13 U13>U4 U13>U6 U13>U5 U5>U13 C14>U4 C17>U5 E23>U10 E14>U13 C13>E21 E1>E14","proposed":"Add en to each OPEN key list; the existing me measurements close it","source":""},
{"skill":"clr-audit","key":"O:conference-only links","severity":"consider","rule":"Entity existence: Two independent observations, not one inference","finding":"C23>U2 C23>U13 C23>U9 C22>U1 C22>U13 C21>E11 rest on frontier talks; OPEN keys pe only","proposed":"Add en and a maturity note as on C24>E2","source":""},
{"skill":"clr-audit","key":"L:C7>E2,E7>E2,E13>E2,C14>E2,C24>E2","severity":"question","rule":"Cause insufficiency: Is this cause enough on its own?","finding":"Review 2 R4 proposes a sufficiency reservation on E1>E2 (holds only where reviewers read every line); the same condition applies to these five","proposed":"Apply the owner's pending decision on E1>E2 to these five links","source":"reviews/2026-12-06-evgeny-partial.md:118"},
{"skill":"clr-audit","key":"L:E7>E2","severity":"question","rule":"Entity existence: a data source and a query","finding":"en cites LinearB waits (not reviewer minutes) and Faros 'time in PR review' (may be elapsed); OPEN on E7>U13 says minutes fell where agents review","proposed":"If E7 is not measured as active reviewer minutes anywhere, add OPEN {keys:['en'], me: same as E7>U13}","source":""},
{"skill":"clr-audit","key":"L:C11>U1","severity":"question","rule":"Causality existence","finding":"Whether diffusion of responsibility or pooling fits the owner's teams","proposed":"Owner to say which he observes","source":""}
]
```
