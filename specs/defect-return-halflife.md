# Defect Return Half-Life: how long shipped value waits before failure demand returns to the same code

## CRT nodes
C19, U15, R13, E50, E51

## TOC mechanism
Failure demand returning to recently shipped code consumes the same review and release constraint as new value. Measuring censored feedback delay between value landing and first failure-demand return shows how provisional each release bucket is, so pacing can subordinate new starts to that proof window.

## Customer value link
Reports customer-visible throughput per release window as value that survived its return horizon, not raw commit or PR volume.

## Inputs and fixtures
Local git repository path; reads `git log` with numstat and name-only, no network. Optional release tags (regex, else calendar buckets), JSON classifier config with value/failure regex lists (conventional-commit defaults), and ignore-path globs (default lockfiles/generated files). Synthetic fixtures: `fixtures/synthetic-repo.json` (6 value, 4 failure, 2 horizon-censored, one revert, one non-overlap failure) and `fixtures/expected.json` (per-bucket median, quartiles, event/censor counts). No author names/emails in output; SHAs only in opt-in detail.

## CLI contract
`node tools/defect-return-halflife/src/cli.mjs --repo <path> [--since] [--until] [--horizon-days 90] [--bucket release|month|quarter] [--config file] [--detail] [--format json|html] [--out file]`. Exit 0 ok; 1 usage error; 2 git failure/non-repo. JSON contains `schema_version`, buckets (`n_value,n_events,n_censored,median_days,q25_days,q75_days,survival_at_horizon`), totals, optional detail.

## HTML UI
`tools/defect-return-halflife/ui/index.html`: loads JSON output, inline SVG Kaplan-Meier step chart, medians table, horizon slider over detail, censored-share banner; keyboard accessible and works over `file://`.

## Acceptance tests
Kaplan-Meier matches hand computation to 1e-9; value commits with no recurrence within horizon are censored, not treated as surviving; non-overlap failure commits are not events; no author/email/name keys; same repo/range is byte-identical; non-git path exits 2 with readable message; no npm dependencies; only tool directory changed; HTML has no http(s) references.
