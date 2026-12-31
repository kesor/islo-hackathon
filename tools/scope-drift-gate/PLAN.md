# Implementation Claim & Plan: `scope-drift-gate`

- **Issue:** #217 (https://github.com/kesor/islo-hackathon/issues/217)
- **Title:** [micro-tool] scope-drift-gate: Scope Drift Gate: does the declared intent cover what the diff touches, before review consumes capacity?
- **Branch Mutex:** `tool/scope-drift-gate`
- **Claimed At:** 2026-12-31T22:13:41Z
- **Claimed By Run:** `01a2ce2a-3f7a-70e8-a99f-3d61621f8d65`

## Specification

# Scope Drift Gate: does the declared intent cover what the diff touches, before review consumes capacity?

- **CRT:** E15, U13, E7, E8, GUIDE §7 rolled throughput yield
- **Constraint:** Before review request, compare vocabulary from MR title, commit subjects, linked issue IDs/titles with changed files grouped by top-level area. Verdict `ready`, `split`, or `needs-intent`. Keeps undeclared surface out of review; no author scoring.
- **Customer value:** Sum changed lines for declared-customer-linked versus undeclared area; undeclared share is failure demand, derived from artifacts without new tags.
- **Input:** MR JSON `{iid,title,linked_issues:[{id,title}],commits:[{sha,subject}],files:[{path,added,deleted}],area_map?}`. Area map maps path prefixes; default first path segment. Parser rejects author/reviewer fields. Optional history is array of MRs with `merged_at` ISO.
- **Fixtures:** `fixtures/mr-ready.json`, `mr-split.json`, `mr-needs-intent.json`, `batch-history.json`.
- **CLI:** `node tools/scope-drift-gate/src/cli.mjs MR.json [--format json|md] [--history FILE] [--out PATH]`; Node >=18, built-ins only, node:test. Exit 0 ready, 1 split, 2 needs-intent, 3 invalid input. History grouped by merged week, counts verdicts and undeclared share. Deterministic bytes; no clock reads.
- **Output:** `{verdict,declared_terms[],declared_areas[],changed_areas[],undeclared_areas[],undeclared_lines,total_lines,undeclared_share,pull_out_candidates[]}`. Matching case-insensitive; tokenize on non-alphanumeric; area segment matches declared term exactly or prefix >=4 chars. No person fields.
- **UI:** `ui/index.html`, standalone and file://; paste/file JSON, verdict, declared/changed area table, undeclared-lines bar and pull-out files; accessible Tab/Enter run/Escape clear. Imports `src/gate.mjs`, same logic as CLI.
- **Acceptance:** ready has zero undeclared share/exit 0; split pull-outs exactly undeclared-area files/exit 1; needs-intent when no >=3-char non-stopword term and no linked issue/exit 2; case/token rules; rejects author/reviewer naming key path/exit 3; share=undeclared/total or zero for empty; deterministic history; UI and CLI verdict parity per fixture. Does not replace kit-claim-resolver or blast-radius-understatement.

