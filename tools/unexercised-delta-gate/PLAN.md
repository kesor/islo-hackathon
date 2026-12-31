# Implementation Claim & Plan: `unexercised-delta-gate`

- **Issue:** #269 (https://github.com/kesor/islo-hackathon/issues/269)
- **Title:** [micro-tool] unexercised-delta-gate: Unexercised Delta Gate: how much of each PR\x27s changed executable surface has no test or coverage evidence before review consumes capacity, and whether that surface is what comes back for rework
- **Branch Mutex:** `tool/unexercised-delta-gate`
- **Claimed At:** 2026-12-31T22:54:40Z
- **Claimed By Run:** `01a2ce4f-c6b9-7001-8df6-cb9eb2d09e6a`

## Specification

# Unexercised Delta Gate: changed executable surface without test or coverage evidence

- **Slug:** `unexercised-delta-gate`
- **CRT nodes:** E15, U13, E7, E8, U1b

## TOC mechanism and customer value

The review gate is the constraint. Work reaching it without verification evidence for changed lines is failure demand that consumes constraint hours and returns as change requests. This subordinate upstream check flags PRs before review is requested; history mode measures whether flagged PRs roll through the gate less often. It never blocks merges or ranks people. Rolled throughput yield at the review gate shows arrivals landing without rework. Unexercised changes that merge and are later fixed are failure demand merging back into the value stream. Separate surviving value from PR volume.

## Inputs and fixtures

- Unified diff from `git diff --unified=0 base...head`, file or stdin. Fixtures: `fixtures/pr-101.diff` (src/billing.js and test/billing.test.js), `fixtures/pr-102.diff` (src/refund.js only).
- Optional `lcov.info`, parse `DA:line,hits`; fixture `fixtures/lcov-head.info`. Without it, report test-delta evidence only and label coverage unknown.
- Optional JSON Lines history, one `{pr, queue, opened_at, first_review_outcome: approved|changes_requested, rounds, gate_snapshot}` record per PR. Fixture `fixtures/review-history.jsonl` has 40 synthetic records. Do not read author.
- Optional config: `coverage_threshold` default 0.8; `test_path_patterns` default `test/`, `tests/`, `__tests__/`, `*.test.*`, `*.spec.*`; `min_sample` default 30.
- Node.js standard library only.

## CLI

`node tools/unexercised-delta-gate/bin/unexercised-delta-gate.mjs`

- `assess --diff <file|-> [--lcov <file>] [--config <file>] [--format json|tsv]`: per-file changed executable line counts, exercised counts, unexercised share, test-delta flag, and PR verdict `kit-evidenced` or `unexercised-delta`.
- `history --history <file.jsonl> [--min-sample n] [--format json|tsv]`: per-queue first-pass yield for flagged vs clear PRs, rolled yield across the gate, and sample-size warnings.
- `check`: assess plus history. Exit 0 on success even for flagged verdict; 2 for malformed input.
- Deterministic fixed sort keys, byte-identical output for identical inputs; emit no timestamps beyond input values.
- Executable-line heuristic: nonblank lines that are not pure comments or lone braces/brackets; AST analysis is out of scope for v1.

## HTML

`tools/unexercised-delta-gate/index.html`, self-contained HTML/CSS/JS, no external URLs or build step; load JSON report from file input or pasted text. Views: gate bar per queue with flagged share and one fixed-width bar per PR; first-pass yield comparison for flagged/clear with n labels and insufficient-sample notice below min_sample; PR table with id, changed lines, exercised share, verdict, test-delta flag. No author column. Keyboard navigable table; text alongside color; no color-only verdicts.

## Acceptance tests

- pr-101 with lcov returns kit-evidenced and exercised share >= threshold.
- pr-102 without test delta or lcov returns unexercised-delta and labels coverage unknown.
- Output has no author/email/login field even if diff contains author metadata.
- History fixture rolled yield equals product of per-queue first-pass yields to four decimals.
- Below-minimum bucket emits insufficient-sample warning and no yield ratio.
- Malformed diff or JSONL exits 2 with line-numbered message.
- Identical assess runs are byte-identical.
- index.html has no http/https URLs except inert comments and loads fixture report without errors.
- `node --test tools/unexercised-delta-gate/test/*.test.mjs` passes offline.

