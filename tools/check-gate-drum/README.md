# Check Gate Drum

Find the automated check with the largest exclusive share of blocked PR-head time. This highlights C20 (codified corrections spreading through agent-generated work), E10/E11 (verification and escaped defects), and U1 (queue wait). Improve the check or upstream feedback at the constraint before releasing more work. Changelog-linked sole-blocker hours show customer-value delay; they are not a claim of revenue or an assessment of individuals.

Node 20 or later; no dependencies. Run:

```sh
node tools/check-gate-drum/cli.mjs --demo
node tools/check-gate-drum/bin/check-gate-drum.mjs --ci ci.json --prs prs.json --rules rules.json --now 2026-01-05T00:00:00Z --format json --html report.html
node --test tools/check-gate-drum/test.mjs
```

The offline `index.html` accepts the same JSON files or a generated JSON report; it never uploads them. `--html` embeds the report in a standalone dashboard. `--format md` emits Markdown; `--json` selects JSON. `--window-days N` requires `--now` and clips intervals to that window. The clock is never consulted. Open PRs with an unresolved failure require `--now`; closed or merged PRs are censored at their end. Errors exit 2, including missing rule IDs and unknown PR/head pairs. Empty inputs exit successfully with a warning.

CI and PR inputs are arrays with the fields specified in PLAN.md. Status is `failure`/`failed` or `success`/`passed`; each completed run has ISO 8601 start and finish times. Rules are an optional object mapping rule IDs to `{ "correction_ids": ["..."] }`. The PR/head pair identifies a separate observation. Identity fields are ignored. Provide machine-derived exports rather than manually filing data.

A failure becomes red at its finish; a successful run of the same rule on the same head closes it at its finish. Repeated failures do not reset the clock. Simultaneous red rules contribute once to overlap, never to a rule's sole time. Ties in sole time resolve by rule ID. `blocked_hours` is the union per PR head; codified shares and customer delay by rule cover sole time only, while `unlinked_share` covers all blocked time including overlap. No delay is attributed to a customer unless `changelog_linked` is true. Overlap and separate PR heads are summed as PR-hours, not elapsed calendar hours.

The buffer is the sum across red rule intervals of hours exceeding the median duration of observed successful reruns (the closing success run's start-to-finish duration). It is unavailable without such reruns, can include overlapping rule intervals, and is a diagnostic rather than a configured service-level budget. The gauge displays this value divided by total blocked PR-hours, capped at 100%. The inputs explicitly omit authorship, so the agent-authored start rate cannot be derived: rope is null until an aggregate, privacy-preserving agent-start signal is available. No capacity claim is inferred from missing data.
