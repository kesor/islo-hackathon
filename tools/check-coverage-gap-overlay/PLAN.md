# Implementation Claim & Plan: `check-coverage-gap-overlay`

- **Issue:** #324 (https://github.com/kesor/islo-hackathon/issues/324)
- **Title:** [micro-tool] check-coverage-gap-overlay: Check Coverage Gap Overlay
- **Branch Mutex:** `tool/check-coverage-gap-overlay`
- **Claimed At:** 2026-12-31T23:46:25Z
- **Claimed By Run:** `01a2ce7f-102b-71f1-a44c-b1b97fc33cba`

## Specification

# Check Coverage Gap Overlay

Which recurring review-correction classes never received a codifying check, and how those gaps render on the CRT?

## Causal and customer-value link

Correction classes that recur with no merged check before their next occurrence consume review capacity repeatedly. Find classes with zero pre-recurrence coverage, rank by aggregate review minutes consumed, and emit a boxes-and-arrows overlay so the CRT shows where codification is missing. Direct check-writing effort to the highest-cost uncodified class first, subordinating it to the review constraint. Each uncodified correction is failure demand competing with customer-value changes for review capacity; measuring the uncovered share makes that Throughput loss visible.

CRT: `C20`, `C21`, `E10`, `E11`, `U13`.

## Inputs and fixtures

- Review threads: `{id, pr_iid, path, line, created_at, body, resolved_by_change_request}`. Only change-requesting threads count as corrections.
- Merged PR hunks: `{pr_iid, merged_at, path, hunk_text, added_lines}` to match corrections to targeted hunks.
- Check inventory derived deterministically from lint/AST/test configuration: `{check_id, merged_at, path_glob, pattern_regex}`.
- Shipped and user-overridable deterministic class rules: `{class_id, path_glob, pattern_regex, label}`.
- Synthetic export with three correction classes (covered before recurrence, covered after, never covered), plus golden overlay and report under `tools/check-coverage-gap-overlay/fixtures/`.

## CLI

```text
node tools/check-coverage-gap-overlay/bin/cgap.mjs --reviews <file> --diffs <file> --checks <file> --rules <file> [--out-report <file>] [--out-overlay <file>] [--top N]
```

Exit 0 report written; 2 bad/missing input (schema violation includes field path); 3 no correction records after filtering. Report fields: `class_id`, `corrections`, `recurrences`, `covered_before_recurrence`, `uncovered_share`, `review_minutes_estimate`, `rank`.

Overlay is `diagram-*.json` compatible with `boxes-and-arrows.html`. Nodes `C20`, `C21`, `E10`, `E11`, `U13` carry `{value, source_fixture, computed_at}` and status `covered|partial|uncovered`. Identical inputs yield byte-identical outputs, with no clock reads; `computed_at` comes from `--as-of` or newest input timestamp. Drop author fields on load and emit no author or reviewer logins/emails.

## HTML

Self-contained HTML/CSS/JS at `tools/check-coverage-gap-overlay/ui/index.html`, no external scripts, works over `file://`. Load report JSON; show ranked class table with uncovered-share bars, per-class correction/check-merge timeline, and CRT overlay preview. Support keyboard row navigation; no per-person columns.

## Acceptance

- Recurrence after a class check merged is `covered_before_recurrence=true`; its first occurrence before any check is false, as in the fixture.
- A class with no matching check has `uncovered_share=1.0` and ranks above a partially covered class with lower review-minute estimate.
- Golden outputs contain no login or email strings.
- Overlay is valid JSON; each annotated node has `source_fixture` and `computed_at`.
- Missing required field exits 2 with its field path on stderr.
- Identical inputs produce byte-identical output.
- No files outside this tool directory change; `boxes/`, `index.html`, and `GUIDE.html` remain untouched.

