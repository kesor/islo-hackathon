# Source–Artifact Pairing Gate

Catch mismatches between declared sources and derived artifacts before review. E15 (missing full kit) creates U13 (review rework); generated text and unexpected repairs also consume reviewers' limited attention and rebuild time (E7/E8). Making pairing visible can protect the review constraint and leave more capacity for customer-value work. Replay distinguishes repair units (failure demand) from value units; it measures association, not causation or customer outcomes directly. It never reads authors or scores people.

Requires Node.js; no dependencies. From the repository root:

```sh
node tools/source-artifact-pairing/cli.mjs --demo
node tools/source-artifact-pairing/cli.mjs check --rules tools/source-artifact-pairing/fixtures/rules.json --git . --base main --strict
node tools/source-artifact-pairing/cli.mjs replay --rules tools/source-artifact-pairing/fixtures/rules.json --history tools/source-artifact-pairing/fixtures/history.json --out report.json
node --test tools/source-artifact-pairing/test.mjs
```

Open `index.html` locally and select the generated report. The file stays in the browser. `--help` lists all arguments. `--json` is accepted; output is always JSON. Check accepts `--files` pointing to a JSON string array or newline-separated paths. It exits 1 for violations only with `--strict`, 0 otherwise; malformed input and Git errors exit 2. Git check compares `--base` to `--head` (default HEAD).

Rules are a JSON array or an object with a `rules` array. Each rule has a unique `id`, a nonempty `sources` array, and an `artifact` glob (alternatively an `artifacts` array). Example:

```json
{"rules":[{"id":"docs","sources":["src/**/*.md"],"artifact":"dist/**/*.html"}]}
```

Globs match whole repository-relative paths: `*` and `?` do not cross `/`, `**` does, `**/` matches zero or more directories, and backslash escapes the next character (in JSON write it as `\\`). Each rule is evaluated across the whole change: artifact without any source is `orphan`, source without any artifact is `stale`. One source and one artifact anywhere in their respective globs satisfy the rule; this does not infer matching basenames or verify generated content.

History is a JSON array of `{ "id": "optional", "subject": "...", "date": "ISO date", "files": ["path"] }` units. Git replay uses commit subjects, commit dates and touched paths (including parent diffs for merge commits), with optional `--since`; these are commit units, not necessarily PR merges. Use a merge-level export when merge-level results are needed. The default case-insensitive repair subject pattern is `\b(fix|repair|revert|regression|bug)\b`; override it with `--repair-pattern`. Classification is heuristic. Each repair can be associated with multiple earlier value units only if it retouches at least one exact path within the inclusive horizon (default 30 days). Repair units are counted once in repair share; repaired value units are counted once in yield. Yield is value units without a matching repair divided by all value units; repair share is repair units divided by all units. Irrelevant changes are included in the paired comparison. Renames use the paths reported by Git, not inferred identity.

The report gives Wilson 95% intervals for each group's repaired fraction. A verdict requires at least `--min-n` (default 10) in **each** group and non-overlapping intervals with a higher unpaired rate; otherwise it reports insufficient sample or no clear separation. This is descriptive, not a controlled experiment. Recent units may have incomplete follow-up, `--since` can exclude relevant earlier changes, and subject matching can miss or misclassify repairs. Choose a completed observation window and validate findings before changing policy.
