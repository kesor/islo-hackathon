# Implementation Claim & Plan: `freeze-thaw-drift`

- **Issue:** #94 (https://github.com/kesor/islo-hackathon/issues/94)
- **Title:** [micro-tool] freeze-thaw-drift: Freeze Thaw Drift: choose WIP to freeze by the batch each branch will carry when thawed
- **Branch Mutex:** `tool/freeze-thaw-drift`
- **Claimed At:** 2026-12-31T13:01:45Z
- **Claimed By Run:** `01a2cc30-ccc2-70a9-8f2c-36da98e26d0b`

## Specification

# Freeze Thaw Drift: choose WIP to freeze by the batch each branch will carry when thawed

**Slug:** `freeze-thaw-drift`

## CRT nodes
R20, R21, E40, U2, U5

## TOC mechanism
Goldratt CCPM freeze: rank open work and freeze bottom ~25% (unlinked first, then least-progressed linked, then newest). Candidate thaw_batch_lines = own lines + mainline churn on overlapping files since branch base. Flag candidates above 240-line spiral ceiling or with file overlap so rebased/split before freezing.

## Customer value link
Keep customer-linked, near-finished items moving; frozen_thaw_batch_lines shows whether freezing makes large/conflicting batches that delay customer-linked releases.

## Inputs and fixtures
Snapshot JSON: as_of, freeze_fraction (default .25), thaw_ceiling_lines (default 240), items[] {id, customer_link|null, started_at, progress [0,1], lines_changed, files[], main_churn_lines{path:n}}. Fixture tools/freeze-thaw-drift/fixtures/sample.json (8 items). Reject person fields: author, assignee, owner, reviewer, user, login.

## CLI contract
`node tools/freeze-thaw-drift/freeze-thaw-drift.mjs <snapshot.json>` -> JSON {ok, as_of, open_items, freeze_target, thaw_ceiling_lines, frozen_thaw_batch_lines, freeze_spiral_risk_count, freeze_set[{id,frozen,reason,thaw_batch_lines,conflict_files,action}], keep_set_ids}. Exit 0 success, 1 validation errors (ok:false), 2 usage. Future --from-git builds snapshot from git diff --numstat against merge-base.

## HTML UI
Planned, not built: self-contained page loads snapshot JSON, ranked thaw_batch_lines bars with 240-line ceiling, freeze_set rows colored by action, totals. No external scripts or people.

## Acceptance tests
Thaw cost counts mainline churn only for touched files. Above ceiling => rebase-and-split-before-freeze. Overlapping churn under ceiling => rebase-before-freeze; no overlap => freeze-ready. Order unlinked, lowest progress, newest started_at, id. freeze_target=ceil(fraction*open_items); empty snapshot ok with empty set. Person fields invalid. `node --test tools/freeze-thaw-drift/freeze-thaw-drift.test.mjs`: 7 pass.

