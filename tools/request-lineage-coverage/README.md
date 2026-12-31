# Request Lineage Coverage

C19 leaves customer outcomes untraced; R13 drives starts while E50/E51 and U15 expose the gap between PR output and customer throughput. This tool shows released work with a customer-request reference alongside untraced inventory and the potential bias in a linked-only view. Unlinked work is inventory, not demonstrated value. Even linked work is only an **upper bound** on customer-linked throughput: a reference does not prove delivery or impact. Fixes and reverts are failure demand and never count as customer-linked value.

## Run

```sh
node tools/request-lineage-coverage/cli.mjs --demo
node tools/request-lineage-coverage/cli.mjs --demo --json
node tools/request-lineage-coverage/bin/lineage.mjs --changes changes.json --releases releases.json --format json --window-releases 2
node --test tools/request-lineage-coverage/test.mjs
```

Open `index.html` directly in a browser and choose or drop both JSON files. Processing stays local. The page embeds the same pure analysis as `lib/lineage.mjs` for offline `file://` operation; when changing the library, update the embedded copy. A test verifies they match.

## Input and interpretation

Supply arrays of changes and releases using the fixture schema. Times must be ISO timestamps with a timezone. Each change needs a unique `id` within `repo`, `merged_at`, `first_ready_at`, nonnegative integer `lines_changed` and `files_changed`, an array of `request_refs`, and nullable `fix_of`, `reverts`, and `release_tag`. Releases have unique `tag` and `released_at`. Collect these fields automatically from PR/MR timelines and git history: extract `Request-Id: <id>` or `Refs: #<number>` trailers and references in PR/MR bodies, then resolve them against a customer-request registry before supplying `request_refs`. A reference alone is not verification; this tool trusts the upstream export and does not contact a tracker. Do not include unverified references in `request_refs`. Set fix/revert references from the corresponding machine-readable history. No extra manual form is required.

A merge belongs to the first release at or after its merge time; an explicit tag must agree with that window. Merges after the last release are reported separately. Release windows are rolling groups of the last N releases (default 1); the first is bounded only by its release date. Summary covers all released changes once. Repository breakdowns are included per window. All shares use all changes or all changed lines in the window as denominators; linked count and lines exclude fixes/reverts. Failure shares distinguish referenced and unreferenced fixes/reverts. Untraced inventory lines include all unreferenced changes, including failure demand.

Bias compares medians of non-failure linked and unlinked changes. A higher unlinked median flags larger or slower work; absent groups have null medians and cannot establish a comparison. This is descriptive, not a significance test. Request lead time is a proxy from earliest first-ready timestamp among its non-failure linked changes to the latest release containing those changes; it is not elapsed time since the customer submitted the request. `releases_spanned` counts release positions from first to last inclusive. IDs are scoped by repository. The export cannot prove a request was fully satisfied. No author attributes are carried into output. Invalid data exits 1, invalid CLI usage exits 2.
