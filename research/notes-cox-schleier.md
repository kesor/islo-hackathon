# The reservation list, settled from the TOC Handbook

Reference note for `index.html` and `.agents/skills/`. The chapter-by-chapter readings
are in `notes-toc-handbook/` (six readers, chapters 1–6, 13–24, 25, 28–30, 33–38). This
file covers only what that folder left open: how many categories of legitimate
reservation there are, what to call the reversal, and whether the method skills match
the book.

Source: Cox and Schleier (eds.), *Theory of Constraints Handbook* (McGraw-Hill 2010),
text at `text/cox-schleier-2010-toc-handbook.txt`. Line numbers are lines in that file,
first occurrence.

## Handoff-back

**Changed, applied 7 December 2026.** The reservation list on the page now follows the
handbook's order and levels: clarity first, then entity existence and causality
existence, then the four specific challenges, with tautology outside the list. `rv` is
displayed as "House on fire (cause-effect reversal)". Each check carries its position in
Scheinkopf 1999 (S), Dettmer 2007 (D) and its level in the handbook (H). Two skills were
corrected on attribution and three were given the source they were missing.

**Rejected.** Migrating to seven fields and folding tautology into causality existence.
Tautology asks a different question ("is the effect the cause restated"), it is in
Dettmer's eight, and 66 reservations still ride on it. Also rejected: deleting the
per-edge text, and calling the handbook's list "Scheinkopf's".

**Still open.** The cloud's mutual-exclusivity problem (part 2, defect 13), the 14-UDE
count against the handbook's 6–12, and review 2's R1, R4, R5, which are the owner's.

## The question: how many categories

Three lists exist. All three are in print; none of them is wrong, and the page has to
say which one it uses.

### Scheinkopf 1999, chapter 4: six, two levels

> "The first three categories are what I consider to be the basics, because they
> directly ask the three fundamental questions of sufficient cause. 1. Entity Existence
> ... 2. Causality Existence ... 3. Clarity" (`text/scheinkopf-1999-thinking-for-a-change.txt` 1939–1948)

> "The remaining three reservations are used when the questions posed with the entity or
> causality existence reservations are unanswered. 4. Additional cause ... 5. Cause
> insufficiency ... 6. Predicted effect" (2198–2214)

No reversal. No tautology. The word "reservation" appears in that chapter 81 times and
neither concept does.

### Cox, Blackstone and Schleier 2003: seven, three levels

Reprinted as Appendix B of chapter 25 in the handbook. Footnote 28 of chapter 25 (51365)
gives the provenance: "From Cox et al., 2003, pp. 83–88."

> "Three levels of categories of reservations exist. Each level probes deeper into
> investigating the logic structure ... We provide the three levels and seven categories
> of reservations with examples in Fig. 25-B1." (28416)

> Level 1, clarity: "In studying a diagram and encountering any problem, the clarity
> reservation is used. It is always the first reservation used." (28422)

> Level 2: "The entity existence and causality existence reservations are used to
> determine if the entity or statement itself exists or if the causality relationship
> exists." (28424)

> Level 3: "Additional Cause Reservation, Cause Insufficiency Reservation, House on Fire
> Reservation, and Predicted Effect Existence Reservation". "Level 3 challenges should
> only be used after applying the previous two levels." (28442, 28446)

> "The house on fire reservation (sometimes called the cause-effect reversal) is used to
> challenge the thought pattern where the cause and effect seem reversed." (28470)

Tautology is not in the list. The appendix also fixes the join labels: additional cause
is answered by the "magnitudinal and", where "all causes must be eliminated to eliminate
the effect" (28448), and insufficiency by the "conceptual and" (28468).

Mabin and Davies, chapter 23, agree on the count and cite Scheinkopf 1999 for it:

> "It does so through the seven Categories of Legitimate Reservation (CLR) (Goldratt,
> 1994, Chapter 15; Noreen et al., 1995; Dettmer, 1998; Scheinkopf, 1999, Chapter 4.
> Chapter 25, Appendix B of this Handbook lists and describes the CLR.)" (22736)

They cite a book that has six. The handbook contradicts itself on the count, which is
worth knowing before quoting either number as settled.

