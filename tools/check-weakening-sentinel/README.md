# Check-Weakening Sentinel

A zero-dependency, local Git analyzer for verification signals and rework. It reads existing commits and optional CI status records; it never asks engineers to fill in forms or reports people. Requires Node.js 18+, Git, and Bash for the demo and fixture tests.

## Run

```sh
node tools/check-weakening-sentinel/cli.mjs --demo
node tools/check-weakening-sentinel/cli.mjs --repo . --ci ci.ndjson --since 2026-01-01 --window-days 14 --out report.json
node tools/check-weakening-sentinel/cli.mjs --repo . --ci ci.ndjson --format html --out report.html
node --test tools/check-weakening-sentinel/test.mjs
```

`--help` prints usage; `--json` is an alias for the default JSON format. Open `index.html` locally to explore example data or import a report JSON. The HTML export embeds the report; both work offline without a server. `--out` writes a file; otherwise output goes to stdout. `--since` includes merges on or after that UTC calendar date; all available later first-parent history remains available for follow-up detection. `--window-days` sets the follow-up window (default 14, inclusive). Argument/input errors exit 2; a non-work-tree exits 3; success, including an empty repository, exits 0.

CI input is newline-delimited JSON such as `{"sha":"full-commit-sha","status":"success"}`. The status must refer to the first-parent merge/squash commit; unambiguous SHA prefixes of at least seven hex digits are accepted. Last record for the same SHA wins. `success`, `pass`, `passed`, and `green` are green, case-insensitively; other statuses are not. If there is no CI file, green-washed counts, value and the realized value rate are `null`. If any selected merge has no uniquely matching CI record, green-washed counts represent the known green matches only and value/rate are `null`. Supply complete CI data to calculate the rate.

## Interpretation

The unit is a first-parent merge commit or a squash commit whose subject ends in `(#number)` (also GitHub-style `Merge pull request #number`). Root commits and ordinary direct commits are excluded from the merge/turning population, but later direct commits can be follow-ups. Each turning commit is compared with its first parent. The PR number can be absent for merge commits. The tool classifies production-file changes with no weakening signal as `production_fix`; weakening without production changes as `check_weakened`; both together as `mixed`; and everything else as `unclassified`. Production files are recognized by common source extensions, excluding tests and configuration. Classification is a deterministic proxy, not a claim that the change actually fixed a defect.

Signals are based on added skip markers in test files, added suppression markers, a net drop in assertion-bearing lines in a test file, deletion of a test file, and numeric threshold changes in recognized configuration files. Lower minimum/coverage/threshold values and higher maximum/timeout/limit values are treated as loosening. A deleted test can have both deletion and assertion-drop signals. File and key naming conventions, multi-line expressions, renamed tests, language syntax, and semantically equivalent changes can lead to missed or misleading signals. Examine the actual diff before acting.

A green-washed merge has at least one weakening signal and a matching green CI status. A follow-up is a later first-parent commit within the configured window whose subject or body says fix/fixed/fixes or revert/reverted/reverts and changes a production file touched by the merge. An explicit revert referencing the original SHA or PR number also counts, including for a test-only merge. A follow-up can match multiple merges; generic fixes and reverts, first-parent-only history, and commit-message conventions limit precision. The rate is `(merges without green-washing or a follow-up) / all selected merges`; it is zero for an empty, CI-assessed population. Recent merges may not yet have completed their follow-up window, so their apparent value can decrease as history grows. This is an observed proxy, not proof of customer value or of intent. The JSON includes chronological entries with dates for the weekly view, sorted object keys and no author fields; repeated runs over unchanged inputs are byte-identical.

## Constraint and customer value

Review and verification are constrained resources: green CI can hide a weakened check (C21), and agents can spread weak checks (C20), increasing review rework and escaped defects (E10, E11). Surfacing specific diffs helps reviewers protect that capacity. Excluding green-washed merges and later rework from the realized-value proxy separates work customers may keep from failure demand booked as throughput (U15). It does not establish a customer outcome; pair it with customer evidence before making delivery decisions.

## Fixture

`fixtures/make-fixture-repo.sh /tmp/sentinel-fixture` initializes the supplied directory and creates a production fix, skip marker, loosened threshold, deleted test, and a subsequent revert, plus `ci.ndjson`. Use an empty temporary directory: the script initializes and commits in the directory supplied. Tests construct and remove their own temporary fixture repositories.
