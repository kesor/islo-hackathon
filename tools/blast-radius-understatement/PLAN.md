# Implementation Claim & Plan: `blast-radius-understatement`

- **Issue:** #190 (https://github.com/kesor/islo-hackathon/issues/190)
- **Title:** [micro-tool] blast-radius-understatement: Blast-Radius Understatement Gate: does the declared blast radius cover the reverse-dependency closure before review consumes capacity?
- **Branch Mutex:** `tool/blast-radius-understatement`
- **Claimed At:** 2026-12-31T21:45:24Z
- **Claimed By Run:** `01a2ce10-0ee1-72cb-912d-71c57c9fcd84`

## Specification

# Blast-Radius Understatement Gate

**Slug:** `blast-radius-understatement`  
**CRT nodes:** E15, U13, E7, E8

## Purpose and TOC mechanism

Verify a PR's declared blast radius against the reverse-dependency closure before it consumes human review capacity. Surface understated declarations as failure demand so unstated dependents cannot silently enter review.

## Customer value

Split PRs into customer-linked and failure-demand and show reviewer capacity spent discovering unstated dependents instead of delivering value.

## Inputs and fixtures

`fixtures/sample.json` contains `reverse_deps` (file to importing files, base snapshot) and PRs with `id`, `customer_linked`, `changed_files`, and `declared_blast_radius` (`null` means undeclared; trailing slash means directory).

## CLI

`node analyze.mjs <fixture.json> [--depth N] [--json] [--gate]`. Exit 0 normally; exit 2 with `--gate` when any declaration is understated or undeclared. Text lists non-complete PRs; JSON emits full report. Files: `tools/blast-radius-understatement/analyze.mjs`, `analyze.test.mjs`, `README.md`, `fixtures/sample.json`.

## UI

Not built. Planned static standalone HTML: PR table, complete/understated/undeclared chips, missed files, customer-linked vs failure-demand split; JSON file input; no dependencies; keyboard navigable.

## Acceptance

Closure follows dependents through requested depth. Complete declarations have no misses; partial declarations list misses and fractional understatement; null is undeclared with full closure; directory declarations cover descendants. Aggregates split customer-linked/failure demand; rows have no author/login. `--gate` exits 2 on understated or undeclared PRs.

**Status:** CLI and tests implemented; HTML not built; uncommitted specification input.

