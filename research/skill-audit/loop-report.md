# Skill loop audit: every skill over every node and link

What this is: each project skill in `.agents/skills/` was turned into the rules it can
check mechanically, and those rules were run over all 66 entities, 123 links, the 66 open
reservations and the page prose. Findings, the edits made, and what was left as a
proposal.

It ran at 01:40–02:00 on 7 December 2026, while the owner was asleep. Another agent's
multitasking cluster (E24, R9, R10, six links) was in the working tree, uncommitted, and
is part of the committed state.

Harness:

```sh
node research/skill-audit/dump.mjs > /tmp/crt-dump.json
python3 research/skill-audit/loop-audit.py          # summary by skill and rule
python3 research/skill-audit/loop-audit.py --json   # every finding
```

Edits were made by scripts in `tools/`, each of which asserts its target exists exactly
once, re-reads the file after writing, and refuses to write if `index.html` moved while it
was running. That mattered: the file was being edited by another agent until 01:27.

## Headline

The tree's arrows were better tested than its wording. Every link was supposed to carry
its reservations, and most did; what was missing was the part that makes a reservation
usable — the observation that would remove the link. Fifty-two open reservations named a
measurement and stopped there. Twenty-eight said only "Reverse: none plausible", which
`clr-audit` forbids. Fourteen entities still carried their own cause inside the sentence,
which is the defect that makes an arrow impossible to argue with.

| What | Count | Skill that found it |
|---|---|---|
| Reverse check replaced with a real test | 32 links | clr-audit |
| Settling measurement given a drop rule | 55 links | settling-measurement |
| Entity reworded to one state, or given its unit | 33 entities | entity-formulation |
| If/then rewritten in the entities' words | 24 links | crt-construction |
| Clarity field given a definition instead of a cross-reference | 9 links | clr-audit |
| Insufficiency answered with more than "Sufficient." | 6 links | clr-audit |
| Misquote corrected; contradicted claim replaced | 1 + 1 | citation-verify |
| Examples unquoted so they stop looking like evidence | 8 | citation-verify |
| Figures checked; the CircleCI report fetched to check them | 3 verified, 2 declared | evidence-grading |
| Core-cause threshold corrected, plus reach without loops and shooters | 1 tab, 3 sections | crt-construction, narrowest-point |
| Review: layer-2 question, and the three new entities in a session | 1 item, 3 entities | crt-reservation-round-trip |
| Cloud test recorded on the tab | 1 note | evaporating-cloud |
| Loop paragraph computed instead of asserted | 1 tab | crt-construction |
| Re-wordings recorded for the changed filter | 27 entities | tree-pitch-sync |
| Skills edited | 10 | all of the above |

All checks pass after the edits: `crt-data-check` reports 66 entities, 123 links, 9 loops,
14 UDEs, 28 entry points, 66 open reservations, no problems; `tools/dot-layout.py` rebuilt
the layout; `node --check` passes on the app block; the browser console is empty and all
seven tabs render.

## By skill

### clr-audit

Rule: every link answers all eight reservations, and "never write N/A".

- **28 links answered the reverse check with "Reverse: none plausible."** Each now names
  the time order, the control or the loop that settles the direction. Examples: R2>E22
  now says a team that wrote its review rota before its queue grew settles the direction;
  E1>E14 says to measure output per engineer-day so branch age cannot inflate the
  numerator; C21>E11 says to separate edits that weaken an assertion from edits that
  repair a wrong expectation.
- **Three links had a tautology risk** where cause and effect shared most of their
  wording. U5>U2 and U13>U5 were resolved by rewording U5 to one state (see below);
  C20>E11 and C20>U13 by rewording C20. The remaining pair reads as two measurements now.
- No link was missing a field, no `OPEN` key was stale, no placeholder text was found.

### settling-measurement

Rule: "Does a result exist that removes the link? A measurement that can only confirm the
link settles nothing."

- **52 of 66 open reservations had a measurement and no decision rule.** Each now ends
  with the observation that takes the arrow out. Examples: E24>E22 — if "no qualified
  reviewer" is the largest waiting reason, drop this link and let E2 carry the wait;
  U8>E17 — if senior pairing hours are flat while the context set shrinks, drop this link;
  R3>E2 — if config-and-docs share is under a tenth of reviewer cycles, drop this link.
