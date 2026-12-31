# First-Touch Clock

Issue: https://github.com/kesor/islo-hackathon/issues/100

First-Touch Clock makes the review constraint visible by comparing a naive first-touch clock with the wait from ready-for-review to the first human non-author action. The embedded sample shows how bot and CI activity can mask that queue, how draft time changes the starting point, and how failure-demand work competes with customer-linked work for review capacity. The stale board reveals only counts and ages, never identities.

## Use the prototype

Open `index.html` directly in a browser; no server, dependencies, or network connection is needed. Select a work type above the chart to filter completed PRs, and change the stale threshold to explore the waiting board. The sample is a fixed snapshot, with waits in hours. The summary and work-type split always describe the full sample; the chart filter only changes the displayed rows. Pending human touches are included in the PR count and stale board but excluded from completed-touch medians and the split. Masked share is the fraction of completed human touches with a positive difference between human and naive T1 when a bot or CI touched first.

## CRT causal mapping

- **U1a / U1b:** Review waits are obscured when automation appears to satisfy first touch and draft time is included.
- **E2 / E3:** Starting at readiness and requiring a human action exposes the actual review queue and masked share.
- **R2:** Count-only stale buckets focus attention on the constraint without exposing people or PR details on the board.
- **U14:** Separating customer-linked and failure-demand queue time shows where rework competes with customer throughput; wait time is a capacity signal, not a revenue estimate.

## Production version

A production version would ingest and validate PR event files, classify actors and work types, handle event ordering and open/closed state, provide deterministic JSON and Markdown reports with median and p85, and support configurable snapshots and thresholds. It would also add robust privacy controls, accessibility and cross-browser tests, and integration with real review workflows. This prototype uses illustrative embedded data and does not upload or save anything.
