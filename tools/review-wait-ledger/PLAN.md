# Implementation Claim & Plan: `review-wait-ledger`

- **Issue:** #review-wait-ledger (https://github.com/kesor/islo-hackathon/issues/18)
- **Title:** [micro-tool] review-wait-ledger: Review Wait Ledger — T1/T2 Turn Clock and Public Stale-Queue Broadcast
- **Branch Mutex:** `tool/review-wait-ledger`
- **Claimed At:** 2026-12-27T13:56:59Z
- **Claimed By Run:** `run_fe77f2bd849c41eb8c20ef550a256ae5`

## Specification

# Review Wait Ledger — T1/T2 Turn Clock and Public Stale-Queue Broadcast

- **Slug:** `review-wait-ledger`
- **Title:** Review Wait Ledger — T1/T2 Turn Clock and Public Stale-Queue Broadcast
- **Spec Run:** `run_1b8c7014f35242039bdaad5d58a04860`
- **Repository:** `kesor/islo-hackathon`
- **CRT Nodes:** `R2 (Unowned queue — nobody owns end-to-end wait)`, `C11 (Local station view; wait misattributed to people)`, `C26/C15 (Hidden DM review routing)`, `U1a (T1: review request → first non-author human action — queue starvation & routing)`, `U1b (T2: first human action → approval — iteration rounds & reviewer rebuild cost)`, `E2/E3 (Review capacity constraint overloaded by unpaced arrivals)`, `U14 (Queue delay misattributed to individuals)`, `U1 (Nobody owns end-to-end queue wait time)`, `U13 (Failure demand: rework rounds inside review)`, `U2/U5 (Batch-size spiral driven by long review waits)`, `U15/E40/E51 (PR volume without customer-value throughput)`

## TOC Mechanism & Causal Mapping

```json
{
  "constraint": "Human review attention pool is the system constraint (U1a/U1b, E2/E3). An hour lost at the bottleneck is an hour lost for the whole factory; an hour saved anywhere else is a mirage.",
  "identify": "Split every PR's open lifetime into exactly one of four non-overlapping turns — T1 queue wait, review turn, author turn, merge gate — so improvement effort lands on the constraint's own queue instead of on non-constraint author output (which is the mirror #11 tests and #7 models as utilization).",
  "exploit": "Rank open PRs by phase age inside their current turn (not by raw age, not by person) and publish one aggregated digest to a public team channel, reproducing the Maddila 'Nudge' mechanism (147 repos, 12,356 overdue PRs; 197h → 77h, −60.6% PR lifetime) that prioritizes stalled work without DM routing.",
  "subordinate": "The ledger never measures individual throughput, reviewer speed, or per-person rankings; the queue map resolves PRs to team queues only, and all actors (author/reviewer/bot) are collapsed into boolean flags + turn states before any metric is computed. The board makes the queue the unit of accountability (R2).",
  "elevate": "Once the ledger shows the T1 vs T2 wait split per queue, capacity decisions (wip_cap in config, stale thresholds, bot/CI boundary) target the real bottleneck instead of adding local review capacity blindly. The HTML what-if lever quantifies the Little's Law consequence of cutting T1: ΔWIP = λ · ΔT1.",
  "drum_buffer_rope": "The constraint (review pool) is the drum; the public stale board is the buffer signal; config.wip_cap is the rope used by --gate to block new work release when open non-draft WIP or stale count exceeds the cap (CRT R20/R21 'stop starting, start finishing').",
  "little_law": "WIP = arrival_rate × sojourn_time. Missing T1 share of inventory = λ × median(T1); cutting median T1 in half removes λ·median(T1)/2 PRs of inventory at unchanged arrival rate — computed by core.mjs and visualised in the HTML lever.",
  "failure_demand_filter": "Rework rounds (changes_requested events) are counted inside T2 so reviewer capacity consumed by avoidable iteration is separated from genuine queue starvation (T1). The ledger reports the T1 vs T2 share so the team knows whether to fix routing/staleness (T1) or full-kit pre-review readiness (T2 / E15→U13)."
}
```

