# Review Wait Split

Review queue starvation (U1a) and iteration rework (U1b) need different interventions. The weekly queue view makes the shared constraint visible (R2, U14), highlights WIP growth that can drive larger batches and longer waits (U2, U5), and exposes stale blockers by group instead of hidden direct-message routing (C26, C15). Use cliff weeks as a prompt to limit new starts and investigate capacity and full-kit quality, not to rank people. Outcome-linked merges versus total merges connect throughput to customer outcomes (C19, U15, C9); an outcome token is a proxy for linkage, not proof of realized value.

## Run

Node.js 18 or later; no dependencies or external services.

```sh
node tools/review-wait-split/cli.mjs --demo
node tools/review-wait-split/bin/review-wait-split.mjs export.json --since 2026-01-01 --stale-hours 72 --out-dir report --format json
node --test tools/review-wait-split/test.mjs
```

`--help` lists options. `--demo` uses the clean fixture; `--json` selects JSON. Input is a JSON array, a single object, or newline-delimited objects. `--format md|html` selects stdout format; when `--out-dir` is supplied, `board.md` and offline `report.html` are written there. Exit codes: 0 success, 2 invalid arguments, file, or input, 3 no records after `--since`.

Open `index.html` or `ui/index.html` directly in a browser; drop, choose, or paste an export. The page runs locally without network requests. Use j/k on the stale board and Enter to copy the selected ID (clipboard availability depends on browser security settings). The generated pages embed the same pure calculation library used by the CLI; regenerate both with `node tools/review-wait-split/ui/build.mjs` after editing the library or template.

## Input and interpretation

Each PR needs `id`, `created_at`, `author`, boolean `author_is_bot`, string array `labels`, string `body`, nullable `merged_at` and `closed_at`, and an `events` array. Optional fields include `title`, boolean `draft`, and `reviewer_group_at_creation`. Each event has `type`, `at`, `actor`, boolean `actor_is_bot`, and optionally `requested_group`. Supported types are `review_requested`, `review`, `comment`, `approval`, and `assign`; timestamps must parse as dates. Use a group name rather than an individual name for requested groups. Live provider adapters are out of scope.

* T1 runs from the earliest review request, or creation if none, to the first non-author, non-bot review, comment, or approval. T2 runs from that action to the first human approval, or merge if there is no approval. Missing endpoints give null; durations are floored at zero. Medians ignore nulls; p90 is the nearest-rank percentile.
* `--since` filters by PR creation date, inclusively. Weeks begin Monday UTC; WIP is the count still open at the end of each week (the current week is a snapshot at execution time). Merges are counted by merge timestamp. Weekly T1/T2 medians are grouped by the first human action week. Results reflect only the selected creation cohort, so filtering can omit earlier open work.
* Little's Law estimates hours as end-of-week WIP divided by average weekly merges over the current and up to three preceding displayed weeks, multiplied by 168. Zero throughput yields null. It is an indicative estimate, especially for partial weeks or changing queues. A cliff requires WIP to increase by at least 50% and merge count by at most 10% against the preceding week; a zero previous merge count requires zero current merges.
* A stale item is currently open and non-draft, with no qualifying human action for at least the threshold. Its age is since its latest qualifying action, or creation if none; the most recent requested group is used, falling back to the creation group or `Unassigned`. Assignment lag compares T1 for assigned/requested at creation versus later; unassigned items and those without T1 are excluded.
* A merged PR counts as value demand when its body or labels contain `outcome:<id>`, unless its title or labels indicate a fix or revert, which takes failure-demand precedence. The share denominator is all merged PRs. Weekly `value_merges` accompanies total merges. Neither revenue nor person-level measures are calculated.

The supplied fixtures cover clean flow, a six-week WIP cliff, stale blockers, assignment lag, and bot/self actions. They use fixed November 2026 dates; for deterministic tests the library accepts `now` as an ISO timestamp. Identifiers and requested group names appear in reports, but author and reviewer identities are used only to exclude self actions and are never included in output. Choose non-personal PR IDs and group names when sharing a board.
