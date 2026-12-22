# Approval Drift Audit: Re-review Only the Unreviewed Delta Between Approved and Merged Trees (SOC 2 CC8.1 / PCI DSS 6.2.3 Evidence)

CRT: E14, E11, U6, R3, R6, R7, E12, E2, U1, C19.

## Mechanism and customer value

Resolve the tension between dismissing all stale approvals and landing unread conflict resolutions: deterministically compute expected_tree = `git merge-tree --write-tree <landed_first_parent> <approved_sha>` and unreviewed_delta = `git diff expected_tree landed_tree`. Empty means clean rebase, carry approval forward; otherwise send only unreviewed hunks back to review. Support low-tier deterministic retrospective samples for CC8.1 and PCI 6.2.3 evidence. Measure at PR/queue/release level only.

Join DRIFT PRs to subsequent fix/revert PRs touching the same paths within 21 days. Report failure-demand hours attributable to unreviewed drift, clean-rebase re-reviews avoided, customer-visible regression proxy and per-release share with complete change-control evidence. This links escaped defects to review capacity available for customer-value changes.

## Inputs and contract

Node >=20, zero dependencies, git >=2.38. Read-only --repo clone and --prs normalized GitHub/GitLab JSON: [{number,base_ref,merged_at,merge_method:merge|squash|rebase,merge_commit_sha,head_sha_at_merge,labels[],events:[{type:review|commit|check_run,state,commit_id,at}],title}]. Accept but discard identities. Optional --tier-label-map maps labels to low|standard|high; default risk:low|standard|high, missing unknown, never reclassify here. Optional --fix-pattern defaults to /^(fix|revert|hotfix)\b|label:bug/.

```
node tools/approval-drift-audit/cli.mjs audit --repo <path> --prs <prs.json> [--since YYYY-MM-DD] [--until YYYY-MM-DD] [--tier-label-map f.json] [--format json|csv|md] [--out file] [--fail-on CONFLICT_RESOLUTION,POST_APPROVAL_CONTENT]
node tools/approval-drift-audit/cli.mjs check --repo <path> --approved <sha> --candidate <sha> [--base <sha>] [--json]
node tools/approval-drift-audit/cli.mjs sample --ledger ledger.json --tier low --rate 0.1 [--min 5] --seed 2026Q4
node tools/approval-drift-audit/cli.mjs fixtures --out <dir>
```

Audit ledger rows: pr, tier, merge_method, approved_sha, landed_sha, verdict EXACT|CLEAN_REBASE|CONFLICT_RESOLUTION|POST_APPROVAL_CONTENT|UNAPPROVED, unreviewed_paths, unreviewed_lines_added/removed, conflicted_paths, base_drift_overlap_paths, landed_sha_check_passed (bool|null), followup_fix_prs, evidence_hash. Summary: merged, by_verdict, drift_share, reviews_avoided, failure_demand_followups, weekly series. Resolve LAST APPROVED review commit; later CHANGES_REQUESTED supersedes approval. Check returns 0 for exact/clean, 2 for drift with only unreviewed hunks, 1 usage/git error. Audit threshold returns 2 if matched. Sample ranks by sha256(seed+':'+pr+':'+landed_sha), takes max(min,ceil(rate*n)), emits seed, population_hash, selected and method; reproducible and requested tier only. No author/reviewer identifiers in output.

## UI and acceptance

Self-contained offline index.html loads ledger or embedded demo. Tiles: merged, drift share, clean-rebase reviews avoided, linked fixes, passing checks. Weekly stacked verdict bars with text labels; dismiss-all vs delta-only comparison; sortable/filterable ledger expanding paths, conflicts, base overlap, followups, evidence hash; sample tab using SubtleCrypto and CSV export. Keyboard j/k and /, no people column.

build-fixture-repo.mjs creates fixed-date/fixed-identity temp repo and matching prs.json: #101 EXACT merge, #102 CLEAN_REBASE squash after unrelated base move, #103 CONFLICT_RESOLUTION semantic extra change, #104 POST_APPROVAL_CONTENT, #105 UNAPPROVED, #106 CLEAN_REBASE with different-hunk base overlap and no green landed check, #107 fix touching #103 resolved lines four days later. expected-ledger.json holds golden verdicts; sample-ledger.json has 200 synthetic low-tier rows.

Tests verify each golden verdict, #103 conflicts and added lines, #106 overlap and false check, #107 linkage and one failure-demand followup; correctly reconstruct squash, merge and rebase trees; check exits 0 for #102, 2 for #103/#104 with only unreviewed hunks. Same sample seed identical, different seed different, correct size/tier, population hash changes for any row change. All formats redact fixture identities; stable MD/CSV snapshots and fixed dates. node --test tools/approval-drift-audit/tests/*.test.mjs; no changes outside tools/.