## Customer Value Link

```json
{
  "chain": "Shorter, visible queue wait → smaller review WIP → shorter sojourn per change → fewer batch-size spirals (U5) and fewer unreviewed/aged changes in flight → faster conversion of engineering work into shippable, customer-visible increments (U15)",
  "what_customer_feels": "Customer-facing changes reach production sooner after being started; fixes and small low-risk improvements are no longer starved behind a 3-day queue; the ~28x PR volume vs flat changelog/revenue gap (E40/E51) is measured as queue inventory rather than celebrated as output.",
  "metrics_at_team_level": [
    "median and p90 T1 queue wait per queue",
    "T1 share of open-to-merge lifetime",
    "stale count per turn lane over time (trend)",
    "observed WIP vs Little's Law predicted WIP",
    "multi-round (changes_requested) share as failure demand signal"
  ],
  "note": "No individual metric exists in the output schema; cohort and target are team queues, repos, and PRs."
}
```

## Inputs and Fixtures

```json
{
  "artifacts": [
    "GitHub PR timeline JSON (real machine-readable artifact, produced by `gh api repos/{owner}/{repo}/pulls?state=all` + per-PR `issues/{n}/timeline` and `pulls/{n}/reviews`, transformed by a documented jq recipe — no network calls inside the tool)",
    "queue-map.json — CODEOWNERS/label/path route map from PR to team queue (never to a person)",
    "config.json — stale thresholds per turn, wip_cap, gate limits, percentile list",
    "optional check_run events for a CI-failing badge on board cards"
  ],
  "snapshot_schema": {
    "prs": "[{number, title, state: 'open'|'merged'|'closed', is_draft, created_at, ready_for_review_at, merged_at, closed_at, labels: [string], files: [string], events: [{type: 'review'|'comment'|'commit'|'review_requested'|'ready_for_review'|'convert_to_draft'|'check_run', at: ISO8601, actor: 'user'|'bot', by_author: boolean, review_state: 'approved'|'changes_requested'|'commented', conclusion: 'success'|'failure'|'pending', ...}]}]",
    "identities": "author/reviewer github logins MAY exist in input for by_author derivation, but are dropped at parse time and NEVER present in any output (JSON, human, markdown, digest, HTML)."
  },
  "github_to_canonical_event_map": {
    "pull_request_review(submitted)": "review + review_state",
    "issue_comment(created)": "comment",
    "synchronize / committed": "commit (by_author true)",
    "ready_for_review / convert_to_draft": "ready_for_review / convert_to_draft",
    "review_requested": "review_requested (routing metadata only — does NOT end T1)",
    "check_run(completed)": "check_run + conclusion",
    "bot actors (login ending [bot] or actor: 'bot')": "ignored for first-human-touch and turn flips"
  },
  "turn_state_machine": {
    "buckets": [
      "draft (author, pre-queue; excluded from stale and from T1/T2)",
      "t1_queue_wait (ready → first non-author human action)",
      "t2_review_turn (review pool holds the PR, incl. re-queue after re-request)",
      "t2_author_turn (changes_requested → author push or re-request)",
      "merge_gate (approved → merged)"
    ],
    "invariant": "Sum of bucket hours equals created→merged/closed/as_of lifetime for every PR, to 1 decimal hour.",
    "rules": [
      "T1 ends at the first review (any state) or issue comment from a non-author human; bot comments, CI, author commits, review_requested and labels never end T1.",
      "A review with state changes_requested closes the current segment, increments rework_rounds, and sets turn = t2_author_turn.",
      "A review with state approved closes the current segment and sets turn = merge_gate.",
      "A review with state commented does not flip an in-progress review turn; it stays review_turn (and ends T1 if it is the first human touch).",
      "In t2_author_turn, only an author commit or author re-request returns the turn to t2_review_turn; reviewer comments during author turn do not flip it.",
      "Merged/closed PRs close the active segment at merged_at/closed_at; still-open PRs close at --now and keep their current turn.",
      "phase_age_h = now − timestamp of the last turn transition; raw age = now − ready_at; staleness uses phase_age_h only.",
      "Drafts are never stale and are counted separately (not as queue demand / not in board lanes)."
    ],
    "rounds": "rework_rounds = count of changes_requested review events; multi_round_share = share of merged PRs with rework_rounds ≥ 1."
  },
  "queue_map_schema": {
    "queues": [
      {
        "id": "payments-team",
        "labels": [
          "area/payments"
        ],
        "paths": [
          "src/payments/**"
        ]
      },
      {
        "id": "growth-team",
        "labels": [
          "area/growth"
        ],
        "paths": [
          "src/growth/**"
        ]
      },
      {
        "id": "platform-team",
        "labels": [
          "area/platform"
        ],
        "paths": [
          "src/platform/**"
        ]
      }
    ],
    "fallback": "unowned-queue",
    "resolution_order": "first queue in file order whose label matches (exact), else first whose path glob matches (supports * and **), else fallback. The fallback queue surfaces R2 unowned waits."
  },
  "fixtures": [
    {
      "path": "fixtures/repo-snapshot.json",
      "description": "Realistic 38-PR snapshot over 2026-03-02T09:00Z → as_of 2026-03-13T17:00Z. Composition: 27 merged, 9 open non-draft, 1 open draft, 1 closed-unmerged. Deliberately includes: a PR where only a bot comment + CI + author push occur after ready (still T1), a PR with 3 rework rounds, a draft that sat 72h before ready_for_review, an approved PR with 6h merge-gate dwell and a failing check_run, an unowned-queue PR stale in T1 for ~40h, and a 10-day-old open PR only 2h into its current turn (not stale)."
    },
    {
      "path": "fixtures/queue-map.json",
      "description": "3 team queues + unowned-queue fallback matching labels and path globs."
    },
    {
      "path": "fixtures/config.json",
      "description": "{\"thresholds_hours\":{\"t1_queue_wait\":8,\"t2_review_turn\":12,\"t2_author_turn\":24,\"merge_gate\":4},\"wip_cap\":6,\"gate\":{\"max_stale\":8,\"max_open_wip\":12},\"percentiles\":[50,75,90]}"
    }
  ],
  "expected_fixture_outcomes": {
    "open_non_draft": 9,
    "draft_open": 1,
    "merged": 27,
    "closed_unmerged": 1,
    "stale_total": 6,
    "stale_by_lane": {
      "t1_queue_wait": 3,
      "t2_review_turn": 1,
      "t2_author_turn": 1,
      "merge_gate": 1
    },
    "gate_default": "pass (6 <= 8 and 9 <= 12)",
    "gate_override": "config with max_stale=5 exits 3"
  }
}
```

