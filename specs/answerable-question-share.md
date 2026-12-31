# Answerable Question Share: how much first-round reviewer questioning the kit already answers

- **Slug:** `answerable-question-share`
- **CRT:** E15, U13, E7, E8, E24, R4, R9

## TOC mechanism and customer value

The review station is the constraint. First-round questions the PR kit could answer (intent, blast radius, test delta, verification artifact) consume constraint minutes and may force another round. Classify comments using machine-readable artifacts only; report the share of constraint minutes spent on answerable questions by kit slot and CODEOWNERS area. Judge the pre-review gate/template by questions removed from the constraint, not PR volume. Join PRs to tracker/release outcome id and split minutes into customer-linked value demand and failure demand. Report constraint minutes per released customer-linked item.

## Inputs and rules

Input is newline-delimited JSON, one object per request: `id, opened_at, first_review_requested_at, author_area, codeowner_area, body, linked_outcome_id|null, changed_files[], tests_changed_count, ci_runs[{name,conclusion,artifact_url}], review_comments[{at,author_role,text,path,line}], review_events[{at,state}]`. Kit slots: intent (nonempty Intent/Why section or linked outcome); blast radius (section or changed path reaching CODEOWNERS-like map); test delta (positive test count or test file); verification artifact (CI artifact URL or body link to recording/log).

Question is text ending in `?` or starting with fixed interrogatives (why, what, how, does, is this, should). Change-request verbs disqualify it as a question. Ambiguous comments remain unclassified. Answerable means the named slot was present at `first_review_requested_at`, not later. Keyword mapping: why/intent/purpose→intent; blast/impact/other callers/depends→blast_radius; test/coverage/covered→test_delta; how did you verify/repro/screenshot/log→verification_artifact.

Fixtures: `kit-complete.jsonl` (3 PRs, all slots, one answerable question; share 1/1), `kit-missing-intent.jsonl` (2 PRs, 3 why questions; intent 3/3), `kit-retrofit.jsonl` (slot added after first request, count absent then), `ambiguous.jsonl` (unclassified), `small-cohort.jsonl` (area n=2 suppressed). Overlap by design with #114 kit-slot-bounce-pareto and #101 kit-claim-resolver; this counts first-round questions already answered by kit as constraint minutes. Owner should confirm overlap with #114 before build.

## CLI

`node tools/answerable-question-share/bin/aqs.mjs <export.jsonl> --codeowners <map.json> [--window-from YYYY-MM-DD --window-to YYYY-MM-DD] [--min-cohort 5] [--format text|json|html] [--out <path>]`

Report total first-round questions, answerable share, counts by slot, unclassified count, estimated constraint minutes (`questions × --minutes-per-question`, default 6 and explicitly an assumption), value/failure split by linked outcome, and area rows only at or above minimum cohort. Hash/drop author ids; never emit per-person rows. Exit 0 report written; 1 usage error; 2 malformed line with line number. Node.js 20+ stdlib, no network.

## HTML

`tools/answerable-question-share/ui/index.html`: self-contained; drop JSONL and run the same pure module in-browser. Slot bar chart (answerable vs not), stacked constraint-minute value/failure chart, and area table above cohort threshold. No external scripts or fetch. Tab controls; Enter reruns changed minutes assumption. Adjacent tables duplicate chart values; failure demand uses pattern fill.

## Acceptance

`node --test tools/answerable-question-share/test/*.test.mjs` passes offline. Complete fixture has zero slot gaps and one answerable question; missing-intent yields 3/3; retrofit counts absent at request; ambiguous stays unclassified; small cohort is suppressed with note. No output contains fixture authors/login/email/person identifiers. Malformed JSONL exits 2 and names line. Repeated CLI output is byte-identical. Opening `ui/index.html` over file:// with sample export matches CLI totals.
