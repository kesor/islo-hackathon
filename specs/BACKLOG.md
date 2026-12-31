# Validated Micro-Tool Specification Backlog


## Batch 2026-12-31 23:44 UTC

Three supplied specifications were checked against the issue and PR registries; no matching slug was found. There were nine open `flow-tool-ready` issues before this batch. Three new ready issues bring the buffer to twelve.

| Slug | Title | CRT | Repository specification | Ready issue |
|---|---|---|---|---|
| `pre-queue-hold-ledger` | Pre-Queue Hold Ledger | U1a, U1b, E2, E3, R2, U14 | [spec](./pre-queue-hold-ledger.md) | [issue](https://github.com/kesor/islo-hackathon/issues/340) |
| `intent-shape-gate` | Intent-Shape Gate: does each change's declared intent match its diff shape, and do mismatched changes return for rework more often? | E15, U13, E7, E8, GUIDE s7 rolled throughput yield | [spec](./intent-shape-gate.md) | [issue](https://github.com/kesor/islo-hackathon/issues/341) |
| `start-while-queued-ledger` | Start-While-Queued Ledger | R20, R21, E40, U2, U5 | [spec](./start-while-queued-ledger.md) | [issue](https://github.com/kesor/islo-hackathon/issues/342) |

Full specification records follow.


---

# Pre-Queue Hold Ledger

**Slug:** `pre-queue-hold-ledger`  
**CRT nodes:** U1a, U1b, E2, E3, R2, U14

## TOC mechanism

Splits per-PR lead time into T0 author hold (opened to review requested), T1 queue wait (requested to first non-author action), T2 rework (first action to approval), and T3 merge lag (approval to merge). Stages sum exactly to lead time. Shows which court holds the most lead time so the constraint's real queue is not mistaken for author or reviewer delay.

## Customer value link

Reports lead-time share separately for release_bucket=value and failure PRs, showing how much value-bearing work waits in the hold versus the queue.

## Inputs and fixtures

fixtures/sample.json: 6 PRs with ISO timestamps opened_at, ready_at, review_requested_at, first_other_action_at, approved_at, merged_at, and release_bucket. Incomplete records are dropped and counted.

## CLI contract

node pqhl.mjs <prs.json> [--json]; exit 0 on success, 2 on missing argument. Text output lists median and p85 per stage, stage shares, and the largest stage. --json emits the full ledger with per_pr rows keyed by PR number only.

## HTML UI

Not built. Single self-contained HTML file: stacked horizontal bar per PR of T0/T1/T2/T3 sorted by lead time, plus a stage-share summary. No external scripts, no author or reviewer labels.

## Acceptance tests

- Stage split sums to lead time for every fixture PR (node --test).
- PR 101 yields T0 30.17h, T1 1.83h, T2 1.00h.
- Nearest-rank percentile behaves correctly on even and empty inputs.
- Shares sum to 1 within 0.01 and JSON output contains no 'author' field.
- Incomplete timestamp records are dropped and counted in prs_dropped_incomplete_timestamps.


---

# Intent-Shape Gate: does each change's declared intent match its diff shape, and do mismatched changes return for rework more often?

**Slug:** `intent-shape-gate`  
**CRT nodes:** E15, U13, E7, E8, GUIDE s7 rolled throughput yield

## TOC mechanism

Review is the constraint. Changes whose declared intent does not match their diff shape consume constraint time on avoidable reading and return as fix-ups. The gate exposes that avoidable share as a rolled-throughput-yield figure per queue and per week, so freeze and pacing decisions use measured rework. It does not block merges or route work.

## Customer value link

Separates intent-matched changes that land without a second pass (value demand) from mismatched changes that come back as fix-ups (failure demand). Reports the share of merged change needing no second pass beside gross merge count.

## Inputs and fixtures

- **source:** Local git repository or a git log --numstat export; read-only; no network.
- **derivation:** {'intent': "Conventional-commit prefix; unprefixed subjects counted as 'unstated'.", 'diff_shape': 'Executable-surface added lines plus a new-behaviour flag from added function/class/branch tokens.', 'test_delta': 'Whether the change touches test-pattern paths.', 'rework': 'Later commit within a window (default 14 days) touching the same files with fix/revert/rework/follow-up subject; counted once per original change.'}
- **mismatch_rule:** Declared table: (intent in refactor/chore/docs/test/perf AND new behaviour AND no test delta) OR (unstated AND new behaviour).
- **fixtures:** ['tools/intent-shape-gate/fixtures/tiny-repo.sh (12 deterministic commits)', 'fixtures/numstat-export.txt', 'fixtures/expected-report.json']

## CLI contract

- **runtime:** Zero-dependency Node.js .mjs with node --test; usable as a library.
- **command:** node tools/intent-shape-gate/bin/intent-shape-gate.mjs --repo <path> [--since <iso>] [--until <iso>] [--window-days 14] [--format json|text] [--from-numstat <file>]
- **exit_codes:** {'0': 'report written', '2': 'invalid arguments', '3': 'not a git repo and no --from-numstat'}
- **output_json:** {'period': '{since,until}', 'changes_total': 'int', 'intent_counts': 'object', 'matched_changes': 'int', 'mismatched_changes': 'int', 'rework_rate_matched': 'float with Wilson 95% interval', 'rework_rate_mismatched': 'float with Wilson 95% interval', 'rolled_first_pass_yield': 'float', 'unstated_count': 'int, reported separately', 'weekly': '[{week,changes,mismatched,rework}]', 'limits': ['Depends on conventional-commit adoption', 'Rework is a proxy', 'Counts changes only; no author fields']}

## HTML UI

- **file:** tools/intent-shape-gate/ui/index.html
- **constraints:** Self-contained HTML/CSS/JS, no external scripts or build, works over file://, loads JSON via file input or drag-and-drop.
- **views:** ['Two-bar rework comparison with Wilson whiskers', 'Stacked weekly bars with rework overlay', 'Table of mismatched changes without author column']
- **accessibility:** Keyboard focusable; text summary above chart; hatching as well as colour.

## Acceptance tests

- Fixture commits classify to expected intent and mismatch flag
- Refactor adding a function without test change is mismatched; with test change is matched
- Unprefixed subjects appear only under unstated
- Rework counted once per original change
- Day-14 fix-up counts, day-15 does not
- Wilson interval finite in [0,1] for n=0 and n=1
- JSON output has no author/email/login field
- --from-numstat output equals live git output on fixture
- Exit 3 on non-git directory without --from-numstat
- HTML UI renders golden report with no console errors or external requests


---

# Start-While-Queued Ledger

**Slug:** `start-while-queued-ledger`  
**CRT nodes:** R20, R21, E40, U2, U5

## TOC mechanism

Drum-Buffer-Rope stop-starting rule: a branch start is a violation when at least maxQueued PRs have waited at least ageHours with no first non-author touch. Reports the share of violating starts and whether they merged or remain open.

## Customer value link

Violating starts that never merge are inventory, not Throughput. The ledger separates violating starts that reached merge from those still open so start pressure can be traced to shipped value.

## Inputs and fixtures

NDJSON events {kind, ts, pr}; kinds: branch_created, pr_ready, pr_first_touch, pr_merged. Other fields ignored. fixtures/sample.jsonl with expected totals: 5 starts, 2 violating (0.4), 1 merged, 1 open, median queued 3.

## CLI contract

node tools/start-while-queued-ledger/cli.js <events.jsonl|-> [--max-queued N=3] [--age-hours H=24] [--json]. Exit 2 on usage error; malformed lines reported to stderr and skipped.

## HTML UI

Standalone index.html loading src/start-while-queued-ledger.js as a classic script. File upload or paste, two numeric thresholds, KPI row, weekly table with share bars. Renders via textContent only.

## Acceptance tests

- parseEvents keeps only kind, ts, pr and reports malformed lines with line numbers
- fixture totals: starts 5, violations 2, share 0.4, merged 1, open 1, median queued 3
- weekly buckets split on ISO Monday UTC boundaries
- maxQueued 4 yields 0 violations; ageHours 0 yields at least 2
- output has no author, assignee, reviewer or login fields
- invalid maxQueued or ageHours throws

