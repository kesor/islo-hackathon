# Implementation Claim & Plan: `blocked-behind-chain`

- **Issue:** #80 (https://github.com/kesor/islo-hackathon/issues/80)
- **Title:** [micro-tool] blocked-behind-chain: Blocked-Behind Chain: how much review T1 is dependency wait, not reviewer queue
- **Branch Mutex:** `tool/blocked-behind-chain`
- **Claimed At:** 2026-12-31T12:52:18Z
- **Claimed By Run:** `01a2cc28-64fa-74db-a6f8-0d7c4d9544b5`

## Specification

# Blocked-Behind Chain: how much review T1 is dependency wait, not reviewer queue

- **Slug:** `blocked-behind-chain`
- **CRT nodes:** U1a, U1b, R2, U14
- **ToC mechanism:** Separates sequencing constraints (a dependent PR cannot be reviewed usefully until its upstream blocker settles) from reviewer-queue starvation. The chain root is the drum: its review latency releases every dependent PR, so the buffer is pointed at the root rather than at generic reviewer capacity.
- **Customer value:** Chains whose PRs carry a `customer_ref` report customer-blocked wait in days, showing when delayed customer value is caused by stacking policy rather than review capacity.
- **Inputs/fixtures:** `fixtures/prs.json`: records with `number`, `depends_on`, `customer_ref`, `review_request_at`, `first_human_action_at`, `approved_at`, `merged_at`, `closed_at`, plus `as_of`. Ingest from GitHub/GitLab PR timelines and a Depends-On trailer parser outside the tool.
- **CLI:** `node tools/blocked-behind-chain/src/cli.mjs --input <prs.json> [--json] [--html <out.html>]`. Outputs per-PR `T1_dependency` and `T1_queue`, per-chain root, customer-blocked hours. Exit 0 ok, 2 invalid input. Zero dependencies (Node >= 20).
- **HTML:** Single self-contained HTML file: horizontal bar per PR split into dependency-blocked and reviewer-queue segments; chain roots first with dependent count; customer-linked rows tagged. No individual names; PR numbers and chain ids only. Works from `file://`, no external scripts.

## Acceptance tests

1. Fixture 101->102: PR 102 T1 of 23h is classified as dependency wait until 101 merges (`2026-12-02T08:00Z`) and reviewer queue thereafter; split sums to T1.
2. PR 103 (no dependencies): `T1_dependency = 0`, `T1_queue` equals full T1.
3. PR 104 chain root is PR 101 (transitive via 102); root is listed first with `dependent_count = 2`.
4. Customer-blocked hours for CUST-7 sum dependency-blocked hours on PRs 101 and 102 only.
5. PR 104 without `first_human_action_at` is `open-waiting`, T1 measured through `as_of`, excluded from T1 averages.
6. No output field contains author or reviewer identity.
7. Unknown dependency or cycle exits 2 with a message naming PR numbers, not a stack trace.
8. `node --test tools/blocked-behind-chain/test/` passes without network access.