## CLI Contract

```json
{
  "entrypoint": "node tools/review-wait-ledger/cli.mjs (zero external dependencies; Node >= 18; ESM .mjs; pure logic in core.mjs, I/O + rendering in cli.mjs)",
  "usage": "node tools/review-wait-ledger/cli.mjs --input <snapshot.json|dir> [--queues queue-map.json] [--config config.json] [--now ISO8601] [--format human|json|md] [--json] [--section ledger|board|all] [--gate] [--help]",
  "options": [
    {
      "flag": "-i, --input <path>",
      "behavior": "Required. Accepts a consolidated snapshot file ({prs:[...]} or bare array) or a directory of per-PR JSON files (sorted by filename for determinism)."
    },
    {
      "flag": "-q, --queues <path>",
      "behavior": "Queue map. Defaults to <input-dir>/queue-map.json if present, else single fallback queue 'unowned-queue'."
    },
    {
      "flag": "-c, --config <path>",
      "behavior": "Thresholds, wip_cap, gate limits, percentiles. Defaults to built-in thresholds {t1:8, review:12, author:24, merge:4}, wip_cap 6, gate {max_stale:8, max_open_wip:12}, percentiles [50,75,90]."
    },
    {
      "flag": "--now <iso>",
      "behavior": "Evaluation instant for open PRs and staleness. Default: max event timestamp in the snapshot (deterministic, never the wall clock unless no events exist)."
    },
    {
      "flag": "--format <human|json|md>",
      "behavior": "Output rendering. --json is an alias for --format json. md renders the public digest + ledger tables for pasting into an issue/PR."
    },
    {
      "flag": "--section <ledger|board|all>",
      "behavior": "Limit output sections. Default all."
    },
    {
      "flag": "--gate",
      "behavior": "CI mode: exit 3 if stale_total > gate.max_stale or open_non_draft > gate.max_open_wip (each null-disabled); otherwise exit 0."
    },
    {
      "flag": "--help",
      "behavior": "Usage text, exit 0."
    }
  ],
  "exit_codes": {
    "0": "ok",
    "2": "usage error or malformed input (missing timestamps, unknown state, unreadable file)",
    "3": "gate breach (only with --gate)"
  },
  "json_output_contract": {
    "schema": "review-wait-ledger/v1 (asserted by tests; additive keys allowed, no removals)",
    "top_level_keys": [
      "schema",
      "generated_at",
      "as_of",
      "inputs",
      "ledger",
      "board",
      "privacy",
      "warnings"
    ],
    "ledger": {
      "completed": "stats over merged PRs",
      "by_bucket": {
        "<draft|t1_queue_wait|t2_review_turn|t2_author_turn|merge_gate|open_to_close>": "{n, total_h, median_h, p75_h, p90_h}"
      },
      "wait_share": {
        "t1": "number 0..1",
        "t2_review": "number",
        "t2_author": "number",
        "merge_gate": "number"
      },
      "multi_round_share": "number",
      "rework_rounds": "{median, p90, total}",
      "by_queue": "[{queue, merged_prs, t1_median_h, t1_p90_h, t2_median_h, lifetime_p90_h, rework_rounds_median, open_now, stale_now}]",
      "open_snapshot": {
        "open_non_draft": "int",
        "open_draft": "int",
        "wip_by_turn": "{turn: int}",
        "wip_by_queue": "{queue: int}"
      },
      "little_law": {
        "window_days": "number",
        "arrival_rate_per_day": "number",
        "mean_sojourn_h": "number",
        "predicted_wip": "number",
        "observed_wip": "int",
        "drift": "number",
        "verdict": "consistent|wip_drift_high|wip_drift_low (consistent when |predicted-observed|/observed <= 0.25)",
        "wip_removed_if_t1_halved": "number"
      }
    },
    "board": {
      "as_of": "iso",
      "stale_total": "int",
      "lanes": "[{turn, label, threshold_h, count, stale_count, oldest_phase_age_h, stale_items: [{ref: '#4821', number, title_truncated_56, queue, phase_age_h, ready_age_h, rework_rounds, ci_state, priority: 'stale'}]}] (fixed lane order: t1_queue_wait, t2_review_turn, t2_author_turn, merge_gate; items sorted phase_age_h desc then number asc)",
      "digest_text": "string — plaintext, paste-ready public channel digest, one line per stale PR: '[T1 queue wait >8h] #4821 payments-team — 31.5h in queue (\"Add idempotency key to refund webhook\")'; footer line 'No individual reviewers are named. Queues only.'"
    },
    "privacy": {
      "identities_emitted": false,
      "note": "assertEquals: no fixture login string and no key named author/reviewer/by_author appears in any output"
    },
    "warnings": "[string] e.g. 'PR #4801 has no events after ready_for_review; treated as still in T1'"
  },
  "markdown_output": "Board digest fenced block + per-queue ledger table + CRT node mapping footer, generated from the same JSON object (no separate logic).",
  "core_functions_for_tests": [
    "percentile(sortedOrUnsortedNumbers, p) — nearest-rank: idx = max(0, ceil(p/100*n)-1), null for empty",
    "round1(x)",
    "normalizeSnapshot(raw, queueMap) — drops identities, resolves queue",
    "classifyTurns(pr, asOf) → {buckets, turn, phase_age_h, ready_age_h, rework_rounds, ci_state, stale, stale_threshold_h}",
    "computeLedger(prs, asOf, config)",
    "buildBoard(prs, asOf, config)",
    "computeLittleLaw(prs, asOf)",
    "simulateT1Cut(ledger, {reduceT1Fraction, arrivalMultiplier, t1ThresholdH}) → {predictedWip, wipAvoided, staleCount, pctUnderThreshold}",
    "renderHuman / renderMarkdown / buildDigest → strings with zero identity fields"
  ]
}
```

