# Feature Sunset Clock: Hypothesis Deadlines, Customer Adoption and Carrying Cost per Shipped Feature

CRT: C19, E40, E51, E52, U15, E50, R13, C46.

## Mechanism and value

This tool acts after release on a feature/flag, unlike #4 value-vs-failure-ledger's merge-time change classification and the pre-merge flow tools. Implement the research/frt-candidates.md hypothesis + success metric + deadline injection: derive the metric from usage, alert on expiry, and rank unadopted features for sunset by carrying cost. Shipped unadopted features are inventory; subsequent fixes, CI and AI review are operating expense without throughput. Report features shipped versus reaching adoption before deadline per quarter as the team throughput proxy. Link usage to distinct exposed/adopted accounts, requesting accounts from introducing PR issue/support links, and optional CRM ARR; report requesters who used and ARR touched. Drop author data at ingest.

## Inputs, policy and contract

Node >=20, zero dependencies; tools/feature-sunset-clock/sunset-clock.mjs and lib/*.mjs. Auto-discover registry from configurable feature-flag declaration regexes and git log --numstat; first-seen commit is launch. Optional PR JSON honors Hypothesis:, Metric:, Deadline: lines without requiring them and supplies linked issues. Usage CSV/NDJSON supplies account_id, event or flag key, timestamp. Optional accounts CSV gives account_id, arr, segment; spend CSV gives date, ci_minutes, ai_review_cost. sunset-policy.json contains default_deadline_days (90), adoption_threshold (0.10), min_exposed_accounts (20), flag_patterns, fix_subject_pattern and grace_days.

```
node sunset-clock.mjs scan --repo <path> [--since DATE] --policy sunset-policy.json --out features.json
node sunset-clock.mjs judge --features features.json --usage usage.ndjson [--accounts accounts.csv] [--spend spend.csv] [--prs prs.json] --as-of 2026-12-22 --out report.json
node sunset-clock.mjs report --in report.json --format md|json|csv
node sunset-clock.mjs check --in report.json --max-expired-unadopted 3
```

Report {as_of, policy, team_summary:{features_live,clocks_running,adopted_before_deadline,expired_unadopted,extended,adoption_throughput_per_quarter[],carrying_cost_total}, features:[{key,launch_commit,launch_date,deadline,deadline_source,hypothesis,exposed_accounts,adopted_accounts,adoption_rate,arr_touched,requesting_accounts,requesters_who_used,failure_demand_commits,failure_demand_lines,spend_share,days_overdue,verdict,reasons[]}]}. Verdicts keep, clock-running, extend, sunset-candidate, insufficient-exposure. Exit 0 OK, 1 parse/input error, 2 check threshold exceeded. Strip authors, committers, reviewers, names and emails.

## Offline UI

Self-contained index.html accepts report.json by file/drop, includes demo. Feature timelines launch→deadline with adoption sparkline/today and text verdicts; carrying-cost vs adoption scatter with sunset-first quadrant; headline shipped vs adopted this quarter, expired unadopted and ARR touched; ranked sunset list with reasons and copy markdown. Keyboard j/k, Enter, /, s; light/dark. No PR-count success metric.

## Fixtures and acceptance

sample-repo-log.txt has 140 commits, 9 flags and fixes/reverts; sample-prs.json has 30 PRs, 3 hypotheses/deadlines and 12 linked issues; sample-usage.ndjson covers six months and 400 accounts; sample accounts/spend, policy and expected-report.json golden. Scan discovers exactly 9 flags and first-commit launch dates. Deadline is launch+default unless PR Deadline override. Adoption >= threshold before deadline is keep and contributes in the quarter; expired below threshold with enough exposure is sunset-candidate, otherwise insufficient-exposure. Only post-launch fix-pattern commits touching flag files count. Rank sunset candidates by carrying cost descending, ties lower ARR. Requesters who used must both be linked to issue and emit usage. JSON/MD/CSV contain no people. Git log + usage alone produce valid report. Check threshold yields 2 only when exceeded. Judge fixtures as of 2026-12-22 deep-equals golden. Offline UI renders embedded demo with no external scripts/styles. node --test tools/feature-sunset-clock/tests/*.test.mjs; protected root/editor files unchanged.
