# Implementation Claim & Plan: `approval-tier-witness`

- **Issue:** #260 (https://github.com/kesor/islo-hackathon/issues/260)
- **Title:** [micro-tool] approval-tier-witness: Approval Tier Witness
- **Branch Mutex:** `tool/approval-tier-witness`
- **Claimed At:** 2026-12-31T22:45:38Z
- **Claimed By Run:** `01a2ce47-352d-70c0-90fc-ab1442e99dcb`

## Specification

# Approval Tier Witness

Slug: `approval-tier-witness`  
CRT: R1, R3, R7, U6, E14, E11

## Purpose and mechanism

The approval gate is the constraint and the risk-tier label routes its work. Recompute tier from the approved head SHA under versioned path policy and compare with label visible at approval and merge. Trustworthy labels route fast-lane review only to attested low-risk changes. Report customer-linked merged value's attested-tier share and share of unattested high-tier merges shipped; these are release-boundary ratios, never individual metrics.

## Inputs and report

MR event JSON: `mr_id`, timestamps, events (`label_set`, `label_removed`, `commit_pushed`, `approved`, `merged`, with label/SHA/`actor_role`), `merged_sha`. Diffs map SHA to `{path, added, removed}` from numstat. Policy `{version, default_tier, rules:[{glob,tier,reason}], escalate_if:{lines_over,paths_count_over}}`. Fixtures include ~12 cases, diffs, policy, and expected report. Actor role is team role only; no person name.

`node tools/approval-tier-witness/src/cli.mjs --events <file> --diffs <file> --policy <file> [--json | --html <out>] [--since YYYY-MM-DD] [--exit-on-gap]`

Node stdlib; pure logic in policy/replay/aggregate modules, I/O in CLI. JSON: policy_version, mr_count, attested_count, gaps (`mr_id`, kind, approved/recomputed tier, approved/merged SHA, detail), by_tier merged/attested/gap_rate, customer_linked merged/attested_share. Gap kinds: label mutated after approval, approved tier below recomputed, merged SHA differs with tier change, unlabeled at approval. Exit 0 report, 1 gaps with `--exit-on-gap`, 2 invalid inputs/policy.

## UI and acceptance

Inline standalone HTML accepts pasted/dropped report; tier attestation bar, gaps sorted by recomputed tier then age, expand rows for policy rule and paths at both SHAs. Keyboard j/k, Enter; file:// works. Tests: golden report, low label/high glob gap, mutated label gap and excluded from attested, different SHA but same tier is not gap, deterministic output, invalid glob/missing default tier exit 2, no author key (actor_role allowed), README CRT/non-goals, no unrelated file changes. Distinct from #245, #179, #166, #190, #233: compares approval-time label against approved head.