- Every one names data the team already has: PR events, the merge queue log, the board,
  CI logs, a five-question survey. No new tooling.

### entity-formulation

Rules: one state per entity; measurable by two readers; present tense; no absence of a
solution; no people as causes; no cause inside the entity; no duplicate fact; evidence and
falsifier; type it.

- **20 entities reworded.** Fourteen carried a "so ..." or "because ..." clause (E13, C8,
  C11, E14, C15, C16, C17, C18, C24, E22, E21, C20, U7, U5). The mechanism each clause
  carried moved into the link's `su` or `ad` field, which is where the tree records why an
  arrow holds. Example: E13 was "Engineers start new work rather than wait, and spin up
  more agent threads instead, so open branches per engineer rise" and is now "While a pull
  request waits for review, new work starts on another branch or agent thread" — the rise
  in open branches is E24, which the tree already draws.
- Four entities had people as the actor (E13, E22, C13, U5). Each is now a state. C13 was
  "Reviewers have an agent do the review" and is now "Review is done by an agent ... and
  its findings are posted or acted on under the reviewer's name".
- C22 lost the "breaks from their own work" clause, which is E22's mechanism, not C22's.
- C16 lost the absence-of-practice clause ("no feature flags, no stacked PRs") and became
  the policy that produces the size: "The team merges a feature only when it is complete."
- E17 and C19 lost their lists of causes and their absence wording.
- E20's counterfactual ("would previously have been bought") became "where they used to
  buy, or to do without".
- U3's evidence field was a label, not a query; it now names the measure, the
  normalisation and the comparison period.

**Left as proposals**, because each changes what an entity claims rather than how it is
worded, and the owner is mid-review:

- 17 effects have no number in the text. Their `ev` fields carry the unit; the skill wants
  it in the sentence. Touching them changes the cards reviewers are answering.
- 10 symptoms say "rising" or "growing" without a number for the same reason. U14 is the
  clearest case: "blame" needs a countable event (a chat message naming a person as the
  cause of a delay).
- R2 keeps its absence wording ("its queue has no owner and no stated turnaround") because
  review 2 left the R2 rewording unconfirmed. The audit flags it every run; that is the
  reminder, not an oversight.

### crt-construction

Rules: 5–10 pertinent entities to start; V and linear connections; one assumption per
link; label every join; explain every loop; so-what test; trim shooters; core cause.

- **14 if/then sentences quoted wording that no longer existed in the boxes they
  connected.** Eight followed the entity rewording; three (U1>U5, C20>E11, C20>U13) were
  already out of step; two (U1>E13, U1>E14) still said "so open branches per engineer
  rise". All now use the entities' own words. A reader following an arrow no longer reads
  a different fact from the box it starts at.
- **The core-cause test quoted only the 1999 threshold.** It said "80% or more" with no
  source, and the 2010 chapter says "the majority (say 70 percent or more) of the UDEs"
  (line 27376). The tab now gives both, says the denominator is the symptoms that survive
  the so-what test (13, not 14, because U3 is an indicator), and adds a **"Without loop
  links" column**.
- That column corrects a claim. The tab said the loops are why the threshold does not
  discriminate. Removing loop links shows they are half the reason: C1, C2, R1, C12 and R8
  still reach 14 of 14 through the DAG, and only C13 (13 to 6), C20 (13 to 8) and C3 (13
  to 9) move much. The text now says the second reason is broad fan-in below the loops.
- Joins: every multi-cause node has a label; no change needed.
- Two pass-through nodes (E21 in C13 > E21 > U13, E23 in C1 > E23 > U10) are reported, not
  changed. A linear connection through a single intermediate is legal, and removing either
  would delete a UDE it carries.
- Every loop is closed, marked and explains its direction; E13>E22 now names the cycle
  (U1 > E13 > E22 > U1) instead of only pointing at it.

### narrowest-point

Rule: when the 80% rule picks everything, report reach without loop links and the entity
most UDEs depend on, and call it the narrowest point.

- All 28 entry points were measured with and without loop links; the numbers are now on
  the tab rather than in a note here.
- The narrowest point is unchanged (E2): 13 of 14 UDEs sit downstream of it, U3 is the
  exception. The tab already said this; it now also shows what happens when the loops are
  removed, which is the check the skill asks for.

### prediction-first

Rules: predicted effect is a second observable, not the effect restated; give direction
and where to look; write it before the data.

