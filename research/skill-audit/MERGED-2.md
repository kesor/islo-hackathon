# Skill audit, round 2, merged (7 December 2026)

The same 11 agents and 24 skills as round 1 (`MERGED.md`), run against the tree after the
owner replaced the core conflict and added C25 and C26 (brief: `BRIEF-2.md`). Each agent
gave every round-1 finding a status and audited in full what changed. All new findings
are in `merged-findings-2.json`.

| Report | new fix | new consider | new question | round 1 fixed | still open | obsolete |
|---|---|---|---|---|---|---|
| `cloud-2.md` | 11 | 4 | 1 | 10 | 1 | 4 |
| `entities-2.md` | 8 | 6 | 1 | 0 | 38 | 0 |
| `evidence-entities-2.md` | 3 | 5 | 1 | 10 | 12 | 0 |
| `evidence-links-2.md` | 4 | 8 | 2 | 9 | 18 | 0 |
| `links-a-2.md` | 5 | 7 | 0 | 1 | 54 | 0 |
| `links-b-2.md` | 14 | 5 | 2 | 0 | 50 | 0 |
| `measurements-2.md` | 10 | 6 | 1 | 1 | 90 | 0 |
| `page-2.md` | 5 | 3 | 0 | 2 | 8 | 1 |
| `pitch-2.md` | 4 | 10 | 1 | 1 | 40 | 0 |
| `research-gaps-2.md` | 6 | 8 | 1 | 0 | 48 | 0 |
| `structure-2.md` | 7 | 8 | 2 | 2 | 61 | 0 |
| total | 77 | 70 | 12 | 36 | 420 | 5 |

Round 1 had 461 findings with statuses. 36 were fixed, 5 are obsolete and 420 are still
open. Most of the open ones are round-1 "consider" items, or round-1 fixes that wait on the
owner's decisions in `MERGED.md`.

## Applied after round 2 (uncommitted at the time of writing)

- **E3:** join changed from joint to contrib. Either the capacity branch (E2) or the
  scheduling branch (R2, E22) can grow the queue on its own. This matches the owner's
  position and the "Sufficient" texts on E2 > E3 and E22 > E3.
- **C8, the wording left from the old entity:**
  - C8 > E22, C8 > U4, U1 > U4, C15 > U4 and E3 > U1 no longer say "nothing tells a
    person" or "one notification". C8 > U4 now covers direct messages.
  - C8's evidence now quotes the reviewer's own words ("no good indication how long
    something has been waiting for", "no escalation path").
  - It names GitHub's opt-in scheduled reminders to Slack.
  - It states Nudge's 60% exactly: 8,500 overdue pull requests, 197 to 77 hours, against
    overdue pull requests that got no notification.
  - It adds two transcripts on bot pull requests.
- **C15:** retyped as an effect, because it now has a cause (C8 > C15). Its wording now
  says "review views", the term C8 uses. It got a supporting transcript and a counter-case.
- **C11:** limited to the code host ("a team reviewer or a CODEOWNERS team"). It no
  longer contradicts C26, which is about chat.
- **C26 and C26 > U1:**
  - The measurement now matches each request against the team channel export. Round 1 had
    repeated C11's code-host comparison with the opposite prediction.
  - The measurement no longer times the team leader, one identifiable person.
  - Markey (2000) is cited against the link, with the reason both can hold.
  - The rv, su and ad fields are corrected.
- **C25 and C25 > E22:**
  - Evidence added: DevCycle, a LeadDev tech lead, the TOC Handbook (38080), and two
    counter-cases.
  - The falsifier and the measurement now compare the hour after a reviewer's own task
    boundary with the hour after a mid-task push. They exclude reciprocal reviewing.
- **C8 > C15:** the measurement now uses code-host data only: time to first review in
  weeks with many auto-merged bot pull requests against weeks with few. Nudge is cited
  against the link.
- **C9 > U4:** the limit to public channels moved from ad to su.
- **U4:**
  - Four transcripts added.
  - A note that a channel export misses direct messages.
  - The falsifier no longer names a rota, which was a solution.
- **C5:** the "top three give more than half" test now holds only for areas with six or
  more approvers. Below six it is true by arithmetic.
- **The quiz figure:** C2 > E17 and E16 now say "17 percentage points (about 50% against
  67%)".
