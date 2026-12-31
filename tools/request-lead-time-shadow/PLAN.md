# Implementation Claim & Plan: `request-lead-time-shadow`

- **Issue:** #271 (https://github.com/kesor/islo-hackathon/issues/271)
- **Title:** [micro-tool] request-lead-time-shadow: Request Lead-Time Shadow
- **Branch Mutex:** `tool/request-lead-time-shadow`
- **Claimed At:** 2026-12-31T22:54:53Z
- **Claimed By Run:** `01a2ce4f-c6b9-7001-8df6-cb9eb2d09e6a`

## Specification

# Request Lead-Time Shadow

- **Slug:** `request-lead-time-shadow`
- **CRT nodes:** C19, U15, R13, E50, E51

## TOC mechanism and customer value

Split each customer request's lead time (opened to released) into pre-start wait, value-touch hours, and shadow hours: hours its PRs were queued at review while failure-demand PRs (reverts, fixes, re-review rounds) were queued at the same constraint. Rank which failure-demand stream consumes the most constraint time value work needed, targeting the upstream cause instead of widening review. Give customer-released value a per-request clock and show time spent behind rework. Measure Throughput as customer-visible value delivered per request, not PR count.

## Inputs and fixtures

- Normalized JSON: `tools/request-lead-time-shadow/fixtures/export-small.json` with `requests[{id,opened_at}]`, `changes[{id,opened_at,first_touch_at,merged_at,queue_station,kind,request_id,fixes_sha}]`, `releases[{tag,released_at,contains_changes[]}]`.
- Git mode reads local `git log` trailers `Request: <id>` and `Fixes: <sha>`, plus `This reverts commit <sha>` bodies; tags provide releases; no network.
- Fixtures: `fixtures/export-small.json` (3 requests, 6 changes, 2 releases, one fix stream), `fixtures/export-untraced.json`, `fixtures/export-empty.json`.
- Drop author, email, reviewer identifiers on load.

## CLI

`node tools/request-lead-time-shadow/bin/rlts.mjs` with modes `--input <export.json>` or `--git <repo> --since <YYYY-MM-DD>`; options `--format json|md` (default md), optional `--release <tag>`.

JSON shape: `requests[{id,lead_time_days,pre_start_days,value_touch_hours,shadow_hours,shadow_share,shadow_sources:[station:kind]}]`, `releases[{tag,median_lead_time_days,median_shadow_share,untraced_changes}]`, `totals{traced_requests,untraced_changes,value_changes,failure_changes}`. Exit 0 ok, 2 usage error, 3 no traceable requests. Sort keys and IDs; identical input gives byte-identical output.

## HTML

`tools/request-lead-time-shadow/ui/index.html`, no dependencies, inline SVG, no http(s) references. File picker/drop of export.json; accepts CLI JSON. Views: per-release stacked bar (median pre-start, value-touch, shadow hours per request); scatter lead_time_days vs shadow_share, one dot per request labeled id; table sorted by shadow_hours descending with id, lead time, shadow share, sources, no author column. Arrow keys move table focus; Enter opens request details. Pattern-fill three segments and show text totals.

## Acceptance tests

- Value queue 0-10h at review overlapping failure 4-6h at review gives shadow_hours 2; same failure at docs gives 0.
- `This reverts commit abc123` classifies failure demand and links to reverted change's station.
- Lead time is released_at - opened_at; pre-start + value-touch-related wait + shadow reconcile within 1e-9 per request.
- Commits without request trailers are excluded from request rows, counted in untraced_changes, never silently dropped.
- Output has no keys matching author|email|reviewer|login.
- Identical fixture runs yield byte-identical stdout.
- Empty fixture exits 3 with stderr message.
- UI opened via file:// makes zero network requests and renders all three views.
- `node --check` on bin/lib and `node --test tools/request-lead-time-shadow/test` pass.

