# Implementation Claim & Plan: `kit-gate-yield-replay`

- **Issue:** #197 (https://github.com/kesor/islo-hackathon/issues/197)
- **Title:** [micro-tool] kit-gate-yield-replay: Kit Gate Yield Replay
- **Branch Mutex:** `tool/kit-gate-yield-replay`
- **Claimed At:** 2026-12-31T22:02:58Z
- **Claimed By Run:** `01a2ce20-7868-75d0-a6bd-ded9f12423ef`

## Specification

# Kit Gate Yield Replay

**Slug:** `kit-gate-yield-replay`  
**Title:** Kit Gate Yield Replay: does a pre-review kit gate raise the review station's first-round yield, and does it block work that would have passed?  
**CRT:** E15 (unkitted PRs enter review), U13 (review-round rework consumes approval constraint), E7/E8 (reviewer cognitive rebuild and repeat review), GUIDE §7 rolled throughput yield at review.

## Mechanism and customer value

Approval is the constraint. Replay merged-and-reviewed history through a deterministic upstream full-kit gate. Measure first-round approval yield for kitted/unkitted arrivals, constraint minutes protected by the gate, precision and recall. Report protected constraint minutes per release window and customer-linked share (non-null tracker_link).

## Input and policy

JSON `{window:{from,to},prs:[PR]}`. PR fields: `id` opaque; `opened_at`; `first_review_requested_at`; `merged_at`; parsed `body_sections` booleans/text; `declared_verification_checks`; `files:[{path,additions,deletions}]`; `check_runs:[{name,head_sha,conclusion,completed_at}]`; `head_sha`; `reviews:[{state,submitted_at,commit_id,is_bot}]`; `tracker_link`. No author field read/emitted. Default policy: intent and blast radius required; cited verification must be a passing check on current head_sha; test delta required when non-test lines change; test patterns `/test/`, `/tests/`, `_test.`, `.test.`, `_spec.`, `.spec.`; exclude bot reviews from round count. Fixtures include kitted/unkitted approved/bounced, stale verification, bot-only reviews, and no-review-request.

## CLI and output

Node built-ins only; `node tools/kit-gate-yield-replay/bin/kit-gate-yield-replay.mjs --input <file.json> [--policy <policy.json>] [--format json|text] [--html <out.html>]`. Exit 0 report; 2 invalid input/policy, naming PR id and field. Output: rolled throughput yield (first-round APPROVED/reviewed, overall and kitted/unkitted); per-PR counterfactual pass/block vs first_round_approved/bounced/not_reviewed; confusion matrix TP/FP/FN/TN; Wilson 95% precision/recall intervals, `insufficient_evidence` if class n<10; protected bounced rounds (TP); protected minutes = rounds × median observed round duration; customer-linked share of protected PRs; exclusions by no_review_request, bot_only, missing_fields. Aggregate counts and PR ids only; author fields never read.

## HTML

Self-contained `tools/kit-gate-yield-replay/ui/index.html`, no assets. Load JSON export and compute with same pure module. Show kitted/unkitted RTY, precision, recall, protected minutes; 2x2 matrix with counts/Wilson intervals; inline SVG yield bars with n; policy editor limited to boolean toggles and test path patterns with live recompute. Keyboard operable, no person sorting/filtering.

## Acceptance

Kitted first-round approval = pass/TN; unkitted bounce = block/TP and protected; unkitted approval anyway = FP, no protected minutes; kitted bounce = FN and recall <1; stale head check blocks; bot-only rounds zero and excluded; no review request excluded from denominator; test-only changes not blocked by test-delta policy; class n<10 gives insufficient_evidence; sorted PR ids and same inputs/policy byte-identical; output excludes author/body text beyond section booleans; invalid input exits 2 naming id/field; node --check and node --test pass without npm deps; files outside tool directory unchanged.

