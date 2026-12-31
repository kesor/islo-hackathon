# Kit Gap Yield: first-round review yield stratified by missing pre-review kit element

## CRT nodes
E15, U13, E7, E8

## TOC mechanism
Review capacity is the constraint. PRs that arrive without intent, test-delta evidence or blast-radius scope consume constraint hours in avoidable change-request rounds. The tool measures first-round yield per kit profile and attributes lost yield per missing element, so upstream preparation can be subordinated to the review constraint.

## Customer value link
Reports landed PRs per review hour consumed rather than PRs opened, so output that only inflates the review queue appears as lost yield.

## Inputs and fixtures
JSON with `prs[]`: `id, title, body, opened_at, head_sha, changed_paths, ci[{head_sha,name,conclusion}], reviews[{state,submitted_at,body}], landed_at`. Author and reviewer fields are dropped at load. Fixtures: `clean-kit.json` (expected first-round yield 0.92), `missing-intent.json`, `no-tests.json`, `empty.json`, `malformed.json`.

## CLI contract
`node tools/kit-gap-yield/kit-gap-yield.mjs --input <file|-> [--format md|json] [--out <file>] [--since YYYY-MM-DD] [--until YYYY-MM-DD]`

Node 20+, built-ins only. JSON schema `kit-gap-yield/v1`. Exit 0 success; 1 unexpected error; 2 malformed input, names PR id.

## HTML UI
`tools/kit-gap-yield/index.html`, self-contained: profile bar chart of first-round yield; per-element lost-yield table; gate-hold toggle greying kit-incomplete PRs with review hours held back.

## Acceptance tests
Clean kit yields 0.92 and zero per-element lost yield; missing intent attributes lost yield to intent with keyword hit rate >0.8; no tests attributes to `delta_evidence`; empty input exits 0 with empty table; malformed input exits 2 naming PR id; output has no author/reviewer/login/user keys; adding a PR changes only its profile count; repeated runs byte-identical; HTML loader matches CLI clean-kit yields.
