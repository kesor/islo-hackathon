# Batch Spiral Monitor

Issue: https://github.com/kesor/islo-hackathon/issues/115

Batch Spiral Monitor explores whether larger merged-PR batches and longer waits for a human first touch are reinforcing each other. It compares 14-day windows and separates customer-linked work from unlinked work, showing where review-queue pressure may starve customer value or reflect growing failure demand.

## Use the prototype

Open `index.html` in a browser, including directly via `file://`. Choose a sample scenario and select All work, Customer-linked, or Unlinked to change the chart and verdict. The dashboard shows the first-four versus last-four comparison, lagged rank correlation, window count, and segment verdicts. The data is illustrative; all-work wait values are weighted illustrative aggregates, not medians recalculated from individual PRs.

## CRT causal mapping

The review queue is the constraint: longer human first-touch wait encourages batching (U2); bigger batches increase review effort and escaped defects (U5, E11), which feed more work into the queue and lengthen wait (U1, R20, R21). Customer-linked delays can starve value demand; unlinked work can suggest failure-demand inflation (E40). Protect release pace and review capacity rather than prescribing a batch-size target.

## Production version

A production implementation would ingest identity-free merged-PR JSONL, exclude bot-only touches, calculate actual window medians and lagged Spearman correlation, enforce the minimum sample rules, and export HTML or JSON with CLI exit codes. It would validate input, provide fixtures for rising, flat, insufficient and bot-only cases, and test row-order invariance and the customer-linked partition.
