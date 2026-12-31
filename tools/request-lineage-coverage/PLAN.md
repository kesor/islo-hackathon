# Implementation Claim & Plan: `request-lineage-coverage`

- **Issue:** #232 (https://github.com/kesor/islo-hackathon/issues/232)
- **Title:** [micro-tool] request-lineage-coverage: Request Lineage Coverage: how much merged work can be traced to a customer request, and whether the untraced work is systematically larger or slower
- **Branch Mutex:** `tool/request-lineage-coverage`
- **Claimed At:** 2026-12-31T22:28:47Z
- **Claimed By Run:** `01a2ce37-e406-7429-8576-e0faba03b98f`

## Specification

# Request Lineage Coverage: how much merged work can be traced to a customer request, and whether the untraced work is systematically larger or slower

- **Slug:** `request-lineage-coverage`
- **CRT nodes:** C19, U15, R13, E50, E51

## TOC mechanism
Customer throughput is measurable only for work with a request link. For each release window compute the share of merged changes by count and changed lines with machine-readable customer-request references. Compare linked/unlinked size and first-ready-to-merged lead time. Larger or slower unlinked work makes linked-only lead time survivorship-biased and optimistic. Split fix/revert links as failure demand so rework does not inflate value share. Aggregate per release/repository, never author.

## Customer value link
Only verified customer-request references count as linked throughput. Each linked request gets request-to-release lead time. Unlinked merged lines are untraced inventory, not value. Each window reports an upper bound on customer-linked share and bias direction.

## Inputs and fixtures
Changes JSON array `{id,repo,merged_at,first_ready_at,lines_changed,files_changed,request_refs:string[],fix_of:string|null,reverts:string|null,release_tag:string|null}` from git trailers (`Request-Id:`, `Refs: #n`) and PR/MR bodies; no manual filing. Releases JSON array `{tag,released_at}`. Fixtures: 60 synthetic changes (40 linked, 20 larger/slower unlinked), unbiased size-distribution counterpart, empty array, releases. Output excludes author/login/email; parser drops author fields.

## CLI contract
`node tools/request-lineage-coverage/bin/lineage.mjs --changes <file> --releases <file> [--format text|json] [--window-releases N]`

Zero-dependency Node.js ES modules. Per-release output: tag, changes, linked count share, linked line share, linked/unlinked failure-demand line shares. Bias output: linked/unlinked median lines and lead hours, flag (`none|unlinked_larger|unlinked_slower|both`), plain-language optimism note. Requests output includes `request_id`, `first_ready_at`, `released_at`, `lead_hours`, `releases_spanned`. Summary gives customer-linked throughput upper-bound share and untraced inventory lines. Exit 0 success, 1 invalid input (stderr), 2 bad usage. Pure deterministic inputs; no clock reads; windows from release timestamps.

## HTML UI
Self-contained `tools/request-lineage-coverage/index.html`, no build/external scripts, works over `file://`. Picker or drag-and-drop for both JSON files; per-release table with count/line share bars; linked/unlinked lead-time medians as inline SVG bars; plain-language bias banner with text and symbol, not color alone. Share logic with CLI via `lib/lineage.mjs`. No names, avatars, or per-person ranking.

## Acceptance tests
- Linked count share is 40/60 on biased fixture.
- Linked line share equals hand-computed expected value.
- Biased fixture flags `unlinked_larger` and `unlinked_slower`; unbiased fixture flags `none`.
- Change with both `request_refs` and `fix_of` counts as failure demand, not customer-linked throughput.
- Empty input has zero shares, no NaN, exit 0.
- JSON has no author/login/email keys at any depth.
- Malformed JSON exits 1; missing `--changes` exits 2.
- Same fixtures yield byte-identical output.
- `node --check` passes for every `.mjs`; README documents trailer convention and unlinked work as inventory, not value.

