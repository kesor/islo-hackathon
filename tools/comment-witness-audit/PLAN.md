# Implementation Claim & Plan: `comment-witness-audit`

- **Issue:** #85 (https://github.com/kesor/islo-hackathon/issues/85)
- **Title:** [micro-tool] comment-witness-audit: Unwitnessed Workaround Ledger
- **Branch Mutex:** `tool/comment-witness-audit`
- **Claimed At:** 2026-12-31T12:52:46Z
- **Claimed By Run:** `01a2cc28-64fa-74db-a6f8-0d7c4d9544b5`

## Specification

# Unwitnessed Workaround Ledger

- **Slug:** `comment-witness-audit`
- **CRT nodes:** C20, E10, E11, U15
- **ToC mechanism:** Constraint: comments justifying workarounds are read as permission and copied. Drum: markers with highest copy spread. Buffer: witness gap (unwitnessed share), pulled down starting with most-spread markers. Rope: new workaround markers must arrive with a witness.
- **Customer value:** Copy events on unwitnessed markers later followed by fix/revert commits are failure demand; `failure_touch_share` reports share of flow spent on that rework. No revenue mapping claimed.
- **Inputs:** Live `--repo` via `git log -p` and HEAD tree for witnesses. Fixture JSON with commits and tree: `workaround-spread.json`, `all-witnessed.json`, `empty.json` under `tools/comment-witness-audit/fixtures/`.
- **CLI:** `node tools/comment-witness-audit/cli.mjs --repo <dir> [--since ref] [--max-commits N] [--patterns file] [--json|--html out] [--fail-on-unwitnessed N]`, or `--fixture file.json`. Exit 0 ok, 2 bad args/unreadable, 3 threshold exceeded. Node built-ins only; no author fields emitted.
- **UI:** Single self-contained HTML with embedded JSON. Summary witness bar; table ranked by copy_count, unwitnessed first, no author column; detail pane with copy events and failure-demand touches; path filter; j/k/Enter/slash keys; light/dark via `prefers-color-scheme`; no network references.

## Acceptance tests

1. workaround-spread: one unwitnessed marker, `copy_count=3`, `failure_touch_share > 0`.
2. all-witnessed: zero unwitnessed and zero copy events.
3. empty fixture exits 0 with `witness_share=null` (not NaN).
4. Removing witness file at HEAD flips marker to unwitnessed.
5. No author name/email in JSON output.
6. `--fail-on-unwitnessed 0` exits 3 on spread fixture, 0 on all-witnessed.
7. Unreadable repo exits 2.
8. HTML has no http(s) asset refs.
9. `node --check` passes all `.mjs` files.

