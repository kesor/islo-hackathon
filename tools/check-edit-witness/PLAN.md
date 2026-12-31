# Implementation Claim & Plan: `check-edit-witness`

- **Issue:** #273 (https://github.com/kesor/islo-hackathon/issues/273)
- **Title:** [micro-tool] check-edit-witness: Check Edit Witness
- **Branch Mutex:** `tool/check-edit-witness`
- **Claimed At:** 2026-12-31T22:55:04Z
- **Claimed By Run:** `01a2ce4f-c6b9-7001-8df6-cb9eb2d09e6a`

## Specification

# Check Edit Witness

- **Slug:** `check-edit-witness`
- **CRT nodes:** C21, C20, E10, E11, U6

## TOC mechanism and customer value

Each codified check (lint, type, test, CI gate) protects review and release flow. If a change turns red green by editing the gate (config, allowlist, test, snapshot, workflow) or adding inline suppression, the gate is subordinated to code; this escape remains failure demand and returns later as E11. Detect rescue events in merged history, measure their share of fix-throughput, and report gate categories absorbing edits so corrections target code rather than checks. Gate-rescued merges look shipped but carry follow-up rework probability. Split merged fixes into clean/gate-rescued, report share of each release bucket returning as fix/revert/hotfix in a fixed window: customer-released value surviving its own gate, not PR count.

## Inputs

- JSON export change records `{id, merged_at, base_sha, head_sha, files:[{path, additions, deletions, patch_excerpt}], checks_before:[{name, conclusion}], checks_after:[{name, conclusion}], labels:[], release_tag}` from documented glab/gh api script; never read author.
- Optional follow-ups `{id, kind: fix|revert|hotfix, refers_to_change_id, merged_at}`. If absent, escape columns are unknown, not zero.
- Built-in path/pattern categories overridable by `--rules`: lint-config, type-config, test-config, ci-workflow, test-or-snapshot, allowlist-or-baseline. Added-line suppressions: eslint-disable, @ts-ignore, @ts-expect-error, noqa, type: ignore, nolint, pylint: disable, .skip(, xfail, @Disabled.
- Fixtures: `rescued-and-clean.json` (synthetic, 6 changes), `no-followups.json`, `malformed.json` (missing checks_after).

## CLI

`node tools/check-edit-witness/bin/check-edit-witness.mjs <export.json> [--followups <file>] [--window-days 14] [--rules <file>] [--format text|json|html] [--out <path>]`

Exit 0 report; 2 invalid input (name field on stderr); 1 internal error. Gate rescue requires red-before/green-after and (gate-category file changed OR added suppression). Red-to-green without either is clean fix. No transition means not a fix, excluded from fix throughput. Summary: `fix_changes`, `clean_fixes`, `gate_rescues`, `rescue_share`, `rescues_by_category`, `suppressions_added`, `follow_up_rate_clean`, `follow_up_rate_rescued`, `escape_unknown_count`. Per change: `id`, `release_tag`, `classification`, `gate_categories_hit`, `suppression_hits`, `follow_up_within_window` true|false|unknown. By release: `release_tag`, `fix_throughput`, `gate_rescued_share`, `follow_up_rate_rescued`. Node.js 20+, standard library only; deterministic sorted output; no author/login/reviewer identifiers.

## HTML

`tools/check-edit-witness/ui/index.html`, single self-contained HTML, inline CSS/JS, no external resources; dropped JSON export via file input. Headline strip (fix changes, clean fixes, gate rescues, rescue share, follow-up rates); descending category bar; release timeline (stacked clean/rescued throughput and rescued-share line); sortable/filterable change table with row details for matched checks/files/suppressions. Keyboard navigable, text labels each bar, two-tone colorblind-safe encoding with legend, no person elements.

## Acceptance tests

- rescued-and-clean fixture: fix_changes=5, clean_fixes=2, gate_rescues=3.
- `.eslintrc.json` edit with lint green is lint-config rescue.
- Added eslint-disable-next-line without config edit is inline-suppression rescue.
- Source-only red-green is clean even if patch contains unmatched word “disable”.
- Identical inputs byte-identical; no author/login fields in any format.
- Without followups all follow_up values unknown and escape_unknown_count equals fix count.
- malformed fixture exits 2 naming checks_after, writes no partial --out.
- UI has zero network requests loading rescued-and-clean fixture.
- Directory has README.md, no manifest dependencies; tests run with `node --test tools/check-edit-witness/test/`.

