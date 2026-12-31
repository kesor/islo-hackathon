# Tier-Split Evasion Detector

Linked auto-merged changes can cross a risk tier together while each remains below the human review boundary. This tool reveals clusters to investigate; a suspect is not proof of intent or a defect. It measures changes and queues, never people, and needs only existing merge metadata and numstat-like file counts.

## Run

Node 18 or later; no packages are required.

```sh
node tools/tier-split-evasion/cli.mjs --demo
node tools/tier-split-evasion/cli.mjs --help
node tools/tier-split-evasion/src/cli.mjs analyze --changes merged-changes.json --policy tier-policy.json --window-days 7 --out report.json --html report.html
node --test tools/tier-split-evasion/test.mjs
```

`--json` is accepted (output is JSON by default). Without `--out`, JSON goes to stdout. Analyze exits 2 for suspects, 0 for none, and 1 on invalid input or I/O errors. Demo exits 0 even though it contains a suspect. Open `index.html` directly to explore the example or load a generated report JSON; `--html` produces a standalone report containing the results. Neither viewer sends data anywhere.

## Data and interpretation

Changes are a JSON array of unique `id`, ISO 8601 `merged_at` (with timezone), `gate` (`auto` or `human`) and nonempty `files` arrays with `path`, `added`, and `deleted` nonnegative integer counts. The policy contains a positive integer `standard_lines` and `high_paths`, an array of globs; `*` matches within a path segment, `**` across segments, and `?` one non-slash character. See fixtures for examples. Paths are case-sensitive.

Each pair sharing an exact path and merged at most the window apart is linked. Connected components with at least two members form clusters; chains can span longer than the window. `shared_paths` lists paths on links within the cluster. Lines are added plus deleted, summed across files and changes. A change is high if any path matches a high glob, otherwise standard at or above the threshold, otherwise low. The aggregate follows the same policy over the combined files and lines. A cluster is suspect only if its aggregate tier strictly exceeds every member tier and all gates are auto. Thus a high-path member is itself high. The share is suspect-cluster lines divided by **all lines in the supplied dataset**, including unlinked changes; it is zero for an empty or zero-line dataset. Restrict input upstream to a desired reporting period; the window controls links, not dataset inclusion. Hashes cover the exact input file bytes. Input records may carry extra fields, but these are never included in output.

## Constraint and customer value

R1/R3/R7 describe uniform review rules and overloaded gates, while U6 warns of nominal approval without meaningful review. The detector surfaces changes that collectively bypass a tier boundary, letting a team inspect its policy and routing rather than rank people. E14/E11 connect unexamined changes to defect escape and later rework: such failure demand consumes constraint capacity that could have delivered customer outcomes. The line share is a risk-volume proxy, not a measurement of customer value, defects, or deliberate evasion.
