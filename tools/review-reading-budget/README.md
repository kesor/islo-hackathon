# Review Reading Budget

Review Reading Budget estimates how many added lines have no matching test or CI evidence before review starts. It uses existing diffs, metadata, tests and CI results; it does not require a form or score people. A match is a heuristic, not proof that a test is correct or complete.

The Theory of Constraints connection is review capacity: missing intent and verification (E15) can create review rework (U13), forcing reviewers to rebuild context (E7, E8) and contributing to the batch-size/defect spiral (E11). Surfacing the unpinned budget before assignment helps teams add evidence, split a change or clarify intent, preserving the constraint for customer outcomes. Customer-linked and failure-demand classification makes the demand behind that budget visible; neither is a measure of delivered value.

## Run

Node.js 18 or later; no packages or network needed.

```sh
node tools/review-reading-budget/cli.mjs --demo
node tools/review-reading-budget/cli.mjs --demo --json
node tools/review-reading-budget/bin/rrb.mjs --diff change.patch --mr mr.json --repo /path/to/base --ci checks.json --format json --out report.json
node --test tools/review-reading-budget/test.mjs
```

Generate the patch with `git diff -U0 base...head` or save `glab mr diff`. Open `index.html` or `ui/index.html` locally and paste or load the JSON. `--format html --out report.html` makes a standalone report with the data embedded. `--format text` is the default. `--help` lists options; bad input exits 2. `--test-globs` accepts comma-separated globs; the default is `**/*test*,**/*spec*,**/tests/**,**/__tests__/**`. CI JSON is an array or an object with `check_runs` or `checks`, containing names and successful conclusions/statuses. The base checkout should represent the base revision. Scanning rejects more than 2,000 test files or files larger than 2 MiB.

## Interpretation

Only added lines are counted, including added test lines. Identifiers are case-insensitive words of at least four characters, excluding fixed language/test stopwords. For each line, the first match wins: an identifier in an added test line (production lines only, avoiding self-pinning), then one in an existing base test file, then a successful CI name containing the file basename or a directory component of at least four characters. Unmatched lines form unpinned hunks. Matching can produce false positives and misses; it does not evaluate assertions, coverage or test correctness.

A budget is **clear** when unpinned lines are at most 25 or their share is at most 20%; otherwise **watch** at up to 50%, and **overloaded** above 50%. These thresholds are included in the report. MR metadata may supply title, description, labels, linked_issue, draft and source_branch. An issue key such as `CUST-214` identifies customer-linked demand; bug/fix/revert/rework/hotfix terms take precedence as failure demand. Unmatched demand is unclassified. Author information is never copied into the report. A customer key indicates linkage, not validated customer impact.
