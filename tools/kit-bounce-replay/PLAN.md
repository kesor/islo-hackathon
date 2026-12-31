# Implementation Claim & Plan: `kit-bounce-replay`

- **Issue:** #328 (https://github.com/kesor/islo-hackathon/issues/328)
- **Title:** [micro-tool] kit-bounce-replay: Kit Bounce Replay
- **Branch Mutex:** `tool/kit-bounce-replay`
- **Claimed At:** 2026-12-31T23:46:37Z
- **Claimed By Run:** `01a2ce7f-102b-71f1-a44c-b1b97fc33cba`

## Specification

# Kit Bounce Replay

**CRT nodes:** E15, U13, E7, E8.

Split merged change requests into complete-kit and kitless cohorts, and price kitless bounce rounds in constraint review minutes. Show wasted review capacity before tightening a gate. Less rework capacity means more capacity for customer-reaching changes; report bounce minutes and rolled yield, not PR volume.

**Fixture:** `fixtures/sample-changes.json`, six synthetic rows of `{id,blast_radius_tier,changed_exec_lines,kit:{intent,verification,blast_radius,test_delta},reviews:[{at,state,minutes_spent}]}`.

**CLI:** `node kit-bounce-replay.mjs <export.json> [--json]`; exit 2 for missing file or non-array input; text or JSON summary to stdout.

**HTML (planned, not built):** Single-file page with JSON file input; 2×2 table of kit complete/kitless by first-round yield and bounce minutes, tier breakdown, gap-count bars. No reviewer or author labels.

**Acceptance:** `kitGaps` flags empty intent and verification; flags absent test_delta only when executable lines changed. Docs-only changes need no test delta. First-round approval is false when changes-requested precedes approval; bounce minutes sum correctly. Fixture yields 1.0 for complete-kit and 0 for kitless cohorts. Output contains no reviewer, author, or login fields.

