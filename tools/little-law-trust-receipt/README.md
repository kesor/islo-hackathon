# Little's Law Trust Receipt

A zero-dependency receipt for a PR lifecycle export. It checks whether a selected cohort's review-flow numbers are fit for downstream use. Run with Node.js or open `index.html` directly in a browser; the interface reads the CSV locally and makes no network requests.

```sh
node tools/little-law-trust-receipt/cli.mjs --demo
node tools/little-law-trust-receipt/src/cli.mjs --events export.csv --start 2026-01-01T00:00:00Z --end 2026-02-01T00:00:00Z --json
node --test tools/little-law-trust-receipt/test.mjs
```

`--help` lists options. Defaults: maximum censored share 0.20, minimum arrivals 20, residual tolerance 0.01, customer column `customer_link`. The exit code is 0 for TRUSTED, 2 for UNVERIFIED, and 1 for usage or read errors. The downstream gate releases T1, T2 and WIP only on TRUSTED. Diagnostic aggregates remain available on UNVERIFIED so failures can be investigated; do not use them for downstream decisions.

## Input and calculation

CSV headers are `pr_id,opened_at,first_human_action_at,approved_at,merged_at,closed_at,customer_link,changed_lines`. Timestamps must be parseable ISO timestamps with explicit timezone; blank lifecycle timestamps are allowed for incomplete work. A nonempty customer field marks a linked PR; `--customer-field` selects another existing column. Export only these fields, excluding names and logins. Existing git commit and merge timestamps, GitHub/GitLab timeline events, and a customer-link pattern extracted from branch or title can supply the data without extra filing. Git alone may not provide review events; absent events are not inferred. Links are evidence of association, not proof of a customer outcome.

The cohort consists of PRs opened in the half-open UTC window `[start, end)`. Terminal time is the earlier of merge or close. A PR not terminal by the window end is right-censored. Each cohort PR contributes its occupancy from opening to terminal or window end, whichever is earlier. `L_avg` is summed occupancy divided by window duration, `lambda_per_day` is cohort arrivals divided by window duration, and `W_days` is mean clipped occupancy per arrival. `W_closed_days` is the mean for terminal PRs alone (null if none). Customer-linked statistics repeat the same calculation on the linked subset; `linked_wip_share` is linked occupancy divided by total occupancy (null when total is zero). Daily bars show time-weighted occupancy for this cohort, not all PRs already open at window start. An event exactly at the window end is considered complete; an arrival there belongs to the next window.

The residual is the absolute difference `|L - lambda * W|` in average PRs. Because these quantities use the same clipped observations, this is an accounting identity, not an independent test of steady state or completeness. The receipt cannot detect missing PRs, missing customer links, omitted review actions, biased exports, or unobserved changes of state. Examine representativeness and the sample sizes before acting; a trusted receipt does not establish causation. T1 uses opening as the request proxy (this export has no review-request timestamp), to first human action; T2 is first action to approval. They are means over observed events by window end, with sample counts, and may still have selection bias. No observed events yields null, never zero.

Integrity checks count duplicate IDs, missing IDs, invalid/missing opening timestamps, opening after lifecycle events, and lifecycle order violations. Merge and close may coincide. Failures anywhere in the export close the gate, even outside the cohort. Censoring, sample size and residual are checked against the configured limits. The fixtures illustrate trusted, censored, inconsistent, small and fully linked cases.

## Constraint and customer value

U1a and U1b split initial review wait from iteration time; this receipt checks their source before they steer the review constraint (E2, E3). R2's unowned queue becomes visible as shared occupancy, while U14's attribution to individuals is avoided: there are no personal rankings. Customer-linked occupancy is calculated separately, and unlinked WIP is queue inventory, not value throughput. The link is a route to investigate customer outcomes, not a claim that more PRs produce more value.