- **Core conflict tab:**
  - The heading says five arrows and the arrows point upward.
  - The need 2 → want 2 claim and assumption are reworded. The time-zone case (C22) is
    named as where want 2 still leaves a wait.
  - The two unsourced quotes are gone.
  - The 300 to 400 line figure now names its source, SmartBear's vendor case study at
    Cisco.
  - The loop cards are rewritten around want 1's waits.
  - The symptom table now labels U1 as both legs, U6 and U10 as the focus leg, and adds
    the E24 path to U11.
  - Arrowheads no longer overlap the box text.
- **Review tab:**
  - Answers on the old cloud are moved to `C:cloud-before-7dec` and exported with the old
    need labels. Tested in Chrome with a fake stored answer.
  - The cloud card shows a change note.
  - C25 and C26 are in review sessions.
  - The export says "expects" for want 2.
  - The duplicate C8 change entry is removed.
- **Tree checks tab:** core-cause shares are counted over the 13 pertinent symptoms. The
  narrow-point note names E3 and the scheduling branch, not E2.
- **Story:** "The conflict underneath", "Escalation to chat" and the capacity paragraph
  are rewritten for the new cloud, C8, C25 and C26. The link opens the Core conflict tab.
- **Pitch:** the Slack passage in version A (`pitch.md` 40–45) now uses the new C8 and
  asks whether the request went to a channel or a direct message.
- **Owner's statements:** saved in `reviews/2026-12-07-evgeny-chat.md`, and the new
  links cite it.

## Not applied: the owner's decisions

1. **C25 against R2.** Which rule wins today at the start of a new agent session on the
   same task?
   - If engineers continue the task, R2 (want 1) is the practice and C25 is a stated norm
     that is not followed.
   - If they review first, C25 is the practice.

   Entities, links B, structure and the cloud audit all raise this. As drawn, removing C25
   while R2 stays makes the wait longer, so C25 > E22 fails the removal test. The proposed
   changes are:
   - type C25 as a policy (root);
   - drop its second clause, which repeats want 1;
   - consider a parallel entity for want 1.
2. **Is noise the main reason want 2 gets skipped?** The cloud says engineers skip the
   check to protect their task. The cloud tab's paragraph says the check fails because the
   views are drowned in noise (C8). If noise is the main reason, the conflict is not what
   keeps the system stuck (`cloud-2.md`).
3. **May a direct message be counted by an anonymous survey?** Code-host data cannot see
   direct messages, so C26 and part of U4 need one survey question per team, reported
   without names. It counts requests, not people, but it breaks the "code-host data only"
   rule. Until then, C26 is measured by matching requests against the team channel export.
4. **C8 as two entities.** The entities audit proposes:
   - one entity for the noise, with a count ("review requests are under a fifth of the
     items listed");
   - a separate condition for the sort order, newest first, so a request that has waited
     three days sits below newer activity. This needs a check of the current GitHub and
     GitLab defaults.
5. **C25 links to the review leg's costs.** The tree has no C25 > E24, E18 or E9, so the
   "what the review leg costs" card rests on no link.
6. **The team leader** as the person who absorbs direct messages (C26 > U8?).
7. **The layout.** It is narrower (3,574 px against 5,702), but drawn crossings rose from
   189 to 245. Choose whether to try `PRICE_CROSS=900` (`page-2.md`).
8. **GitLab.** C8 names GitLab, but nothing in `research/` covers its views. The
   product documentation for both hosts is not saved.

Round-1 decisions in `MERGED.md` that are still open: the joins on E8, the U13 split,
R6 > R3, Faros "+91%", the Review-tab baselines, the remaining pitch rewrite, and the
measurements that still score people (90 measurement findings are still open).
