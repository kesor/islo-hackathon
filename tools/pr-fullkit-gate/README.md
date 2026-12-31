# PR full-kit gate

Protect the review constraint from incomplete work. The gate uses an exported snapshot of existing PR, git and CI artifacts; it does not collect people metrics or require another form. Load `index.html` directly in a browser and select a snapshot, or run:

```sh
node tools/pr-fullkit-gate/cli.mjs --demo
node tools/pr-fullkit-gate/cli.mjs snapshot.json --json --strict
node tools/pr-fullkit-gate/bin/fullkit.mjs snapshot.json --format=text
node --test tools/pr-fullkit-gate/test.mjs
```

The CLI accepts `--format=text|json`, `--json`, `--demo`, `--strict`, and `--help`. It exits 0 normally, 1 when strict and any PR is held, and 2 for usage or input errors. The offline page makes no network requests. See `fixtures/snapshot.json` for the input shape: a `prs` array with `iid`, `title`, `description`, `head_sha`, `commits` (with `sha` and `committed_at`), `checks` (with `head_sha`, `status`, and `completed_at`), and `files` (with `path`). Dates must be parseable timestamps, ideally ISO 8601 with timezone; include all commits and checks needed to assess the current head. Extra fields are ignored and never emitted.

Four conservative signals determine readiness:

- **Intent:** description text, excluding headings and common labels, has at least 30 characters and five words. This is a heuristic, not semantic validation.
- **Test delta:** a changed path identifies a test/spec file or directory, or all changed files are documentation (`docs/` or `.md`, `.mdx`, `.rst`, `.txt`). An empty file list does not pass.
- **Fresh evidence:** a `success`, `passed`, or `pass` check on the exact head completed at or after the latest valid commit timestamp. Missing or invalid commit times prevent a pass; stale or missing head checks are reported.
- **Blast radius:** the description names a component or affected area under a `Component:`, `Blast radius:`, or `Affected area:` label or heading. Placeholder values do not pass.

A ready PR is value-linked if its description references an issue (`#123`, `ABC-123`, or an issue/ticket URL) or has a nonempty `Outcome:` or `Customer outcome:` line. Link detection is evidence of a reference, not proof of customer impact. Readiness rules are indicators from available artifacts, not guarantees of correctness; a human should interpret ambiguous cases. Keep the evaluator embedded in the standalone page in sync with `core.js` when changing rules; the test checks this.

## Constraint and customer value

Incomplete kits create avoidable review returns (E15 → U13), making reviewers repeatedly rebuild context (E7, E8). Checking the kit before review subordinates incoming work to scarce review capacity and leaves more capacity for meaningful feedback; explicit evidence can also surface missing automated checks before copied workarounds spread (C20). The ready-and-value-linked count makes the share of review-ready work connected to a ticket or outcome visible, rather than treating PR volume as customer throughput. It does not measure actual customer outcomes or individual performance.