## Interactive HTML UI Spec

```json
{
  "file": "tools/review-wait-ledger/index.html",
  "constraints": [
    "Single self-contained file, zero external scripts/CSS/fonts/network requests (works over file://), inline CSS + inline JS, embedded sample snapshot mirroring fixtures/repo-snapshot.json (~38 PRs) plus embedded queue map and config.",
    "No external dependencies; must render correctly at 380px and 1280px; system font stack; prefers-color-scheme light/dark; prefers-reduced-motion respected.",
    "Keyboard-first: all controls reachable via Tab with visible focus ring; number keys 1–4 switch tabs; sliders use native arrow keys; 'd' copies the public digest; '?' opens a shortcut overlay; Esc closes it. Changes announce via aria-live=polite.",
    "Zero individual names or per-person views anywhere in markup, data, or labels."
  ],
  "tabs": [
    {
      "key": "1",
      "name": "Wait Ledger",
      "content": "KPI strip (median T1, median T2, T1 share of lifetime, stale count, open WIP vs cap); stacked-turn bar comparing the median PR and p90 PR across T1 / review turn / author turn / merge gate; per-queue table with T1 median/p90, T2 median, rework rounds, stale now; a plain-language sentence generated from the numbers ('58% of a merged PR's open life is spent waiting for someone to look at it for the first time')."
    },
    {
      "key": "2",
      "name": "Public Queue Board",
      "content": "Four lanes in CRT order (T1 queue wait, Review turn, Author turn, Merge gate) as cards: PR ref, truncated title, queue badge, phase age, threshold, CI badge, STALE flag when phase_age > threshold. Unowned-queue PRs get a distinct 'unowned' outline. 'Copy public digest' button writes board.digest_text to clipboard (textarea-select fallback) and announces 'Digest copied — no names included' in aria-live."
    },
    {
      "key": "3",
      "name": "Little's Law Lever",
      "content": "Sliders: cut T1 by 0–90% (step 5), arrival rate multiplier 0.5–2.0, T1 stale threshold 2–48h. Live readouts: predicted WIP = λ × sojourn, WIP avoided = λ × ΔT1, open WIP vs wip_cap, stale count and share of open PRs under threshold; a small bar that re-renders the turn stack for the counterfactual median PR. All values recomputed in-page from embedded data with a compact mirror of core.mjs."
    },
    {
      "key": "4",
      "name": "CRT & Method",
      "content": "CSS/ASCII boxes-and-arrows chain R2+C11+C26/C15 → U1a·U1b → U1 → U2/U5 → U15/E40 with this tool's measurement points highlighted (T1/T2 split at U1a/U1b, public board at R2, gate at R20/R21), the empirical evidence footnotes (Sadowski 2018; Maddila Nudge 60.62%, 197h→77h; 52/55 bounce), and the explicit privacy note."
    }
  ],
  "embedded_data_mirror_test": "test.mjs asserts: (a) index.html contains no 'http://' or 'https://' resource loads; (b) the embedded JSON parses and has PR count equal to fixtures/repo-snapshot.json; (c) none of the fixture login strings appear in index.html; (d) no <script src> or <link rel=stylesheet> external references."
}
```

