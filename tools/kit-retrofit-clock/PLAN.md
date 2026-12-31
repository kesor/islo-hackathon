# Implementation Claim & Plan: `kit-retrofit-clock`

- **Issue:** #163 (https://github.com/kesor/islo-hackathon/issues/163)
- **Title:** [micro-tool] kit-retrofit-clock: Kit Retrofit Clock: is the full kit already attached when review is first requested, or retrofitted after the review constraint has been consumed?
- **Branch Mutex:** `tool/kit-retrofit-clock`
- **Claimed At:** 2026-12-31T21:31:20Z
- **Claimed By Run:** `01a2ce03-7ade-774b-99a6-a78af1e3c666`

## Specification

# Kit Retrofit Clock

**Title:** Kit Retrofit Clock: is the full kit already attached when review is first requested, or retrofitted after the review constraint has been consumed?  
**CRT:** E15, U13, E7, E8, E11

## TOC mechanism and customer value

Review capacity is the constraint. Intent, blast-radius, and verification content added after first review request is failure demand produced during constraint time. Per MR measure whether all required sections existed by that request, lag to first complete-kit revision, and review rounds before completion. Aggregate rolled kit yield (complete on arrival / review requests) and retrofit lag distribution. The subordination metric is arrival-complete share, not reviewer speed. Classify MRs with configured label/title rules as customer-linked value, failure-demand (fix/revert/rework), or unclassified; report yield and lag by class.

## Inputs and fixtures

JSON event export per MR: `{iid, opened_at, first_review_request_at|null, labels[], title, body_revisions:[{at,body}], commits:[{sha,at}], review_rounds:[{at,state}]}`; UTC ISO dates; author fields ignored. Export externally with glab/timeline; no network. Default required sections: Intent, Blast radius, Verification. Match case-insensitive heading (optional Markdown #), non-placeholder body until next heading; ignore fenced code blocks; TBD/TODO/n/a/empty do not count. Configure with `--sections`. Value-class config maps label/title regex. Fixtures: complete-on-arrival (4), retrofitted (4), no-review-request (2), missing-timestamps (2).

## CLI and output

`node tools/kit-retrofit-clock/bin/kit-retrofit-clock.mjs --events <path> [--config <path>] [--sections <csv>] [--window-days <n>] [--format json|text] [--html <path>]`. JSON reports yield (`review_requested`, `complete_on_arrival`, `rolled_kit_yield` float or null), retrofit lag p50/p90/n, mean rounds before kit, same shape by value class, and per-MR `{iid,status,lag_hours,rounds_before_kit}`. Status is complete-on-arrival, retrofitted, never-complete, not-requested, or unknown. Not-requested excluded from yield; missing timestamps yield unknown. Sort by iid; nearest-rank percentiles; window ends at max request timestamp (no clock reads). Exit 0; 2 bad input/schema with field name. No author/username/email output.

## HTML

Single self-contained vanilla HTML. Loads events file; stat row, iid-only status table, value-vs-failure yield bars with n, log-binned lag histogram. Keyboard-first; Enter opens MR revision timeline. Inline CSS/JS only.

## Acceptance criteria

- Complete-on-arrival yield 1.0; lag null or 0; retrofitted fixture lag matches request-to-first-complete revision within .01h.
- Not-requested excluded; missing timestamps produce unknown, not zero; nearest-rank deterministic.
- Recursively no author/username/email keys; fenced fake heading and TBD/TODO do not satisfy sections.
- Missing event field exits 2 naming field; HTML embeds same JSON and has no http(s) script/link references.
- `node --test tools/kit-retrofit-clock/test` passes without dependencies.

