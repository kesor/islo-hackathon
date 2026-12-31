# Rule Recurrence Ledger

Copied repository patterns spread corrections and defects (C20 → E10); codifying corrections as checks (C21) can reduce escaped defects (E11). This ledger compares recurring added lines before and after a check lands, alongside customer-visible release markers. Less recurrence can free constraint capacity for customer value, but these indicators do not establish causation or measure revenue.

## Run

Requires Node.js and Git; no packages. Run `node tools/rule-recurrence-ledger/cli.mjs --demo` for the included example, or:

```sh
node tools/rule-recurrence-ledger/bin/rule-recurrence-ledger.mjs --repo . --rules path/to/rules.json --window-merges 50 --format json --out report.json --overlay overlay.json
node --test tools/rule-recurrence-ledger/test.mjs
```

Open `index.html` or `ui/index.html` directly and choose or drop a JSON report. Use up/down arrows to move between rows. `--json` selects JSON; `--format text` selects a compact text report. `--since DATE` limits counted changes, `--fail-on-leak` returns 2 for LEAKING or UNENFORCED; invalid input returns 1. The report and overlay are deterministic and contain no individual metadata.

Rules are a JSON array with `id`, `title`, JavaScript regex `pattern`, introduction commit SHA or unique prefix `introduced_by`, and repository-relative `enforcement_path` and `ci_config`. See `fixtures/rules.json`. An existing check is considered enforced when the existing CI configuration contains its path literally. This is a static heuristic: aliases, indirect invocation, disabled jobs and runtime behavior require inspection. Rule paths and titles must not contain personal information.

## Interpretation

Git history uses chronological non-merge commits as a proxy for merged changes; it cannot establish PR boundaries or distinguish work on unmerged branches included in the chosen history. The introduction commit is excluded from both windows. Each window uses at most the specified number of commits (default 50), filtered by `--since`. A rate is the percentage of commits with at least one matching added line; it is not a count of all matching lines. An absent check or CI reference is UNENFORCED even with limited data. Otherwise fewer than 10 post commits or no pre commits is INSUFFICIENT_DATA; a strictly lower post rate is CONTAINED, and the rest are LEAKING. A zero pre rate cannot show a drop.

Release markers are commit subjects beginning with `release`, `changelog`, or `feat`, a rough proxy rather than verified customer outcomes. Recurrence rework share is the union of matching post-window commits across rules divided by all selected non-merge commits; it is not proven rework. The overlay is a graph-shaped document with numeric card IDs and E10/E11 headers summarizing the highest concern; it is a preview, not an automatic edit of the original diagram. Inspect changes and CI configuration before acting on any verdict.
