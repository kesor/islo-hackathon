# Pre-review gate two-sided ledger

Replay a proposed full-kit gate against merged PR history. E15 (missing full kit) drives U13 (review bounces) and E7/E8 (review context rebuilding); preventing those rounds may free the review constraint. But a gate can add U1 queue time for clean work. The ledger shows both sides and separates saved rounds on customer-linked merges from other rounds to keep U15, customer outcomes rather than PR volume, visible. It estimates effects, not realized customer throughput or causal proof.

## Run

Node.js 18+; no dependencies or network access.

```sh
node tools/kit-gate-hold-ledger/cli.mjs --demo
node tools/kit-gate-hold-ledger/bin/kit-gate-hold-ledger.mjs --history history.json --rule rule.json --period-start 2026-01-01 --period-end 2026-01-31 --min-cell 5 --format json
node --test tools/kit-gate-hold-ledger/test.mjs
```

`--json` aliases `--format json`; formats are text, json, html. Dates filter merge dates inclusively in UTC. Exit 0 means ENABLE, TIGHTEN, or suppressed; 1 invalid input; 2 REJECT. Open `index.html` directly for local file selection or history drag/drop. Processing never uploads files.

## Input contract

The history is an array of normalized merged PR records; see fixtures. `kit_at_open` has four boolean fields: `declared_intent`, `test_delta_present`, `verification_artifact_fresh`, `blast_radius_covers_paths`. Each review round has `at`, `verdict` and `reason_codes` (array). `linked_customer_item` is boolean, `paths_touched` is an array of strings. Timestamps must be ISO timestamps with timezone and ordered open ≤ ready ≤ merge; rounds occur between open and merge. Rule JSON has a `required` array, nonnegative `reviewer_minutes_per_round`, and nonnegative `clean_hold_minutes_cap`.

Export and normalize host API data upstream: infer intent from PR body, test delta from changed test paths, verification freshness from CI check timestamps, path coverage from CODEOWNERS/path mapping, and review reason codes from machine-readable review events. This tool consumes those derived fields; it does not fetch APIs or infer them from raw exports. No extra forms or individual metrics are required. `author_hash` is ignored and never emitted. Inputs may contain private source data; keep exports local.

## Replay definitions and limitations

A round is prevented once if it requests changes and has a reason matching a required field missing at open. `other` never matches. A held PR has any required field missing; it is clean-held when it has no prevented rounds, even if it has unrelated change requests. Its estimated delay is the time from opening to first ready, capped per rule. This is a proxy: first-ready time is not proof that the gate caused that delay, nor that preventing one reason eliminates an entire mixed-reason round. Reviewer savings are prevented rounds times configured minutes; the net subtracts clean hold hours as a decision proxy, although reviewer capacity and elapsed queue time are distinct units of impact. Value/failure hours split those savings by customer link, not actual downstream use of freed capacity.

RTY is the fraction of PRs with no change requests before, and no remaining change requests after replay. Empty groups are suppressed. ENABLE requires positive net, clean-held share ≤20%, and improved RTY. REJECT requires negative net or clean-held share >40%; zero net with a positive hold also rejects. All remaining cases TIGHTEN, including the specified no-bounce/no-hold case, despite the general specification's conflicting zero-net rejection wording. Thresholds are fixed, not learned from the data.

Groups smaller than the minimum are suppressed. To prevent deriving a small repository by subtraction, if any repository is undersized the complete result is suppressed, including totals and other repositories. Use appropriate access controls for the input and output; choosing a lower minimum weakens privacy.
