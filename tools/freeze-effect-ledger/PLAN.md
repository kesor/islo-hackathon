# Implementation Claim & Plan: `freeze-effect-ledger`

- **Issue:** #82 (https://github.com/kesor/islo-hackathon/issues/82)
- **Title:** [micro-tool] freeze-effect-ledger: Freeze Effect Ledger: did the 25% WIP freeze lower lead time and keep customer-linked throughput, or did the work just move?
- **Branch Mutex:** `tool/freeze-effect-ledger`
- **Claimed At:** 2026-12-31T12:52:30Z
- **Claimed By Run:** `01a2cc28-64fa-74db-a6f8-0d7c4d9544b5`

## Specification

# Freeze Effect Ledger: did the 25% WIP freeze lower lead time and keep customer-linked throughput, or did the work just move?

- **Slug:** `freeze-effect-ledger`
- **CRT nodes:** R20, R21, E40, U2, U5
- **ToC mechanism:** Goldratt CCPM “stop starting, start finishing” requires a WIP freeze to lower flow time at the same or higher throughput. For each window compare WIP (L), finished-item throughput (lambda), and implied lead time (W = L / lambda) before/after a declared freeze. Track frozen items to finished, still open, or abandoned. Starts after the freeze that push WIP above the pre-freeze ceiling are leakage (rope bypass). A WIP reduction with flat lead time and customer-linked lambda is inventory relocation, not improvement.
- **Customer value:** Only merged items with `customer_link` (request, hypothesis or outcome id) count as value throughput. Report lead time for all merged items and customer-linked items separately.
- **Inputs:** Work items JSON array or JSONL: `id` (PR/ticket key), `start_ts` (ISO-8601), `finish_ts` (ISO-8601 or null), `outcome` (`merged|abandoned|open`), `customer_link` (string/null). Reject fields `author`, `assignee`, `reviewer`, or any per-person key. Freeze JSON: `declared_at`, `frozen_ids` (optional; if absent derive bottom-25% candidates from pre-freeze open set by age, oldest first), `window_days` (default 28).
- **Fixtures:** `steady-no-freeze.json` => NO_EFFECT; `freeze-works.json` => RELIEVED; `relocation.json` => INVENTORY_RELOCATED; `leakage.json` (9 starts, 2 finishes, ceiling reached day 10; leakage = starts minus finishes) => LEAKED; `thin-sample.json` (<8 merged per window) => INSUFFICIENT_DATA.
- **CLI:** `node tools/freeze-effect-ledger/bin/freeze-effect-ledger.mjs --items <file> --freeze <file> [--window-days N] [--json] [--html <out.html>]`. Exit 0 RELIEVED/NO_EFFECT; 1 INVENTORY_RELOCATED/LEAKED/INSUFFICIENT_DATA; 2 parse/usage error, including forbidden per-person fields.
- **JSON:** `pre` and `post` each have numeric `wip_avg`, `lambda_per_day`, `lead_time_days`, `lead_time_days_customer_linked`; `frozen_fate` has integer `finished`, `still_open`, `abandoned`; integer `leakage_starts`; verdict from the set above; `receipt` states thresholds, window, and that no per-person data was read.
- **Precommitted verdicts:** RELIEVED: post W >=15% below pre W, customer-linked post lambda >=95% of pre, leakage <=10% post starts. INVENTORY_RELOCATED: WIP falls >=15% but customer-linked lead time falls <5%, or customer-linked lambda falls >5%. LEAKED: leakage >10% of post starts regardless of W. NO_EFFECT: none above and WIP change within +/-15%. INSUFFICIENT_DATA: fewer than 8 merged items in either window.
- **UI:** `tools/freeze-effect-ledger/ui/index.html`, single self-contained file, no dependencies. Little’s Law triangle with iso-lead-time lines W=2/4/8 days; pre/post bars for all-item W and customer-linked W; fate strip; day-by-day WIP line with pre-freeze ceiling and leakage starts. Anonymous IDs, verdict color only, file://, inline data.
- **Deduplication:** Distinct from #69 rope-pull-test (per-start pull sequencing), #34/#3/#20 (choosing/releasing freeze candidates), #43 (empirical WIP knee), #56 (buffer fever per item), and #11 (within-author batch size). This audits a declared freeze after the fact.

## Acceptance tests

1. `steady-no-freeze` returns NO_EFFECT, exit 0.
2. `freeze-works` returns RELIEVED and post W = post WIP / post lambda within 1e-9.
3. `relocation` returns INVENTORY_RELOCATED, exit 1, despite >15% WIP reduction.
4. Leakage is exactly post-declaration starts that push WIP above pre-freeze ceiling, not raw post starts.
5. `thin-sample` returns INSUFFICIENT_DATA and never a verdict.
6. An `assignee` or `author` input exits 2 and prints no metrics.
7. Unknown `frozen_ids` produce parse error, not silent zero.
8. Repeated CLI runs produce byte-identical JSON (no wall-clock reads).
9. Changing one `customer_link` null to a value moves only customer-linked metrics; all-item metrics stay unchanged.
10. Does not read or modify `boxes/`, `index.html`, or `GUIDE.html`.

