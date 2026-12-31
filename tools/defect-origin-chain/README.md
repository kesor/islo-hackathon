# Defect Origin Chain

Trace repair demand to the first-parent merges that introduced removed lines. Review and CI are shared constraints: recurring repairs consume the same capacity as new customer value. The report identifies origin merges and areas for a check, gate, or design change, rather than scoring people. This addresses untraced customer outcomes (C19), activity mistaken for throughput (U15, E50, E51), and unpaced starts (R13). Customer-facing paths signal where failure demand may affect customers; they do not establish actual customer impact.

## Run

Requires Node.js and Git, with no packages or network access.

```sh
node tools/defect-origin-chain/cli.mjs --demo
node tools/defect-origin-chain/src/cli.mjs --repo . --since 2026-01-01 --until 2026-12-31 --customer-prefix src/customer/ --format json
node tools/defect-origin-chain/cli.mjs --fixture tools/defect-origin-chain/fixtures/small-history.json --since 2026-01-01 --until 2026-01-31 --html report.html
node --test tools/defect-origin-chain/test.mjs
```

`--until` defaults to today, inclusive; `--window-days` defaults to 14. Repeat `--customer-prefix` for more paths. `--json` is a shorthand for `--format json`; `--help` lists flags. `--demo` uses the bundled fixture and its fixed date range. Exit codes: 0 success, 2 invalid arguments or input, 3 inaccessible Git repository or Git. Output excludes identities.

Open `ui/index.html` directly and choose or drop a fixture or report JSON. Date range and prefix controls apply to history input. Alternatively, serve the directory locally and use `?fixture=../fixtures/small-history.json`; browser security can prevent fetch on `file://`. `--html` creates a standalone report with its data embedded. Table headers sort; the chart also has a text equivalent.

## Interpretation and limitations

The printed rule defines failure demand and the explicit trailer-only revert exception. A bare revert needs recent tracked removed lines. Tracing uses first-parent commits, first-parent diffs and whitespace-insensitive blame of removed lines in the parent; a side-branch origin is mapped to the first first-parent commit containing it. Blame cannot trace additions-only repairs, binary files, or lines unavailable in history; shallow history and unusual paths may reduce coverage. A repair is counted once per origin and area, while each removed line contributes to the origin and overall latency. Area is the first path component (or the whole root-level filename). The area half-life is the median of each repair's median line latency, not a survival analysis.

Origin lines are additions in the origin merge's first-parent diff, across all paths. Ratios can exceed one and are unknown when additions are zero. Customer visibility requires a removed path matching a configured prefix or sharing an area with an earlier changelog/release-note change. A trailer-only revert cannot be attributed to a customer area. Root-level changelogs are treated as their own area; configure prefixes when a project-wide changelog describes other areas. Changelog proximity and commit subjects are heuristics, not proof of defects, customer impact, review time, or CI time. No review or CI durations are available from Git alone.
