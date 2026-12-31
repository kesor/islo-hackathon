# Implementation Claim & Plan: `evidence-head-binding`

- **Issue:** #230 (https://github.com/kesor/islo-hackathon/issues/230)
- **Title:** [micro-tool] evidence-head-binding: Evidence Head Binding: does the verification evidence a review request cites still describe the head the reviewer will read?
- **Branch Mutex:** `tool/evidence-head-binding`
- **Claimed At:** 2026-12-31T22:28:35Z
- **Claimed By Run:** `01a2ce37-e406-7429-8576-e0faba03b98f`

## Specification

# Evidence Head Binding: does the verification evidence a review request cites still describe the head the reviewer will read?

- **Slug:** `evidence-head-binding`
- **CRT nodes:** E15 → U13 (unverifiable proof on reviewed head), E7/E8 (reviewer cognitive rebuild cost), GUIDE §7 rolled throughput yield at the review station (first-round approval)

## TOC mechanism
The review station is the constraint. Verification evidence is useful only when bound to the commit under review. A push after passing CI silently unbinds evidence, consuming reviewer capacity on unverified lines and causing a bounce. Measure stale or unbound review requests and unverified lines to support a head-bound evidence rule (such as re-request CI or withdraw review request), instead of adding reviewer hours.

## Customer value link
Bounced rounds delay customer-linked changes in the constraint queue. Report first-pass approval and unverified-line volume separately for customer-linked PRs (linked issue or changelog reference) and failure-demand PRs (fixes, reverts, rework).

## Inputs and fixtures
Zero manual filing; derive from machine-readable exports. Timeline JSON has `push` (commit sha, timestamp), `review_request` (requested reviewer area, timestamp), `review` (APPROVED or CHANGES_REQUESTED, timestamp), and label/link events. CI check-run JSON has `head_sha`, `name`, `conclusion`, `completed_at`; do not trust PR-body claims. CODEOWNERS maps path prefixes to area names for aggregation only. Optional issue/changelog link JSON marks customer-linked PRs. Fixtures: clean bound, stale push-after-CI, unbound no check on head, and mixed customer/failure demand, each with expected JSON.

## CLI contract
`node tools/evidence-head-binding/bin/evidence-head-binding.mjs --timeline <file> --checks <file> --codeowners <file> [--links <file>] [--window-days N] [--format json|text|html] [--out <file>]`

Node 18+, standard library only, no network. A request is `bound` when the latest check-run for its head predates the request; `stale` when the latest checked head is an earlier commit on that PR; `unbound` when no earlier check exists. Per-area aggregates include request count, class shares, first-pass approval per class, unverified changed lines (diff between evidence and request heads), and customer-linked/failure-demand split. Deterministic byte-identical output for identical input. Exit 0 success, 2 invalid schema or missing SHA, 1 internal error. Input read with fs only.

## HTML UI
Single self-contained `tools/evidence-head-binding/index.html`, no build or external scripts. Load JSON via picker or drag-and-drop. Show stacked bound/stale/unbound shares per area, first-pass approval by class, unverified changed lines by area, and all/customer-linked toggle. Keyboard-accessible controls, visible focus, labels on every bar. No person rows or names; area names only from CODEOWNERS.

## Acceptance tests
- Bound fixture all bound, stale share 0, unverified lines 0.
- Stale fixture push after passing check marks next request stale; unverified lines equal diff between SHAs.
- Unbound fixture with no prior check is unbound.
- No reviewer login or name in JSON, text, or HTML.
- Two runs on same fixture are byte-identical.
- Missing `head_sha` exits 2 and reports record index.
- Customer-linked and failure-demand counts sum to total.
- No package dependencies; scoped `node --test` passes; `boxes/`, `index.html`, `GUIDE.html` unchanged.
- HTML has no external URL in `src` or `href` and renders from `file://` with fixture loaded.

