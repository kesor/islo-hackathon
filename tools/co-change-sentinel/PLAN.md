# Implementation Claim & Plan: `co-change-sentinel`

- **Issue:** #42 (https://github.com/kesor/islo-hackathon/issues/42)
- **Title:** [micro-tool] co-change-sentinel: Forgotten Companion Sentinel: history-derived co-change completeness check before human review
- **Branch Mutex:** `tool/co-change-sentinel`
- **Claimed At:** 2026-12-31T12:19:59Z
- **Claimed By Run:** `01a2cc0a-b1a7-76b0-923b-ba2bb1625df3`

## Specification

# Forgotten Companion Sentinel: history-derived co-change completeness check before human review

- **Slug:** `co-change-sentinel`
- **CRT:** E15, U13, E7, E8, E11, U15.
- **TOC mechanism:** Review capacity is the constraint. A PR omitting a file its historical co-change partners usually move together enters review incomplete, consuming reviewer time on missing-companion requests (U13 failure demand). Before review, derive partners from git history and name omitted files with confidence and support. Calibrate using leave-one-out on repository commits. Gate rolled throughput yield is the share of PRs passing with zero omitted partners.
- **Customer value:** Attribute post-merge fix, hotfix, or revert commits to omitted partners and report escaped-omission demand as a share of merged changes. No individual scoring.

## Inputs and fixtures

History JSON array: `{sha, date, subject, files[]}`, from `git log` in `--repo` mode (`node:child_process`). Author fields are not read. PR JSON: `{id, changed_files[], merged_at?}`; titles/descriptions are not scored. Fixtures: `fixtures/history.json` has synthetic companion pairs and three follow-up fixes; `pr-complete.json` expects zero omissions; `pr-omitted.json` expects one omission, confidence 0.9, support 9. Parameters: `min_support=3`, `min_confidence=0.5`, `fix_window_days=14`, `max_partners_per_file=5`.

## CLI and algorithm

`node tools/co-change-sentinel/cli.mjs`

- Check: `check --history <file|--repo path> --pr <file> [--min-support n] [--min-confidence x] [--json]`
- Calibrate: `calibrate --history <file|--repo path> [--json]`; demo: `--demo`.
- Association support = commits containing both f and p; confidence = support / commits containing f. Keep support and confidence above thresholds, select top partners by confidence, and ignore commits touching >40 files.
- Partner p is omitted when absent from `pr.changed_files`.
- Calibration is leave-one-out per commit with >=2 files; report catch rate and rules that never fire.
- Escaped demand: a fix|hotfix|revert commit within the fix window after commit C touches f, and touches g absent from C but co-changing with f; count an escaped omission attributed to C and report count / merged changes.
- Receipt schema `co-change-sentinel/v1`: `pr_id`, `touched`, `omissions[{partner,touched_by,confidence,support}]`, `rolled_yield_receipt{complete,omitted_count}`, `calibration{catch_rate,rules_never_fired}`, `escaped_demand{count,merged_changes,share}`.
- Exit: 0 no omissions or report generated; 1 omissions in check mode; 2 invalid input. Node built-ins only; author fields discarded at parse; sorted deterministic output.

## HTML UI

`tools/co-change-sentinel/index.html`, self-contained and file:// compatible. Gate panel highlights omitted partners with confidence/support as text; calibration bar shows leave-one-out catch rate and threshold; escaped-demand strip links producing commits. Import history and PR JSON by file input; no network. Keyboard-first, status conveyed by text and color, no per-author views.

## Acceptance tests

- Complete PR: zero omissions, exit 0. Omitted PR: exactly one schema partner at confidence 0.9/support 9, exit 1.
- Support 2 never yields a partner with min_support 3.
- Calibration output is byte-identical across two runs; escaped demand counts and attributes all three seeded fixes.
- Author strings never appear; commits >40 files are excluded.
- Invalid JSON or missing `--pr` exits 2 with stderr message.
- `node --test tools/co-change-sentinel/test.mjs` passes without installed dependencies.