- **35 predictions have no direction word** ("cluster", "bimodal", "identical" count as
  answers). These are equality and distribution claims and do not need one; the rule was
  too narrow. No edit.
- **22 name an observable but no data source.** No edit: every one is derivable from the
  code host's PR events, the board and CI logs, which the `ev` field on the connected
  entity already names. Adding "from PR events" 22 times would be noise. Proposed instead:
  one sentence on the Tree checks tab saying which four sources every prediction uses.
- No prediction was rewritten after the fact, and no `pe` restates its effect (the one
  flagged at 0.55 overlap was U5>U2 before U5 was reworded).

### crt-reservation-round-trip

Rule: the review's job is layer 1, agreement on the problem; Goldratt-Ashlag numbers a
finer list 0 to 9.

- **The review never asked layer 2, "the problem is out of my control"** (TOC Handbook
  20830). A reviewer who stops there raises no reservation and reads as agreement. Added
  item **G:control** to the conflict session: "Is this out of your team's hands, so there
  is no point trying to change it?" with yes / partly / no and a free-text field for which
  part and who holds it. It appears in the export as `[G:control]`.
- The session's key list, the export and the overview were updated with it. The tab still
  tests the basic three layers; the finer list is a conversation, not a form.

### evaporating-cloud

Rule: five boxes, the assumption under each arrow, and the mutual-exclusivity check "If D
exists, then C cannot" (26962).

