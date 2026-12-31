# Nudge Displacement Check

Review capacity is shared by a CODEOWNERS area. A blocker nudge may reduce one PR's first-touch wait (CRT U1a), but it may also consume capacity while other PRs queue (E2, E3). This area-level view helps address the unowned queue (R2) without blaming people (U14). It concerns first touch, not the subsequent review iteration wait (U1b). Compare customer-linked and failure-demand nets to see whether apparent review relief advances customer value or favors repairs while valuable work waits. It does not measure revenue or prove customer outcomes.

## Run

Requires Node.js 18 or newer; there are no npm dependencies.

```sh
node tools/nudge-displacement-check/cli.mjs --demo
node tools/nudge-displacement-check/cli.mjs --help
node tools/nudge-displacement-check/src/cli.mjs analyze --events timeline.jsonl --window-hours 24 --min-nudges 4 --salt 'a-secret-salt' --marker blocker --out report.json --html report.html
node --test tools/nudge-displacement-check/test.mjs
```

`--demo --json` also prints JSON; all analysis output is JSON. The CLI writes reports before exiting 2 when any area has fewer than the minimum nudges, including an area with zero. It exits 1 for argument or input errors, and 0 otherwise. The optional marker is an exact match. Keep the salt private and consistent when comparing reports: hashes conceal raw area names but are vulnerable to guessing if the salt is known. PR and reviewer identifiers are never emitted. No reviewer or author field is used. Treat reports as potentially sensitive aggregate data.

Open `ui/index.html` (or `index.html`) directly in a browser to analyze a local JSONL file without uploading it. Enter a salt, window and minimum; the optional marker filters nudges. Generated HTML embeds the aggregate report and can be viewed offline. The class selector changes the net column; the verdict and bars always show the area total. Rows are keyboard focusable, with PR count and window in their tooltip.

## Input and interpretation

Each nonblank JSONL line is a PR object with `pr`, `area`, ISO 8601 timestamps with timezone for `opened_at`, `review_requested_at`, and optionally null `first_human_touch_at`, `approved_at`, `merged_at`; `labels` is an array of strings and `nudges` is an array of `{at, marker}` objects. Optional `branch` and labels classify the nudged PR: bug, bugfix, fix, hotfix, defect, repair, or failure-demand mean failure demand; customer, customer-linked, value, or feature mean customer-linked. Failure takes precedence; everything else is unclassified. Class totals attribute the complete net of a nudge to the nudged PR, not to the classes of its controls. Existing timeline exports supply these fields; the tool does not collect manual review records.

For every matching nudge, the window is `[nudge_at, nudge_at + window_hours]`. The *proxy* for saved wait is the time from observed first touch to the window end, if touch occurs within the window, otherwise zero. Other PRs in the same area awaiting first touch at any time in that window are controls. Their queue time inside the window is the delay proxy; each contributes the lesser of that time and the nudged PR's saving. Net is saving minus the sum of these contributions. The same control may count in multiple overlapping windows, and aggregate net may be negative. Positive net above 1e-9 is `relief`, negative below -1e-9 is `displacement`, and otherwise `neutral`, subject to the minimum sample override.

These are **descriptive bounds/proxies**, not measured counterfactuals or causal effects: an observation does not establish when either PR would have been reviewed without the nudge. An untouched PR is censored at the window end; a PR touched after the window is treated the same way. Queue time can have other causes. Results depend on window length, marker coverage and area mapping. Use a comparison design or experiment before attributing displacement to nudges.
