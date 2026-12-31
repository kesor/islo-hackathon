# Implementation Claim & Plan: `requeue-tax-ledger`

- **Issue:** #294 (https://github.com/kesor/islo-hackathon/issues/294)
- **Title:** [micro-tool] requeue-tax-ledger: Requeue Tax Ledger: how much review-queue wait each rework round re-buys
- **Branch Mutex:** `tool/requeue-tax-ledger`
- **Claimed At:** 2026-12-31T23:12:32Z
- **Claimed By Run:** `01a2ce5f-ddf3-73d8-93c6-b55bdabdb9be`

## Specification

# Requeue Tax Ledger

**Slug:** `requeue-tax-ledger`  
**Title:** Requeue Tax Ledger: how much review-queue wait each rework round re-buys  
**CRT nodes:** E15, U13, E7, E8, U1a, U1b, U2

## TOC mechanism

A change-request round sends a PR to the author, who pushes a fix; the PR re-enters the review queue and pays constraint queue wait again. Split review-constraint time into first-entry wait, requeue wait per change-request round, and active review minutes. Report the requeue share of constraint wait and first-round yield. Unit: PR and queue; drop reviewer identities at parse time.

## Customer value

Requeue wait delays already-built customer-facing value and adds WIP that Little's Law turns into longer lead time. Report added lead days per released PR so kit-gate or freeze changes can be compared on released-value lead time.

## Inputs and CLI

Primary input is PR/MR timeline JSON Lines: `{item, at, type: opened|review_requested|changes_requested|approved|commented|pushed|merged|closed, actor_kind: human|bot|author, area, tier?}`. Sources can be `gh api` or `glab api` exports; the tool reads JSONL only.

`node tools/requeue-tax-ledger/bin/requeue-tax.mjs <events.jsonl> [--area <name>] [--since <ISO>] [--until <ISO>] [--now <ISO>] [--json]` (Node.js >=20, zero npm dependencies, node:test).

Wait runs from `review_requested` (or push after `changes_requested`) to first non-author human action. `changes_requested` opens a requeue; next push closes fix phase; next `review_requested` starts requeue wait. Open waits are right-censored and separately reported. Bots never start/end waits. Output is sorted by item id and omits reviewer identities.

Fixtures: `clean-first-round.jsonl` (requeue share 0); `three-round-bounce.jsonl` (2 requeue waits); `bot-only-noise.jsonl` (no constraint wait); `open-tail.jsonl` (censored wait separately). Output per PR: `{item, first_request_at, requeue_count, first_entry_wait_h, requeue_wait_h, active_review_h, censored, released}`. Aggregate: `{pr_count, first_round_yield, requeue_share, mean_added_lead_days_per_released_pr, censored_wait_h}`. Exit 0 ok; 2 malformed line, with line number.

## HTML UI

File: `tools/requeue-tax-ledger/index.html`, single self-contained HTML, no external scripts, works over file://, same parser inlined. Headline tiles: first-round yield, requeue share, added lead days, censored wait hours. Stacked bar per area: first-entry, requeue, active-review hours. Per-PR table sorted by requeue wait, item ids and counts only. Keyboard-operable table; text labels on bar segments; no color-only encoding.

## Acceptance tests

- Clean first round gives requeue share 0 and first-round yield 1. Three-round bounce gives requeue_count 2 and correct requeue wait within 1e-9.
- Bot-only noise gives zero constraint wait. Open tail is censored; exclude open wait from numerator and denominator.
- No reviewer, assignee, or author-login field in output. Malformed JSONL exits 2 with line number.
- `node --test tools/requeue-tax-ledger/test/` passes; `node --check` on all .mjs. Tool does not modify boxes/, index.html, or GUIDE.html.

## Differentiation

Distinct from #189, #197, #241, #242, and #233: this prices queue re-entry per bounced round.