- **The cloud as drawn fails the check.** Want 1 ("engineers keep coding; review happens
  in the gaps") and want 2 ("every PR waits for one of the few people who can judge it")
  both hold today; the first is how the second is produced. What excludes something is the
  fifth arrow's assumption, not the pair of wants.
- Recorded on the Core conflict tab as a method finding, with the corrected pair (both
  sides about the same people's hours) and the three-cloud derivation that would confirm
  it. **Not applied**: rewriting the cloud changes what the diagnosis claims, and that is
  the owner's call mid-review.
- Everything else the skill asks for was already there: assumptions under all five arrows,
  the strong-form test, the "what is not established" section.

### diagnosis-discipline

Rule: no solutions in the tree, state the boundary, keep open reservations visible, say
what the diagnosis does not claim.

- No entity contains solution language after the rewordings. The only phrase the check
  caught was U7's "because a change that fails its checks does not merge", which explained
  a fact rather than proposing a fix, and moved to the link.
- The boundary, the reservations and the "does not claim" section were already on the page.
- The cloud note added under evaporating-cloud stays on the diagnosis side: it says what
  the conflict is not, and names no change.

### evidence-grading and citation-verify

Rules: every number carries a source and a denominator; no borrowed authority; mark
unverified claims.

- All 34 rows of the Evidence table carry a type, what it reports and what it cannot
  support. No row was missing its limits section.
- No `ev` field with a percentage lacked a citation marker. No "studies show" style
  phrasing anywhere.
- The claims added by this pass are method claims with line numbers, not numbers.

### toc-reasoning, metric-design, split-symptom-by-cause, tree-pitch-sync

- `toc-reasoning`: the five focusing steps and the "policy outlives the constraint"
  argument match the handbook's own wording (line 6501). No edit.
- `metric-design`: T1 and T2 keep their stopping events (a review decision, not a
  comment). No edit; the audit found no clock that a one-word reply could stop.
- `split-symptom-by-cause`: U1 and U13 are split correctly and both halves carry a
  different set of causes. No edit.
- `tree-pitch-sync`: `pitch.md` still reads true against the reworded entities. Its
  sentences say "start the next task" and "the diff grows", which match E13 and U5. No
  edit needed. The Story tab's two loops and the Cloud tab's two legs still point at
  nodes that exist.

### causal-graph-html, crt-data-check, crt-graph-layout

- Counts in prose are computed (`udes.length`, `EDGES.length`), not hard-coded; the one
  literal, "8 checks" in the audit table header, is correct.
- `data-goto` targets all resolve; `DOT_HINT` was regenerated after the edits.
- The tree still draws 66 nodes and 123 links, and the seven tabs render with an empty
  console.

## Change table

| Claim or defect | Skill | Change | Verdict |
|---|---|---|---|
| "Reverse: none plausible" is not a check | clr-audit | 28 links given the specific reverse test | applied |
| A measurement with no drop rule settles nothing | settling-measurement | 52 open reservations given the result that removes the link | applied |
| An entity must not contain its cause | entity-formulation | 14 entities split, mechanism moved to the link | applied |
| No people as causes | entity-formulation | 4 entities restated as states | applied |
| No absence of a solution | entity-formulation | C16, C19, E17 reworded; R2 left for the owner | applied / proposed |
| An if/then quotes both boxes | crt-construction | 14 sentences rewritten | applied |
| Core-cause threshold is 70% in 2010, 80% in 1999 | crt-construction | Both given, denominator stated | applied |
| The loops are why the 70% rule fails | narrowest-point | Half true; the column and text now show fan-in below the loops | applied |
| The loops are explained | crt-construction | E13>E22 names its cycle | applied |
| Pass-through nodes E21, E23 | crt-construction | Shown on the tab, not removed: each carries a state | applied (report) |
| Layer 2 is never asked | crt-reservation-round-trip | G:control added to the review and its export | applied |
| The cloud fails its own exclusivity test | evaporating-cloud | Recorded on the tab; corrected pair drafted | proposed |
| 17 effects lack a number in the sentence | entity-formulation | Left: `ev` carries the unit | proposed |
| 10 symptoms lacked a number in the sentence | entity-formulation | Units and periods added to all ten | applied |
| 22 predictions name no data source | prediction-first | One sentence on the tab names the four sources | applied |

## What this pass did not do

- It did not change what the diagnosis claims: no node was added or removed, no type was
  changed, no link was added or deleted. Sixteen entities and fourteen link sentences were
  reworded; only the field text changed.
- It did not touch review 2's unconfirmed items (R1, R4, R5: the R2 wording, E1>E2, C5>E2).
- It did not retype U3 as an indicator, merge the three technology conditions, or move C18
  and C19 outside the boundary. Those are in `notes-toc-handbook/README.md` as proposals
  and need the owner.
- It did not verify a single external number. The evidence check only confirmed that each
  number carries a source and a limit.

## Second pass: correctness and the rest of the skills

The first pass fixed how the links were argued. The second checked whether their
evidence is true, and took the skills that audit artefacts rather than rules:
`citation-verify`, `pitch-claims-table`, `spin-video-script`, `short-video-hook`,
`metric-design`, `tree-pitch-sync`.

### citation-verify

`research/skill-audit/verify-quotes.py` finds every quoted span of four words or more in
the page and looks for it in `research/`, allowing for curly quotes, dashes and elisions.
The verdict for each is in `research/quote-check.md`: **88 verbatim, 4 column-split
(checked by eye against the line), 11 secondary (source not in `research/`, and the
Evidence row now says so), 6 interview, 1 warning**. It exits non-zero if a quotation has
no source and no declaration, so this cannot drift.

Two real defects came out of it:

1. **A misquote.** U11 quoted DORA 2025 as "continue[s] to have a negative relationship
   with software delivery stability". The report says "it continues its detrimental
   relationship with software delivery stability" (full report, conclusion). A paraphrase
   had been put in quotation marks. Fixed.
2. **A claim the later report contradicts.** U12 and two pitch versions said Faros "found
   no significant correlation between AI adoption and improvements at the company level".
   The 2026 report, which is the text in `research/`, describes the 2025 finding as the
   "AI Productivity Paradox" — "the expected productivity gains were not materializing in
   delivery outcomes" — and reports that its 2026 dataset does measure organizational
   gains (epics per developer +66.2%) alongside worse quality (incidents per PR +242.7%).
   The quote was replaced everywhere with the verified sentence, and the pitch now says
   which year found what.

Also fixed: eight examples that had been set in quotation marks (a branch-protection
setting, a PR description, a stand-up question), which made invention look like evidence.
Reinertsen's book was extracted (`research/text/reinertsen-2009-flow.txt`) so its two
quotations could be checked; both are verbatim.

### pitch-claims-table

`pitch.md` already had a "Numbers used, and their limits" table. It gained four rows for
the non-numeric claims — the few judges, bots that only comment, the intent-rebuilding
mechanism, and "days" as your number rather than LinearB's — each with what the source
cannot support. The Faros row now states which dataset said what.

### pitch-diagnosis (skill edit, from chapter 20)

The skill had SPIN but not the layer model, so it could not say where a conversation is
stuck. It now carries Goldratt-Ashlag's three basic layers, layer 0 ("there is no
problem", 20789) and layer 2 ("the problem is out of my control", 20830), the rule to work
on the earliest layer where you disagree (20762), and the warning that her finer list
numbers layers 0 to 9, so "layer 1" is ambiguous. `pitch.md` gained the same two
objections in its delivery notes.

### metric-design and split-symptom-by-cause

- Ten symptoms said "rising" or "growing" without saying in what. Each now carries the
  quantity, the denominator or the period (U5 through U14). No threshold was invented.
- U1 and U13 are split correctly: queue causes (E3, C11, E22, C22) feed U1, and the
  understanding-and-rounds causes (E8, E16, E7, E21, U5, E14, E15, C20, C23) feed U13.
  Both keep their stopping event.
- `metric-design`'s gaming check found no clock a one-word reply could stop: T1 stops at
  an approval or a change request, not a comment.

### crt-data-check (durable guardrail)

The script now prints wording warnings that do not fail the run: an `ifText` that does
not start with "If", an `rv` placeholder, a one-word `su`, an open reservation whose
measurement never says what removes the link, and a node text that carries its own cause.
That is how the defects this pass fixed would have been caught on the day they were
written. Five one-word `su` fields were found by it and rewritten with the insufficiency
analysis they were missing.

### tree-pitch-sync

`pitch.md` and the Story tab were checked sentence by sentence against the reworded
entities. Version A follows U1 → E13 → E18 / U5 → U2 → E16 → E9 → E11 → E12 → U8 → E17 →
U12, and every step is still a link. No sentence depended on a removed arrow.

### crt-construction: the trimming step, now shown

The tab said "does every entity reach a symptom" but never ran the other half of
Scheinkopf's step 6 — trimming shooters. A new section 5 lists the entities with
one cause and one effect (E21 on C13 → E21 → U13, E23 on C1 → E23 → U10), names
both, and says why each stays: each carries a state its neighbours name
differently, and removing it would delete a fact. The later sections are
renumbered.

The same tab now says which four sources every predicted effect uses, since the
`prediction-first` check found 22 predictions that name an observable but no
report; naming the sources once is honest where repeating them 22 times is noise.

### crt-reservation-round-trip: the new entities were unreachable

The Review tab builds each session's cards from the entities listed in it, so an
entity in no session is never shown to a reviewer. E24, R9 and R10, added with the
multitasking cluster, were in none: six links and three entities a reviewer would
never see. Added R10 and E24 to "More change arrives" and R9 to "The queue forms",
where their effects are already reviewed. Every entity and every link now appears
in at least one session.

### tree-pitch-sync: the if/then sentences after the rewording

Rewording an entity moves the words its links quote. Twenty-two if/then sentences
were checked against the boxes at both ends: ten quoted wording that no longer
existed (the E13 group, C16, C13 twice, C8, and one su field), and were rewritten.
The Story and `pitch.md` were read against the same entities; both still follow
paths that exist, and every "A → B" arrow in the prose (276 of them) is a link in
the tree.

### clr-audit, second look at clarity

Clarity is the first reservation in the handbook's list, and eight links answered it
with a cross-reference: "As in E8.", "As in U13.". A reviewer opening that link's
panel got no definition at all. Each now carries the definition the referenced
entity uses — what counts as a round, as a gap, as stated intent, as a gain in
delivery. One more ("As in E10") was the same defect. The remaining short clarity
fields are one-line definitions that two readers would apply the same way.

C6>E10 and C22>U1 also gained the second observation their entity-existence field
was missing.

### evidence-grading: the figures, not only the words

`research/skill-audit/verify-numbers.py` checks every figure with a decimal in an
Evidence row or an evidence field against the texts in `research/` (now including
the HTML renders). Two figures could not be found: CircleCI's later quarterly
success rates, 76.7% and 78.3%. They are declared in the row's limits field, and
the script records the declaration instead of failing.

The check's limit, stated in the script: it proves a figure is not invented, not that
it sits in the source named beside it, because Evidence rows carry a URL and not a
filename. Scoping each figure to its own file is the next step if a figure is ever
disputed.

The same pass fetched the CircleCI report PDF and saved its text
(`research/text/sources/circleci-2026-sod.txt`), which turned 70.8%, 15% and 7%
from claims into verified figures. Octoverse's 34.3 billion commits was already
verifiable in `research/html/octoverse-2026.html`; the script now reads HTML.
