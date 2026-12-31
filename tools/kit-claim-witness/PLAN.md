# Implementation Claim & Plan: `kit-claim-witness`

- **Issue:** #282 (https://github.com/kesor/islo-hackathon/issues/282)
- **Title:** [micro-tool] kit-claim-witness: Kit Claim Witness: does each verification claim a review request makes have a successful CI record on the head the reviewer will read?
- **Branch Mutex:** `tool/kit-claim-witness`
- **Claimed At:** 2026-12-31T23:23:56Z
- **Claimed By Run:** `01a2ce6a-9396-7145-aaa3-1d61ff34f335`

## Specification

# Kit Claim Witness

**Slug:** `kit-claim-witness`  
**Title:** Kit Claim Witness: does each verification claim a review request makes have a successful CI record on the head the reviewer will read?  
**CRT nodes:** E15 -> U13 (failure demand in review: PRs enter review without verification proof); E7 / E8 (reviewer rebuild cost and rework from unverified claims); GUIDE s7 rolled throughput yield (round-1 pass rate at the review station)

## TOC mechanism

Review capacity is the constraint. A review request whose declared verification was never witnessed by CI on the reviewed head sends the constraint an item likely to bounce. Measure witnessed versus unwitnessed declared claims per PR and compare first-round yield across cohorts. Surface unwitnessed requests as holds for the author to finish, so the reviewer queue receives only witnessed kits. Name missing claims so authors can close the gap before requesting review.

## Customer value link

Round-1 approvals of witnessed kits are the value-demand flow that reaches release. Bounces on unwitnessed kits are failure demand that consumes the constraint without adding customer value. Report first-round yield and release-bound merges per cohort so the team can see whether kit discipline converts review capacity into shipped change.

## Inputs and fixtures

Input JSON: `{prs: [{id, state: open|merged|closed, area, head_sha, body, opened_at, rounds: [{decision: approved|changes_requested|commented, at}]}], ci_runs: [{pr_id, name, head_sha, conclusion: success|failure|cancelled, completed_at}]}`. Do not read author, reviewer, or login fields; drop any such key and never echo it.

Claims are lines inside a `## Verification` section matching `^- verify: (.+)$`. Normalize by trimming, lowercasing, and collapsing whitespace. A claim is witnessed if a CI entry has the same `pr_id`, the PR's `head_sha`, a normalized name equal to the claim, and conclusion `success`.

Kit statuses: `no-claims`; `witnessed` (at least one claim, all witnessed); `unwitnessed` (any claim not witnessed).

Fixtures:

- `fixtures/sample-prs.json`: 12 PRs covering each kit status, a stale-head CI run, a name-normalization case, an open PR, and a PR with an extra author key that must be dropped.
- `fixtures/expected.json`: hand-computed cohort counts and yields for the sample.

Per cohort report `n`, `merged`, `first_round_yield` (approved on `rounds[0]` divided by closed-or-merged PRs with at least one round), and `mean_rounds`. Exclude open PRs from yield denominators and list them as holds.

## CLI contract

`node tools/kit-claim-witness/cli.mjs --prs <prs.json> [--as-of <ISO8601>] [--format json|text] [--out <file>]`

Read only the `--prs` file. Write only to `--out` when given. No network, environment variables, or child processes. Use Node.js standard library only; pure library in `lib/witness.mjs` has no DOM or I/O, CLI in `cli.mjs`.

JSON keys: `as_of`; `cohorts` (`witnessed`, `unwitnessed`, `no-claims`, each with `n`, `merged`, `first_round_yield`, `mean_rounds`); `holds: [{pr_id, area, unwitnessed_claims}]` for open PRs only, sorted by `pr_id`; `totals: {prs, claims, witnessed_claims, unwitnessed_claim_rate}`. Exit 0 on success, 2 on invalid input (stderr names file and first failing field). Keys and rows sorted. Identical input and `--as-of` give byte-identical output; without `--as-of`, use latest `completed_at` in input.

## HTML UI

`tools/kit-claim-witness/ui.html` is a single self-contained file with inline CSS/JS and no external scripts, fonts, or URLs; it works over `file://`. Load `prs.json` by file input or drop. Show three cohort cards with inline SVG yield bars, a holds table, and unwitnessed claim rate. Inline the library code; no module fetch. Table is keyboard accessible with visible focus. Support light and dark via `prefers-color-scheme`.

## Acceptance tests

1. Claim `npm test` with CI run name `npm test`, same `pr_id` and `head_sha`, conclusion `success` is witnessed.
2. Same claim with CI run on older `head_sha` is unwitnessed.
3. Claim `  NPM   test ` matches run name `npm test` after normalization.
4. PR with no Verification section has status `no-claims` and is excluded from unwitnessed rates.
5. First-round yield uses only `rounds[0]`; open PRs are excluded from yield denominators and appear in holds.
6. An author key in input never appears in output and does not change any metric.
7. Identical input and `--as-of` produce byte-identical JSON across two runs.
8. Malformed JSON or missing `prs` array exits 2 and names the file in stderr.
9. On `fixtures/sample-prs.json`, output equals `fixtures/expected.json` exactly.
10. `ui.html` contains no `src=` pointing to a URL and no `http` string outside comments.

