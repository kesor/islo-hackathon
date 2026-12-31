# Check Scope Reach Map

**CRT nodes:** C20, C21, E10, E11, U13

## TOC mechanism

Human review is the constraint. Codified checks are the buffer that should absorb repeated corrections before they reach the approval gate. Measure the buffer's reach: which changed lines are covered by at least one codified check's declared scope, and where review threads still land on uncovered paths. Rank uncovered areas by review-thread load per kLOC so the next codification effort targets the constraint. The tool does not change the approval gate.

## Customer value link

Each area row carries the share of its changed lines that belong to customer-linked commits (Changelog or Release-Note trailers). Review threads on uncovered, customer-shipping areas are reported separately from threads on internal or churn paths.

## Inputs and fixtures

- `--repo <dir>`: offline git history via `git log --no-renames --numstat`; skip binary rows.
- Optional `--checks <json>`: discover scope from declared globs in ESLint `overrides[].files` and Ruff per-file settings; optional manifest `[{id, scope, codifies}]` can extend it. Checks with no scope appear under `unscoped_checks` and cover nothing.
- `--reviews <jsonl>`: rows `{pr, path, opened_at, first_human_at, thread_count}`. No author fields required or read.
- Optional `--agent-trailer <regex>`; if absent, `agent_line_share` is null.
- Fixture directory `tools/check-scope-reach/fixtures/`: synthetic git repo built by setup script, checks.json, reviews.jsonl, expected-report.json. Synthetic authors only.

## CLI contract

```text
node tools/check-scope-reach/bin/check-scope-reach.mjs --repo <dir> --since <YYYY-MM-DD> --until <YYYY-MM-DD> [--checks <json>] [--reviews <jsonl>] [--agent-trailer <regex>] [--area-depth 1] [--top 10] [--format json|text] [--out <path>]
```

Exit 0: ok. Exit 2: usage error. Exit 3: malformed input; message names file and line. No dependencies, Node built-ins only; glob matcher supports `*`, `**`, `?`. Same inputs give byte-identical output.

JSON output: `window` (`since`, `until`); `totals` (`changed_lines`, `covered_lines`, `reach_ratio`, `review_threads`, `threads_on_uncovered`, `uncovered_thread_share`); `areas[]` (`area`, `changed_lines`, `covered_lines`, `reach_ratio`, `agent_line_share`, `customer_linked_lines`, `review_threads`, `uncovered_threads`, `threads_per_kloc_uncovered`, `rank`) sorted by uncovered threads descending, then area ascending; `gaps` top N areas where reach < 1 and uncovered threads > 0; `unscoped_checks` check IDs; `unpathed_threads` count.

## HTML UI

`tools/check-scope-reach/ui/index.html`: self-contained HTML/CSS/JS, no external scripts or network. User drops or pastes CLI JSON. Sortable table of areas, inline SVG bars for reach ratio and uncovered threads, keyboard-accessible sort with `aria-sort`, top-gaps panel, light/dark via `prefers-color-scheme`. No per-person rows, leaderboards, or author labels; area names only.

## Acceptance tests

1. Glob matcher: `src/**` matches `src/a/b.js`; `*.md` does not match `dir/x.md`; `?` matches one character.
2. Numstat parsing skips binary rows and never double-counts a file.
3. Covered plus uncovered changed lines equals changed lines per area and totals; reach ratio in [0,1].
4. Sum of area review threads plus unpathed threads equals input thread count.
5. Two fixture runs give byte-identical stdout matching expected-report.json.
6. Output contains no author, email, or login strings from fixture history.
7. With `--agent-trailer`, agent line share matches expected; without it, field is null.
8. Changelog or Release-Note trailer commits count in `customer_linked_lines`.
9. Adding manifest check covering an uncovered area raises reach to 1 and lowers its fixture rank.
10. Unscoped checks appear in `unscoped_checks` and contribute zero coverage.
11. Malformed JSONL exits 3 and names file and line.
12. Usage error exits 2.
13. package.json has no dependencies; every import is node-prefixed or relative.
14. `ui/index.html` has no external script or link tags and no HTTP(S) URLs.
