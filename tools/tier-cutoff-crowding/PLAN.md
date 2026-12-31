# Implementation Claim & Plan: `tier-cutoff-crowding`

- **Issue:** #297 (https://github.com/kesor/islo-hackathon/issues/297)
- **Title:** [micro-tool] tier-cutoff-crowding: Tier Cutoff Crowding
- **Branch Mutex:** `tool/tier-cutoff-crowding`
- **Claimed At:** 2026-12-31T23:24:13Z
- **Claimed By Run:** `01a2ce6a-9396-7145-aaa3-1d61ff34f335`

## Specification

# Tier Cutoff Crowding

**Slug:** `tier-cutoff-crowding`  
**CRT nodes:** R1, R3, R7, U6, E14→E11

## TOC mechanism and customer value

A size-based fast lane is a constraint bypass: trimming changes to sit under the cutoff, or splitting one change into under-cutoff siblings, moves review load out of the full gate without reducing customer-facing risk. Show whether the cheap review lane creates real throughput or splits risk below the sampling line.

## Inputs and CLI

Merged changes are `{id, merged_at, files:[{path, added, deleted}]}`. Fixture: `fixtures/merged-changes.json`; tests: `tests/tier-cutoff-crowding.test.mjs`.

`node tools/tier-cutoff-crowding/tier-cutoff-crowding.mjs --input <json> [--cutoff 40] [--band 0.25] [--sibling-hours 48] [--json]`.

## HTML UI

Not built. Planned histogram of change sizes around cutoff with flagged band highlighted, plus list of split series.

## Acceptance tests

- Classification: size at cutoff is standard; below cutoff is low; sensitive path forces standard.
- Balanced density is not flagged; pile-up below cutoff is flagged. Sensitive changes are excluded from density count.
- Split series group sibling changes sharing a file within window; window limits grouping.
- Analysis is deterministic, emits no author fields, and rejects malformed input.