## Acceptance Tests

1. ```json
{
  "id": "T01",
  "name": "T1/T2 turn split exact arithmetic",
  "given": "Synthetic PR: created 00:00, ready 00:00, first non-author human comment at +30h, changes_requested at +32h, author push at +44h, approved at +50h, merged at +54h",
  "then": "buckets = {t1_queue_wait_h: 30.0, t2_review_turn_h: 12.0 (2h + 6h), t2_author_turn_h: 12.0, merge_gate_h: 4.0, draft_h: 0}; rework_rounds = 1; sum equals 58.0h open-to-merge lifetime."
}
```
2. ```json
{
  "id": "T02",
  "name": "Bot, CI, self and routing events do not end T1",
  "given": "PR ready at T0; events: bot comment +1h, check_run success +2h, author commit +3h, review_requested +4h, no human non-author event; as_of = T0 + 10h",
  "then": "turn = t1_queue_wait, phase_age_h = 10.0, first_human_touch = false; with threshold 8h stale = true."
}
```
3. ```json
{
  "id": "T03",
  "name": "Draft time is excluded from T1 and from staleness",
  "given": "is_draft true, created T0, ready_for_review at T0 + 72h, first human review approved at +74h, merged at +75h",
  "then": "draft_h = 72.0, t1_queue_wait_h = 2.0, merge_gate_h = 1.0, open_to_close = 3.0. An open draft is never stale and is counted in open_draft, not open_non_draft."
}
```
4. ```json
{
  "id": "T04",
  "name": "Multi-round rework and turn hand-back",
  "given": "PR with 3 changes_requested reviews interleaved with author pushes, plus a reviewer comment during an author turn",
  "then": "rework_rounds = 3; reviewer comment during t2_author_turn does not flip the turn; multi_round_share counts it as 1 merged PR with ≥1 round; T2 buckets equal manual sum."
}
```
5. ```json
{
  "id": "T05",
  "name": "Age vs phase age staleness",
  "given": "Open PR created 240h ago, re-requested 2h ago; t2_review_turn threshold 12h, as_of now",
  "then": "ready_age_h = 240.0, phase_age_h = 2.0, stale = false; board item appears in the lane as non-stale with stale_count 0 for that lane."
}
```
6. ```json
{
  "id": "T06",
  "name": "Percentile edge cases",
  "given": "percentile([], 50); percentile([5], 50); percentile([1,2,3,4], 50); percentile([1,2,3,4,5,6,7,8,9,10], 90)",
  "then": "null; 5; 2 (nearest-rank lower median); 9."
}
```
7. ```json
{
  "id": "T07",
  "name": "Queue resolution order and unowned fallback",
  "given": "PR with label area/growth and path src/payments/x.ts; PR with only path src/platform/a/b.ts; PR with neither",
  "then": "growth-team (label wins, queue-file order); platform-team (** glob); unowned-queue (fallback). Unowned-queue appears in by_queue and its stale PRs appear in the digest."
}
```
8. ```json
{
  "id": "T08",
  "name": "Little's Law consistency check and what-if lever",
  "given": "Toy snapshot: 4 PRs opened over 2.0 days, 2 merged with mean sojourn 24h, 2 open; config wip_cap 4",
  "then": "arrival_rate_per_day = 2.0, predicted_wip = 2.0, observed_wip = 2, verdict = consistent; with observed 4 open → wip_drift_high. simulateT1Cut(reduceT1Fraction 0.5) reduces predictedWip by arrival_rate × median(T1)/2/24 and never increases staleCount."
}
```
9. ```json
{
  "id": "T09",
  "name": "Privacy: zero identities in every output",
  "given": "Full fixtures/repo-snapshot.json containing logins dana.k, ravi.p, mina.s, and [bot] actors",
  "then": "JSON, human, markdown, digest_text and index.html each contain none of those strings and no object key named author/reviewer/by_author; privacy.identities_emitted === false; every grouping key in by_queue/wip_by_queue is a queue id, never a login."
}
```
10. ```json
{
  "id": "T10",
  "name": "Determinism and schema stability",
  "given": "Same input + same --now executed twice; and a schema check on the JSON output",
  "then": "Byte-identical JSON both runs; top-level keys exactly include schema, generated_at, as_of, inputs, ledger, board, privacy, warnings; schema === 'review-wait-ledger/v1'; lanes are always in fixed order [t1_queue_wait, t2_review_turn, t2_author_turn, merge_gate] and items sorted phase_age_h desc then number asc."
}
```
11. ```json
{
  "id": "T11",
  "name": "Gate exit codes and malformed input",
  "given": "cli run with --gate on the fixture (stale 6, open 9) vs config override max_stale 5 vs a snapshot missing created_at vs a file that is not JSON",
  "then": "exit 0; exit 3; exit 2 with a clear stderr message naming the offending PR; exit 2."
}
```
12. ```json
{
  "id": "T12",
  "name": "Fixture smoke invariants",
  "given": "fixtures/repo-snapshot.json + queue-map.json + config.json, --now 2026-03-13T17:00:00Z",
  "then": "merged 27, open_non_draft 9, open_draft 1, closed_unmerged 1; stale_total 6 with lane counts {t1:3, review:1, author:1, merge:1}; per-PR bucket sum equals open-to-merge lifetime within 0.1h for all 38 PRs; wait_share components sum to 1.0 ± 0.001; at least one stale item sits in unowned-queue; a merged-excluded closed-unmerged PR never enters completed stats."
}
```
13. ```json
{
  "id": "T13",
  "name": "Edge PRs: no events, closed unmerged",
  "given": "PR with created_at only and state open; PR with state closed and closed_at set and no merged_at",
  "then": "First stays t1_queue_wait from created_at with a warning; second is counted in closed_unmerged and excluded from completed bucket stats and from board lanes."
}
```
14. ```json
{
  "id": "T14",
  "name": "HTML self-containment and embedded mirror",
  "given": "Read index.html as text",
  "then": "No external <script src>/<link>/http(s) resource loads; embedded JSON parses and PR count equals the fixture; the page's inlined metrics for the embedded data match the CLI JSON numbers for median T1 and stale_total (compared via values duplicated in a data-* attribute or script constant); required keyboard hooks (keydown for 1–4, 'd', '?', Esc) and aria-live region exist; no fixture logins present."
}
```

