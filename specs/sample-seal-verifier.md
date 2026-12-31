# Sample Seal Verifier: was the low-tier audit sample drawn by a pre-committed rule, and did it cover the escapes it claims to control?

## CRT nodes
R1, R3, R7, U6, E11

## TOC mechanism
Low-tier changes bypass the constrained human gate and rely on retrospective sampling. Commit to a seed using SHA-256 before the window; recompute HMAC-threshold selection on reveal. Report selected-but-unaudited (skipped) and off-rule audits, escape coverage against expected rate, and audit hours as a share of review capacity.

## Customer value link
Escapes missed by the sample return as failure demand (fixes and reverts) consuming the same review constraint. Sample integrity helps verify the low-tier lane produces shipped value rather than rework.

## Inputs and fixtures
`merges.json`: `[{pr_id, merged_at, tier, head_sha, reverted_by?, fix_of?}]`; `seal.json`: `{commitment, seed, rate, window:{start,end}, minutes_per_audit, review_hours_available}`; `audit-log.json`: `{audited:[{pr_id, audited_at}]}`. Planned fixtures: valid seal, tampered seed, escape-heavy and clean populations (not yet created).

## CLI contract
`node tools/sample-seal-verifier/src/cli.mjs --merges <file> --seal <file> --audit <file> [--format json|md]`. Node `crypto` and `fs` only. Exit 0 seal verifies, 1 bad input, 2 reveal hash mismatch.

## HTML UI
`tools/sample-seal-verifier/index.html`: standalone page loading JSON report. Show seal status badge; skipped/off-rule table keyed by `pr_id`; escape-coverage bar versus expected-rate line; audit-hours bar against review capacity. No network calls or individual names.

## Acceptance tests
- Seed SHA-256 mismatch exits 2 and names the mismatch; identical inputs yield byte-identical JSON.
- Selected unaudited PR appears in skipped and lowers verdict; audited unselected PR appears in off-rule and does not change seal verdict.
- Zero escapes yields null coverage; audit hours equal audited count × minutes per audit / 60 and capacity share uses `review_hours_available`.
- Report contains no author field or input name strings.

## Non-goals and status
Non-goals: approval-tier re-scoring (#260), sample power analysis (#285), conflict-hunk review coverage (#306). Design only; implementation and tests pending.
