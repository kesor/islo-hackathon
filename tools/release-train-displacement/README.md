# Release Train Displacement Meter

This tool connects C19 (untraced customer outcomes) and U15 (activity without customer throughput) to R13 (unpaced starts) and E50/E51 (inventory and overproduction). When a shared release lane carries repairs while customer-linked value waits, the measured overlap can reveal a rework constraint. Reduce failure demand upstream before releasing more work into that lane. Counts describe work and releases, never people.

## Run

No dependencies beyond Node.js. `node tools/release-train-displacement/cli.mjs --demo` runs the sample; add `--json` for machine-readable output. The full interface is:

```
node tools/release-train-displacement/bin/rtd.mjs --history history.json --from-tag v1 --to-tag v3 --changelog CHANGELOG.md --format json --out result.json
```

Use `--history -` for stdin or a Git repository directory (or `git` for the current repository) for first-parent history. Git commits require an `Approved-at: 2026-01-02T12:00:00Z` trailer; merge time comes from the commit timestamp, PR ID from `#number` in the subject or the commit hash, and customer links from `Refs:` trailers. Git alone cannot provide actual review approval times without those existing machine-readable records; it fails rather than invent them. A changelog can link a PR by `#number`. The changelog is treated as a whole, so use the relevant release notes as input.

JSON has `tags` (ordered `{name,date}` objects) and `prs` (`pr`, `subject`, `approved_at`, `merged_at`, `trailers`). Times must be ISO 8601 with an explicit timezone; comparisons are UTC. Tags are release cut timestamps, strictly increasing. PRs are assigned by merge time to `(previous cut, cut]`. Subjects containing revert, hotfix, or repair classify as failure; other subjects are value. `Refs:` trailers link value to customers. The optional changelog matches a PR number. Class is derived, not trusted from input. A linked value PR is displaced if a failure in the same release merged strictly after its approval and at or before the cut. Ratios divide displaced by linked value; clear < 0.2, watch < 0.5, otherwise rework-constrained.

Displaced customer hours sum each displaced linked item's full approval-to-cut wait. This is an exposure proxy, not measured lane occupancy, incremental time lost, or proof that a failure caused a delay. Concurrent item waits count separately. Unlinked items are counted as value but excluded from the ratio and hours. Exit 0 means analysis succeeded with linked value, 2 means invalid input/tag, and 3 means no linked value in the selected releases (output is still written). Results include PR identifiers for inspection, never person fields.

Open `index.html` directly in a browser and drop a history JSON file to inspect all release intervals. Arrow keys move through releases and Enter lists PR IDs. All processing stays on the device; the page makes no network requests.

Run `node --test tools/release-train-displacement/test.mjs` (or `node --test tools/release-train-displacement/test/*.test.mjs`).
