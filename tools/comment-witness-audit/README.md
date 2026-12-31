# Unwitnessed Workaround Ledger

Workaround comments can become permission to copy accidental complexity (C20), spreading risk and consuming review capacity (E10, E11). The ledger makes the most widely copied unwitnessed markers the drum; the witness gap is the buffer, and a threshold on new unwitnessed markers provides a rope. Potential fix/revert touches show failure demand that competes with customer-value flow (U15). This is a heuristic, not a revenue measure or proof of causation.

Requires Node.js and, for live scans, Git. No dependencies or person-level metrics.

```sh
node tools/comment-witness-audit/cli.mjs --demo
node tools/comment-witness-audit/cli.mjs --repo . --since main --max-commits 500 --json
node tools/comment-witness-audit/cli.mjs --repo . --html report.html
node --test tools/comment-witness-audit/test.mjs
```

Open `index.html` for the embedded sample, or the generated report for your data. Filter paths with `/`, navigate with `j` and `k`, and select with Enter. `--fixture FILE` reads a JSON fixture; `--patterns FILE` supplies a JSON array of case-insensitive JavaScript regex strings, replacing the defaults (`workaround`, `hack`, `temporary fix`). `--help` lists options. Exit codes are 0 for success, 2 for invalid input or unreadable data, and 3 when the number of unwitnessed markers exceeds `--fail-on-unwitnessed N`.

## Interpretation and limits

A marker is an added comment line matching a pattern, grouped by its normalized text after removing `witness: path/to/file`. A witness is a repository-root-relative file path following that syntax and present in the HEAD tree, for example `// workaround: retry witness: test/retry.test.js`. It is evidence of a linked artifact, not proof that the artifact tests the workaround. Copies are later matching additions (one per commit and path), not verified copy/paste. The first occurrence in the scanned history is the origin; restricted history can misclassify it. A marker's witness comes from its origin. Deletions and moved or edited comments do not remove historical copy events. Git scans non-merge patches; unusual quoted Git paths, binary files, and nonstandard comment syntax may be missed.

For an unwitnessed marker, a later commit with `fix` or `revert` in its subject touching a copied path is a potential failure touch. `failure_touch_share` is the number of distinct such commits divided by all scanned commits, or `null` when no commits were scanned. This is an association, not confirmed rework; multiple markers can share a touch. Witness share is witnessed markers divided by all markers, or `null` when empty. A fixture contains `tree` (HEAD file paths) and chronological `commits`, each with `id`, `subject`, and `changes` containing `path` and added `line`. Only commit IDs, paths and marker text are emitted; authors are not collected. Commit IDs and source text may still be sensitive.
