# Implementation Claim & Plan: `check-payback-ledger`

- **Issue:** #201 (https://github.com/kesor/islo-hackathon/issues/201)
- **Title:** [micro-tool] check-payback-ledger: Check Payback Ledger
- **Branch Mutex:** `tool/check-payback-ledger`
- **Claimed At:** 2026-12-31T22:03:22Z
- **Claimed By Run:** `01a2ce20-7868-75d0-a6bd-ded9f12423ef`

## Specification

# Check Payback Ledger

**Slug:** `check-payback-ledger`  
**Title:** Check Payback Ledger: does each codified check free more review constraint time than it consumes?  
**CRT:** C20, C21, E10, E11, E8, E7, R6

## Mechanism and customer value

Human review is the constraint. A check PR consumes review minutes; each later PR that avoids the same correction thread frees minutes. Net per check over merged history, break-even date, and outstanding unpaid checks. Attribute freed minutes to customer-linked and failure-demand PRs so shielding rework alone is not counted as customer throughput.

## Inputs and CLI

Merged PR JSON: `{iid,merged_at,changed_files[],lines_changed,check_paths_touched[],review_thread_ids[],review_minutes_total,author_hash (salted, never printed),customer_linked}`. Threads `{thread_id,pr_iid,created_at,body_fingerprint,matched_check_id|null}`. Optional registry `{check_id,introduced_pr_iid,rule_pattern}`, otherwise infer from `--check-paths`; optional `git log --numstat` only absent prs_json. Fixtures: paying check, never fires, unmatched, duplicate fingerprint pair.

`node tools/check-payback-ledger/bin/check-payback-ledger.mjs --prs <prs.json> --threads <threads.json> [--checks <checks.json>] --check-paths "<globs>" [--minutes-per-thread 12] [--minutes-per-check-pr 45] [--horizon-days 180] [--format text|json] [--html <out.html>]`. Node >=20 stdlib, no network/deps. Exit 0 ok; 1 bad input; 2 no checks in window. JSON `{schema_version,window,assumptions,checks:[{check_id,check_cost_minutes,freed_minutes,freed_customer_minutes,freed_failure_minutes,net_minutes,payback_date|null,status}],totals}`. Deterministic sorted check_id, UTC dates. No author names/hashes/emails/person counts; rejects author fields except author_hash.

## HTML and acceptance

Single page with editable assumptions, recompute, per-check table, inline SVG cumulative net-minutes and break-even marker, totals; sortable, status filter, keyboard accessible, status text plus color, light/dark scheme. Embed JSON in application/json; browser recompute without CLI.

Matched threads dropping to zero after introduction => paid_back, date last avoided thread PR merge. Never matching => `never_fired`, net = -cost. Not paid within horizon => open/null. Duplicate body fingerprints same window count once. Output excludes author/hash; repeat output byte-identical; HTML has no http(s):// or script src; malformed prs missing iid exits 1 naming field and writes nothing stdout; no protected paths modified; node --test passes zero dependencies.

