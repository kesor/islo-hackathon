# WIP Knee Backtest

Estimate a CONWIP rope from existing pull request exports. R20/R21 describe unpaced starts and accumulating work; E40 describes increasing output while the review constraint is saturated; U15 is the gap between engineering output and customer throughput. Use the review queue as the drum and the lowest supported band near peak **value** merges as an empirical starting cap. Hold `max(0, current open WIP − cap)` starts, then validate the policy against actual customer outcomes. A merge is a proxy for delivered value, not proof of customer benefit; the result is observational, not a causal guarantee.

## Run

Requires Node.js, no packages. From the repository root:

```sh
node tools/wip-knee-backtest/cli.mjs --demo
node tools/wip-knee-backtest/src/cli.mjs --input export.json --as-of 2025-02-17T00:00:00Z --format json --html report.html
node --test tools/wip-knee-backtest/test.mjs
```

Open `tools/wip-knee-backtest/index.html` directly in a browser and select an export, or open the self-contained generated report. The page processes data locally. `--json` is shorthand for `--format json`; `--help` lists options. Exit codes: 0 cap found, 1 invalid input, 2 insufficient evidence. A report can also be generated when evidence is insufficient.

The export is a JSON array with `number`, `title`, `createdAt`, `mergedAt`, `closedAt`, and `isDraft` (timestamps are ISO 8601 with timezone; absent merge/close timestamps are null). Extra fields are ignored. Drafts are included because they occupy WIP; no personal data is used or reported. Export all relevant open, merged, and closed items, not only merges: missing history biases both WIP and the cap. No additional data entry is required.

## Calculation and interpretation

Only complete Monday–Sunday UTC weeks before the week containing `--as-of` are compared. Current WIP is evaluated at the precise as-of instant (default: now). A PR counts at a daily 00:00 UTC sample if it was created by that instant and has not yet merged or closed. Thus a Monday noon creation first appears Tuesday at midnight. Closed-unmerged items contribute WIP until closure but never throughput. A merge at Sunday 23:59 belongs to that week; Monday 00:00 belongs to the next. Daily counts are averaged over seven samples and rounded to the nearest integer to form WIP bands. Weeks in a band above the cap are past-knee weeks.

Each band needs at least three weeks (configurable with `--min-weeks`, minimum 3). Find the largest mean weekly value throughput among supported bands; the cap is the lowest supported band reaching `--threshold` times that peak (default 0.9). With no supported band or zero peak value throughput there is no cap. Mean lead time is creation to merge for all merged items in a week. Failure share uses failure merges divided by all merges in the included complete weeks. The case-insensitive default title regex is `\b(fix|bug|regression|revert|hotfix|defect)\b`; override it with `--failure-pattern`. This heuristic can misclassify work, so compare results with domain knowledge and alternative patterns. Merge counts omit customer outcomes and cannot distinguish every rework item; validate conclusions with customer evidence.
