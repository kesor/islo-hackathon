# Implementation Claim & Plan: `fix-origin-attribution`

- **Issue:** #219 (https://github.com/kesor/islo-hackathon/issues/219)
- **Title:** [micro-tool] fix-origin-attribution: Fix-Origin Attribution: which upstream changes create the failure demand that merges back into the value stream
- **Branch Mutex:** `tool/fix-origin-attribution`
- **Claimed At:** 2026-12-31T22:13:53Z
- **Claimed By Run:** `01a2ce2a-3f7a-70e8-a99f-3d61621f8d65`

## Specification

# Fix-Origin Attribution: which upstream changes create the failure demand that merges back into the value stream

- **CRT:** C19, U15, R13, E50, E51
- **Constraint:** Failure demand uses the same review and release capacity as value demand. Attribute each fix to the change that introduced the defect to expose upstream batch-size, tier, or kit-gap cohorts and target causes rather than adding review capacity.
- **Customer value:** Classify merged commits as value demand (new customer-visible behavior, linked by trailer/release note) or failure demand (fix, revert, or repair of a line introduced earlier). Report failure units as share of merged lines and release slots per release, without per-person grouping.
- **Input:** Git history only: `git log --numstat`, `git blame --porcelain` for lines removed by fix, release-note tags. Synthetic repo fixture script: one value commit, one fix rewriting its line, one revert, one old-origin fix; pin expected JSON.
- **CLI:** `node tools/fix-origin-attribution/bin/fix-origin-attribution.mjs --repo PATH --since REF --until REF [--cohort size|tier] [--json]`; Node built-ins only (`node:child_process`, `node:test`), exit 0 success. Per-release value/failure units and cohort table by failure share; no author fields.
- **UI:** Single self-contained HTML, inline JS, no external scripts; loads JSON, stacked value/failure bar per release and cohort ranking sorted by failure share; keyboard-accessible, no names.
- **Acceptance:** in-window fix maps to origin cohort/failure; plain feature only value; revert failure attributed to reverted commit; pre-window origin retained in `out-of-window origin`; JSON has no author/email fields; identical range gives byte-identical output.

