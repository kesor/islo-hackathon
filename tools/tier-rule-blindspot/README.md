# Tier Rule Blindspot

Path-only review tiers can miss high-risk content placed in a low-tier path. This tool counts marker-matching **added lines** whose highest path tier is below high. It helps find policies to investigate; it does not establish that a change is unsafe or that a review was skipped.

## Run

Requires Node.js and, for repository input, Git. No packages or network are needed.

```sh
node tools/tier-rule-blindspot/cli.mjs --demo
node tools/tier-rule-blindspot/cli.mjs --rules tools/tier-rule-blindspot/fixtures/rules.json --fixture tools/tier-rule-blindspot/fixtures/changes.json --min-changes 2
node tools/tier-rule-blindspot/cli.mjs --rules tools/tier-rule-blindspot/fixtures/rules.json --git . --since 2026-01-01 --until 2026-12-31
node --test tools/tier-rule-blindspot/test.mjs
```

Output is always JSON (`--json` is accepted for scripting); `--help` describes the interface. Usage, input and rules errors exit 2. Open `index.html` directly and paste the JSON to view it offline.

## Data and rules

The fixture is an array of `{sha, committed_at, subject, files}`, where files contain `{path, added_lines}` and `added_lines` is an array of strings without patch prefixes. The Git adapter reads first-parent history and first-parent merge diffs, including the initial commit; date filters use Git's `--since` and `--until` semantics. It does not inspect deleted lines, binary content, commits omitted by first-parent history, or pull-request metadata. Use a repository and date range representing what reached the target branch. Large logs are limited to 128 MiB.

Rules specify `default_tier`, `path_rules` (`glob`, `tier`), `content_markers` (regex strings), and an optional `customer_link_pattern` (regex string). Tiers are `low`, `medium`, `high`; the highest matching tier including the default applies. `*` spans characters within a path segment; `**` spans segments, and `**/` also matches zero directories. Patterns are anchored to the entire path. Marker and customer patterns are JavaScript regular expressions matched case-insensitively. Customer linkage is a subject-pattern proxy, not proof of a customer outcome; choose a pattern matching existing machine-readable references in your commit subjects. Without a customer pattern, none are marked linked.

Every matching added line in a non-high path is one blind-spot line. A line matching multiple markers counts once. `customer_linked_share` is linked added lines / all added lines; `customer_linked_blindspot_share` is linked blind-spot lines / all blind-spot lines. A zero denominator produces `null`. For the fixture these are 4/6 = 0.6667 and 2/2 = 1 respectively. Two blind-spot lines cannot yield a share of 0.6667 under per-line counting, so both measures and their counts are exposed instead of conflating them. Monthly windows group by the recorded commit date's calendar month. `min_changes` counts commits (default 1), not lines; once the minimum is met, any blind-spot line triggers the blind-spot verdict. Exact paths in `suggested_path_globs` are review candidates, not automatic policy edits; inspect wildcard characters in filenames before use.

## Constraint and customer value

R1/R3/R6/R7 describe the uniform gate and tiering conflict: path rules can save review capacity but miss risky content, while U6 warns that a nominal control can create false confidence. E14/E11 connect uninspected merged changes to defect escape. Reviewing recurring blind spots can improve the gate without imposing the same expensive review on every change. Customer-linked shares make visible how much potentially affected work carries a customer reference, so teams can weigh added queue delay against risk. This is a flow and policy signal, never an individual score.
