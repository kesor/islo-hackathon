# Implementation Claim & Plan: `sunset-clock`

- **Issue:** #116 (https://github.com/kesor/islo-hackathon/issues/116)
- **Title:** [micro-tool] sunset-clock: Sunset Clock: does feature work reach customers before its sunset deadline?
- **Branch Mutex:** `tool/sunset-clock`
- **Claimed At:** 2026-12-31T14:01:31Z
- **Claimed By Run:** `01a2cc67-778a-750a-be78-df9267960363`

## Specification

# Sunset Clock: does feature work reach customers before its sunset deadline?

**CRT nodes:** C19, U15, R13, E50, E51

## Mechanism and customer value
Value merges that keep landing after a feature hypothesis deadline without customer-visible trace consume shared review/CI capacity without producing Throughput. Expose breached features for stop/re-date decisions, flag repair-heavy footprints, and pace new starts on features inside their sunset window. A feature is tied to dated `@sunset YYYY-MM-DD [label]` source markers and CHANGELOG entry citing merged PR or SHA; count value only with that trace. Repair/failure demand remains distinct.

## Inputs and CLI
Live `--repo DIR`: git log (`--no-merges --name-only --short dates`) and scan sources for markers; root CHANGELOG.md. Offline: `--git-log FILE --sources FILE.json` where sources are `[{path,text}]`. Temp git repos/backdated commits in tests, no binary fixtures.

`node tools/sunset-clock/sunset-clock.mjs (--repo DIR | --git-log FILE --sources FILE.json) --as-of YYYY-MM-DD [--changelog FILE] [--due-window DAYS] [--json] [--fail-on-breach]`. Exit 0 success; 1 with fail-on-breach and PAST_SUNSET_UNTRACED; 2 usage/input error. JSON `{tool,asOf,dueWindowDays,summary,features[]}`.

## UI
Self-contained `index.html`, no network/build; picker loads JSON report. Tiles for breached without trace, due soon, repair-heavy, value merges and repair merges; severity-sorted table includes status, label/footprint, sunset/days, merge split/repair share, visible value count and last merge. No author data.

## Acceptance and limits
- Parse git log and files per commit; revert/fix classify repair, feature subjects value. Merge same-label footprints and keep earliest sunset.
- Changelog citing #N or SHA prefix marks customer-visible; bare number does not.
- Correct PAST_SUNSET_UNTRACED / PAST_SUNSET_REALIZED / DUE_SOON / OPEN; ignore commits after as-of; repairHeavy requires >=2 merges and repair share >=0.5.
- Temp-repo E2E and fail-on-breach exits as specified; malformed date exits 2 with YYYY-MM-DD message; `node --check` and `node --test tools/sunset-clock/test/` pass.
- Limits: file footprints over-attribute shared files; prose-only changelog, commit dates (not deploy dates) can miss evidence.

**Distinct from:** #44 inventory age, #21 value ledger, #70 changelog claim reconciliation, #83 defect-origin chain.

