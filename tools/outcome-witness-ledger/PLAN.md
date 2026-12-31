# Implementation Claim & Plan: `outcome-witness-ledger`

- **Issue:** #284 (https://github.com/kesor/islo-hackathon/issues/284)
- **Title:** [micro-tool] outcome-witness-ledger: Outcome Witness Ledger: how long shipped customer-facing value waits for evidence of its outcome, and how much passes its sunset deadline unvalidated
- **Branch Mutex:** `tool/outcome-witness-ledger`
- **Claimed At:** 2026-12-31T23:12:09Z
- **Claimed By Run:** `01a2ce5f-ddf3-73d8-93c6-b55bdabdb9be`

## Specification

# Outcome Witness Ledger

**Slug:** `outcome-witness-ledger`  
**Title:** Outcome Witness Ledger: how long shipped customer-facing value waits for evidence of its outcome, and how much passes its sunset deadline unvalidated  
**CRT nodes:** C19, U15, R13, E50, E51

## TOC mechanism

Shipped feature work is inventory until a customer outcome witness exists. Age each release-bound feature from release date to its first outcome witness (tracker issue closed as verified, or a later changelog line citing the same issue as delivered), and flag items past their declared sunset date with no witness. Fix and revert commits against a feature count as failure demand and never as witness. Output a per-release aging table and an unvalidated-inventory total.

## Customer value link

Link changelog-visible features to the tracker issue that requested them (C19) and to a post-release validation event (U15). Count value only for witnessed outcomes; report failure demand separately.

## Inputs and fixtures

- Local git repository: `git tag --list` for release boundaries; `git log` between tags. No network.
- Parse `CHANGELOG.md` lines `- Feature text (#123)` under release headings; fix/revert headings or prefixes are failure demand.
- Optional tracker JSON array of `{number,title,state,closed_at,labels[],sunset_at?}`. Witness requires state closed with label `verified` or `outcome-confirmed` and `closed_at` after release. Deadline is `sunset_at` or `sunset:YYYY-MM-DD` label; otherwise no-deadline.
- `tests/fixtures/repo-a/`: small git repo with 3 tags, 6 feature commits, 2 fix commits, `CHANGELOG.md`.
- `tests/fixtures/tracker-a.json`: 2 verified before sunset, 1 unwitnessed past sunset, 1 with no deadline.
- `tests/fixtures/expected-a.json`: golden output.

## CLI contract

`node tools/outcome-witness-ledger/bin/owl.mjs --repo <path> [--tracker <file.json>] [--as-of YYYY-MM-DD] [--format json|md] [--html <out.html>]`

Exit 0 when report produced, 2 for usage or unreadable input. JSON output: `as_of` (date); `buckets` (`[{release,released_at,value_items,witnessed,unwitnessed,median_days_to_witness,past_sunset_unwitnessed,no_deadline}]`); `failure_demand` (`[{feature,fix_commits}]`); `unvalidated_inventory` (`{items,oldest_age_days}`); and notes (for example, changelog-only mode notice). Report items and releases only; no author or committer identity fields.

## HTML UI

`tools/outcome-witness-ledger/ui/index.html` is self-contained HTML/CSS/JS with no external scripts; load JSON report via file input or drag and drop. Show stacked aging bars per release (witnessed / unwitnessed / past-sunset), unvalidated inventory sorted by age (item number and release only), and a separate failure-demand table. Tables are keyboard navigable; encoding is not color-only.

## Acceptance tests

1. `node --test tools/outcome-witness-ledger/tests/` passes and output exactly matches `expected-a.json`.
2. A fix commit on a feature never sets `witnessed=true`.
3. Items with no tracker or sunset date report no-deadline and are never past-sunset.
4. Witness requires `closed_at` after release date.
5. No network calls (verified by running without network namespace).
6. Output contains no author or committer identity fields.
7. `boxes/`, `index.html`, `GUIDE.html` unchanged; git diff stat limited to `tools/outcome-witness-ledger/`.

