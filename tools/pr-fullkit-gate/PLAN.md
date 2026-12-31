# Implementation Claim & Plan: `pr-fullkit-gate`

- **Issue:** #32 (https://github.com/kesor/islo-hackathon/issues/32)
- **Title:** [micro-tool] pr-fullkit-gate: Pre-review full-kit gate for pull requests
- **Branch Mutex:** `tool/pr-fullkit-gate`
- **Claimed At:** 2026-12-31T12:06:33Z
- **Claimed By Run:** `01a2cbfe-818d-7601-94f9-6f73192164b9`

## Specification

# Pre-review full-kit gate for pull requests

- **Slug:** `pr-fullkit-gate`
- **CRT nodes:** E15, U13, E7, E8, C20

## TOC mechanism and customer value

Subordinate review capacity (the constraint) to a kit check. A PR enters review only when intent, test delta, fresh evidence, and blast radius are present, removing failure demand from bounced reviews before it reaches the constraint. Ready PRs citing a ticket or outcome count as value-linked, making review slots visibly traceable to customer work.

## Inputs and fixture

Consume a JSON snapshot from existing artifacts (`glab mr view -F json`, git log, CI API): `prs[]` with `iid`, `title`, `description`, `head_sha`, `commits[{sha,committed_at}]`, `checks[{head_sha,status,completed_at}]`, and `files[{path}]`. Fixture `fixtures/snapshot.json` has ready, thin-and-untested, and stale-evidence PRs.

## CLI contract

`node bin/fullkit.mjs <snapshot.json> [--format=text|json] [--strict]`. Exit 0 normally, 1 with `--strict` if any PR is not kit-complete, and 2 for usage errors.

## HTML UI

Not built. Provide one self-contained HTML file with JSON file input, one row per PR with four check chips and reasons, and a queue bar for kit-complete share. No author column, per-person aggregation, or network calls.

## Acceptance tests

- A complete PR with tests, fresh check, and named component is ready and value-linked.
- Thin intent and missing test delta hold the PR with the corresponding reasons.
- A check older than the last commit is stale evidence; missing passing check on head is reported.
- Rollup and output contain no author, login, or assignee fields.
- Docs-only change passes test delta.
- `--strict` exits 1 on the fixture.

