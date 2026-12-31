# Review Reading Budget

Issue: https://github.com/kesor/islo-hackathon/issues/145

Review Reading Budget estimates the added lines in a merge request that lack a matching test delta, existing test, or successful CI artifact before a reviewer is assigned. It separates customer-linked work from failure demand to make the impact on review capacity visible. Pins are evidence signals, not assessments of test correctness, completeness, or individual performance.

## Use the prototype

Open `index.html` in a browser. Choose one of the embedded merge requests, then simulate adding a matching test, splitting the change, or stating review intent. The first two actions change the current reading budget; stating intent adds context without claiming a pin. Expand a hunk for its identifiers. Reset restores the selected or loaded report. You can also paste or locally load a JSON report with `files` and optional `mr` and `unpinned_hunks` fields; no data leaves the page. The scenarios and actions are illustrative, not a diff analyzer.

## CRT causal mapping

E15 → U13 → E7 → E8 → E11: unpinned changes consume scarce reviewer reading capacity before intent and evidence are clear; this can extend feedback and rework loops and delay customer value. The budget makes that load visible before assignment. Pinning evidence or splitting reduces the immediate unpinned workload, while stated intent provides context without changing the count. The demand segment distinguishes customer-linked work from failure demand for capacity conversations.

## Production version

A production implementation would parse added lines from unified diffs, match identifiers against test deltas and bounded base-repository test scans, ingest successful CI artifacts, and join MR metadata and issue keys. It would emit deterministic `rrb.report.v1` JSON with explicit thresholds, redaction and input errors, and provide tested CLI and report formats. It would not infer test quality or score people.
