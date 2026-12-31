# Variant Escape Census

A correction becomes useful constraint protection when its check catches later variants. Agent-copied workarounds (C20/C21) can re-enter the review queue (E10/E11), adding reading and context rebuild costs (E7/E8); this census exposes candidate matcher gaps so teams can recover review capacity and assess customer-linked shipment (U15). These are leading signals, not proof of defects, customer outcomes, or causal savings. No individual metrics are collected.

## Run

Requires Node.js, no dependencies. Open `index.html` directly for an offline interface; use the built-in example or select the three JSON exports. No server or network is required.

```sh
node tools/variant-escape-census/cli.mjs --demo
node tools/variant-escape-census/cli.mjs --demo --json
node tools/variant-escape-census/bin/census.mjs --corrections corrections.json --checks checks.json --history git-history.json --window-days 90 --format json --out report.json
node --test tools/variant-escape-census/test.mjs
```

`--help` describes options. Markdown is the default; JSON is deterministic for the same input order. Exit 0 means all checks have at least one in-scope recurrence; 3 means at least one has none (the ratio is `null`, not zero); 2 means invalid data, options, or an author-bearing record. Output is still produced on exit 3. Supply exports generated from existing review, check and merged git artifacts; no extra review forms are needed.

## Input schema

Each file is a JSON array, as illustrated by `fixtures/`. IDs are unique within each file; unknown fields are ignored except author fields, which are rejected recursively with the record ID.

- Corrections: `{ "id": "c1", "codified_at": "2026-01-01T00:00:00Z", "removed_lines": ["unsafeCall(user);"] }`. The timestamp is when the linked check landed. Each nonempty removed line is a separate candidate shape.
- Checks: `{ "id": "k1", "correction_id": "c1", "kind": "literal", "pattern": "unsafeCall(user)", "scope_glob": "src/**/*.js" }`. Kinds are `literal` (substring) and `regex` (JavaScript regex). Globs support `*`, `**`, and `?` over `/`-separated paths.
- History: `{ "id": "merge1", "merged_at": "2026-01-02T00:00:00Z", "release": "v1", "customer_linked": true, "gate_hours": 2.5, "files": [{ "path": "src/app.js", "added_lines": ["unsafeCall(account);"], "removed_lines": [] }] }`. Supply merged commits only. `gate_hours` is an optional nonnegative aggregate gate duration for that commit; missing values are counted separately. `customer_linked` indicates a machine-readable customer connection, not validated customer value. No author field is accepted.

## Interpretation and limits

For each check, added lines strictly after codification and up to and including the window end are eligible. A line is a recurrence when its token sequence contains a removed line's canonical shape. In-scope recurrences form the sample: escapes divided by caught plus escapes. Out-of-scope recurrences are listed separately. Each line counts once per check, even when several removed lines match; release escaped-line counts deduplicate across checks. Release share uses all supplied merged added lines in that release, including lines outside check windows; gate hours and customer-linked commit counts likewise cover all supplied commits. A missing gate duration is not zero evidence: check the missing count.

The language-neutral, single-line lexer replaces identifiers with `$ID` and string/numeric literals with `$LIT`, discarding whitespace and line/block comments. It does not parse language syntax, multiline comments, or establish semantic equivalence. Broad shapes can generate false positives, and multiline or differently structured mistakes can be missed. Matchers replay only the provided text pattern and glob, not actual lint/test configurations or historical runtime behavior. Inspect examples before changing checks; do not treat these counts as a defect rate or an assessment of people. A single recurrence suffices mathematically, but small samples are unstable; every displayed ratio includes its denominator.
