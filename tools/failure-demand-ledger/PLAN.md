# Implementation Claim & Plan: `failure-demand-ledger`

- **Issue:** #33 (https://github.com/kesor/islo-hackathon/issues/33)
- **Title:** [micro-tool] failure-demand-ledger: Failure-demand ledger: value vs rework by cause, with check codification status
- **Branch Mutex:** `tool/failure-demand-ledger`
- **Claimed At:** 2026-12-31T12:06:39Z
- **Claimed By Run:** `01a2cbfe-818d-7601-94f9-6f73192164b9`

## Specification

# Failure-demand ledger: value vs rework by cause, with check codification status

- **Slug:** `failure-demand-ledger`
- **CRT nodes:** C19 (untraced customer outcome), C20 (agent debt amplification), E15 → U13 (failure demand in review), U15 (inventory without throughput), E40 (overproduction at review)

## TOC mechanism and customer value

Review is the constraint; starts that do not land consume its capacity. Rank failure starts by cause and target the largest uncodified cause. Remove the cause before widening review. Measure `starts_per_landing` and `failure_share`.

Landings split into traced value landings (customer outcome ID present) and untraced landings. Post-merge fixes count as failure demand, not new value.

## Inputs and fixture

Use normalized history JSON (`failure-demand-ledger/1`), fixture `fixtures/history.json` (eight items), and `fixtures/checks/intent-gate.mjs`. No person fields by design.

## CLI contract

`node cli.mjs analyze <history.json> [--root <dir>] [--json]`. Text by default; `--json` emits the full report. Exit 2 on usage error. Zero dependencies.

## HTML UI

`index.html`: self-contained paste/file-load UI with KPI tiles, next-target callout, cause table with share bars and codification status, and warnings. Imports `ledger.mjs` as an ES module, so serve over HTTP. Browser check status comes from `known_files`.

## Acceptance tests

- Summary: items 8, total_starts 15, starts_per_landing 1.875, failure_starts 8, failure_share 0.533, value_landings 6, untraced_landings 1, post_merge_fixes 1.
- Causes rank by failure_starts with alphabetical tie-break.
- Codification statuses are codified, check-missing, uncodified, and undeclared as specified by the fixture.
- `next_target` is stale-approval; `codified_failure_share` is 0.125.
- Warn on unknown fix target, unknown verdict, and undeclared cause.
- Report has no author/assignee/reviewer/login fields; empty history gives null `starts_per_landing`; missing items throws.
- `node --check` on ledger.mjs and cli.mjs; `node --test tests/` passes 9/9.