## Additional Spec Fields

### crt_causal_chain

R2 + C11 + C26/C15 (unowned, invisible queue; hidden DM routing) → U1a queue starvation + U1b iteration rounds are indistinguishable → U1 end-to-end wait has no owner → U14 delay gets misattributed to person speed instead of policy → E2/E3 constraint capacity burned on avoidable rework + U2/U5 authors batch more while waiting → E40/E51 overproduction of unreviewed PR inventory with no customer changelog growth (U15). This tool inserts measurement at U1a/U1b with queue-level attribution and exposes the live queue publicly so the constraint's hours go to the oldest, most stalled work.

### differentiation_from_registry

```json
{
  "#7 review-cliff-gauge": "That tool models Kingman utilization cliffs and locates ρ→1 headroom from arrival/service rates. review-wait-ledger does not model utilization; it measures where elapsed time actually went per PR (T1 queue vs review turn vs author turn vs merge gate) and which open PRs are stale right now.",
  "#8 bounce-cause-pareto": "That tool mines why review bounced (cause categories, checklists). This tool counts rework rounds only as timing structure and never classifies causes.",
  "#9 feature-sunset-clock": "Feature-level hypothesis/carrying cost; unrelated unit of analysis.",
  "#10 approval-drift-audit": "Audits post-approval tree drift; this tool's merge_gate bucket is time-after-approval, not diff inspection.",
  "#11 batch-spiral-probe": "That tool is a within-author statistical test of T1→next-PR size. review-wait-ledger never groups by author and never analyses next-PR size; it decomposes wait turns and publishes a queue board.",
  "#12 correction-to-check": "Mines review comments into executable checks; review-wait-ledger consumes only event timestamps/types, not review comment text."
}
```

