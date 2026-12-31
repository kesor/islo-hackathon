# Implementation Claim & Plan: `release-train-displacement`

- **Issue:** #95 (https://github.com/kesor/islo-hackathon/issues/95)
- **Title:** [micro-tool] release-train-displacement: Release Train Displacement Meter: how much value-item wait is spent behind failure-demand merges
- **Branch Mutex:** `tool/release-train-displacement`
- **Claimed At:** 2026-12-31T13:01:50Z
- **Claimed By Run:** `01a2cc30-ccc2-70a9-8f2c-36da98e26d0b`

## Specification

# Release Train Displacement Meter: how much value-item wait is spent behind failure-demand merges

**Slug:** `release-train-displacement`

## CRT nodes
C19, U15, R13, E50, E51

## TOC mechanism
One shared review/merge lane per release is the constraint. Failure-demand merges (reverts, hotfixes, repairs) landing while approved value PRs wait for release cut occupy the lane. Measure per release share of value-PR wait windows with failure-demand merges (displacement) and value-wait hours occupied. High displacement means rework-constrained; reduce failure demand upstream rather than start more value PRs.

## Customer value link
Count customer-linked value PRs (Refs trailer or issue number in release changelog). Report displaced linked items and customer-visible hours lost, anchored to customer-facing release date.

## Inputs and fixtures
Git log --first-parent over tag range plus optional changelog, or JSON PR records. Fixtures: tools/release-train-displacement/fixtures/linear-history.json (12 PRs, 3 tags, 2 reverts, 1 hotfix) with linear-history.expected.json; no-tags.json (single unreleased window, exit 2); unlinked-value.json (value items only). PR shape: pr string, approved_at/merged_at ISO-8601, subject, trailers [Refs strings], class value|failure (derived).

## CLI contract
`node tools/release-train-displacement/bin/rtd.mjs --history <path|-> --from-tag <tag> --to-tag <tag> [--changelog <path>] [--format text|json] [--out <path>]`
Exit 0 analysis, 2 input/tag error, 3 no linked value items. Per release: release, value_items, linked_value_items, failure_items, displaced_value_items, displacement_ratio (0..1), displaced_customer_hours, verdict (clear|watch|rework-constrained). Displaced iff failure merged strictly after approved_at and at/before cut. Thresholds clear <.2 <= watch <.5 <= rework-constrained. No author/reviewer/committer/login keys; UTC; zero npm deps; git via node:child_process; JSON core doesn't touch git.

## HTML UI
`tools/release-train-displacement/index.html`: standalone JSON file input/drag-drop; stacked bars by release (value clear/displaced/failure), displaced-hours timeline; arrow-key release navigation; Enter lists PR ids. No network/external scripts. aria-label counts+ratio; pattern fill for displaced segments.

## Acceptance tests
Offline node --test tools/release-train-displacement/test/*.test.mjs. Linear output byte-identical across runs. No-tags exits 2 naming tag. Unlinked value counts value_items only, not linked or displaced hours. No person keys at any depth. Failure before approved_at does not displace. Ratio=displaced_value_items/linked_value_items, zero if denominator zero. index file:// no errors/network.