### Dettmer 2007: eight

> "Essentially, they are eight rules, or tests, of logic ... To be logically sound, a
> tree must be able to pass the first seven of these tests. The eight CLR include:
> 1. Clarity 2. Entity existence 3. Causality existence 4. Cause sufficiency
> 5. Additional cause 6. Cause-effect reversal 7. Predicted effect existence
> 8. Tautology (circular logic)" (`text/dettmer-2007-logical-thinking-process.txt` 2916–2927)

Dettmer also puts clarity first, and he renames Scheinkopf's insufficiency to
sufficiency. His extract in `text/` is front matter and chapter 1 only; the chapter 2
text on the exclusive OR is in the printed book, not in the file.

### Why the page now follows the handbook

Tautology is the only category the handbook lacks, and it is the one this page needs: 66
of 123 links carry an open reservation, and the tautology field is where "the effect
restates the cause" is recorded. Deleting or hiding it would have lost information and
broken the data model.

So the page keeps eight fields, and groups them the handbook's way:

| # | Display name | Level | Source tag |
|---|---|---|---|
| 1 | Clarity | 1 | S3 · D1 · H1 |
| 2 | Entity existence | 2 | S1 · D2 · H2 |
| 3 | Causality existence | 2 | S2 · D3 · H2 |
| 4 | Additional cause | 3 | S4 · D5 · H3 |
| 5 | Cause insufficiency | 3 | S5 · D4 · H3 |
| 6 | House on fire (cause-effect reversal) | 3 | D6 · H3 |
| 7 | Predicted effect existence | 3 | S6 · D7 · H3 |
| 8 | Tautology | not in the handbook | D8 |

The level headers are rendered from the data, so a later change to the grouping does not
need edits in three places.

## Skill audit against the handbook

Loaded and applied: `clr-audit`, `crt-construction`, `entity-formulation`,
`evaporating-cloud`, `narrowest-point`, `prediction-first`,
`crt-reservation-round-trip`, `causal-graph-html`, `diagnosis-discipline`,
`metric-design`, `settling-measurement`, `toc-reasoning`, `evidence-grading`,
`source-extraction`, `split-symptom-by-cause`, `tree-pitch-sync`, `crt-data-check`.
Not read: `citation-verify`, `pitch-claims-table`, `research-fold-in`,
`short-video-hook`, `spin-video-script`, `crt-graph-layout`.

Verdict: the method skills describe the book more faithfully than `index.html` follows
them. Nothing in the book contradicts `metric-design`, `settling-measurement`,
`diagnosis-discipline`, `toc-reasoning` or `crt-data-check`. Six skills needed edits.

### 1. `clr-audit`: attribution wrong, now fixed

It said reversal and tautology "come from later practice". The handbook puts reversal,
under its other name, in 2003. The skill now gives all three lists, their counts, the
two orders, and the rule that Level 3 comes after Levels 1 and 2.

### 2. `crt-construction`: two numbers had no source, now cited

