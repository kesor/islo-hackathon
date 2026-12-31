# Changed-Line Proof Gate

**Title:** Changed-Line Proof Gate: what share of the lines a change request adds or changes is proven before review consumes capacity, and did the unproven lines draw the bounces?  
**CRT nodes:** E15, U13, E7, E8

## TOC mechanism

The constraint is human review capacity. Exploitation: the gate runs on the diff alone with no human step and reports proof ratio and unproven hunks. Subordination: change requests below the team threshold are held or fast-failed so review is not spent on unexercised code. Replay measures the share of change-request rounds that anchor on unproven lines as failure demand.

## Customer value link

Count only merged change requests that passed the gate or whose bounces were resolved, giving a surviving-value share showing how much shipped work went out without rework. Feeds GUIDE section 7 rolled throughput yield.

## Inputs and fixtures

`check`: inspect `git diff base...head --unified=0` for added lines per file; test-path lines (`test`, `spec`, `__tests__`) count as proof when they name the enclosing top-level identifier; optional `lcov.info` from CI. `replay`: JSON export of merged change requests with commit SHAs and `change_requested` review events carrying file and line anchors. Fixtures are planned in `tools/changed-line-proof-gate/fixtures/` (not yet created).

## CLI contract

```text
node tools/changed-line-proof-gate/bin/proof-gate.mjs check --repo <dir> --base <ref> --head <ref> [--lcov <file>] [--threshold 0.6] [--format text|json]
node tools/changed-line-proof-gate/bin/proof-gate.mjs replay --history <file.json> [--format text|json|html] [--out <file>]
```

Zero dependencies; `child_process` is used only for git. Exit 0 at or above threshold or replay complete; exit 2 when check is below threshold; exit 1 on usage or input error.

## HTML UI

`tools/changed-line-proof-gate/ui/index.html`, self-contained with no external scripts or stylesheets. File picker for replay JSON. Show stacked bar per top-level area (proven versus unproven bounces), headline `failure_demand_share`, and a keyboard-accessible table of unproven hunks. Output is keyed by change request id, area, and team totals only.

## Acceptance tests

1. Added function named in an added test line gives `proof_ratio` 1.0 for its lines.
2. Added untested code with no test delta gives `unproven_lines` equal to added line count.
3. lcov marking a line hit proves it without a test delta.
4. JSON output contains no key named `author`, `reviewer`, `assignee`, or `login`.
5. Replay fixture with 3 of 4 change-request rounds anchored on unproven lines reports `failure_demand_share` 0.75.
6. Identical inputs produce byte-identical output.
7. `check` exits 2 below threshold and 0 at or above it.
8. HTML contains no external script or link references.
9. Empty diff returns `proof_ratio: null`, not NaN.
