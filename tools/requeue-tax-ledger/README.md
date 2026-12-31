# Requeue Tax Ledger

A dependency-free ledger for review queue re-entry, using PR/MR timeline events rather than personal measurements. Node.js 20+ is required for the CLI; open `index.html` directly for the offline interface. Nothing is uploaded.

```sh
node tools/requeue-tax-ledger/cli.mjs --demo
node tools/requeue-tax-ledger/cli.mjs events.jsonl --json --area Checkout --since 2025-01-01T00:00:00Z --until 2025-02-01T00:00:00Z --now 2025-02-02T00:00:00Z
node --test tools/requeue-tax-ledger/test.mjs
```

`bin/requeue-tax.mjs` is an equivalent entry point; `--help` describes the options. Provide one JSON object per line with `item` (string or number), `at` (ISO timestamp), `type` (`opened`, `review_requested`, `changes_requested`, `approved`, `commented`, `pushed`, `merged`, or `closed`), `actor_kind` (`human`, `bot`, or `author`), and optionally `area` and `tier`. Normalize machine-readable GitHub or GitLab timeline exports into this schema before use. No extra human data entry is needed. Extra fields, including identities, are discarded at parse time. Invalid lines exit 2 with their line number. Empty lines are ignored.

Events are sorted by time and input order for ties. A non-bot review request starts first-entry wait; the first non-author human comment, change request, or approval ends it. A human change request starts a fix phase. The first non-bot push then starts a requeue wait; if a review request follows before a human action, that request replaces the push as the start. This allows exports without explicit re-requests to use the push as a fallback. Repeated requests do not restart a wait. Bot events are ignored. A human action starts an active-review interval, ending at change request, approval, closure, merge, or observation cutoff. This is elapsed review-stage time, not reviewer work minutes; it can include inactivity. A request or push after closure is ignored.

Open waits and waits cut short by closure or merge are censored at that event or the observation cutoff, reported separately, and excluded from completed first-entry and requeue waits. `--now` defaults to the current time; `--until` limits observation to the earlier of itself and `--now`. `--since` and `--until` select a cohort by first request timestamp (or first event if no request), inclusive; all earlier history is retained to reconstruct state. `--area` selects the area on the first request (or first event). Data after the cutoff cannot affect results. The output is ordered by item ID. IDs must themselves be non-identifying.

First-round yield is the fraction of selected items without a human change request in the observed review phase. Requeue share is completed requeue wait divided by completed first-entry plus requeue wait; it is zero when neither exists. Added lead days is completed requeue hours on merged items divided by 24 and by the number of merged items, or null when none merged. These are descriptive cohort measures, not causal estimates: incomplete history and censoring can understate delays. An open wait is not counted as completed merely because the observation window ends.

E15 (incomplete review kits) produces U13 rework and repeated review. E7/E8 cognitive rebuild costs appear in elapsed active review; U1a is initial queue wait and U1b contains iteration and requeue. U2 batching can compound these delays. Under Little's Law, requeueing adds WIP and lead time to already-built customer value. Compare the released-item added-days measure before and after full-kit gates or freeze policies, with comparable cohorts and censoring, rather than optimizing PR counts or ranking people.
