# Check Edit Witness

Check Edit Witness compares check transitions with edits to gates and added suppressions. A gate rescue is a **signal for investigation**, not proof that a check was weakened or that a follow-up was caused by it. In the CRT, codified corrections (C21) can be copied or bypassed (C20); changes to a check can create apparent green confidence (U6, E10), while defects return as failure demand (E11). The release comparison helps teams protect constraint capacity and customer value that survives its checks, rather than treating PR counts as throughput. No people are ranked or reported.

## Run

Requires Node.js 20 or newer; no packages or network access are needed for analysis.

```sh
node tools/check-edit-witness/cli.mjs --demo
node tools/check-edit-witness/bin/check-edit-witness.mjs export.json --followups followups.json --window-days 14 --format json --out report.json
node tools/check-edit-witness/cli.mjs export.json --format html --out report.html
node --test tools/check-edit-witness/test.mjs
```

`--json` is shorthand for `--format json`; `--help` describes all options. Output defaults to text and stdout. Invalid inputs exit 2 with the field name; internal errors exit 1. Output is assembled before writing `--out`.

Open `index.html` or `ui/index.html` directly in a browser and select or drop an export. An optional follow-ups file and window may be supplied; filter or sort the table and expand evidence with the keyboard. No data leaves the browser. The standalone dashboard uses built-in rules; custom rules are available in the CLI.

## Data and interpretation

The export is an array of changes or an object `{ "changes": [...], "followups": [...] }`. Each change needs `id`, `merged_at` (parseable date), `base_sha`, `head_sha`, `release_tag`, `labels`, `files` (with `path`, numeric `additions` and `deletions`, and unified-diff `patch_excerpt`), and `checks_before` and `checks_after` arrays of `{name, conclusion}`. No author, login or reviewer information is used. Before and after must contain the **same check name**, moving from failure/failed/error/timed_out/cancelled/action_required to success/passed/pass. Other changes are shown but excluded from fix throughput. Patch detection inspects only added lines, not removed or context lines; truncated or missing patches can hide suppressions.

Follow-ups are an optional array of `{id, kind, refers_to_change_id, merged_at}`, where kind is `fix`, `revert`, or `hotfix`. The window runs inclusively from the original merge through the specified number of days (default 14). Supply a complete follow-up extract covering each entire window; absent data is unknown, while an explicitly empty array means no recorded follow-ups. Recent changes with incomplete observation windows should be excluded upstream. Rates are per fix, not per follow-up, and null means unknown or no denominator. This is an association, not a causal estimate; tags are the supplied release buckets, sorted lexically.

`--rules rules.json` replaces built-in path rules with a JSON object mapping category names to arrays of case-insensitive JavaScript regular-expression strings, e.g. `{ "lint-config": ["(^|/)eslint\\\\.config\\\\.js$"] }`. Added-line suppression matching remains enabled. Category counts may overlap; inline suppressions also appear as `inline-suppression`. `suppressions_added` counts matching patterns on added lines in fixes.

## GitHub extraction

With `gh` authenticated and access to the repository, generate an export automatically:

```sh
python3 tools/check-edit-witness/export-gh.py OWNER/REPO > export.json
```

The script uses paginated `gh api` calls for merged PRs, changed files, commit check runs and releases. It assigns each change to the first published release on or after merge, or `unreleased`. Base/head check-run snapshots are an approximation of before/after; check names must match. GitHub may omit patches for large or binary files, check runs may expire or be unavailable, release dates may not reflect deployment, and branch protection/status contexts are not included. Check the export's coverage before interpreting results. This script does not fabricate follow-up links: export them from an existing machine-readable issue/PR linkage source separately, or leave follow-ups absent and rates unknown. No manual filing is required.
