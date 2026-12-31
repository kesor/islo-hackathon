# Implementation Claim & Plan: `tested-tree-binding`

- **Issue:** #84 (https://github.com/kesor/islo-hackathon/issues/84)
- **Title:** [micro-tool] tested-tree-binding: Tested-Tree Binding Receipt: does the tree that passed the gate and the tree that merged the same bytes?
- **Branch Mutex:** `tool/tested-tree-binding`
- **Claimed At:** 2026-12-31T12:52:41Z
- **Claimed By Run:** `01a2cc28-64fa-74db-a6f8-0d7c4d9544b5`

## Specification

# Tested-Tree Binding Receipt: does the tree that passed the gate and the tree that merged the same bytes?

- **Slug:** `tested-tree-binding`
- **CRT nodes:** R1, R3, R7, U6, E14, E11
- **ToC mechanism:** Senior review capacity is constrained. Low-tier changes may skip human review on automated evidence only if the evidence describes the code reaching trunk. Post-approval rebases and hand-resolved conflicts can change bytes (E14), so tier policy otherwise covers uninspected code (E11). Bind each merge to approved head, tested head, pre-merge base, merged commit; clean bindings extend trust to low tier, broken bindings route failure demand to the constraint. Unit is merge/tier, never a person.
- **Customer value:** Only intact bindings count as cleared, verified customer value. Broken merges are unverified shipped change, inventory at risk of customer-visible defect, not Throughput. Receipt reports cleared-verified merges per tier per release window.
- **Inputs:** Read-only git repo plus optional JSON export of CI runs and approvals; precomputed merge-log JSON runs offline. Schema `merges:[{merge_sha,base_sha,parents:[...],approved_sha,tested_sha,tier,changed_paths,ci_passed,post_approval_commits}]`; tier low|standard|high recomputed from paths. Fixtures: `clean-ff.json` (100% bound), `rebased-after-approval.json` (TESTED_NOT_MERGED), `conflict-resolved-by-hand.json` (POST_APPROVAL_DELTA with paths), `ci-missing.json` (UNTESTED), `tier-mismatch.json` (TIER_RECOMPUTED_HIGHER). Output only SHAs, paths, tiers, counts; no identities/rankings.
- **CLI:** `node tools/tested-tree-binding/bin/tested-tree-binding.mjs`; `from-log <merge-log.json> [--window 30d] [--out report.json] [--html report.html]`; `from-git <repo> --ci <ci.json> --approvals <approvals.json> [--range base..head] [--out report.json]`; `check <report.json> --max-broken-share 0.05 --max-high-tier-broken 0`. Exit 0 within thresholds; 1 threshold breached; 2 usage/input error.
- **Binding rules:** BOUND requires approved_sha==tested_sha, CI passed, and merge_sha equals tested_sha (fast-forward) or merge whose second-parent tree is covered by tested_sha. Types: `TESTED_NOT_MERGED` (merge tree differs outside reviewed set); `POST_APPROVAL_DELTA` (post-approval commits or hand resolution change uncovered files); `UNTESTED` (no CI for merge_sha/tested_sha); `TIER_RECOMPUTED_HIGHER` (path-recomputed tier exceeds recorded); `APPROVED_NOT_ANCESTOR` (approved_sha unreachable from merge).
- **Report:** `{window,per_tier:{low:{merges,bound,broken}},broken_by_type,cleared_verified,unverified_shipped,items:[{merge_sha,binding,types,delta_paths}]}`. Deterministic byte-identical report, items sorted by merge SHA, timestamps only user-supplied bounds. Node standard library only.
- **UI:** `tools/tested-tree-binding/index.html`, single self-contained HTML, no external assets, file input/drop report. Binding share by tier (low first, 5% threshold line); broken-type table with rule; cleared-verified vs unverified-shipped bar; filterable merge list and row detail with SHAs/delta_paths. No author/reviewer columns, leaderboard, or person sorting.

## Acceptance tests

1. clean-ff => 100% BOUND and cleared_verified equals merge count.
2. rebased-after-approval => BROKEN / TESTED_NOT_MERGED and increment unverified_shipped.
3. hand conflict fixture lists changed paths with POST_APPROVAL_DELTA.
4. Missing CI => UNTESTED and BROKEN.
5. Tier mismatch => TIER_RECOMPUTED_HIGHER with recomputed tier in report.
6. Repeated from-log runs yield byte-identical report.
7. check exits 1 if low-tier broken share exceeds max, else 0.
8. No author/reviewer/login report key.
9. `node --test tools/tested-tree-binding/test` passes with zero npm dependencies.
10. from-git temp repo reproduces rebased-after-approval offline.

