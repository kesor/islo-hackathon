# CRT Evidence Overlay

Compare pre-registered causal predictions with monthly signals in a local Git repository. C20 tests the share of commits with both a configured agent trailer and workaround pattern; C21 can track agent-marked commit share. E11 uses defect-pattern commit share as a proxy for failure demand, displayed alongside customer-linked commit share. E10 requires a review export and is explicitly no-data: Git alone cannot establish review outcomes. These proxies do not prove causation, escaped defects, or customer outcomes. Check contradicted and no-data claims when revising the tree, before allocating scarce review capacity. Linking customer demand separately helps avoid mistaking engineering activity for customer value.

## Run

Requires Node.js and Git; no installation or network needed.

```sh
node tools/crt-evidence-overlay/cli.mjs --demo
node tools/crt-evidence-overlay/cli.mjs --repo /path/to/repo --claims /path/to/claims.json --out /tmp/evidence --since 2024-01-01 --until 2024-12-31
node --test tools/crt-evidence-overlay/test.mjs
```

`bin/crt-evidence.mjs` accepts the same options. `--json` prints the result; `--help` lists options. Open `ui/index.html` (or `index.html`) locally and select or drop the generated `crt-evidence.json`. `--diagram /path/to/diagram.json` writes an annotated copy under the output directory; the source is read only. Node IDs must appear as distinct tokens in a diagram node's label, header or text.

## Claims and interpretation

See `fixtures/claims.json`. It is a template: replace `FIXTURE_FIRST_COMMIT` with the repository's full root commit SHA **before** measuring. The registration commit must be an ancestor of the first commit on the selected branch. This strict rule prevents changing predictions after observing the history, but a SHA alone cannot prove the contents or date of registration; retain the claims file in an independent trusted record. Fixture creation prints its root SHA for experiments. Each claim declares `node`, `metric`, regex `patterns`, `window: "month"`, `min_windows`, `direction`, positive `min_slope_per_window`, and `registered_at`. `agent_workaround_share` also uses `agent_trailers` regexes matched against individual commit-message lines. `agent_share` uses these patterns (or `patterns` if omitted); `pattern_share` matches commit messages and changed paths. Top-level `customer_patterns` matches messages or changed paths. Patterns are case-insensitive JavaScript regular expressions. Configure these from existing conventions, not extra engineer forms.

The denominator is all commits on the default branch, including merge commits and reachable side-branch commits; this is not a count of merged pull requests. The default branch is local `origin/HEAD`, then local `main`, `master`, or HEAD. `--until` defaults to the selected branch's HEAD committer date; `--since` defaults to its earliest commit date. Dates are inclusive, UTC committer dates. Only months containing commits enter the analysis; slope denominators reflect elapsed calendar months, including gaps. Partial boundary months remain partial. Each share is matched commits divided by all commits in that month. Customer-linked share is a pattern-based proxy, not validated customer value.

For at least `min_windows` observed months, the tool computes Mann–Kendall S and the median of pairwise slopes (Theil–Sen). Matching sign and threshold yield supported; the opposite sign and threshold yield contradicted; otherwise the result is insufficient-data. Unsupported metrics are no-data regardless of window count. These are descriptive thresholds, not significance tests. The JSON and report contain aggregate counts, no names, emails, or commit messages. Never use this tool to rank individuals.

The deterministic fixture is created by `node tools/crt-evidence-overlay/fixtures/make-fixture.mjs` (add `--mirrored` to reverse C20). It creates a temporary repository with fixed commit identities and dates; no changes are made to the input repository.
