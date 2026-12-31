# Workaround Stock Flow

Signatures turn recurring workarounds into a stock of observable occurrences. Follow the inventory and the rate at which it enters and leaves to decide whether scarce review and remediation capacity is keeping up. CRT C20 (agents copying workarounds) can feed C21 and E10/E11 (complexity and defect exposure), increasing review rework U13. Reducing that queue frees capacity to validate and deliver customer value rather than optimizing PR volume or rating people. This is an indicator of coded patterns, not a count of bugs or customer outcomes.

## Run

Requires Node 18+ and Git; no packages. From the repository root:

```sh
node tools/workaround-stock-flow/cli.mjs --demo
node tools/workaround-stock-flow/cli.mjs --repo /path/to/repo \
  --signatures tools/workaround-stock-flow/fixtures/signatures.json \
  --agent-markers tools/workaround-stock-flow/fixtures/agent-markers.json \
  --since 2024-01-01 --until 2024-01-21 --json report.json --html report.html
node --test tools/workaround-stock-flow/test.mjs
```

Open the generated HTML directly, or open `index.html` and choose a JSON report locally. `--help` lists all options. `--overlay-json overlay.json [--crt-map map.json]` writes an experimental overlay including the provided map; its schema is **unverified against boxes/model.js**. Exit codes: 0 success, 2 invalid inputs or output errors, 3 Git failure. Inputs and Git repositories are read-only; named output files are written or replaced.

## Configuration and interpretation

Signatures are a nonempty JSON array of unique `id`, `label`, JavaScript regex `pattern`, `file_glob`, and positive `retire_target_weeks`. Optional `agent_share_threshold` ranges from 0 to 1 and defaults to 0.5. Globs support `*`, `**`, and `?`; patterns match each text line, and occurrences, not lines, are counted. Empty-matching regexes are rejected. The SHA-256 receipt covers exact signature bytes. A later file modification time than the earliest selected commit triggers a warning; neither the hash nor mtime proves prior registration. Keep the signature file in version control and register it before observation.

Agent markers JSON contains arrays `trailers`, `branch_prefixes`, and `author_emails`. A commit is agent-tagged when its author email matches, a complete message line matches a configured trailer, or it is an ancestor of a matching local or remote branch ref. Branch ancestry is a weak signal: shared ancestors can be classified as agent commits and deleted branches are unavailable. Configure markers for the repository and interpret this as a commit classification, never a person score. Marker values and commit identities are not included in reports.

A `Customer-request: ...` trailer marks value demand. A subject containing remediation, fix, repair, rework, defect, or bug marks failure demand; failure wins if both match. Everything else is unclassified, not assumed to be value. The failure share uses all inflow as its denominator. Added and removed regex matches in first-parent patches, including merge changes relative to the first parent, are inflow and outflow. Copies, moves, rewrites, and renamed files count as additions and removals, not tracked identities. Binary files are skipped; unusual Git-quoted paths may not match globs. The stock is measured at current HEAD even when the window ends earlier; a window containing no commits reports zero stock by convention. Thus the window is a flow sample, not an as-of snapshot. The demo intentionally includes a removal after the window: its HEAD stock is 4, while selected commits contain human inflow 2, agent inflow 4, and outflow 1.

Dates are commit dates, with date-only bounds inclusive. With omitted bounds, the first and last selected commit anchor the rate; a one-day minimum prevents division by zero. Residence is HEAD stock divided by window inflow per week; weeks to retire is stock divided by outflow per week. Both are null when their corresponding rate is zero. These Little's Law estimates assume a representative stable flow and are not actual occurrence ages or predictions; compare them to the retirement target and review capacity. Verdicts use the four weeks ending at the selected end (or latest selected commit): draining when removals exceed additions; accreting when net additions are positive and the agent fraction of those additions meets the configured threshold; otherwise stable, including equality. A low-agent-share positive net is therefore stable under this policy, not proof that stock is steady. Short windows can cover less than four weeks.

The fixture history is generated in a temporary directory with fixed dates. Reports contain aggregate metrics only, with no commit hashes, names, or email addresses. JSON and generated HTML are deterministic for unchanged repository data, configuration, and signature mtime. The mtime warning depends on filesystem metadata, so copying or touching the signature can change it.
