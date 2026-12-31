# Intent–diff gap

This pre-review gate compares declared paths with the changed files of each PR. Only aligned PRs are released; other classes are held back for scope correction before consuming review capacity. The report compares historical outcomes for those two groups.

## Run

Requires Node.js; no dependencies or build step for use. From the repository root:

```sh
node tools/intent-diff-gap/cli.mjs --demo
node tools/intent-diff-gap/cli.mjs analyze input.json --json --html report.html --fail-on-gap
node tools/intent-diff-gap/cli.mjs --help
node --test tools/intent-diff-gap/test.mjs
```

The equivalent specification entry point is `node tools/intent-diff-gap/src/cli.mjs analyze input.json`. `--json` prints machine-readable results; `--html` writes a standalone report. `--fail-on-gap` returns exit code 2 if any PR is held back. Exit 0 indicates success, 64 invalid usage, 65 invalid or unreadable input, and 1 a report write error. Open `index.html` directly for a standalone interactive report; choose an existing JSON export, or use the built-in sample. All processing stays on the device. After changing shared analysis code or fixture data, regenerate the page with `node tools/intent-diff-gap/src/build-ui.mjs`.

## Input and classification

Input is a JSON array, or an object with a `prs` array. Each PR needs `id` (nonempty string or finite number), `files` (array of nonempty path strings), `intent` (null, missing, or an object with a `paths` array), and `change_requests` (nonnegative integer count of review change-request rounds). Extra fields, including author data, are ignored. `fixtures/prs.json` is synthetic sample data; adapters can produce the same shape from existing PR and review artifacts, without a separate filing form. The tool does not query a hosting service or infer intent from prose.

Matching is case-sensitive and literal, with no globbing or path normalization: a declared path ending in `/` matches changed paths beginning with that prefix; every other entry matches exactly. Each declared path must match at least one changed file, and each changed file must be covered by at least one declared path. Overlapping entries are allowed.

- **no-intent:** intent is null, missing, or has no paths (even if the diff is empty).
- **aligned:** all files are covered and all declared paths match a file.
- **under-declared:** at least one file is uncovered, with no unused declared path.
- **over-declared:** at least one declared path is unused, with no uncovered file.
- **mismatched:** both uncovered files and unused declared paths exist.

The categories are mutually exclusive. The report lists uncovered files and unused paths as reasons. Empty cohorts have null rates, displayed as a dash.

## Flow interpretation

E15 describes work entering review without a full kit. A scope gap can contribute to review bounce (U13), which consumes scarce review capacity and forces reviewers to rebuild context (E7 and E8). This gate exposes the gap before review and can help teams protect the constraint. It measures queues and PRs, never individuals.

Yield here is the fraction of PRs with zero change requests, for all arrivals and separately for released and held-back cohorts. Bounce rate is the fraction with at least one change request in a class. The receipt sums historical change-request rounds associated with held-back PRs, alongside all rounds. These are descriptive, not proof that a gate would have prevented those rounds; change requests may have other causes, and aligned scope does not prove intent or correctness. Better review yield can free capacity for merged customer-facing changes, but customer outcomes and revenue require separate evidence.
