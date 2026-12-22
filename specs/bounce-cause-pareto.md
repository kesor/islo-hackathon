# Review Bounce-Cause Pareto: Evidence-Derived Full-Kit Checklist and Gate Effect Tracker

CRT: E15, U13, E7, E8, U15, C19, U14.

## Mechanism and value

Apply Seddon failure-demand analysis to change-requested review rounds: infer missing full-kit elements from later changes, rank causes by count and customer waiting time, and recommend the first checklist items to add. Track starts per landing and first-round approval rate (rolled throughput yield) before and after the gate date, with sample sizes, to measure impact at the constraint. This works backward to design and evaluate a checklist; #5 full-kit-gate is the per-PR forward gate. Customer links come from closing keywords, issue labels or changelog entries. Sum extra days customer-linked items waited due to avoidable bounces and show delayed value-demand items by cause.

## Inputs and classification

Ingest GitHub PR timeline JSON with reviews, comments, commits and per-file stats, checks and body edit history; optional tracker JSONL start/verdict events, --gate-date and customer label/patterns. Remove logins on read, replace with author/reviewer role tokens; aggregate only at team/repo level.

Classify each bounced round using diff evidence first, falling back to labeled comment keywords when ambiguous:

- missing-test-proof: test files added/changed after the round, or test keyword.
- missing-intent: body gains Why/Intent/Context/Problem or grows >40%, or comment asks why/what for.
- missing-verification-evidence: new or rerun CI, screenshot/log link added, or comment asks for proof/repro/verification.
- scope-blast-radius: files removed, split/follow-up referenced, or comment mentions scope/split/too big/unrelated.
- genuine-design: only non-test source edits answering a design comment; value work, not avoidable failure demand.
- unclassified: no signal; show its share.

## Contract and UI

`node tools/bounce-cause-pareto/cli.mjs <input> [--tracker items.jsonl] [--gate-date YYYY-MM-DD] [--customer-label LABEL] [--format json|md|csv] [--template] [--out file] [--fail-if-avoidable-share-above threshold]`

Zero dependencies, deterministic, no network. Metrics: starts_per_landing, first_round_approval_rate, bounce_rounds_total, avoidable_bounce_share, constraint_hours_on_avoidable_rounds (median review span per round), customer_value_days_delayed. Pareto sorted by count and customer-days with cumulative percentages and evidence pointers (PR, round, signal type); ties by cause. Map top causes to full-kit checklist items and --template-generated PULL_REQUEST_TEMPLATE.md section. Gate comparison gives before/after deltas for starts/landing, RTY and cause shares and sample sizes. Exit 0 success, 2 invalid input, 3 threshold exceeded.

Self-contained tools/bounce-cause-pareto/index.html accepts raw export or JSON report locally over file://. Include KPI row, SVG Pareto bars and cumulative line with count/customer-days toggle, proportional value demand → constraint → rework flow, paired before/after cause bars, evidence table with PR links, and copyable checklist. Keyboard accessible, light/dark, colorblind safe, tables alongside charts, no people.

## Fixtures and acceptance

- guide-s7-tracker.jsonl: 76 items, 218 starts, 53 landings, 17 first-start landings, 55 multi-start of which 52 requested changes. Reproduce 218/53 = 4.11 (4.1 rounded), 17/53 RTY and 52/55.
- github-prs-mixed.json: 30 PRs spanning all six classes; classify from diff alone with keywords disabled; use and label comment signal only when ambiguous; exclude genuine design from avoidable share.
- gate-before-after.json has lower post-gate missing-test-proof share. customer-linked.json uses Fixes #N and customer-request issue labels; weighting changes order.
- Count and customer-days Pareto descending and cumulative percentage totals 100%; --template covers at least 80% of cumulative share. Threshold 0.5 exits 3 on mixed fixture.
- No logins in JSON, MD, CSV or HTML; byte-identical repeat output; invalid JSON exits 2 clearly. Offline index renders fixture report; parse and syntax-check inline script.
