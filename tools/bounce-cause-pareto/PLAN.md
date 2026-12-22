# PLAN: bounce-cause-pareto

Source: GitHub issue [#8](https://github.com/kesor/islo-hackathon/issues/8)

## CRT Bottleneck

Change-requested review rounds are failure demand at the review constraint (U13,
E7, E8): missing full-kit elements bounce PRs back, multiplying starts per landing
and delaying customer-value items (C19, U15). This tool applies Seddon
failure-demand analysis backward: infer which full-kit elements were missing from
the diff evidence of what changed later, rank causes by count and customer waiting
time, recommend the first checklist items (E15), and track the gate's effect on
starts/landing and first-round approval rate (rolled throughput yield) (U14).

## Mechanism

Classify each bounced round using diff evidence first, falling back to labeled
comment keywords only when ambiguous: missing-test-proof, missing-intent,
missing-verification-evidence, scope-blast-radius, genuine-design (value work,
excluded from avoidable share), unclassified. Pareto by count and customer-days
with cumulative percentages and evidence pointers. Customer links via closing
keywords, issue labels or changelog. Gate comparison: before/after starts per
landing, RTY, cause shares with sample sizes.

## Files to Build

- `tools/bounce-cause-pareto/cli.mjs` — zero-dep Node ≥20 CLI: input +
  `--tracker`, `--gate-date`, `--customer-label`, `--format json|md|csv`,
  `--template`, `--out`, `--fail-if-avoidable-share-above`. Exit 0 success,
  2 invalid input, 3 threshold exceeded. Deterministic, no network.
- `tools/bounce-cause-pareto/index.html` — self-contained offline UI (file://):
  KPI row, SVG Pareto with count/customer-days toggle + cumulative line,
  proportional value→constraint→rework flow, paired before/after cause bars,
  evidence table with PR links, copyable checklist. Keyboard accessible,
  light/dark, colorblind safe, tables alongside charts, no people.
- `tools/bounce-cause-pareto/tests/*.test.mjs` — `node --test` suite.
- `tools/bounce-cause-pareto/fixtures/` — `guide-s7-tracker.jsonl` (76 items,
  218 starts, 53 landings, 17 first-start, 55 multi-start/52 changes-requested),
  `github-prs-mixed.json` (30 PRs spanning all six classes),
  `gate-before-after.json`, `customer-linked.json`.
- `tools/bounce-cause-pareto/README.md` — usage, classification rules, privacy.

## Acceptance Criteria

- Tracker fixture reproduces 218/53 = 4.11 starts/landing (4.1 rounded), 17/53 RTY,
  52/55 changes-requested share.
- Mixed fixture classifies all six classes from diff alone with keywords disabled;
  comment signal used and labeled only when ambiguous; genuine design excluded from
  avoidable share.
- Pareto descending with cumulative percentage totalling 100%; `--template` covers
  ≥80% of cumulative share.
- Gate fixture shows lower post-gate missing-test-proof share; customer weighting
  changes order on customer-linked fixture.
- Threshold 0.5 exits 3 on mixed fixture; invalid JSON exits 2 clearly.
- No logins in JSON/MD/CSV/HTML; byte-identical repeat output.
- Offline index renders fixture report; inline script parsed and syntax-checked.
