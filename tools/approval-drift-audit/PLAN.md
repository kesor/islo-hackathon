# PLAN: approval-drift-audit

Source: GitHub issue [#10](https://github.com/kesor/islo-hackathon/issues/10)

## CRT Bottleneck

Two bad policies collide at the review constraint (U1/E2): dismissing all stale
approvals wastes scarce review capacity on clean rebases (E14), while landing
unread conflict resolutions lets unreviewed content escape (E11/E12), creating
failure demand (U6, R3, R6, R7) and weakening change-control evidence (C19).
This tool re-reviews only the unreviewed delta between the approved tree and the
landed tree, and produces SOC 2 CC8.1 / PCI DSS 6.2.3 retrospective sampling
evidence.

## Mechanism

Deterministically compute `expected_tree = git merge-tree --write-tree
<landed_first_parent> <approved_sha>` and `unreviewed_delta = git diff expected_tree
landed_tree`. Empty → CLEAN_REBASE (carry approval forward); otherwise classify
CONFLICT_RESOLUTION or POST_APPROVAL_CONTENT and send only unreviewed hunks back to
review. Join drift PRs to subsequent fix/revert PRs touching the same paths within
21 days to quantify failure-demand hours; measure at PR/queue/release level only.

## Files to Build

- `tools/approval-drift-audit/cli.mjs` — zero-dep Node ≥20 CLI (git ≥2.38):
  `audit` (ledger + summary, json|csv|md, `--fail-on` → exit 2), `check`
  (exit 0 exact/clean, 2 drift, 1 usage/git error), `sample` (seeded deterministic
  tier sampling), `fixtures` (fixture repo generator).
- `tools/approval-drift-audit/lib/*.mjs` — pure logic (verdict resolution, tree
  reconstruction for merge/squash/rebase, evidence hashing).
- `tools/approval-drift-audit/index.html` — self-contained offline UI: KPI tiles,
  weekly stacked verdict bars, dismiss-all vs delta-only comparison, sortable
  ledger expanding paths/conflicts/followups/evidence hash, sampling tab with
  SubtleCrypto + CSV export. Keyboard j/k and /; no people column.
- `tools/approval-drift-audit/tests/*.test.mjs` — `node --test` suite.
- `tools/approval-drift-audit/fixtures/` — `build-fixture-repo.mjs` (fixed-date/
  fixed-identity temp repo), matching `prs.json` (#101 EXACT … #107 follow-up fix),
  `expected-ledger.json` golden, `sample-ledger.json` (200 synthetic low-tier rows).
- `tools/approval-drift-audit/README.md` — usage, verdict taxonomy, evidence model.

## Acceptance Criteria

- Golden verdicts: #101 EXACT, #102 CLEAN_REBASE (squash), #103 CONFLICT_RESOLUTION
  (conflicts + added lines verified), #104 POST_APPROVAL_CONTENT, #105 UNAPPROVED,
  #106 CLEAN_REBASE with base overlap and false landed check, #107 linked as one
  failure-demand follow-up to #103.
- Squash, merge and rebase trees reconstructed correctly.
- `check` exits 0 for #102, 2 for #103/#104 with only unreviewed hunks.
- Sampling: same seed → identical selection; different seed → different; correct
  size/tier; population hash changes for any row change.
- Last APPROVED review commit wins; later CHANGES_REQUESTED supersedes approval.
- All formats redact fixture identities; stable MD/CSV snapshots; fixed dates.
- `node --test tools/approval-drift-audit/tests/*.test.mjs` passes; no changes
  outside `tools/`.
