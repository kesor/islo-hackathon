# Implementation Claim & Plan: `review-wait-survival`

- **Issue:** #216 (https://github.com/kesor/islo-hackathon/issues/216)
- **Title:** [micro-tool] review-wait-survival: Review Wait Survival: censored first-touch curves for the review constraint
- **Branch Mutex:** `tool/review-wait-survival`
- **Claimed At:** 2026-12-31T22:13:35Z
- **Claimed By Run:** `01a2ce2a-3f7a-70e8-a99f-3d61621f8d65`

## Specification

# Review Wait Survival: censored first-touch curves for the review constraint

- **CRT:** U1a, U1b, E2, E3, R2, U14
- **Constraint:** Review wait starts at `review_requested_at` and ends at first non-author human action. Each request is a survival observation: touched requests are events and untouched requests are right-censored at `--as-of`. Kaplan–Meier reports S(t), the share still untouched at age t, plus restricted mean survival time (RMST). Report requests aged past policy and stranded constraint hours by owner area or size band, never by person. Exclude bot and author touches.
- **Customer value:** Show released-value lead time implied by the survival curve beside customer-linked share where links exist. Count failure-demand PRs separately.
- **Input:** JSONL rows `{pr_id, owner_area, size_lines, opened_at, review_requested_at, first_human_touch_at|null, merged_at|null, is_bot, is_draft, failure_demand_flag|null, customer_link|null}`. Snapshot is required `--as-of`; drafts excluded until requested. GitLab MR exporter is out of scope; same JSONL contract applies.
- **Fixtures:** `fixtures/sample-events.jsonl` (60 synthetic PRs, 3 areas, 12 censored, bot-only touches, drafts), `expected-report.json`, `all-censored.jsonl` (RMST=horizon, median not reached). Tests make no GitHub API calls.
- **CLI:** `python3 tools/review-wait-survival/review_wait_survival.py --input PATH --as-of ISO [--horizon-hours 72] [--policy-hours 24] [--group-by owner_area|size_band] [--format text|json|html] [--out PATH]`. Exit 0 success, 2 invalid/missing as-of, 3 no eligible requests.
- **JSON:** `groups[] = {key,n,events,censored,km_points:[{t_hours,survival}],median_hours|null,rmst_hours,share_stranded_over_policy,constraint_hours_stranded,small_n}`; `dropped={bot_only,draft_excluded,no_request_time}`. Events precede censorings at tied times; n<5 means null median and `small_n:true`. No author/reviewer/login/assignee fields.
- **HTML:** `tools/review-wait-survival/index.html`, standalone file:// UI with file picker and as-of field; per-area KM step chart with censor ticks, policy line and horizon shading; group stats and table sorted by stranded hours. Arrow keys change group; Enter toggles size-band grouping. JS KM mirrors Python; shared golden fixture checks parity.
- **Acceptance:** hand-computed 5-PR KM; all-open group S=1/null median; no-event RMST=horizon; text/JSON/HTML agree; sorted golden JSON byte-identical; no identity fields; bot-only dropped count; n<5 suppression; exit 2/3 cases; offline `python3 -I -m unittest discover -s tools/review-wait-survival/tests`; `boxes/`, `index.html`, `GUIDE.html` unchanged.

