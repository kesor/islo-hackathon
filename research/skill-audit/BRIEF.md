# Skill audit brief (shared by all audit agents, 7 December 2026)

You apply one or more project skills from `.agents/skills/<name>/SKILL.md` to every item
of the current reality tree (CRT) they apply to, one item at a time, and report what
fails. Read your skill files completely before starting.

## Inputs

- Tree data as JSON: `/tmp/crt-dump.json` (NODES, EDGES with all CLR fields, OPEN
  reservations, NODE_LEVEL maturity tags, MATURITY, CLOUD core conflict, EVIDENCE table,
  CLR categories). Regenerate with `node research/skill-audit/dump.mjs > /tmp/crt-dump.json`.
  Use `node -e` or `jq` to iterate; do not read `index.html` whole (700 KB).
- The page: `index.html` (story, review tab, rendering code), only for what the JSON lacks.
- Pitch: `pitch.md`. Research: `research/` (see `research/README.md`), including
  `research/notes-toc-handbook/README.md` (proposals already made from the TOC Handbook;
  do not repeat them, but say where your skill confirms or contradicts one).
- Reviews by the owner: `reviews/2026-12-03-evgeny-partial.md`,
  `reviews/2026-12-06-evgeny-partial.md`. Items still awaiting the owner's answer: the R2
  rewording, E1 > E2, C5 > E2.

## Owner's standing positions (do not propose against them without saying so)

- Conference speakers are frontier or vendor cases, not typical practice. Entities carry
  an AI maturity level (0 to 4); most companies are at 0 or 1.
- Waiting dominates touch time; the scheduling branch (R2, R9, E22, E24, C22, C8, C15)
  matters more than review capacity for most teams.
- Multitasking (E24) is an effect of policies, not a UDE.
- No fix may need manual filing ceremony; no diagnostic may score individual people.
  Measurements count PRs or requests, from code-host data, reported without names.
- The tree is a diagnosis: no solutions inside it.

## Rules

- Do not edit `index.html`, `pitch.md`, any skill file, or any review file. Write only
  your own output file in `research/skill-audit/`.
- Go through every item your skill applies to. Report the count checked. List only items
  with a problem; do not list passing items one by one.
- Each finding names the item key (`N:ID` for an entity, `L:FROM>TO` for a link,
  `O:FROM>TO` for an open reservation, `CLOUD`, `PITCH:<section>`, `PAGE:<area>`), the
  rule from the skill it breaks (quote the skill line), and the exact replacement text or
  action. Where a source is involved, give file and line.
- Severity: `fix` (breaks a rule, the replacement is clear), `consider` (judgement call
  for the owner), `question` (needs the owner's knowledge).
- Plain language. No filler, no hype words, no metaphors. Actual numbers.

## Output

`research/skill-audit/<your-file>.md` with: a summary paragraph (items checked, findings
by severity, the three most important); findings grouped by item; then one JSON block:

```json
[{"skill":"entity-formulation","key":"N:E13","severity":"fix","rule":"...","finding":"...","proposed":"exact new text or action","source":"file:line or empty"}]
```

Reply with a summary under 250 words.
