# Implementation Claim & Plan: `wait-mass-pareto`

- **Issue:** #162 (https://github.com/kesor/islo-hackathon/issues/162)
- **Title:** [micro-tool] wait-mass-pareto: Wait Mass Pareto: which PRs own the review-queue hours, and is the median hiding them?
- **Branch Mutex:** `tool/wait-mass-pareto`
- **Claimed At:** 2026-12-31T21:31:14Z
- **Claimed By Run:** `01a2ce03-7ade-774b-99a6-a78af1e3c666`

## Specification

# Wait Mass Pareto

**Title:** Wait Mass Pareto: which PRs own the review-queue hours, and is the median hiding them?  
**CRT:** U1a, U1b, E2, E3, R2, U14

## TOC mechanism and customer value

Little's Law makes mean queue length equal arrival rate times mean wait, so a median can hide a small set of PRs holding most review-queue hours. Sum T1 hours per segment, find the slowest-decile share of total wait mass, and flag segments whose median rank differs from their wait-mass rank. The lever is queue order at the review constraint (oldest waiting first), not individual pressure. Aggregate by area, size, or link only. Classify customer-linked vs failure-demand from an existing tracker ID in PR body or branch pattern; untagged work is unlinked, never guessed.

## Inputs and fixtures

JSONL, one PR per line: `pr_ref` (opaque), `area` (CODEOWNERS area or `unowned`), `changed_lines` (int), `customer_link` (`value|failure|none`), `requested_at`, `first_human_touch_at` (UTC ISO timestamp or null; bot-masked upstream), `merged_at` (UTC ISO timestamp or null). No author/reviewer fields are read. Document a `glab api` / `gh api` exporter; no network access. Fixtures: `fixtures/sample-prs.jsonl` (60 synthetic skew-tail rows), `expected-report.json`, `bad-clock.jsonl`.

## CLI and output

`node tools/wait-mass-pareto/bin/wait-mass-pareto.mjs --input <file.jsonl> [--by area|size|link] [--window-start <ISO>] [--window-end <ISO>] [--format text|json] [--out <path>]`. Zero dependencies. T1 is touch minus request in hours; null touch is counted as `open_unreviewed`, excluded from mass sums. Segment wait-mass share is its T1 sum / reviewed-window sum. Tail decile is values >= nearest-rank P90 (ties included), with mass and count shares. Flag median-vs-mass rank differences >=2. JSON keys: `window`, `counts`, `segments`, `tail_decile`, `median_mass_disagreement`, `unlinked_and_open`. Exit 0 report; 2 invalid input, list line numbers and emit no partial report. No person identifiers in output.

## HTML

`tools/wait-mass-pareto/index.html`, self-contained, no external scripts/fonts/build. Loads report JSON by picker/drop; inline SVG Pareto bars and cumulative line plus tail-decile callout. Keyboard-operable segment switcher, labels alongside bars, synthetic fixture shown by default.

## Acceptance criteria

- CLI golden output deep-equals `expected-report.json`; shares sum to 1 within 1e-9 for a nonempty reviewed window.
- Empty window has zero counts, null tail decile, exit 0, no divide-by-zero.
- Bad clock exits 2 and names each bad line; ties at P90 are included with exact count asserted.
- Output JSON contains no author/reviewer/login/email keys or values.
- HTML has no http(s) src/href; `node --test tools/wait-mass-pareto/test/*.test.mjs` passes without packages.
- README gives one-line distinctions from tracked #100, #80, #92, #67, #144, #114, #102, #95.