- "5 to 10 pertinent entities" is Scheinkopf 1999 (5550) and Goldratt 1994 ("between
  five and ten"). Her 2010 chapter says "not fewer than six or more than twelve" UDEs
  (27364). Both are now in the skill.
- "20 to 40 entities is normal" has no source in either book. Scheinkopf's advice is
  against polishing, not against size (27471). The skill now says there is no size rule,
  gives the worked-example sizes, and leaves the guidance as the page's own convention.
- The join labels are now tied to the appendix: `contrib` is the magnitudinal "and",
  `joint` the conceptual "and", and `alt` has no handbook counterpart — it comes from
  Dettmer. That difference matters when a reviewer asks which book the label is from.

### 3. `narrowest-point`: two thresholds, two books, one denominator

It said "the 80% core-cause rule" with no year while `crt-construction` says 70% for
2010. Both books count *pertinent entities* — the ones left after the so-what test — not
every typed UDE. On this tree that is a different denominator: 14 typed UDEs, 13 after
U3 is called an indicator. Both books give the same next step when nothing passes 70 or
80: find the common cause of the few entry points, and if there is none, the cloud
(27376).

### 4. `prediction-first`: one overstatement, removed

It called predicted effect "the only check in the CLR list that can fail". The handbook
puts that check last because it is the one where "you are prepared to show the presenter
that his or her logic is flawed" (28472). Other checks fail too; this one fails with a
measurement rather than an argument. The skill now says that.

### 5. `crt-reservation-round-trip`: layer numbers collide

The skill says "first layer" and "second layer" in the basic three-layer sense.
Goldratt-Ashlag's chapter numbers a finer list 0 to 9, where layer 2 is "the problem is
out of my control" (20830) and the direction of the solution is layer 3 (20849). Anyone
who has read her chapter reads the skill's numbers wrong. The skill now says which
numbering it uses and what her Layer 0 ("there is no problem") implies for a review that
comes back saying the queue is fine.

### 6. `entity-formulation`: uncited, one rule missing

Nine of its rules are Oded Cohen's UDE checklist in chapter 24 (25118–25138), including
"must not blame someone" and "must not be a hidden solution". The one it lacked is "It
must not be a speculated cause" (25128) — stating a cause inside the symptom. That is
now rule 6, with the source, and the duplication of rule 8's number is fixed.

### 7. `evaporating-cloud`: completed, not corrected

Five-box structure confirmed (26864). Two tests were missing and are now in:

> "If D exists, then C cannot. If D' exists, then B cannot." (26962)

> "Write them in a way that it is obvious that they are mutually exclusive." (26896)

The handbook also lists "D and D' are not really contradictions to each other and could
actually coexist" as one of the five places the invalid assumption can sit (26866). The
page's own cloud fails that test, which is defect 13 in `part2-thinking-processes.md`.

### 8. `causal-graph-html`: field order was Dettmer's

Its edge snippet listed `su` before `ad`, Dettmer's order. The page now uses the
handbook's order, and the snippet follows it, with a note that the panel renders whatever
order the `CLR` array holds.

## Change table

| Claim | Where | Change | Verdict |
|---|---|---|---|
| The list is seven, in three levels, clarity first | Handbook ch. 25 App. B, 28416–28446 | Reordered `CLR`, added `lvl`, level headers in all three renderers | applied |
| Reversal is "house on fire" | 28470 | `rv` display name changed in `CLR`, `KIND_NAME`, `RES_KINDS_LINK` | applied |
| Tautology is not in the handbook's list | 28416 vs Dettmer 2925 | Kept as check 8 under a "not in the handbook list" header, tag `D8` | applied |
| The appendix is Cox et al. 2003, not Scheinkopf | 51365 | Evidence tab and method sources say so | applied |
| Tautology should be folded into causality | my option 2 in the handoff | Rejected: different question, in Dettmer, 66 reservations ride on it | rejected |
| Scheinkopf's threshold is 70% in 2010, 80% in 1999 | 27376; 1999 6239 | `crt-construction` and `narrowest-point` carry both, and the denominator | applied |
| Her UDE range is 6 to 12 | 27364 | `crt-construction` step 2 carries both ranges | applied |
| UDE wording rules are Cohen's | 25118–25138 | `entity-formulation` cites them, adds "no speculated cause" | applied |
| Clarity is always the first reservation | 28422 | Order changed; level-3-after-level-2 rule recorded | applied |
| Predicted effect is last because it is the demonstration | 28472 | `clr-audit` and `prediction-first` say so | applied |
| Layer numbers 0–9 exist and collide with "first layer" | 20830, 20849 | `crt-reservation-round-trip` distinguishes the two numberings | applied |
| The cloud's D and D' must be mutually exclusive | 26896, 26962 | `evaporating-cloud` gained the check | applied |
| The page's cloud fails that check | my reading against `CLOUD` | Proposed, not applied: the owner is mid-review; see part 2 defect 13 | proposed |

## What this note does not cover

Chapters 7–12 (production), 22, 26–27 and 31–32 were not read by anyone. The handbook's
copy repeats itself from about line 56,000; all line numbers here are first occurrence.
The Goldratt-Ashlag chapter was read from 20705 to 20840 only, enough for the numbering
and Layer 0.
