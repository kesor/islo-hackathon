# Full-Kit Hold Replay: what a pre-review kit gate would have held from the review constraint, and what it would have delayed

## CRT nodes
E15 → U13 (failure demand in review), E7, E8

## TOC mechanism
Replay merged review history with a candidate full-kit gate. Hold kit-missing PRs with the author until kit completion so constraint capacity serves kit-complete work. Bound avoidable change rounds (lower: kit-tagged rounds; upper: all changes-requested rounds on held PRs), reviewer minutes represented, and author hold hours paid per avoidable round.

## Customer value link
Split first-round yield by blast-radius tier and count customer-linked PRs the gate would have held, making customer-value delay visible beside rework avoided.

## Inputs and fixtures
JSON export `{schema_version:1, prs:[...]}` with per-PR tier, customer link, first request time, kit booleans at first request, kit completion time, and review rounds with outcome and optional reason. `fixtures/sample-export.json` contains 12 synthetic PRs: 7 kit-complete and 5 kit-missing.

## CLI contract
`node bin/full-kit-hold-replay.mjs <export.json> [--require list] [--minutes-per-round n] [--kit-fix-hours n] [--min-n n] [--format text|json] [--strict]`. Exit 0 valid, 1 invalid input or strict invalid record, 2 usage error.

## HTML UI
Not built. Intended single self-contained page: export JSON file picker; controls for required kit, minutes per round, kit-fix hours, and min-n; strata table with yields and Wilson CIs; bar for lower/upper avoidable rounds. Use `window.FullKitHold` from `lib/replay-core.js`.

## Acceptance tests
- Sample: 7 complete, 5 missing; first-round yield 0.7143 vs 0; avoidable rounds lower 4, upper 7; reviewer time 120..210 minutes at 30 minutes per round.
- Reviewer identifiers never appear in JSON; missing `kit_completed_at` uses assumed hold and is counted as assumed.
- Strata below min-n return `inconclusive_sample`; invalid PR records are listed in errors, not dropped.
- Exit codes 0/1/2 as specified; `--strict` exits 1 on invalid records; output deterministic for identical input.
