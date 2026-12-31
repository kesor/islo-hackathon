# Tier Escape Ledger

A zero-dependency Node.js ledger of detected escapes by path-based risk tier. It compares the 95% Wilson upper confidence bound with a versioned policy ceiling; it does not change any review gate.

## Why

Uniform review gates (R1/R3/R7) consume scarce reviewer capacity, while rubber-stamping (U6) makes the gate misleading. Reverts and hotfixes are visible symptoms of escaped defects (E11), including potentially unreviewed conflict resolution (E14); the ledger makes this failure demand visible beside merged throughput. Less rework can return capacity to customer outcomes, but merge counts are not customer value (U15/C19). This tool does not establish customer impact or compliance with SOC 2 or PCI DSS. Treat it as one auditable evidence input, not a certification or an automatic authorization to remove review.

## Try it

Requires Node.js 18 or newer and git for repository input. No install or build is needed.

```sh
node tools/tier-escape-ledger/cli.mjs --demo
node tools/tier-escape-ledger/cli.mjs --demo --out report.json --html report.html
node tools/tier-escape-ledger/cli.mjs --commits commits.json --policy tiers.json --out report.json
node tools/tier-escape-ledger/src/cli.mjs --repo /path/to/repo --since 2026-01-01 --until 2026-01-31 --policy tiers.json --out report.json --html report.html
node --test tools/tier-escape-ledger/test.mjs
```

`--json` explicitly requests the default JSON output; `--help` shows usage. Without `--out`, JSON goes to stdout. Open `index.html` directly and choose, drop, or paste a report. `--html` writes the same offline viewer with that report embedded. Neither viewer edits the policy or uploads data. Exit status is 0 for success, 1 for usage or invalid policy, and 2 for unreadable input, invalid commit data, git failure, or output failure.

## Input and policy

See `fixtures/` for a complete example and its golden report. Supply a JSON array of `{sha,date,subject,body,files}`. SHA must be hexadecimal and unique; dates are ISO date strings, interpreted in UTC. Additional input fields are ignored except the optional machine-derived `review_events` array described below. The fixture report's window spans its earliest and latest commit dates, so all fixture commits are in the cohort. Include all relevant follow-up commits in the input. For a bounded cohort with a separate follow-up period, use repository mode.

A policy has `version`, `tiers` with unique numeric `rank`, unique `name`, and `path_globs`, `escape_window_days` (nonnegative integer), `escape_ceiling_upper_bound` (strictly between 0 and 1), `min_sample_for_verdict` (positive integer), and the name of an existing `fallback_tier`. Lower numeric rank is checked first. The first tier with a glob matching any changed path wins; no match uses the fallback. `*` matches within a path component, `**` spans components, and `?` matches one non-slash character. With mixed paths, first-match precedence can classify a change in a lower-risk tier: order and design patterns accordingly, and test policy against real diffs. Empty file lists also fall back.

Commit and review the policy *before* assessing the cohort. The tool reports its supplied version and ceiling, but cannot verify when the policy was committed, whether its patterns adequately represent risk, or whether the observed history is complete.

Repository mode reads the first-parent history of the remote default branch, as indicated by `refs/remotes/origin/HEAD`, or local `HEAD` if that reference is unavailable. Set the remote default reference explicitly if needed, and fetch it before running. The cohort includes UTC calendar dates from `--since` through `--until`, inclusive; later first-parent commits are read through the end of the escape window. Dates are committer dates. Each first-parent commit is treated as one merged item, so squash or merge commits are the best fit; repositories with direct commits or fast-forward histories will have different units. Diffs are against the first parent (or the empty tree for a root commit).

## Interpretation and limits

* A body containing `This reverts commit <sha>` associates the revert with a uniquely matching cohort commit. An abbreviated reference must match exactly one cohort SHA. A subject starting with `fix`, `fixes`, `fixed`, `hotfix`, or `bugfix` associates the fix with each earlier cohort commit sharing at least one changed file. Both mechanisms require an event no earlier than the original and at most the configured number of UTC calendar days later; the boundary is inclusive. For each original commit only the earliest matching event is counted, with SHA ordering breaking ties. Reverts take precedence over fix matching on the same event.
* `merged` counts cohort commits, including reverts and fixes. `escapes` counts distinct original commits with a detected event, not the number of remediation commits. `escape_rate` and `rework_share` are both that count divided by cohort merges; they estimate the share of merged items associated with detected rework, not the amount of work or customer harm. Rates and bounds are rounded to four decimal places; verdicts use the unrounded Wilson bound. No sample produces null rates.
* The fallback tier is always `GATE_REQUIRED`. Other tiers have `INSUFFICIENT_SAMPLE` below the minimum; otherwise they have `EVIDENCED_SAFE` only when the unrounded upper bound does not exceed the ceiling, and `NOT_YET_EVIDENCED` otherwise. This is a statistical result based on detected signals, not proof of safety or a gate change.
* An escape is missed if it is never reverted or matched by the heuristic. File overlap can also falsely attribute a fix, or attribute it to several earlier commits; inspect the listed pairs. Diffs, cherry-picks, reverted reverts, and commit messages may be misleading. The report cannot determine whether every cohort item has had a complete follow-up window: use an end date at least the policy window before the history snapshot and ensure all follow-up commits are present before relying on a verdict. Missing or incomplete history biases results downward.
* Git does not expose human review events. Consequently the low-tier diversion counter is zero for git-only input, meaning **no explicitly observed unreviewed merges**, not evidence that every merge was reviewed. For JSON input, a commit contributes only if `review_events` is present and empty, or every event is explicitly a bot (`type: "bot"` or `is_bot: true`). Unknown or human events do not contribute. The first-ranked tier is treated as low. This count requires complete, machine-derived review-event data to interpret as a total; missing data is excluded. No reviewer identities are emitted.

Outputs use input-derived dates only, recursively sorted JSON keys and stable ordering. They contain commit SHAs and tier names, but no input subjects, bodies, file paths, author, committer, email, or reviewer fields. The output can still reveal repository activity; handle it appropriately.
