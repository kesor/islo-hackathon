# Implementation Claim & Plan: `kit-claim-resolver`

- **Issue:** #101 (https://github.com/kesor/islo-hackathon/issues/101)
- **Title:** [micro-tool] kit-claim-resolver: Kit Claim Resolver: Do the PR's Own Verification Claims Survive Contact With the Diff, CI Record, and Tracker?
- **Branch Mutex:** `tool/kit-claim-resolver`
- **Claimed At:** 2026-12-31T13:08:36Z
- **Claimed By Run:** `01a2cc37-36c6-7058-b3d2-a0e21facd3ab`

## Specification

# Kit Claim Resolver: Do the PR's Own Verification Claims Survive Contact With the Diff, CI Record, and Tracker?

**Slug:** `kit-claim-resolver`  
**CRT nodes:** E15, U13, E7, E8

## TOC mechanism and customer value
Pre-review kit assertions are cheap to write and expensive to disprove. Claims about tests, issues, or verified SHAs make reviewers re-derive proof. Resolve machine-checkable claims before the human queue; report Round-0 kit yield and dangling assertion classes. Fix the template or generating check, not reviewer vigilance. Runs author-side and spends no reviewer time. Tracker claims identify customer requests; split clean PRs closing customer-labelled items from those that do not.

## Inputs and claim rules
PR packet JSON array: `id`, `head_sha`, `base_sha`, `title`, `body`, `changed_files`, `ci_runs` with test records, `opened_at`, `review_rounds`, `labels`; tracker JSON array `{number,state,labels,title}`. Fixtures `tools/kit-claim-resolver/fixtures/packets.json` and `fixtures/tracker.json`. Fixed versioned regex grammar: `ADDS_TESTS`, `CLOSES`, `VERIFIED_ON`, `FILE_REF`, `COUNT_CLAIM`. Ignore unmatched prose; never penalize it. Author login is only used to build packets and never output.

## CLI and output
`node tools/kit-claim-resolver/bin/kit-claim-resolver.mjs --packets <file> [--tracker <file>] [--window-days N] [--format json|md] [--ceiling <0..1>]`

Exit 0 when run/receipts written; 1 for usage/input error; 2 when `--ceiling` is breached. Pure function of inputs; cutoff from `opened_at`; no network. JSON: `round0_kit_yield` (zero dangling / PRs in window), per-class checked/resolved/dangling, ranked `dangling_by_cause` with first three example PR ids, customer-linked yield (round-0 yield among PRs closing customer-labelled items), dangling as percent of machine-checkable claims, and trust flags. No-checkable-claim PRs are unverifiable, not clean.

## UI
`tools/kit-claim-resolver/ui/index.html`, self-contained HTML/CSS/JS, no build or external scripts; load exported JSON through file picker. Views: Round-0 yield tile and ceiling reference, dangling-cause bars with PR id links, sortable PR table (id, claims checked, dangling, round-0 clean, customer-linked), per-PR claim drawer. No author column, leaderboard, or per-person chart; color never sole signal.

## Acceptance and boundaries
- `node --test tools/kit-claim-resolver/test/*.test.mjs` passes with zero external dependencies.
- All-resolving fixture yields 1.0 and empty causes. Test-count mismatch is dangling without invalidating other claims.
- No regex matches means unverifiable and does not alter yield. `closes #N` to closed issue dangles; open customer-request issue sets `customer_linked`.
- Output contains no author login/name; repeated runs are byte-identical.
- `--ceiling 0.8` on 0.5 exits 2; without ceiling exits 0. UI works over file:// without console errors.
- No files outside `tools/kit-claim-resolver/` are modified by implementation.

**Novelty:** Distinct from #19 evidence freshness/test-delta coupling, #55 declared scope vs diff, #8 bounce-cause Pareto, #84 tree binding, and #93 in-window self-rework. This checks written assertions at round zero; #19 owns freshness rules and this tool consumes its verdicts.

