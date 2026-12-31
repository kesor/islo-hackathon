# Sunset Clock prototype

Issue: [#116 — Sunset Clock](https://github.com/kesor/islo-hackathon/issues/116)

Sunset Clock makes the cost of feature work that outlives its hypothesis visible. It brings sunset dates, value and repair merges, and customer-visible changelog traces together so a team can stop or re-date breached bets, protect features nearing their deadline, and recognize repair demand separately from throughput.

Open `index.html` directly in a browser. The embedded sample opens by default; use the status filter to focus the table, choose **Load JSON report** to inspect a local Sunset Clock report, or **Sample data** to reset. The report is read locally and is not uploaded. Metrics and the merge mix update with the report; the filter changes the displayed rows. The sample uses a fixed as-of date so its story remains reproducible.

## CRT causal mapping

- **C19 / U15:** Late, untraced feature work consumes shared review and CI capacity without evidence of customer value; the breach tile and prioritized rows expose that queue.
- **R13:** Separate repair merges and the repair-heavy signal reveal failure demand competing for the same capacity.
- **E50 / E51:** The due-soon view prompts teams to pace new starts and finish or explicitly re-date existing bets, improving the chance of customer-visible throughput.

A production version would implement the repository and offline CLI from the issue, parse dated source markers and commit footprints, classify fixes and reverts, and verify changelog citations by PR number or SHA. It would validate report schemas, handle edge cases and automated tests, and support the requested exit codes. Shared files can over-attribute work, and changelog prose and commit dates are imperfect evidence of actual delivery.
