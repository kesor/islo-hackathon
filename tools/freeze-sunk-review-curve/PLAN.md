# Implementation Claim & Plan: `freeze-sunk-review-curve`

- **Issue:** #164 (https://github.com/kesor/islo-hackathon/issues/164)
- **Title:** [micro-tool] freeze-sunk-review-curve: Freeze Sunk-Review Curve: how much review capacity each freeze fraction strands, and where the customer-linked share breaks
- **Branch Mutex:** `tool/freeze-sunk-review-curve`
- **Claimed At:** 2026-12-31T21:31:26Z
- **Claimed By Run:** `01a2ce03-7ade-774b-99a6-a78af1e3c666`

## Specification

# Freeze Sunk-Review Curve

**Title:** Freeze Sunk-Review Curve: how much review capacity each freeze fraction strands, and where the customer-linked share breaks  
**CRT:** R20, R21, E40, U2, U5

## TOC mechanism and customer value

From an open-MR snapshot, calculate sunk constraint cost (review rounds and changes-requested events consumed) and kit state. Sweep freeze fractions 0–50% in 5-point steps; freeze bottom-ranked streams by customer-link value per remaining constraint cost, protecting streams past sunk-round threshold unless kit incomplete. Per fraction report frozen count, frozen sunk rounds (stranded capacity), frozen customer-linked share, active customer-linked share, and the knee where stranded rounds rise faster than freed WIP. Customer link is a machine-readable label or commit trailer; curve exposes value loss.

## Inputs and fixtures

Snapshot JSON `{as_of,streams:[{stream_id,opened_at,lines_changed,customer_ref|null,kit_complete,review_events:[{at,kind:review_requested|changes_requested|approved}]}]}`. Reject/drop person keys at parse time. External glab/git exporter; no network. Fixtures: balanced (knee near 20%), all-kitted (no sunk-round strand until 30%), high-bounce (stranding dominates above 15%), no-customer-refs (shares null), plus generated expected sweep outputs.

## CLI and output

`node tools/freeze-sunk-review-curve/freeze-sunk-review-curve.mjs --input <snapshot.json> [--fractions 0,5,...,50] [--sunk-round-threshold 2] [--format json|text] [--html <out.html>]`. No dependencies beyond Node standard library. JSON `{as_of,streams_total,sweep:[{freeze_fraction,frozen_count,frozen_sunk_rounds,frozen_customer_share,active_customer_share}],knee_fraction,notes}`. Exit 0 computed; 1 invalid/person key with offending path; 2 usage. Deterministic; ties by stream_id.

## HTML

`index.html`: file picker/drop; sweep table and inline SVG (x freeze fraction, bars frozen sunk rounds, line active customer share, dashed knee rule). Keyboard controls; arrow keys change threshold, Enter reruns. Text table alternative and aria labels; renders only stream ids, counts, shares.

## Acceptance criteria

- All-kitted/no-bounce means zero frozen sunk rounds at every fraction; no customer refs means null shares and explanatory note.
- Person key exits 1 with path; repeated input gives byte-identical JSON.
- At 0%, count 0 and active share equals baseline; at 50%, count floor(n*.5) absent protected exemptions, with exempt count noted.
- Knee null if active share never drops >10 points below baseline.
- Balanced fixture loads over file:// and shows one row per sweep point without console errors.
- Distinct from #94, #82, #43, #69: measures stranded review investment across freeze fractions.

