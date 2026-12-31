# Implementation Claim & Plan: `kit-slot-bounce-pareto`

- **Issue:** #114 (https://github.com/kesor/islo-hackathon/issues/114)
- **Title:** [micro-tool] kit-slot-bounce-pareto: Kit Slot Bounce Pareto
- **Branch Mutex:** `tool/kit-slot-bounce-pareto`
- **Claimed At:** 2026-12-31T14:01:19Z
- **Claimed By Run:** `01a2cc67-778a-750a-be78-df9267960363`

## Specification

# Kit Slot Bounce Pareto

**CRT nodes:** E15, U13, E7, E8

## Mechanism and customer value
Per-kit-slot round-hours Pareto identifies which pre-review kit element consumes constraint capacity. A pre-registered template change is evaluated with difference-in-differences against control slots. Report share of review round-hours on customer-linked PRs separately from unlinked round-hours; infer no value from unlinked work.

## Inputs and CLI
Synthetic fixture `fixtures/prs.json` (80 PRs with planted intent-slot fix), `fixtures/intervention.json`, `fixtures/prs-empty.json`; real input from glab/gh PR exports with review and commit timestamps.

`node tools/kit-slot-bounce-pareto/bin/kit-slot-pareto.mjs --input <prs.json> --rules rules/kit-slots.json [--intervention <f>] [--format json|md] [--now <iso>]`. Schema error exits 2 naming field and index. Output is deterministic for fixed `--now`.

## UI and privacy
Single self-contained `index.html`, no build/network: Pareto SVG and cumulative-share line; before/after intervention panel with textual verdicts; in-browser pure module; visible unclassified count and rule table. No author/reviewer/assignee keys at any depth in output.

## Acceptance
- Intent is top slot in fixture; cumulative shares end at 1.0; intervention verdict is moved for intent and not_moved for control; raised min-n yields inconclusive.
- Slots under 5 PRs suppressed; empty input gives zero slots and exit 0.
- Schema error exits 2 with field and index; round-hours conserved across slots plus unclassified.

