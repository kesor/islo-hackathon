# Implementation Claim & Plan: `shipped-defect-dwell`

- **Issue:** #147 (https://github.com/kesor/islo-hackathon/issues/147)
- **Title:** [micro-tool] shipped-defect-dwell: Shipped Defect Dwell: customer-exposed defect-days per release, beside the value that shipped in the same releases
- **Branch Mutex:** `tool/shipped-defect-dwell`
- **Claimed At:** 2026-12-31T21:20:30Z
- **Claimed By Run:** `01a2cdf9-6066-7354-ab85-b7f406c61a37`

## Specification

# Shipped Defect Dwell

**Title:** Shipped Defect Dwell: customer-exposed defect-days per release, beside the value that shipped in the same releases  
**CRT:** C19, U15, R13, E50, E51

## TOC mechanism and customer value

Release tags are customer-visible drum beat. For each defect fix, locate first release containing origin commit and first release containing fix; span is customer-exposed dwell. Per release report live defects and value commits. Rising exposed-defect share with flat customer-linked commits indicates flow spent on repair rather than revenue; release integrity is the constraint.

## Inputs and CLI

Commits NDJSON: `sha`, `date`, `subject`, trailers (`Customer-Request?`, `Fixes?`, `Reverts?`), `paths`; author/email/name keys are rejected. Releases JSON: `{tag,date,shas[]}`. Optional zero-dep blame extractor finds origins from removed lines at fix^ and emits no authors. Golden fixture `expected-report.json`. Command `node tools/shipped-defect-dwell/bin/shipped-defect-dwell.mjs --commits <file> --releases <file> [--as-of YYYY-MM-DD] [--threshold-days 14] [--format text|json]`. Exit 0 report, 2 invalid input/date/author key/unknown SHA. Output defects (fix/origin SHA, release endpoints, dwell, exposures, threshold), releases (tag/date/value commits/live defects/defect days), summary (exposed defect days, customer-linked exposed-release share, unreleased/open defects).

## UI and acceptance

Single self-contained `tools/shipped-defect-dwell/index.html`, file input/pasted JSON, per-release value/live-defect bars and threshold-colored timelines with dashed as-of line, keyboard table fallback, dark mode, no names. Golden output byte deterministic; unknown origin excluded from exposed days and counted unreleased; open fix has null fixed release and runs through as-of; revert origin is reverted SHA; reject author-like keys and unknown SHAs; HTML and JSON omit author/email/name; HTML totals match JSON; node --test with no npm dependencies.

