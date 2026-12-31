# Implementation Claim & Plan: `constraint-buffer-fever`

- **Issue:** #198 (https://github.com/kesor/islo-hackathon/issues/198)
- **Title:** [micro-tool] constraint-buffer-fever: Constraint Buffer Fever Chart
- **Branch Mutex:** `tool/constraint-buffer-fever`
- **Claimed At:** 2026-12-31T22:03:05Z
- **Claimed By Run:** `01a2ce20-7868-75d0-a6bd-ded9f12423ef`

## Specification

# Constraint Buffer Fever Chart

**Slug:** `constraint-buffer-fever`  
**Title:** Constraint Buffer Fever Chart  
**CRT:** R20, R21, E40, U2, U5

## Mechanism and value

Drum-Buffer-Rope management at the review constraint. Convert first-human-action queue to constraint-days (queue / trailing merge rate, Little's Law). Compare penetration with target buffer: starve (<0.5 target) releases starts; green holds steady; flood (>2.0 target) freezes about 25% of open work and holds starts. Freeze count only, no ranked item/person. Report customer-linked merge share per window from PR closing references to tracker/outcome issues; value-bearing signal only above declared threshold.

## Input, fixtures, CLI

JSONL PR events: `id, opened_at, review_requested_at, first_human_action_at, merged_at, closes_outcome (bool), area?`; UTC ISO timestamps; no author/reviewer names read. Export from gh/glab, no manual filing. Fixtures: starve-week; green-steady; flood-burst (240 arrivals in a day, freeze `ceil(.25*open)`); empty (zero, null buffer days); no-merges-window (queue, zero rate, null buffer, flood with `no_throughput`).

`node tools/constraint-buffer-fever/bin/fever.mjs --events <file.jsonl> --as-of <ISO date> [--window-days 28] [--target-buffer-days 3] [--customer-threshold 0.3] [--format json|html] [--out <path>]`. Exit 0 success, 2 bad args/unparseable file. JSON fields: `as_of,queue_now,merge_rate_per_day,buffer_days|null,penetration,zone,release_new_starts,freeze_open_items,customer_linked_share,value_bearing_signal,reason`; optional weekly series. Buffer null if no throughput; release only in starve; freeze only in flood.

## HTML and acceptance

Single self-contained HTML, no network/CDN: inline SVG fever chart (time x, buffer days y, target band; labeled starve/flood bands), current zone, weekly fever line, customer-linked share bars. No names, avatars or person rows, area labels only. Tab controls; arrows step as-of date.

`node --test` fixtures pass; deterministic JSON; no author/reviewer/login fields; flood freeze equals `Math.ceil(.25*open_items)` for 1,2,3,4,10,11; starve releases nonnegative and no greater than queue deficit; HTML has no http(s) refs except XML namespace and works file://; no package dependencies, node --check every mjs; boxes/, boxes-and-arrows.html, index.html, GUIDE.html untouched.

