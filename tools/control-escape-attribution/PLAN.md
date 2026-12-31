# Implementation Claim & Plan: `control-escape-attribution`

- **Issue:** #220 (https://github.com/kesor/islo-hackathon/issues/220)
- **Title:** [micro-tool] control-escape-attribution: Control Escape Attribution: which change-control stage let each shipped defect through
- **Branch Mutex:** `tool/control-escape-attribution`
- **Claimed At:** 2026-12-31T22:13:59Z
- **Claimed By Run:** `01a2ce2a-3f7a-70e8-a99f-3d61621f8d65`

## Specification

# Control Escape Attribution: which change-control stage let each shipped defect through

- **CRT:** R1, R3, R6, R7, U6, E14, E11
- **Constraint:** Ordered controls: tier assignment, approval count by tier, retrospective sampling, post-approval drift, conflict resolution. Attribute each shipped defect to first failed control. Escape rate = attributed escapes / merges reaching that control. Rubber stamps surface as approval-gate escapes; drift and conflict escapes reflect E14→E11.
- **Customer value:** Join escapes to release and show beside customer-linked merges in that release.
- **Inputs:** Git first-parent log; revert matching `This reverts commit <sha>`, fixes via `Fixes-PR: <n>`, changed paths via `git diff --name-only`. Forge control export array `{pr,merge_sha,merged_at,release,assigned_tier,approvals:[{sha,at}],sampled,conflict_resolved_files:[],customer_linked}`. Tier policy `{tier,path_globs}`; first match wins, highest tier on multi-match. Fixtures: small-clean, tier-miss, rebase-drift, conflict-hand-resolved, unsampled-low, passed-all. Fail closed on missing fields/unknown rules.
- **CLI:** `node tools/control-escape-attribution/cli.mjs --repo PATH --branch REF --controls FILE --policy FILE [--window-days N] [--format json|text]`; Node >=20 standard library. Order: `tier_rule, approval_gate, drift_unreviewed, conflict_unreviewed, sampling_gap, rule_gap`. Output per-control `{control,exposures,escapes,escape_rate}`, per-release `{release,escapes,customer_linked_merges}`. Strip and list author/login/email fields; never emit them. Sorted, timestamp-free deterministic output. Exit 0 success, 2 invalid, 3 git error.
- **UI:** `index.html`, offline JSON input; bar per control escape rate, release table and stacked attribution bar; keyboard accessible; highest escape-rate control marked as leak, ties together; no external assets.
- **Acceptance:** each fixture first-failure expected; deterministic; no identity keys; low-tier matching high-tier glob => tier_rule; revert/fix map to origin PR; missing field exit 2 with path; no package deps; no external URLs in UI; sampling-gap low-tier exposures include non-escapes; approval-gate exposures equal window merges.

