# Gate Lane Leakage

The uniform human approval gate (R1/R3/R7) can consume constrained review capacity, while bypasses or rubber-stamped controls (U6) can allow risk through. Post-approval changes (E14) and escaped defects (E11) are related risks. This tool compares fast-lane use with a deterministic blast-radius policy and estimates associated returning failure demand. It helps teams assess whether faster release of customer-linked changes is accompanied by later rework, rather than treating merge volume as customer throughput. It does not measure people or prove causation.

## Run

Requires Node.js; no packages or build. From the repository root:

```sh
node tools/gate-lane-leakage/cli.mjs --demo
node tools/gate-lane-leakage/cli.mjs --demo --json
node tools/gate-lane-leakage/src/cli.mjs --mrs mrs.json --policy policy.json --window-days 30 --format json --out report.json
node --test tools/gate-lane-leakage/test.mjs
```

`--help` lists options. Exit codes: 0 success, 1 invalid input or I/O, 2 usage. Reports are only written after validation and analysis. JSON contains SHA256 digests of the exact source bytes. The UI opens directly from `index.html`, with no server or external dependencies. Select or drop existing MR and policy JSON files; optionally select another policy to replay. Data stays local. Drop assignment uses filenames containing `policy` or `comparison`, so check the pickers.

## Inputs and interpretation

See `fixtures/` for the complete reduced GitLab-shaped array and policy. Each MR has an integer `iid`, title, description, UTC `merged_at`, labels, nonempty files with paths and nonnegative additions/deletions, and events with type, timestamp and actor role. Approval events use `type: "approval"` and `actor_role: "non-author"`; a post-approval push does not revoke approval here. `reverts_iid` is optional. Identity fields in input are ignored and never emitted. Event completeness and labels are essential: a missing approval or absent hotfix label changes the inferred lane.

Each file uses the **first** matching ordered path rule; the highest path tier and total diff tier win. Glob supports `*`, `**`, and `**/`, with no character classes or negation. Unmatched paths default to low. Diff ceilings are inclusive. An expedite/hotfix policy label or zero recorded non-author approvals at merge puts an MR in the fast lane. A fast standard/high MR is a leak; low-tier fast work is a control. The request regex matches title or description and is a proxy for customer linkage, not realized value.

A fix or revert is identified by the words fix/fixes/fixed/revert/reverts/reverted in its title or description, or an explicit `reverts_iid`. Within the default **14 days** after a leak, a fix touching a shared path is associated; an explicit revert is associated only with its target, once even if it also shares a file. The upper boundary is inclusive, and simultaneous merges are excluded. A fix may be associated with multiple leaks, but counts once per window, including the high-tier numerator. This is a heuristic, not causal attribution; follow-up data after the source export is missing, so recent cohorts are right-censored.

Windows are overlapping leak cohorts ending at the latest merge in the input (start exclusive, end inclusive); their follow-ups may arrive after the cohort window but must be present in the input. Customer-linked merge count is the denominator for high-tier associated follow-ups; fast customer-linked merges divided by all customer-linked merges is the fast share. A zero denominator yields `null`. Policy replay holds the data and window fixed. Counts and rates depend on input coverage, policy, labels, request convention, and the 14-day assumption; they do not establish customer revenue or defect causality.
