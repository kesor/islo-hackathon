# Kit Claim Resolver

Resolve explicit, machine-checkable PR assertions before the review queue. This exposes incomplete full kits (E15) before they create review rework (U13) and repeated context rebuilding (E7/E8). Fix recurring claim causes in templates or generating checks to protect the review constraint and accelerate customer outcomes, not individual output. Open customer-request links also separate customer-linked yield from the overall yield; they are not proof of an outcome.

No dependencies, network calls, manual forms, or person-level measures. Supply packets assembled from existing PR, diff, CI and tracker artifacts. Author fields are ignored and never copied into output.

## Run

```sh
node tools/kit-claim-resolver/cli.mjs --demo
node tools/kit-claim-resolver/cli.mjs --demo --json > report.json
node tools/kit-claim-resolver/bin/kit-claim-resolver.mjs --packets packets.json --tracker tracker.json --window-days 30 --format json --ceiling 0.8 > report.json
node --test tools/kit-claim-resolver/test.mjs
node --test tools/kit-claim-resolver/test/*.test.mjs
```

Open `index.html` or `ui/index.html` directly in a browser and select the exported JSON. Column headings sort the table; PR links open claim details. A ceiling is a minimum acceptable yield: a yield below it exits 2; missing yield does not breach it. Successful runs exit 0, invalid input exits 1. Markdown output is available with `--format md`.

## Input and grammar v1.0

Inputs are JSON arrays. Each PR packet has a unique `id`, string `title`, `body`, `head_sha`, ISO-compatible `opened_at`, array `changed_files` (paths or objects with `filename`/`path`) and array `ci_runs`. Packets may also include `base_sha`, `review_rounds`, and `labels`; these are not used in claim resolution. Each CI run may have `tests` as an object with numeric `passed`, a numeric count, or an array of such records. A test count resolves if any record matches. This tool does not infer CI success or evidence freshness; consume separate freshness verdicts upstream. Tracker records have integer `number`, string `state`, array `labels`, and optionally `title`. Labels can be strings or objects with a `name`.

Case-insensitive patterns apply to title and body. Each occurrence is a separate claim:

| Class | Recognized example | Resolves when |
| --- | --- | --- |
| ADDS_TESTS | `Adds tests` | A changed path looks like a test file or is in a test directory. |
| CLOSES | `Closes #12` | Tracker issue 12 exists and is open. An open issue labelled `customer` or `customer-request` makes the PR customer-linked. |
| VERIFIED_ON | `Verified on abcdef1` | The 7–40 digit hexadecimal SHA is a prefix of the head SHA. This checks identity, not CI freshness. |
| FILE_REF | ``File: `src/widget.js` `` | The exact path occurs in changed files. |
| COUNT_CLAIM | `12 tests passed` | A CI test record has that passed count. |

Other prose is ignored. A missing tracker makes closing claims dangling, with a trust flag recording that no tracker was supplied. The test-file naming heuristic and fixed grammar can miss meaningful claims; a resolved claim is not proof of complete review readiness. Do not put sensitive information in claim text or PR IDs, since these are included in the report.

The optional window ends at the latest packet's `opened_at`, inclusive, and begins N days earlier, inclusive. This makes the report a pure function of input rather than the clock. Round-0 yield is clean PRs divided by PRs with at least one recognized claim; unverifiable PRs are excluded and counted separately. Customer-linked yield uses the same rule for customer-linked PRs. Empty denominators are `null`. Dangling percentage uses claims, not PRs. Causes count claim occurrences and list up to three distinct PR IDs in deterministic order. Results describe the supplied data only.
