# Check Backtest Replay

Replay a proposed check against historical merged lines and linked review corrections before adopting it. The tool uses only Node.js built-ins and existing machine-readable artifacts; it makes no requests and scores no people.

```sh
node tools/check-backtest-replay/cli.mjs --demo
node tools/check-backtest-replay/cli.mjs --demo --json --html replay.html
node tools/check-backtest-replay/cli.mjs replay --history history.json --corrections corrections.json --rules rules.json --spec check-spec.json --json
node --test tools/check-backtest-replay/test.mjs
```

Open `index.html` or `ui/index.html` locally and load or paste the JSON output. `--html` writes an offline viewer with the result embedded. Use j/k to focus correction evidence and Enter to expand it. No web server is required.

## Inputs and reproducibility

All inputs are JSON arrays except the spec and thresholds. See `fixtures/` for complete examples. History entries have a unique `sha`, `mergedAt` timestamp, `files` with unique paths, `addedLines` (`no` and `text`) and `removedLines` arrays, and string `tags`. Tag a merge `customer-value` when existing traceability identifies a customer-linked value PR. Corrections have `sha`, `path`, and review comment `body`, linked to a file in that commit. Rules have an `id`, comment regex `pattern`, and `pathGlob`. The spec has `id`, `description`, `codifies` (rule IDs), `pathGlob`, line regex `pattern`, `preRegisteredAt` and `specSha256`.

The spec hash is SHA-256 of UTF-8 JSON with `specSha256` omitted, object keys recursively sorted, and no whitespace (arrays retain order). `specHash` is exported from `cli.mjs` to create a registration hash. Register and retain the spec before inspecting replay results; the timestamp and hash are declarations, not independent proof of registration. A changed spec requires a new registration and hash. Patterns use JavaScript regular expressions without flags; globs support `*`, `**`, and `?`, with `/` as the separator. Inputs are deterministic: there is no clock or sampling. The replay window spans all supplied merge timestamps, not an inferred full repository history.

A correction is an eligible unique commit/path/rule tuple whose comment and path match a codified rule and the spec path. It is caught if any added line in that file matches the check. Repeated matching comments for that tuple count once. A file with an eligible correction is excluded from clean-line measurements; all other in-scope added lines are presumed clean, so incomplete review data can overstate false positives. Removed lines are retained as input context but are not scanned. Evidence identifies commit, path and rule only. Owner areas are the first path component; they are path groupings, not personnel.

Recall is caught / eligible corrections; FP/KLoC is flagged clean added lines / clean added lines × 1,000. Missing denominators yield null. Value PRs blocked counts distinct `customer-value` commits with at least one flagged clean line. Net relief is caught corrections minus blocked value PRs; negative means net Throughput loss under this count-based proxy, not a monetary estimate. A clean line flag need not actually prevent a merge in practice, and correction counts and blocked PR counts are different units; inspect evidence and customer context before policy decisions.

Defaults in `thresholds.json` require at least 5 corrections and 500 clean lines, recall ≥ 0.6 and FP/KLoC ≤ 2. Graduation also requires caught corrections to exceed clean lines flagged and no net Throughput loss. Otherwise an adequately evidenced check stays as prose; too little evidence always yields `INSUFFICIENT_EVIDENCE`. Pass a complete replacement object with `--thresholds`. Exits: 0 for `GRADUATE` or `KEEP_AS_PROSE`, 1 for usage, 2 for insufficient evidence, 3 for invalid input or hash mismatch. Invalid inputs produce no metrics.

## Why this matters

C20/C21 describe repeated workarounds and corrections spreading through the codebase. A check can codify those corrections and relieve E10/U13 review rework, potentially reducing E11 escapes. But R1 warns that a uniform gate can consume constraint capacity and create new failure demand. The replay compares correction relief with clean lines flagged and customer-linked PRs blocked, so a proposed control is evaluated against flow and customer Throughput rather than raw PR volume. It is an observational backtest, not evidence that the check causes a particular outcome.
