# CLR audit of links 64 to 126, round 2 (`clr-audit`)

Skill: `.agents/skills/clr-audit/SKILL.md`. Data: `/tmp/crt-dump.json` regenerated from the
working tree on 7 December 2026 (uncommitted changes on top of 2f533). Range: EDGES index 63
to 125 (C7>E2 to E24>E18), 63 links, 47 of them with an OPEN entry, 7 flagged as loops. The
three new links C8>C15 (index 112), C26>U1 (113) and C25>E22 (114) fall inside the range.
Round-1 findings were matched by key against a dump of `index.html` at 179c3.

## Summary

63 links checked on all ten fields and their 47 OPEN entries. Since 179c3, only three links
in this range changed: C24>E8 (`en` timestamp), E24>E22 (`en` and OPEN text) and E22>U1
(OPEN drop rule). The one entity text change that reaches this range is C8. All 50 round-1
findings are still open: none fixed, none obsolete. The C24>E8 and E24>E22 edits corrected
quotes and did not touch what round 1 reported. The full check of the three new links, the
reworded C8 and the links into E22, U1, C15 and U4 gives 21 new findings: 14 `fix`,
5 `consider`, 2 `question`. The three that matter most:

1. `L:C26>U1` and `L:C11>U1` make opposite predictions on the same comparison. C11>U1 says a
   request to a team waits longer than one to a named person. C26>U1 says a request to one
   named person waits longer. Both OPEN entries use the same code-host split (one user
   account against a team), so one result drops one of the two links. C26>U1's rv says
   "they push in the same direction", which is wrong. C26>U1's pe also times the team
   leader's own pickups, which scores one identifiable person.
2. `L:C8>E22` still says "nothing tells a person that a pull request is waiting on them"
   and "the tool shows no ... whose-turn". The reworded C8 says GitHub and GitLab do list
   the reviews a person owes. The link now contradicts its own cause.
