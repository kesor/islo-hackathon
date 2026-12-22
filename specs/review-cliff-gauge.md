# Review Cliff Gauge: Kingman Utilization-Cliff Locator & Sustainable Arrival-Rate (Rope) Calculator for the Review Queue

CRT: U1a, U1b, E2, E3, R2, U14, U2, U5, E40, C19, C26.

## Mechanism and customer value

Identify the review constraint with rho = lambda * E[S] / c. Lambda is review-request arrivals per working hour; E[S] is mean reviewer service time per review round; c is effective concurrent reviewers, derived from distinct active pool members scaled by observed active time. Calculate Ca² from inter-arrivals and Cs² from service durations, grouping each reviewer's PR review/comment events into sessions split at gaps over 30 minutes, minimum 10 minutes per session. Predict Wq with Allen-Cunneen: ErlangC(c, rho) / (c * mu * (1-rho)) * (Ca²+Cs²)/2.

Compare predicted wait with median observed T1 (request to first non-author human action). Within ±35%, classify below-knee, at-knee or on-cliff (knee: dWq/drho > 3 times service time); explain utilization and policy rather than people. If observed wait is much larger, return model-misfit and suggest hidden queue/routing visibility. Solve for the largest lambda keeping Wq under --slo-hours, report sustainable and actual arrivals and excess starts per week as overproduction. Compare levers: split PRs over 240 changed lines by default and recompute Cs² using a bimodal mixture; reduce re-review rounds by a percentage to lower effective lambda; add one unit of capacity. Show each new rho, Wq and sensitivity derivative. Cross-check Little's Law L=lambda*W against observed time-averaged open-review WIP. GUIDE section 6 describes Kingman and Little; Sadowski 2018 suggests under four hours.

Automatically identify customer-linked PRs through closing keywords to issues labeled customer, support or feature-request, CHANGELOG PR numbers, or --customer-ref-regex. Sum observed T1 as customer-days in queue and predict the reduction for each lever. Separately report failure-demand queue hours for revert, hotfix, bug or regression PRs; detailed classification belongs to value-vs-failure-ledger.

## Inputs, interface and privacy

Node 20+, zero dependencies, node --test. Input is a PR timeline JSON array of {number, created_at, merged_at, closed_at, labels[], additions, deletions, body, author_hash, events[{type, actor_hash, at}]} with events review_requested, ready_for_review, commented, reviewed, approved, changes_requested, merged or closed. Supply scripts/export-timelines.sh for gh/glab pagination; optional CHANGELOG and git log merge-time fallback. Working hours default Mon–Fri 09–18 UTC.

`node tools/review-cliff-gauge/cli.mjs <timelines.json> [--changelog CHANGELOG.md] [--window 2026-10-01..2026-12-22] [--slo-hours 4] [--working-hours ...] [--large-pr-lines 240] [--customer-ref-regex REGEX] [--format json|md|csv] [--html out.html] [--fail-on on-cliff|at-knee]`

Export pure functions loadTimelines, estimateQueueParams, allenCunneenWq, erlangC, solveLambdaMax, applyLevers, customerQueueLedger and verdict from lib.mjs. JSON contains window; pool {c_effective, lambda_per_hour, mean_service_hours, ca2, cs2, rho}; wait {predicted_wq_hours, observed_t1_median_hours, observed_t1_p85_hours, fit_ratio, littles_law_wip_check:{predicted_L, observed_open_review_wip}}; verdict; rope {slo_hours, lambda_max_per_week, actual_per_week, excess_starts_per_week}; levers [{name,rho,predicted_wq_hours,delta_hours}]; customer {customer_linked_prs, customer_days_in_queue, failure_demand_queue_hours, customer_days_saved_by_best_lever}; and curve [{rho,wq_hours}]. Exit 0 normally, 1 when --fail-on matches, 2 for bad input or per-person options. Hash actors on read with salted SHA-256; discard salt and retain no actor identity or per-actor output; reject --per-reviewer, --by-author and similar options.

## Offline UI

Self-contained tools/review-cliff-gauge/index.html: paste, drag/drop or load bundled fixtures. Inline SVG wait/service curve rho 0–0.99 with shaded knee, current and observed markers and SLO; verdict explanation; rope and excess starts; live threshold, re-review reduction and capacity sliders with recalculated customer-days saved; Ca²/Cs² variability bars; customer ledger and weekly sparkline. Provide keyboard-operable controls, text equivalents, colorblind-safe light/dark themes. No names, avatars or per-reviewer views.

## Fixtures and acceptance

- below-knee.json: 60 PRs, rho ~0.5 and T1 near prediction; verdict below-knee, fit ratio 0.65–1.35, Little's Law WIP within 25%.
- on-cliff.json: 120 PRs, rho ~0.93, heavy 240-line tail and T1 ~20 service times; on-cliff, rho >=0.9, excess starts >0.
- dm-routing-misfit.json: rho ~0.45, observed T1 ~6 times predicted; model-misfit, ratio >=3.
- bimodal-batch.json: 85% ~10-line, 15% ~240-line PRs; splitting strictly reduces Cs² and Wq.
- customer-linked.json: customer, bug, revert labels and CHANGELOG; hand-computed customer-days match and failure cases count only toward failure hours. sentinel-names.json contains realistic names/emails; none or actor hashes appear in any format.
- Erlang C and Allen-Cunneen match textbook values within 1e-6: c=1 reduces to Kingman; M/M/1 rho .8 yields 4 service times and .95 yields 19; at .5, .8, .95 yields approximately 1, 4, 20. Lambda solver is monotone in SLO and largest feasible rate to tolerance 1e-3. Added capacity never increases wait; rho >=1 yields infinite Wq without crashing.
- --fail-on on-cliff exits 1 for cliff and 0 below knee; forbidden individual flags exit 2. Identical input gives byte-identical JSON. HTML has no external URLs and its extracted inline module matches CLI verdict for each fixture.
