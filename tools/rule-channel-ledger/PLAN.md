# Implementation Claim & Plan: `rule-channel-ledger`

- **Issue:** #149 (https://github.com/kesor/islo-hackathon/issues/149)
- **Title:** [micro-tool] rule-channel-ledger: Correction Channel Ledger: do prose rules or executable checks stop the repeat?
- **Branch Mutex:** `tool/rule-channel-ledger`
- **Claimed At:** 2026-12-31T21:20:42Z
- **Claimed By Run:** `01a2cdf9-6066-7354-ab85-b7f406c61a37`

## Specification

# Correction Channel Ledger

**Title:** Correction Channel Ledger: do prose rules or executable checks stop the repeat?  
**CRT:** C20, C21, E10, E11, E8

## TOC mechanism and customer value

Compare recurrence of codified corrections across prose-rule and executable-check channels. Direct improvement effort toward the channel that stops repeats, reducing reviewer rebuild effort and failure demand. Each recurrence is a repair commit consuming review/CI without changing customer output; monthly windows compare recurrence-hit commits with all commits.

## Inputs and CLI

Git history from `git log -p --unified=0` or pre-parsed commits JSON using `--from-json`; tests use temporary git repo/inline commit objects. Output never includes authors. Command `node tools/rule-channel-ledger/rule-channel-ledger.mjs --repo PATH [--since DATE] [--horizon-days N] [--min-sample N] [--from-json FILE]`. JSON schema `rule-channel-ledger/v1`: asOf, horizonDays, commits, channels.prose/check (events, measurable, recurred, unmeasurable, censored, recurrenceRate), verdict and monthly windows. Exit 0 success, 2 unknown argument.

## Planned UI and acceptance

Not built: planned single self-contained HTML, side-by-side recurrence bars with measurable counts, monthly stacked channel events and recurrence-hit line, verdict with minimum sample; loaded/pasted JSON, no external scripts. Criteria: 4 prose events/2 repeats gives .5; events whose horizon exceeds newest commit censored/excluded; either channel below min sample => insufficient-evidence; gap >=.2 chooses prose/check leaking, lower gap no-channel-difference; temporary repo output has correct schema and no author names/emails; node --test passes with no dependencies.