3. `L:C25>E22`: the pe, the OPEN measurement and C25's falsifier are one measurement
   (first reviews cluster after the reviewer's own starts). That tests whether C25 exists,
   not whether it causes E22. Reciprocal reviewing (Honeycomb, cited in E22's evidence)
   produces the same clustering. The if also credits the wait to the clause of C25 that
   shortens it (review before each new start), not to the clause that lengthens it
   (nobody breaks off work in progress).

## Round-1 status

All entries below are still open; the proposed text is in `links-b.md` under the same key.

- L:U2>E19: `loop:true` with no return path; rv names E19>U5, not drawn.
- L:E7>E2: rv names E2>E7 as "the same loop"; pe has no measurement.
- L:E14>U13: rv names U1>E14 as the reverse.
- L:E13>E22: same mechanism as E24>E22 in a second loop.
- L:C7>E2: joint su, E2 `contrib`.
- L:C24>E2: joint su with C5, E2 `contrib`.
- L:C7>E18: su needs E2 with no link; ad, rv and pe off target.
- L:R10>E13: joint su, E13 `contrib`; pe explained by U1; no OPEN.
- L:R10>E24: joint su, E24 `contrib`.
- L:R2>U14: joint su; U13>U14 and C8>U14 not drawn.
- L:U13>U4: su "with C8, C9 or C15", U4 `contrib`. C9 is now narrowed to public requests, which weakens the C9 branch of this su further.
- L:C21>E11: C21 and E9 joint, E11 `contrib`.
- L:C8>E22: su "multiplies"; ad names C15. See also new finding on the if.
- L:E22>E3: E3 `joint` while su says sufficient.
- L:C24>E8: E8 `joint` while su says sufficient; OPEN lacks `en`. The `en` timestamp edit (00:27:44 to 00:26:57) does not touch this.
- L:E1>E14: texts still describe conflicts, not branch age.
- L:E14>U13: because and ta still describe conflicts.
- L:E14>E11: ta "E14 is conflicts".
- L:C23>U9: if, cl and pe still cite the merge queue.
- L:E13>E2: ta stale; su contradicts Little's law.
- L:U13>U5: cl defines an unused term.
- L:C2>E18 (now index 62, outside this range): E18 contains C2; no OPEN for rv.
- L:E24>E18: E18 contains E24's content; pe confounded by size.
- L:E18>E16: ca makes E16 a definition of E18.
- L:C18>U11: cause contains the effect.
- L:C19>U12: link measures value, U12 does not.
- L:U4>U10: if misstates U10; en off target; no OPEN.
- L:E7>U13: rv "Both run" without loop or OPEN key.
- L:E8>U13: rv "No mechanism."
- L:E18>E15: ad cites "the old R5 claim".
- L:E18>E11: pe size clause confounded.
- L:C20>E11: because treats all debt as defects.
- L:C1>E23: near one fact; job fear has no cause.
- L:E23>U10: produces only half of U10.
- L:U13>U6: rv describes a balancing effect.
- L:C22>U13, C23>U9, C14>U4, C20>U13: rv texts are not reversals.
- O:C11>U1: OPEN keys `ca, rv`; me says "reverse this link". See new finding 1.
- L:C22>U1: ad names C14 with no link.
- L:C15>U4: su "Sufficient on its own" though reminders need a wait.
- L:R9>R2: root with inbound link; R2 split.
- L:U6>E19: ad names R1, no R1>E19.
- L:E19>U6: ad names tool defaults; E19 holds two norms.
- L:C13>E21: no OPEN.
- L:U2>E19, U6>E19, E19>U6: no OPEN.
- O:16 links with undrawn reversals: E22>U1's OPEN was edited but its keys are still `pe` only.
- O:13 reviewer-report-only links.
- O:conference-only links.
- L:C7>E2, E7>E2, E13>E2, C14>E2, C24>E2 (question): waits on the owner's E1>E2 answer.
- L:E7>E2 (question): is E7 measured as active reviewer minutes anywhere?
- L:C11>U1 (question): diffusion or pooling. Now tied to new finding 1.

## New findings

### C26 > U1 (`index.html:2077`, OPEN `:2282`) and C11 > U1 (`:1532`, OPEN `:2368`)

- **L:C26>U1, L:C11>U1** (fix). Rule (house on fire): "if both directions run, the link is
  a loop and is drawn as one"; rule: "Do not use a predicted effect as proof of the cause
  when the prediction is also explained by a rival cause." C11>U1 predicts that a team
  request waits longer than a named one (pe, and OPEN: "If team requests are faster ...
  reverse this link"). C26>U1 predicts the opposite (OPEN: "If the single-person requests
  are picked up as fast or faster, drop this link"). Both split requests by one user
  account against a team. Whichever way the data falls, one link goes. C26>U1's rv names
  C11 and says "they push in the same direction", which is false. Proposed: C26>U1 rv
  "Reverse: slow pickup of team requests (C11) leads authors to message one person
  directly (U1 to C26). Plausible. C11>U1 and C26>U1 predict opposite results on the same
  comparison; the comparison decides between them, it cannot support both." In both OPEN
  me texts, state that the comparison is shared and which result keeps which link.
- **L:C26>U1** pe and OPEN (fix). Owner's position: "no diagnostic may score individual
  people." pe "pull requests whose only requested reviewer is the team leader wait longer"
  times one identifiable person. Code-host events also do not show chat direct messages; a
  PR can be requested from a team in GitHub and sent by direct message to the leader.
  Proposed pe: "Per team, pull requests with exactly one requested reviewer get their first
  review from someone other than that reviewer less often than pull requests requested from
  a team (code-host review events, per team, without names)." Proposed me: "Per team, the
  share of review requests that go to the single most-requested reviewer, against the
  team's time to first review at p50 and p85, compared across teams and reported per team
  without names. Direct messages are not in code-host data: ask authors, without names,
  where they sent their last three requests. If teams whose requests are spread evenly wait
  as long as teams where one person holds most requests, drop this link."
- **L:C26>U1** ad (fix). Rule (additional cause): "What else produces this effect?" The ad
  names causes of C26 (C5 narrows the choice; C8 and channel noise push the request into a
  direct message), not other causes of U1. Proposed: "E3 (queue), E22 (gaps), C11 (team
  requests) and C22 (different hours) also lengthen U1. C5 and channel noise explain why
  requests go to one person; they are causes of C26 and are not drawn because C26 is an
  entry point."
- **L:C26>U1** su (fix). Rule (insufficiency): "An honest 'not enough', naming what else
  must be present." U1 says the wait "rose against last year". Owner's evidence on C26
  describes a practice with no start date; on its own it explains a long wait, not a rise.
  Proposed su: "Not alone: a direct message lengthens the wait only while the person
  messaged is busy (E22, E24). It explains a rise in U1 only if that person became busier,
  or more requests went to them, since last year."
- **N:C26** and **L:C26>U1** cl (consider). Rule (clarity): "A unit, a threshold, a data
  source." C26 says "often" twice; its falsifier uses "most". Proposed C26: "More than half
  of review requests and reminders in chat go by direct message to one person, in many
  teams the team leader, not to the team channel; nobody else on the team sees them."
  Drop "and often the one asked" from the cl.

### C8 > C15 (`index.html:2065`, OPEN `:2280`)

- **L:C8>C15** su (fix). Rule (insufficiency): "what else must be present". su "Sufficient
  with C9: a request in chat also gets a public answer, so chat wins on both counts." C9>U4's
  ad now says C9 holds "only where requests go to a channel; in many organisations they go by
  direct message (C26), and then no public commitment is made." Proposed su: "Sufficient on
  its own for where people look: chat carries messages addressed to the reader, by direct
  message (C26) or in a team channel. Where requests are public, C9 adds a commitment."
- **L:C8>C15** pe (fix). Owner's position: measurements come from code-host data, without
  names. How often a person opens a code-host view is not in code-host data. Engineers who
  set up a filtered view are also the ones who already use the views, so the comparison has
  a rival cause (selection). Proposed pe: "Requests whose first review comes within an hour
  of a chat message linking the pull request are a larger share of first reviews than
  requests with no linked chat message, at the same PR size (code-host timestamps and chat
  export, per team, without names)."
- **L:C8>C15** OPEN me (fix). The me compares requests "that also got a chat message" with
  those that did not, but direct messages (C26) are invisible to whoever runs the count, so
  the "no chat message" group contains requests that had one. Its drop rule ("requests left
  only in the code host are picked up as fast") is C8's falsifier and tests C8, not the
  link. Proposed me: "Ask engineers, without names, which they check first for owed reviews,
  the code host or chat, and whether they ever filtered the code-host view to their own
  requests. Count only team-channel messages; say that direct messages are excluded. If most
  engineers check the code host first, drop this link."
- **N:C15** (fix). C15 is typed `condition` and now has an inbound link (C8>C15). Same
  defect as R2 and R3 (types `root` with inbound links; handbook notes defect 12). Retype
  C15 as `effect`, or remove C8>C15 and keep C15 an entry point.
- **L:C8>C15** ca (consider). Rule (causality existence): "a mechanism with a quantity in
  it." "People look where what they need is found most often per look" has no quantity.
  Proposed: "Each look costs a few seconds in either place; people keep looking where the
  share of looks that find something addressed to them is highest. Chat messages are
  addressed to the reader or the team; in the code-host inbox most entries are not (C8)."
- **L:C8>C15** ta (consider). Rule (tautology): "Two measurements from two different
  systems." C8's falsifier ("nobody on the team re-asks in a channel") measures chat
  traffic, which is C15 and U4. Measured that way, C8 and C15 are one observation.
  Proposed C8 falsify: "In one week of code-host notifications for a sample of engineers
  (counts only, pooled, no names), review requests addressed to the person or their team
  make up more than half of the entries."

### Links affected by the C8 rewording

- **L:C8>E22** if and because (fix). Rule (clarity): the cause in the link must be the
  entity as stated. C8 now reads "GitHub and GitLab do list the reviews a person owes, but
  among ... ; nothing in those views shows how long a request has waited or escalates it."
  The if "If nothing tells a person that a pull request is waiting on them" and because "the
  tool shows no age, no whose-turn and no escalation" contradict the first clause. Proposed
  if: "If the reviews a person owes are listed only among many irrelevant items, with no age
  and no escalation, then free moments pass without picking one up, and it waits for a
  later gap." Proposed because: "a free moment is used for a PR only if the person notices,
  in that moment, that it needs them; in a list where most entries are irrelevant and none
  shows its age, most free moments go to other work."
- **L:C15>U4** ad (fix). ad "C9 ... and C8 (the tool shows no age) are drawn as separate
  causes." C8 is now also the cause of C15 (C8>C15), and C9 is narrowed to public requests.
  Proposed ad: "C8 reaches U4 directly and through C15. C9 adds a commitment where requests
  are public. C26 sends requests to chat as direct messages."
- **L:E24>E22** ad (consider). "C15 and C8 (the person is not told)" no longer matches C8.
  Proposed: "C8 (the owed review is listed among irrelevant items) and C22 (different hours)
  add to it. C25 (nobody breaks off work in progress) is the norm that keeps the item in
  hand first; see C25>E22."

### C25 > E22 (`index.html:2089`, OPEN `:2284`)

- **L:C25>E22** if (fix). Rule (clarity): "Would two readers measure it the same way?" C25
  has two clauses. "Do pending reviews before new work or a new agent session" shortens the
  wait compared with reviewing after the whole task. "Nobody is expected to drop work in
  progress" is what makes a request wait. The if adds "only", which C25 does not say, and
  names the first clause as the cause. Proposed if: "If nobody is expected to break off
  work in progress for a review, and pending reviews are done at the next start of new
  work or a new agent session, then a request waits for the next such start by someone who
  can judge it."
- **L:C25>E22** pe and OPEN (fix). Rule: the predicted effect is "a second consequence the
  cause must produce"; rule: "Do not use a predicted effect as proof of the cause when the
  prediction is also explained by a rival cause." The pe ("first reviews cluster just
  after reviewers open or merge their own pull requests"), the OPEN me and C25's falsifier
  are one measurement; it tests whether C25 exists. Reciprocal reviewing ("I will review
  your AI written PR if you review my AI written PR", Honeycomb, in E22's evidence)
  produces the same clustering. Agent session starts are not in code-host data. Proposed
  pe: "Requests that arrive in the hour before a reviewer's next own pull request event
  wait less for a first review than requests that arrive in the hour after one, at the
  same PR size (code-host timestamps, per team, without names)." Add to the me: "Clustering
  after own pull requests is also produced by reciprocal reviewing; count first reviews
  that go to the author of a pull request the reviewer opened that day, and exclude them."
- **L:C25>E22** rv (fix). Rule: "Time order or a control test, then rejected or turned into
  a loop." rv "Plausible; it would make this a loop with U1" is neither in the OPEN keys
  (`en, pe`) nor drawn. Add `rv` to the keys and to the me: "Ask the team when the norm
  started, and compare with the quarter T1 began to rise. A norm older than the rise
  rejects the reverse."
- **L:C25>E22** ad (fix). Rule (additional cause): "the alternatives, named." "R2 ... and
  E24 ... set how often starts come" names modifiers of this link, not other causes of
  E22. Proposed: "R2 (review after project work), E13 and E24 (own work in progress), C8
  (owed review listed among irrelevant items) and the meetings and focus time in E22's own
  text also produce the wait."
- **L:C25>E22** ca (consider). "Half the time between starts by the people who can judge
  it" does not say whether starts are pooled. With a direct message (C26) only one person's
  starts count. Proposed: "Expected wait ≈ half the interval between consecutive starts,
  pooled over everyone the request reaches: one person for a direct message (C26), all who
  can judge it for a team request, plus the review itself."
- **L:C25>E22, L:R2>E22** (question). R2 ("Review is scheduled after project work") and C25
  ("pending reviews before new work; nobody drops work in progress") state one timing rule
  twice, and both links' drop rules read the same timestamp clustering (R2>E22: decisions at
  gap times; C25>E22: after own starts). Is C25 the reworded R2 that review 2 left pending?
  If so, merge them and keep one link into E22.
- **L:C25>E22, CLOUD** (question). C25 records want 2 as current practice ("the expectation
  on the teams the owner works with"). The Core conflict tab says the earlier cloud failed
  the handbook's test "because both wants held at once". If R2 is read as want 1 in
  practice, the tree now shows both wants held at once again. The owner decides whether R2
  describes want 1; no change to the cloud is proposed here.

## JSON

```json
[
{"skill":"clr-audit","key":"L:C26>U1","severity":"fix","rule":"if both directions run, the link is a loop and is drawn as one; Do not use a predicted effect as proof of the cause when the prediction is also explained by a rival cause.","finding":"C11>U1 and C26>U1 predict opposite results on the same code-host split (one user account against a team); one result drops one of the two links. rv says they 'push in the same direction', which is false.","proposed":"rv: 'Reverse: slow pickup of team requests (C11) leads authors to message one person directly (U1 to C26). Plausible. C11>U1 and C26>U1 predict opposite results on the same comparison; the comparison decides between them, it cannot support both.' In both OPEN me texts, state that the comparison is shared and which result keeps which link.","source":"index.html:2077, index.html:1532, index.html:2282, index.html:2368"},
{"skill":"clr-audit","key":"O:C26>U1","severity":"fix","rule":"Owner: no diagnostic may score individual people; measurements from code-host data, without names.","finding":"pe times the team leader's own pickups (one identifiable person). Code-host events do not show chat direct messages.","proposed":"pe: 'Per team, pull requests with exactly one requested reviewer get their first review from someone other than that reviewer less often than pull requests requested from a team (code-host review events, per team, without names).' me: 'Per team, the share of review requests that go to the single most-requested reviewer, against the team's time to first review at p50 and p85, compared across teams and reported per team without names. Direct messages are not in code-host data: ask authors, without names, where they sent their last three requests. If teams whose requests are spread evenly wait as long as teams where one person holds most requests, drop this link.'","source":"index.html:2077, index.html:2282"},
{"skill":"clr-audit","key":"L:C26>U1","severity":"fix","rule":"Additional cause: the alternatives, named.","finding":"ad names causes of C26 (C5, C8, channel noise), not other causes of U1.","proposed":"ad: 'E3 (queue), E22 (gaps), C11 (team requests) and C22 (different hours) also lengthen U1. C5 and channel noise explain why requests go to one person; they are causes of C26 and are not drawn because C26 is an entry point.'","source":"index.html:2077"},
{"skill":"clr-audit","key":"L:C26>U1","severity":"fix","rule":"Insufficiency: An honest 'not enough', naming what else must be present.","finding":"U1 includes 'rose against last year'; C26 has no start date and explains a long wait, not a rise.","proposed":"su: 'Not alone: a direct message lengthens the wait only while the person messaged is busy (E22, E24). It explains a rise in U1 only if that person became busier, or more requests went to them, since last year.'","source":"index.html:2077"},
{"skill":"clr-audit","key":"N:C26","severity":"consider","rule":"Clarity: A unit, a threshold, a data source.","finding":"'often' twice in C26 and once in the link cl; the falsifier uses 'most'.","proposed":"C26: 'More than half of review requests and reminders in chat go by direct message to one person, in many teams the team leader, not to the team channel; nobody else on the team sees them.' Drop 'and often the one asked' from L:C26>U1 cl.","source":"index.html:627"},
{"skill":"clr-audit","key":"L:C8>C15","severity":"fix","rule":"Insufficiency: what else must be present.","finding":"su relies on C9's public answer; C9>U4 ad now says that holds only where requests go to a channel, not by direct message (C26).","proposed":"su: 'Sufficient on its own for where people look: chat carries messages addressed to the reader, by direct message (C26) or in a team channel. Where requests are public, C9 adds a commitment.'","source":"index.html:2065"},
{"skill":"clr-audit","key":"L:C8>C15","severity":"fix","rule":"Do not use a predicted effect as proof of the cause when the prediction is also explained by a rival cause. Owner: measurements from code-host data.","finding":"pe counts view opens, which code hosts do not record; engineers who filter the view already use it (selection).","proposed":"pe: 'Requests whose first review comes within an hour of a chat message linking the pull request are a larger share of first reviews than requests with no linked chat message, at the same PR size (code-host timestamps and chat export, per team, without names).'","source":"index.html:2065"},
{"skill":"clr-audit","key":"O:C8>C15","severity":"fix","rule":"Record the measurement that would close it.","finding":"The 'no chat message' group contains requests sent by direct message (C26), which nobody can count. The drop rule is C8's falsifier and tests C8, not the link.","proposed":"me: 'Ask engineers, without names, which they check first for owed reviews, the code host or chat, and whether they ever filtered the code-host view to their own requests. Count only team-channel messages; say that direct messages are excluded. If most engineers check the code host first, drop this link.'","source":"index.html:2280"},
{"skill":"clr-audit","key":"N:C15","severity":"fix","rule":"Entity type: an entry point has no inbound link (handbook notes defect 12, same as R2, R3).","finding":"C15 is typed condition and now has an inbound link, C8>C15.","proposed":"Retype C15 as effect, or remove C8>C15 and keep C15 an entry point.","source":"index.html:567"},
{"skill":"clr-audit","key":"L:C8>C15","severity":"consider","rule":"Causality existence: a mechanism with a quantity in it.","finding":"ca has no quantity.","proposed":"ca: 'Each look costs a few seconds in either place; people keep looking where the share of looks that find something addressed to them is highest. Chat messages are addressed to the reader or the team; in the code-host inbox most entries are not (C8).'","source":"index.html:2065"},
{"skill":"clr-audit","key":"L:C8>C15","severity":"consider","rule":"Tautology: two different measurements from two different systems.","finding":"C8's falsifier ('nobody on the team re-asks in a channel') measures chat traffic, which is C15 and U4.","proposed":"C8 falsify: 'In one week of code-host notifications for a sample of engineers (counts only, pooled, no names), review requests addressed to the person or their team make up more than half of the entries.'","source":"index.html:534"},
{"skill":"clr-audit","key":"L:C8>E22","severity":"fix","rule":"Clarity: Would two readers measure it the same way?","finding":"if 'nothing tells a person' and because 'no whose-turn' contradict reworded C8, which says the code host does list owed reviews.","proposed":"if: 'If the reviews a person owes are listed only among many irrelevant items, with no age and no escalation, then free moments pass without picking one up, and it waits for a later gap.' because: 'a free moment is used for a PR only if the person notices, in that moment, that it needs them; in a list where most entries are irrelevant and none shows its age, most free moments go to other work.'","source":"index.html:2053"},
{"skill":"clr-audit","key":"L:C15>U4","severity":"fix","rule":"Additional cause: the alternatives, named.","finding":"ad says C8 is drawn as a separate cause; C8 is now also the cause of C15, and C9 is narrowed.","proposed":"ad: 'C8 reaches U4 directly and through C15. C9 adds a commitment where requests are public. C26 sends requests to chat as direct messages.'","source":"index.html:1811"},
{"skill":"clr-audit","key":"L:E24>E22","severity":"consider","rule":"Additional cause: the alternatives, named.","finding":"ad 'C8 (the person is not told)' no longer matches C8; C25 carries the same 'finish the one in hand first' mechanism.","proposed":"ad: 'C8 (the owed review is listed among irrelevant items) and C22 (different hours) add to it. C25 (nobody breaks off work in progress) is the norm that keeps the item in hand first; see C25>E22.'","source":"index.html:2210"},
{"skill":"clr-audit","key":"L:C25>E22","severity":"fix","rule":"Clarity: Would two readers measure it the same way?","finding":"if adds 'only' and names the clause of C25 that shortens waits; the clause that makes a request wait is 'nobody is expected to drop work in progress'.","proposed":"if: 'If nobody is expected to break off work in progress for a review, and pending reviews are done at the next start of new work or a new agent session, then a request waits for the next such start by someone who can judge it.'","source":"index.html:2089"},
{"skill":"clr-audit","key":"O:C25>E22","severity":"fix","rule":"Predicted effect: a second consequence the cause must produce; Do not use a predicted effect as proof of the cause when the prediction is also explained by a rival cause.","finding":"pe, OPEN me and C25's falsifier are one measurement and test C25's existence. Reciprocal reviewing (Honeycomb, in E22 evidence) produces the same clustering. Agent session starts are not in code-host data.","proposed":"pe: 'Requests that arrive in the hour before a reviewer's next own pull request event wait less for a first review than requests that arrive in the hour after one, at the same PR size (code-host timestamps, per team, without names).' Add to me: 'Clustering after own pull requests is also produced by reciprocal reviewing; count first reviews that go to the author of a pull request the reviewer opened that day, and exclude them.'","source":"index.html:2089, index.html:2284"},
{"skill":"clr-audit","key":"O:C25>E22","severity":"fix","rule":"House on fire: Time order or a control test, then rejected or turned into a loop.","finding":"rv calls the reverse plausible and a loop; rv is not in the OPEN keys and no loop is drawn.","proposed":"Add 'rv' to keys; add to me: 'Ask the team when the norm started, and compare with the quarter T1 began to rise. A norm older than the rise rejects the reverse.'","source":"index.html:2284"},
{"skill":"clr-audit","key":"L:C25>E22","severity":"fix","rule":"Additional cause: the alternatives, named.","finding":"ad names R2 and E24 as setting how often starts come (modifiers), not as other causes of E22.","proposed":"ad: 'R2 (review after project work), E13 and E24 (own work in progress), C8 (owed review listed among irrelevant items) and the meetings and focus time in E22's own text also produce the wait.'","source":"index.html:2089"},
{"skill":"clr-audit","key":"L:C25>E22","severity":"consider","rule":"Causality existence: a mechanism with a quantity in it; Clarity.","finding":"ca does not say whether starts are pooled across reviewers; with a direct message (C26) only one person's starts count.","proposed":"ca: 'Expected wait ≈ half the interval between consecutive starts, pooled over everyone the request reaches: one person for a direct message (C26), all who can judge it for a team request, plus the review itself.'","source":"index.html:2089"},
{"skill":"clr-audit","key":"L:C25>E22","severity":"question","rule":"Tautology: Is the effect just the cause restated? / Additional cause.","finding":"R2 ('review is scheduled after project work') and C25 state one timing rule; R2>E22 and C25>E22 drop rules read the same timestamp clustering.","proposed":"Owner: is C25 the pending R2 rewording? If so, merge R2 and C25 and keep one link into E22.","source":"index.html:1703, index.html:2089"},
{"skill":"clr-audit","key":"CLOUD","severity":"question","rule":"Entity existence: Do the cause and the effect exist as stated?","finding":"C25 records want 2 as current practice. The Core conflict tab says the earlier cloud failed because both wants held at once. If R2 is want 1 in practice, both wants are again shown as holding.","proposed":"Owner decides whether R2 describes want 1. No change to the cloud proposed.","source":"index.html:630"},
{"key":"L:U2>E19","status":"still open","round1":true},
{"key":"L:E7>E2","status":"still open","round1":true},
{"key":"L:E14>U13","status":"still open","round1":true},
{"key":"L:E13>E22","status":"still open","round1":true},
{"key":"L:C7>E2","status":"still open","round1":true},
{"key":"L:C24>E2","status":"still open","round1":true},
{"key":"L:C7>E18","status":"still open","round1":true},
{"key":"L:R10>E13","status":"still open","round1":true},
{"key":"L:R10>E24","status":"still open","round1":true},
{"key":"L:R2>U14","status":"still open","round1":true},
{"key":"L:U13>U4","status":"still open","round1":true},
{"key":"L:C21>E11","status":"still open","round1":true},
{"key":"L:C8>E22","status":"still open","round1":true},
{"key":"L:E22>E3","status":"still open","round1":true},
{"key":"L:C24>E8","status":"still open","round1":true},
{"key":"L:E1>E14","status":"still open","round1":true},
{"key":"L:E14>U13","status":"still open","round1":true},
{"key":"L:E14>E11","status":"still open","round1":true},
{"key":"L:C23>U9","status":"still open","round1":true},
{"key":"L:E13>E2","status":"still open","round1":true},
{"key":"L:U13>U5","status":"still open","round1":true},
{"key":"L:C2>E18","status":"still open","round1":true},
{"key":"L:E24>E18","status":"still open","round1":true},
{"key":"L:E18>E16","status":"still open","round1":true},
{"key":"L:C18>U11","status":"still open","round1":true},
{"key":"L:C19>U12","status":"still open","round1":true},
{"key":"L:U4>U10","status":"still open","round1":true},
{"key":"L:E7>U13","status":"still open","round1":true},
{"key":"L:E8>U13","status":"still open","round1":true},
{"key":"L:E18>E15","status":"still open","round1":true},
{"key":"L:E18>E11","status":"still open","round1":true},
{"key":"L:C20>E11","status":"still open","round1":true},
{"key":"L:C1>E23","status":"still open","round1":true},
{"key":"L:E23>U10","status":"still open","round1":true},
{"key":"L:U13>U6","status":"still open","round1":true},
{"key":"L:C22>U13,C23>U9,C14>U4,C20>U13","status":"still open","round1":true},
{"key":"O:C11>U1","status":"still open","round1":true},
{"key":"L:C22>U1","status":"still open","round1":true},
{"key":"L:C15>U4","status":"still open","round1":true},
{"key":"L:R9>R2","status":"still open","round1":true},
{"key":"L:U6>E19","status":"still open","round1":true},
{"key":"L:E19>U6","status":"still open","round1":true},
{"key":"L:C13>E21","status":"still open","round1":true},
{"key":"L:U2>E19,U6>E19,E19>U6","status":"still open","round1":true},
{"key":"O:16 links with undrawn reversals","status":"still open","round1":true},
{"key":"O:13 reviewer-report-only links","status":"still open","round1":true},
{"key":"O:conference-only links","status":"still open","round1":true},
{"key":"L:C7>E2,E7>E2,E13>E2,C14>E2,C24>E2","status":"still open","round1":true},
{"key":"L:E7>E2","status":"still open","round1":true},
{"key":"L:C11>U1","status":"still open","round1":true}
]
```
