# Implementation Claim & Plan: `tier-policy-shift-replay`

- **Issue:** #166 (https://github.com/kesor/islo-hackathon/issues/166)
- **Title:** [micro-tool] tier-policy-shift-replay: Tier Policy Shift Replay: which merged changes move tier under a proposed risk-policy edit, and does the edit grade its own PR?
- **Branch Mutex:** `tool/tier-policy-shift-replay`
- **Claimed At:** 2026-12-31T21:31:37Z
- **Claimed By Run:** `01a2ce03-7ade-774b-99a6-a78af1e3c666`

## Specification

# Tier Policy Shift Replay

**Title:** Tier Policy Shift Replay: which merged changes move tier under a proposed risk-policy edit, and does the edit grade its own PR?  
**CRT:** R1, R3, R6, R7, U6, E2, E14, E11

## TOC mechanism and customer value

The uniform human approval gate is the constraint. Replay a proposed tier policy against merged history; report changed lines requiring standard/high human review. Self-downgrade check classifies the policy edit under the policy it proposes, so it cannot silently lower its own gate. Changes carry demand kind value-demand (customer issue trailer/MR closing reference) or failure-demand (fix/revert linked to prior merge); report shifts separately for each.

## Inputs and fixtures

Changes JSONL: `id, merged_at, files[{path,added,deleted}], linked_issue_ids, demand_kind, approval_groups` (counts per group label), `policy_file_touched`. Old/new policy JSON ordered rules `{glob,tier}` where tier low/standard/high; `default_tier` (fail-safe standard), `policy_path_globs`, `low_tier_requires`. First matching glob wins. Fixtures: ~40 synthetic changes, old policy, auth-downgrade and clean policies, expected report. Node standard library only, no network.

## CLI and output

`node tools/tier-policy-shift-replay/src/cli.mjs --changes <changes.jsonl> --old <policy-old.json> --new <policy-new.json> [--out report.json] [--html report.html] [--since <iso>] [--until <iso>] [--fail-on self-downgrade|auth-downgrade|none]`. Exit 0 no triggered condition, 1 input error, 2 fail-on triggered. Deterministic merged_at/id sort, include input SHA-256. No author/approver/reviewer identifiers; aggregate approvals by group label only.

## HTML

`tools/tier-policy-shift-replay/ui/index.html`, self-contained, file:// compatible. Transition matrix heatmap, human-read lines old/new by tier, filterable shift table, self-grading banner. Keyboard-first with aria and text plus color tier labels.

## Acceptance criteria

- Clean policy golden report byte-matches; self-downgrade fixture exits 2 with verdict under matching fail-on.
- Unmatched paths use standard default; transition totals equal replayed changes; first-match overlap semantics verified.
- Recursive report scan has no person identifiers; repeated runs identical bytes.
- Value and failure demand shifts are separate; malformed JSONL/unknown tier/missing default exits 1 naming file and line.
- Offline `node --test tools/tier-policy-shift-replay/test/` passes; boxes/, index.html, GUIDE.html unchanged.

