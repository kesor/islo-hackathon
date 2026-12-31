# Implementation Claim & Plan: `tier-split-evasion`

- **Issue:** #71 (https://github.com/kesor/islo-hackathon/issues/71)
- **Title:** [micro-tool] tier-split-evasion: Tier-Split Evasion Detector: auto-merged sub-threshold changes that together cross a risk tier
- **Branch Mutex:** `tool/tier-split-evasion`
- **Claimed At:** 2026-12-31T12:48:22Z
- **Claimed By Run:** `01a2cc24-70ff-713a-b75c-bc81843409bc`

## Specification

# Tier-Split Evasion Detector

**Slug:** `tier-split-evasion`  
**Title:** Tier-Split Evasion Detector: auto-merged sub-threshold changes that together cross a risk tier  
**CRT:** R1, R3, R7, U6, E14, E11

## TOC mechanism and value link

Recompute change tiers on clusters of linked merges (shared paths within a time window). Flag clusters whose aggregate tier exceeds every member tier and had no human gate, revealing sub-threshold pieces moving around the human review boundary. Escaped volume can become failure demand (reverts/hotfixes); `evaded_lines_share` identifies customer value shipped through a fast lane at an understated risk tier.

## Inputs

`merged-changes.json`: records `id`, `merged_at`, `gate` (`auto|human`), `files[{path,added,deleted}]`; sourced from git numstat or merged-request API. Policy `tier-policy.json`: `standard_lines=60`, high-path globs `src/auth/**`, `src/payments/**`, `crypto/**`. Fixture expects PR-201/202/203 flagged EVASION_SUSPECT (aggregate standard, 130 lines); PR-204/205 aggregate high with human gate, no flag; PR-206 unlinked.

## CLI and report

`node tools/tier-split-evasion/src/cli.mjs analyze --changes <merged-changes.json> --policy <tier-policy.json> [--window-days 7] [--out report.json] [--html report.html]`; exit 0 no suspects, 2 suspects, 1 invalid changes/policy. JSON includes `input_sha256`, `policy_sha256`, clusters (`member_ids`, `shared_paths`, `member_tiers`, `aggregate_tier`, `aggregate_lines`, `gates`, `verdict`) and `evaded_lines_share`.

## HTML

Single self-contained file, no external script/URL, works over file://. One row per cluster, member bars and aggregate bar against standard-line threshold. Text labels accompany colors. No author/committer names.

## Acceptance criteria

- Billing cluster suspect, aggregate standard and 130 lines. Auth aggregate high and not flagged.
- PR-206 is outside all clusters (11 days from nearest linked member, 7-day window).
- Identical input yields byte-identical JSON; one policy byte changes policy SHA-256.
- Exit code 2 with suspect, 0 without, 1 for malformed policy. No author/committer field.
- Fixture `evaded_lines_share` equals 130 / total fixture lines in window. HTML has no external script or URL. Node 18+ built-ins only.

