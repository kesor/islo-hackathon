# Scope Drift Gate

Compare the vocabulary in an MR's existing title, linked issue IDs and titles, and commit subjects with the areas touched by its diff before requesting review. E15 (incomplete review kit) creates U13 review rework; extra scope also raises E7/E8 cognitive rebuilding costs. Surfacing undeclared files for clarification or splitting protects review capacity and can improve GUIDE §7 rolled throughput yield.

## Run

Requires Node.js 18 or later; no dependencies. From the repository root:

```sh
node tools/scope-drift-gate/cli.mjs --demo
node tools/scope-drift-gate/src/cli.mjs tools/scope-drift-gate/fixtures/mr-split.json --format md
node tools/scope-drift-gate/cli.mjs tools/scope-drift-gate/fixtures/mr-ready.json --history tools/scope-drift-gate/fixtures/batch-history.json --out report.json
node --test tools/scope-drift-gate/test.mjs
```

`--json` selects JSON, the default; `--help` shows usage. Exit codes: 0 ready, 1 split, 2 needs-intent, 3 invalid input or options. Open `ui/index.html` directly in a browser, paste an MR artifact or load a JSON file, and select Run. Tab and Enter operate controls; Escape clears. Both interfaces use the same engine.

## Input and interpretation

Supply an MR object with `iid`, string `title`, `linked_issues` (objects with `id` and `title`), `commits` (objects with `sha` and `subject`), and `files` (objects with `path`, nonnegative integer `added` and `deleted`). An optional `area_map` maps path prefixes to area names; the longest matching path-component prefix wins. Unmapped files use their first path segment. Author or reviewer keys anywhere are rejected, with their key path. The tool reads existing artifacts; it requires no new fields or tags.

Terms are lowercased alphanumeric tokens of at least three characters after removing common stopwords (listed in `src/gate.js`). Area tokens match a declared term exactly, or by either-direction prefix when both are at least four characters. Results are sorted; a file in an undeclared area is a pull-out candidate. With no meaningful terms and no linked issue, the verdict is `needs-intent`; otherwise undeclared areas yield `split`, and no undeclared areas yield `ready`. An issue link alone avoids `needs-intent` but does not declare unrelated areas. Zero changed lines produces zero share.

Optional history is an array of the same objects with `merged_at` ISO timestamps including a timezone. It groups by UTC Monday and reports verdict counts and line-weighted undeclared share. Output contains no clock-derived data. This is a vocabulary heuristic: it can miss synonyms and match unrelated words, so examine candidates before splitting. Declared lines are not proof of customer value, and undeclared lines are a proxy for possible failure demand, not a measured defect or revenue amount. Linked issues can connect work to customer demand, but a link alone does not establish an outcome. This gate complements rather than replaces kit-claim-resolver or blast-radius-understatement; it never scores people.
