# Batch Spiral Monitor

This tool looks for a possible feedback loop in the **review queue**: long first human touch wait (U1) can encourage batching (U2); larger batches burden review (U5), can increase defect escape (E11), and slow feedback further. Unpaced starts and local output incentives (R20, R21, E40) can overwhelm that constraint. Pace release of new work to review capacity and clear the queue; do not impose a batch-size target on people. A linked spiral suggests customer value demand is starved. An unlinked spiral may reflect failure demand inflation, but missing linkage alone is not proof of rework. Correlation is not causation, and neither PR counts nor linkage measure customer outcomes or revenue.

## Run

No dependencies beyond Node.js. Open `index.html` directly in a browser and choose an export; processing is local. Or:

```sh
node tools/batch-spiral-monitor/cli.mjs --demo
node tools/batch-spiral-monitor/cli.mjs --help
node tools/batch-spiral-monitor/bin/batch-spiral.mjs analyze --input prs.jsonl --window-days 14 --format json --out report.json
node tools/batch-spiral-monitor/bin/batch-spiral.mjs analyze --input prs.jsonl --format html --out report.html
node --test tools/batch-spiral-monitor/test.mjs
```

HTML output contains the report and the offline interactive viewer. `--json` is accepted with `--demo`; JSON is the default. Exit status is 0 for an overall verdict, 2 for overall INCONCLUSIVE, and 1 for errors. Segment verdicts can be inconclusive independently.

## Export contract

One JSON object per merged PR, with ISO timestamps `opened_at`, `first_human_touch_at`, `merged_at`; numeric nonnegative `lines_changed` (additions plus deletions) and `files_changed`; and boolean `customer_linked`. Example:

```json
{"opened_at":"2024-01-01T00:00:00Z","first_human_touch_at":"2024-01-01T04:00:00Z","merged_at":"2024-01-03T00:00:00Z","lines_changed":240,"files_changed":3,"customer_linked":true}
```

Generate these fields from existing PR APIs and repository history, not a new form. Use `gh api` or `glab api` to retrieve merged PR metadata, linked customer request evidence, and review/comment timeline events; select the earliest non-author human review or comment after opening and before merge, filtering bot accounts by the API actor type. Use provider additions/deletions and changed-file counts, or sum numeric additions and deletions and count files from `git log --numstat` over the PR's commits (deduplicate commits/files as appropriate). Binary `-` counts need an explicit source policy. Resolve linkage from existing machine-readable issue/customer references; document the source's missing-link policy. Avoid counting self-comments, automated checks, or bot events as human touches. Set `first_human_touch_at` to null when no qualifying touch exists; such rows are excluded, as are rows flagged `first_human_touch_is_bot`, `first_touch_is_bot`, `touch_is_bot`, `bot_only`, or `first_human_touch_type: "Bot"`. Other fields, including identities, are ignored and never included in reports. API extraction and linkage classification are upstream responsibilities; the tool cannot verify a claimed human timestamp or infer failure demand from absent links.

## Calculation

Merge timestamps use fixed epoch-aligned UTC windows of 14 days by default, with empty windows retained. Each segment shares the same boundaries. T1 is elapsed hours from opening to first qualifying human action. Per window, the chart shows median T1 and share with at least 240 changed lines. For the first and last four windows, compare the unweighted averages of window medians and shares. At least eight windows and 30 eligible PRs in **each** of those eight windows are required per segment. SPIRAL requires share increase ≥10 percentage points, T1 increase ≥25%, and Spearman rank correlation ≥0.3 between window k share and window k+1 median T1. The correlation uses all adjacent nonempty pairs with average ranks for ties. Constant-series correlation is undefined and supplies no positive spiral evidence; a zero T1 baseline followed by positive T1 is inconclusive because the percentage is undefined. Intermediate empty windows break lag pairs. Segments partition eligible rows; windows with no PRs show no value. Epoch alignment and sorted aggregate statistics make the result independent of input order.

### GitHub export

With an authenticated GitHub CLI (`gh`) and access to the repository, generate the input automatically:

```sh
node tools/batch-spiral-monitor/export-github.mjs --repo owner/repo --limit 500 > prs.jsonl
```

This reads merged PR metadata, reviews, review comments and issue comments from GitHub. It uses GitHub's additions/deletions and changed-file totals, and treats a PR with a GitHub closing issue reference as linked. A closing issue is only a proxy for a customer request; tailor the exporter to your existing customer-link evidence before interpreting the split. PRs without a qualifying human action are retained with a null touch and excluded by analysis. API pagination is used for events; the limit controls the number of merged PRs. The export emits aggregate fields only, and may take multiple API requests per PR.
