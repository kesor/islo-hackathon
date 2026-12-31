# Tier Cutoff Crowding

A size-based fast lane can relieve an overloaded uniform gate (R1, R3, R7), but changes clustered just below the boundary or split into small siblings may move risk out of that gate. This tool highlights patterns for a team to investigate, helping preserve constraint capacity without mistaking a cheap approval (U6) for assurance. A split series does not establish whether later changes were reviewed; inspect approval and post-approval changes separately to address E14 → E11. Neither a flag nor a faster merge demonstrates customer-value throughput: compare with shipped outcomes, defects and review wait before changing policy.

## Run

Requires Node.js, with no packages to install:

```sh
node tools/tier-cutoff-crowding/cli.mjs --demo
node tools/tier-cutoff-crowding/cli.mjs --input merged-changes.json --cutoff 40 --band 0.25 --sibling-hours 48 --json
node --test tools/tier-cutoff-crowding/test.mjs
```

`--help` describes the options. The specification's `tier-cutoff-crowding.mjs` is also a CLI entry point. Open `index.html` directly in a browser to use the embedded demo or load a local JSON file; analysis runs locally. The histogram's orange band shows the region immediately below the cutoff.

Input is a JSON array of merged changes, obtainable from existing repository/PR data, for example:

```json
[{"id":"123","merged_at":"2026-01-01T12:00:00Z","files":[{"path":"src/cart.js","added":30,"deleted":5}]}]
```

IDs must be unique strings or integers; timestamps must include a time and timezone; each change needs at least one uniquely named file with nonnegative integer line counts. Extra fields, including authors, are ignored and never emitted. File paths and change IDs are included in results. No individual metrics are calculated.

## Rules and limits

- Size is the sum of added and deleted lines. Below the cutoff is low tier; at or above is standard. Paths with a component or filename stem `security`, `auth`, `authentication`, `authorization`, `permission`, `permissions`, `crypto`, `migration`, or `migrations` force standard tier (case insensitive). This fixed heuristic is not a complete security policy.
- Density compares equal-width intervals `[cutoff × (1 − band), cutoff)` and `[cutoff, cutoff × (1 + band))`, excluding sensitive changes. It flags at least three below and at least twice as many below as above (using one as the minimum denominator). This descriptive threshold is a heuristic, not a statistical test; small samples and natural size distributions can mislead.
- Low-tier changes sharing a path and merged within the inclusive window form links; connected links form a series, so a chain may span longer than the window. IDs, total lines and paths shared by at least two members are shown. Shared files and timing do not prove a single change was split, and rename history or relationships without shared paths are not inferred.
- Only supplied merged changes are assessed. The tool cannot measure actual lane assignment, review quality, post-approval changes, risk or customer outcomes from these inputs.
