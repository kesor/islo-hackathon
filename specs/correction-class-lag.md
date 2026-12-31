# Correction Class Lag: how many review hours each recurring correction class burns before a check codifies it, and what codifying it frees for value work

## CRT nodes
C20, C21, E10, E11, U1, T2, U13

## TOC mechanism
The review gate is the constraint. Repeated correction classes are failure demand that consume constraint hours. The tool ranks uncodified classes by cumulative review hours spent (drum priority for codification), reports lag per class (first correction to codifying merge), and reports constraint hours freed after each check merges, expressed as value-PR review slots.

## Customer value link
Freed review hours convert to value-PR slots using median review hours of value-demand PRs (changelog or release linked) in the same window. Unknown when no changelog is given.

## Inputs and fixtures
`reviews.json` rounds: `{round_id,pr_iid,head_sha,file_path,correction_text,requested_at,responded_at,is_correction,author}`; author is stripped at load. `commits.json`: `{sha,pr_iid,merged_at,message,files:[{path,status}],release_tag?}`. Optional `changelog.json`: `{pr_iid,release_tag}` marks value-demand PRs. Window via `--from` / `--to` ISO dates. Fixture under tool fixtures.

## CLI contract
`node tools/correction-class-lag/src/cli.mjs --reviews <reviews.json> --commits <commits.json> [--changelog <changelog.json>] [--from DATE] [--to DATE] [--format json|md] [--threshold 0.5] [--top 10]`. Node >=20 standard library only. Exit 0 report; 2 invalid input or per-author metric field present; 3 no correction rounds in window.

JSON classes: `class_id,label,rounds,first_seen_at,codified_by_sha,codified_at,lag_days,review_hours_before_codification,review_hours_total,recurrences_after_codification,rank`; freed hours and value-slot equivalent; `uncodified_hours_total`. Markdown ranked table and drum-class paragraph. Pure modules: `normalize.mjs`, `cluster.mjs` (token-set Jaccard, deterministic), `codify.mjs` (check-shaped file token match), `measure.mjs`.

## HTML UI
`tools/correction-class-lag/ui/index.html`: self-contained, no external scripts, works over `file://`; ranked bars of uncodified review hours/class, timeline with codifying merge and lag, freed capacity panel with slot equivalent or “unknown”. No author names/per-person columns; non-color codified distinction; keyboard-navigable table fallback.

## Acceptance tests
Fixture codified classes have non-null lag, unrelated class has null codification; author fields absent from output/stderr and per-author aggregate exits 2; repeated runs byte-identical; threshold 0.9 splits near-duplicates and 0.3 merges them; uncodified class adds all hours to uncodified total; slot equivalent null without changelog with note; `is_correction:false` excluded; `node --check` all src modules; `boxes/`, `index.html`, `GUIDE.html` unchanged. Out of scope: diagram overlay bridge, mining comments into lint, recurrence after check (#246).