### privacy_invariants

1. No author, reviewer, assignee or commenter login is emitted in JSON, human summary, markdown, digest_text, warnings, or index.html.
2. Parsing drops identity fields before any computation; events retain only {type, at, actor_type: 'human'|'bot', by_author: boolean, review_state?, conclusion?}.
3. All grouping keys are queue ids, repo names, PR numbers, or turn names — never people.
4. No ranking, sorting, scoring or leaderboard keyed by person exists in any function signature.
5. Board items are sorted by phase_age_h then PR number, never by reviewer or author.

### non_goals

1. Per-person reviewer speed or author velocity metrics
2. Predicting PR size (that is #11)
3. Modeling utilization cliffs (that is #7)
4. Posting to Slack/GitHub directly (the tool emits a paste-ready digest and JSON; delivery is out of scope and zero-network)
5. Business-hours calendar arithmetic in v1 (wall-clock hours only; thresholds are configurable)

### files

1. tools/review-wait-ledger/cli.mjs — arg parsing, file/dir loading, section selection, format rendering, exit codes
2. tools/review-wait-ledger/core.mjs — pure functions: percentile, round1, normalizeSnapshot, classifyTurns, computeLedger, computeLittleLaw, buildBoard, buildDigest, renderHuman, renderMarkdown, simulateT1Cut
3. tools/review-wait-ledger/index.html — self-contained 4-tab visualiser with embedded sample data
4. tools/review-wait-ledger/test.mjs — node --test suite covering T01–T14
5. tools/review-wait-ledger/README.md
6. tools/review-wait-ledger/fixtures/repo-snapshot.json
7. tools/review-wait-ledger/fixtures/queue-map.json
8. tools/review-wait-ledger/fixtures/config.json

### readme_outline

1. What it does in one paragraph and the one command that shows it
2. CRT causal chain with node ids (R2, C11, C26/C15 → U1a/U1b → U1 → U13/U2/U5 → U15/E40) as an ASCII diagram
3. Goldratt/TOC principles applied: constraint is review attention; measure queues not people; hour lost at bottleneck; DBR rope = wip_cap + --gate; Little's Law ΔWIP = λ·ΔT1
4. The turn clock: precise definitions and state machine table, plus GitHub timeline → canonical event mapping
5. Input schema, queue-map schema, config schema, and the documented jq/gh recipe to build a real snapshot with zero manual filing
6. CLI reference with copy-pasteable examples (human, --json, --format md, --gate, --now) and exit codes
7. JSON output contract (v1) with an abridged example
8. The public digest format, Nudge evidence (Maddila 2022, 197h→77h, −60.62%) and Sadowski 2018 T1/T2 grounding
9. Privacy design: what is dropped at parse time and why no per-person output exists
10. Fixtures: provenance and expected outcomes
11. HTML UI keyboard shortcuts and what-if lever
12. How to run tests (node --test tools/review-wait-ledger/test.mjs)
13. Customer-value impact and how to read the ledger trends over time
14. Non-goals and relationship to the other registry tools (#7–#12)

<!-- factory-spec-run: "run_1b8c7014f35242039bdaad5d58a04860" -->
