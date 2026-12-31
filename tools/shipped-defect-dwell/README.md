# Shipped Defect Dwell

Releases are the customer-visible drum. This tool compares customer-linked value with defect-days exposed in each release interval. In CRT terms, C19 and U15 describe missing customer outcome links; R13, E50 and E51 describe starts and output outpacing useful throughput. If exposed defects rise while linked value remains flat, investigate release integrity as a possible constraint and protect capacity for repair. These signals are not proof of revenue or causation.

## Run

Requires Node.js only. `node tools/shipped-defect-dwell/cli.mjs --demo` shows the fixture; add `--json` for deterministic JSON. For real data:

```
node tools/shipped-defect-dwell/bin/shipped-defect-dwell.mjs --commits commits.ndjson --releases releases.json --as-of 2026-02-01 --threshold-days 14 --format json
node --test tools/shipped-defect-dwell/test.mjs
```

Open `index.html` directly in a browser to load files or paste data locally. Nothing is sent to a server. The page embeds the same calculation engine as the CLI; the test checks parity. No individual metrics are collected.

## Input and interpretation

Each NDJSON line is a commit object with unique `sha`, `date` (YYYY-MM-DD), `subject`, `paths` (array of strings), and optional `trailers` object. `Customer-Request` marks customer-linked value; `Fixes` identifies the exact origin SHA, and `Reverts` identifies the reverted SHA (and takes precedence). Use `"Fixes":"unknown"` when the origin cannot be identified. Identity-like keys containing author, email, or name are rejected at any depth. Input must be extracted from existing commit and release artifacts; this tool does not infer origins itself.

Releases are an array of `{ "tag", "date", "shas" }` objects. Each `shas` array must list **all** known commits present in that release, not only the delta. Exact SHA references must exist in the commit input. Releases are sorted by date then tag; for ties, this order establishes first inclusion. Dates are UTC calendar days. Supply a fixed `--as-of` for repeatable results; otherwise today UTC is used. Releases after as-of are ignored in calculations. Invalid input, dates, identity keys, or unknown SHAs exit 2.

A defect starts at the first release containing its origin and ends at the first release containing its fix, or as-of if no fix release is visible. A fix and origin first released together have zero exposed days. Unknown or unreleased origins contribute no exposed days and are counted as unreleased; fixes not released by as-of are counted as open. Each exposed release interval runs from its date up to the next release or as-of; defect-days are live defects multiplied by interval days. Value commits are newly included commits with a customer request trailer, excluding fixes and reverts. The customer-linked exposed-release share is the fraction of releases with live defects that also introduced at least one value commit, or null if none were exposed. Threshold coloring uses strictly greater than the threshold. Unidentified defects, incomplete release membership, missing trailers, multiple deployment channels, and attribution uncertainty can understate or distort exposure; the calculation is a release-level proxy, not a measure of actual customer impact.
