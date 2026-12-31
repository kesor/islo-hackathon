# Flag Sunset Carry Ledger

Conditional code carried beyond its sunset is inventory. This ledger ranks flags by age multiplied by rework commits touching their gated paths. Use it to discuss freezing new starts and retiring flags that consume constraint capacity. CRT R13 describes unpaced starts; E50 and E51 describe accumulating inventory and local output. C19 and U15 highlight the missing link to customer outcomes: this ledger does not infer customer value or revenue from commits. Commit subjects divide a crude value-work proxy from failure demand, not measured customer throughput. No individual metrics or identities are emitted.

## Run

Requires Node.js and git; no packages or network access. The tool only reads the target repository.

```sh
node tools/flag-sunset-carry/cli.mjs --demo
node tools/flag-sunset-carry/bin/flag-sunset-carry.mjs --repo /path/to/repo --config config.json --as-of 2026-05-01 --format json --out report.json
node --test tools/flag-sunset-carry/test.mjs
```

`--json` selects JSON, `--help` prints usage, and `--format` accepts `json`, `text`, or `html`. HTML embeds the report in the offline viewer. Alternatively open `index.html` directly and choose, drop, or paste JSON. The as-of date is required except for the fixed demo.

## Config

```json
{
  "detect": [{"name": "feature flag", "regex": "FLAG\\(([^)]+)\\)"}],
  "sunset_regex": "sunset:(\\d{4}-\\d{2}-\\d{2})",
  "rework_subject_regex": "^(fix|revert|hotfix)\\b|\\brollback\\b",
  "scan_globs": ["src/**/*.js"],
  "area_depth": 1
}
```

Each detector's first capture is the flag name. The sunset regex's first capture is an ISO date on the same line as the flag; omitted dates are undeclared. Detector names label config entries, not flag names. Globs support `*`, `**`, and `?`; `area_depth` counts path components. The rework regex is optional and case insensitive by default. Git subject classification is a heuristic; commits matching the regex are rework, all others are value-work proxies.

## Interpretation and limitations

History is traversed from the root to HEAD with commits dated no later than as-of. Introduction is the first snapshot containing a match. Presence is checked at HEAD, so an as-of date before HEAD is not a historical presence replay. Paths are associated while a flag is present before or after a commit; one commit can count for multiple flags and counts once per flag, even when it changes multiple associated paths. A removal commit can count, but later commits to a retired path do not. Rename following is not inferred. Areas include observed paths, truncated at the configured depth. Sunset is read from matching lines; where multiple dates occur the latest is used. Dates after sunset are strictly later calendar days, and undeclared flags use introduction as the baseline. Retired and within-sunset flags have zero carry cost; undeclared cost uses age since introduction. An unrelated path does not count. These signals support a review conversation, not a causal attribution or financial claim.
