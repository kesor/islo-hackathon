# Skill audit, round 2 (7 December 2026)

Read `BRIEF.md` first: inputs, rules, severities and output format are the same. This
file says what changed and what round 2 does differently.

## What changed since round 1

Round 1 checked the tree at commit 179c3; its findings are in your round-1 report and in
`merged-findings.json` (460 findings). Since then:

- Commit 2f533 applied the factual fixes listed in `MERGED.md` under "Applied".
- Uncommitted work (see `git diff 2f533 -- index.html`):
  - Core conflict replaced by the owner. Objective: ship more value per week without
    shipping more breakage. Need 1: each engineer gives one task full attention from start
    to finish, across agent sessions. Need 2: each change a teammate finishes gets a review
    decision without waiting days. Want 1: stay on the current task until done; reviews
    wait. Want 2: before starting new work or a new agent session, do pending reviews.
    Nobody is expected to drop work in progress. The tab text, arrow table, leg cards,
    symptom table and the Review-tab card were rewritten.
  - C8 reworded: the code host does list owed reviews, but drowned in noise.
  - New C25 (want 2 as a norm), C26 (requests and reminders by direct message to one
    person, often the team leader, because team channels are too noisy). New links
    C8 > C15, C25 > E22, C26 > U1, each with an open reservation. C9 > U4 narrowed to
    organisations where requests are public.
  - Tree: 68 entities, 126 links, 69 open reservations. Regenerate the dump first:
    `node research/skill-audit/dump.mjs > /tmp/crt-dump.json` (if another agent already
    did, re-running is harmless).

## Owner's positions added since round 1

- The core conflict above is the owner's decision. Audit it with the skill, but do not
  propose replacing it with the round-1 generic cloud.
- In many organisations review pings are direct messages, not channel posts.
- Solutions go to `research/frt-candidates.md`, never into the tree. A public review
  channel per team is recorded there as a future-reality-tree candidate.

## Round 2 procedure

1. For every finding in your round-1 report, check the current tree: `fixed`, `still
   open`, or `obsolete` (the item changed or was removed). Do not re-explain still-open
   findings; list their keys with one line each, and keep the round-1 proposed text by
   reference.
2. Apply your skills in full to every item that is new or changed since 179c3 (diff
   `git diff 179c3 -- index.html`), and to anything the change affects (for example links
   into E22, U1, C15, U4; anything that names the old cloud).
3. Report new findings in the round-1 format.

## Output

`research/skill-audit/<your-file>-2.md`: a summary (items checked; round-1 findings fixed
/ still open / obsolete; new findings by severity; the three most important new ones),
the round-1 status list, new findings by item, then one JSON block holding only the new
findings plus `{"key":...,"status":"still open"|"fixed"|"obsolete","round1":true}` entries
for the round-1 findings.

Reply with a summary under 200 words.
