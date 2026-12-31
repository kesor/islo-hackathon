# Approval Drift Audit

Issue: https://github.com/kesor/islo-hackathon/issues/10

Approval Drift Audit illustrates how teams can retain an approval after a clean rebase while sending only genuinely unreviewed changes back for review. The dashboard connects verdicts, review capacity and possible follow-up fixes to a PR-level evidence ledger, supporting change-control conversations without exposing people data.

## Use the prototype

Open `index.html` in a modern browser. The embedded ledger is illustrative; use **Load ledger** to replace it locally with a JSON array of ledger rows (or an object with `rows` or `ledger`). Filter, search, sort and expand rows to inspect evidence. Press `/` to search, `j`/`k` to move between rows, and Enter to expand. Export the ledger as CSV. In **Retrospective sample**, choose a tier, rate, minimum and seed, then generate and export a deterministic sample. Sampling uses browser SubtleCrypto, available on localhost, HTTPS, and supporting local-file contexts; no data is sent to a server.

## CRT causal mapping

- E14 / E11 / U6: Base movement makes an old approval ambiguous; dismissing every stale approval consumes review capacity, while carrying every approval can let unread conflict resolutions land.
- R3 / R6 / R7: Compare the approved tree reconstructed on the landed first parent with the landed tree. Carry clean rebases forward and route only the remaining delta to review.
- E12 / E2 / U1 / C19: Linked fixes are a proxy for potential failure demand, and avoided re-reviews are a proxy for capacity returned to customer-value work. A deterministic sample and evidence ledger make change-control review repeatable; neither proxy establishes causation or compliance on its own.

## Production version

A production implementation would read a repository and normalized PR events, reconstruct merge, squash and rebase trees with Git, resolve superseded approvals, and calculate actual unreviewed hunks, checks, overlap, follow-up path matches and evidence hashes. It would add release-level evidence completeness, failure-demand and customer-visible regression measures, policy configuration, validation, and tested JSON/CSV/Markdown outputs. This prototype does not run Git, establish audit compliance, or calculate these results from a repository.
