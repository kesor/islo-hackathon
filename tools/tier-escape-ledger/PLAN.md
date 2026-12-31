# Implementation Claim & Plan: `tier-escape-ledger`

- **Issue:** #58 (https://github.com/kesor/islo-hackathon/issues/58)
- **Title:** [micro-tool] tier-escape-ledger: Tier Escape Ledger: per-risk-tier escape rate from merged history, with a pre-committed ceiling verdict for automated low-tier gates (SOC 2 CC8.1 / PCI DSS 6.2.3 evidence)
- **Branch Mutex:** `tool/tier-escape-ledger`
- **Claimed At:** 2026-12-31T12:27:52Z
- **Claimed By Run:** `01a2cc10-5dd0-7089-afde-785e07f6c3a1`

## Specification

# Tier Escape Ledger: per-risk-tier escape rate from merged history, with a pre-committed ceiling verdict for automated low-tier gates (SOC 2 CC8.1 / PCI DSS 6.2.3 evidence)

- **Slug:** `tier-escape-ledger`
- **CRT nodes:** R1, R3, R7, U6, E14, E11, U15, C19

## TOC mechanism

Reviewer capacity is the constraint. Uniform gating (R1/R3/R7) wastes it on low-blast-radius changes, but relaxing the gate without evidence raises escapes (E11). The tool measures per-tier escape rate from git history and checks it against a ceiling fixed in a versioned policy before any tier may skip human review.

## Customer-value link

Each reverted or hot-fixed escape is failure demand. The ledger reports rework as a share of merged throughput per tier.

## Inputs and fixtures

- Primary input: git log of default branch or JSON fixture array `[{sha,date,subject,body,files:[]}]` via `--commits`.
- Policy `tiers.json`: `{version,tiers:[{name,rank,path_globs:[]}],escape_window_days:14,escape_ceiling_upper_bound:0.02,min_sample_for_verdict:30,fallback_tier:"high"}`; first-match-wins by rank.
- Fixtures in `tools/tier-escape-ledger/fixtures/`: `commits-basic.json`, `policy.json`, `expected-report.json`.
- Derived signals without manual filing: tier from diff paths; reverts from body sha reference; fixes from subject pattern plus file overlap. No hand-entered fields.

## CLI contract

`node tools/tier-escape-ledger/src/cli.mjs (--repo <path> --since <date> --until <date> | --commits <file.json>) --policy <tiers.json> [--out report.json] [--html report.html]`

Exit codes: 0 report written; 1 usage or policy error; 2 input unreadable or git failed.

Report JSON: `{policy_version,window:{since,until,escape_window_days},tiers:[{name,merged,escapes,escape_rate,wilson_upper_95,rework_share,verdict:"EVIDENCED_SAFE|NOT_YET_EVIDENCED|INSUFFICIENT_SAMPLE|GATE_REQUIRED"}],escapes:[{reverted_sha_or_fixed_sha,tier,escape_sha,days_after,mechanism:"revert|fix_overlap"}],constraint_diversion:{low_tier_merges_without_human_review}}`.

Determinism: sorted keys; dates from input only; byte-identical output for same input and policy. Privacy: authors, emails, committers and reviewers are never emitted.

## HTML UI

`tools/tier-escape-ledger/ui/index.html`: single self-contained HTML/CSS/JS, no CDN, no build step. File input, drag-and-drop, or paste of report.json. Layout: header with policy_version and window; verdict strip (one card per tier with ceiling line); SVG bar chart of escape_rate with Wilson whisker and ceiling marker; escape timeline by days_after, window edge marked; sortable escapes table showing short shas only. Text labels and icons alongside color; keyboard-navigable table; respects prefers-color-scheme. No policy editing in UI.

## Acceptance tests

1. Golden report reproduces expected-report.json byte for byte.
2. “This reverts commit <sha>” marks sha escaped, mechanism=revert, days_after=date difference.
3. Fix at exactly 14 days counts; at 15 days it does not.
4. Fix commit needs at least one shared file to escape.
5. 0 escapes in n=100 gives wilson_upper_95 = 0.0370 (+/-0.0005); INSUFFICIENT_SAMPLE when merged < min_sample_for_verdict.
6. Unmatched path assigned fallback_tier.
7. Duplicate rank, missing fallback_tier, or ceiling outside (0,1) exits 1.
8. Report contains no author/email/committer/reviewer keys or values.
9. Same input gives identical bytes; shuffled commit order gives identical output.
10. No dependencies in package.json; HTML has no http(s) string outside comments.
11. Low-tier merges with no human review event counted as integer only.
12. `node --check` passes on every .mjs; `node --test tools/tier-escape-ledger/tests/` passes.

## Risks and limits

Undercounts defects never reverted or fixed; report header states this. Fix-pattern detection is heuristic; each matched escape is listed for audit. Small samples give wide bounds, hence INSUFFICIENT_SAMPLE rather than a false pass.

