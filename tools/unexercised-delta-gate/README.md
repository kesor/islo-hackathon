# Unexercised Delta Gate

Find changed executable lines without coverage evidence before a review request, then compare first-pass review outcomes by queue. This is an advisory signal: it never blocks a merge or scores people. No new forms are required.

## Run

Requires Node.js; no dependencies or network. From the repository root:

```sh
node tools/unexercised-delta-gate/cli.mjs --demo
node tools/unexercised-delta-gate/bin/unexercised-delta-gate.mjs assess --diff change.diff --lcov lcov.info
node tools/unexercised-delta-gate/cli.mjs history --history history.jsonl --min-sample 30
node tools/unexercised-delta-gate/cli.mjs check --diff change.diff --history history.jsonl
node --test tools/unexercised-delta-gate/test.mjs
```

Use `--diff -` to read standard input, `--format tsv` for tab-separated output, `--config config.json` for `coverage_threshold`, `test_path_patterns`, and `min_sample`, and `--help` for options. JSON is the default; `--demo --json` also works. A flagged verdict still exits 0; malformed inputs exit 2. Open `index.html` directly and load `fixtures/report.json` or paste JSON output to inspect the queues. The report can also be produced by `check`.

## Meaning and limitations

The heuristic counts added nonblank lines excluding pure comments and lone braces or brackets, not an AST or semantic execution. Test files are excluded from the production denominator; a changed test is a PR-level signal, not proof that it tests the changed code. With LCOV, a changed line is exercised only when its matching `SF` path and `DA` line have positive hits; a missing record counts as unexercised. Use coverage from the same head revision and matching relative paths. With no LCOV, coverage and shares are unknown and a test delta alone makes the PR kit-evidenced. With LCOV, the threshold (default 0.8) decides the verdict; a test delta remains separately visible. Deletions contribute no head lines. This does not establish test quality, causality, later defect fixes, customer outcomes, or surviving value.

History accepts one JSON object per line with `pr`, `queue`, `opened_at`, `first_review_outcome` (`approved` or `changes_requested`), positive integer `rounds`, and `gate_snapshot` (an assessment object or verdict string). Only these fields are read; optional assessment fields support the table. First-pass yield is approvals divided by arrivals. Flagged and clear yields are suppressed below the minimum sample (default 30). Rolled yield multiplies the overall first-pass yields of all named queues; this is a process model, not observed end-to-end yield unless the queues represent sequential stages for comparable work. Overlapping or differently selected cohorts can make it misleading.

## Constraint and customer value

Missing verification evidence (E15) sends avoidable questions and change requests back through review (U13), forcing reviewers to rebuild context (E7, E8) and extending review iteration time (U1b). The gate makes that upstream demand visible so teams can prepare evidence before consuming scarce review capacity. Compare queue yield and customer outcomes over time; more PRs or a green evidence signal alone do not prove delivered customer value or reduced failure demand.
