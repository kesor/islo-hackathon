# Full-Kit Gate: Pre-Review Packet Verifier with Evidence Freshness Binding, Test-Delta Coupling and a Rolled Throughput Yield Receipt

- **Slug:** `full-kit-gate`
- **Title:** Full-Kit Gate: Pre-Review Packet Verifier with Evidence Freshness Binding, Test-Delta Coupling and a Rolled Throughput Yield Receipt
- **Spec Run:** `run_1b8c7014f35242039bdaad5d58a04860`
- **Repository:** `kesor/islo-hackathon`
- **CRT Nodes:** `E15`, `U13`, `E7`, `E8`, `U1b`, `E40`, `C19`

## TOC Mechanism & Causal Mapping

```json
{
  "summary": "Subordinate the review constraint: never let the drum (the human reviewer) spend its finite minutes on a defective packet. The receipt is the rope token that releases work into the review buffer only at full-kit quality.",
  "principles": [
    "Identify the constraint: human review capacity, not PR output (U1/E2/E3).",
    "Subordinate: a non-constraint check runs upstream in author time (cheap, parallel, sub-second) so the constraint only ever sees packets that will pass in one round.",
    "Prevention over inspection: an inspection at the end of a series cannot raise the series yield; only removing a failure cause from a stage does (GUIDE s7, 76 items / 218 starts).",
    "Rolled Throughput Yield (series yield): five stages each at ~85% yield only lands 0.37 of starts on the first pass. The tool prints the multiplicative series so teams attack the lowest-yield stage first (Goldratt: an hour lost at the bottleneck is an hour lost for the whole factory).",
    "Do not create a new constraint: the gate is deterministic (no LLM, no human queue), tiered (advisory for low-risk packets), runs locally in milliseconds, and has no authority over people — only over packets.",
    "Measure flow, never people: every metric belongs to a PR, a stage, a queue, or a shared outcome. Author identity is stripped from all output."
  ],
  "goldratt_grounding": "The Goal (bottleneck subordination, local optima are traps), It's Not Luck (removing a cause vs. resolving a conflict — the conflict here is 'review fast for throughput' vs. 'review hard for quality'; the gate dissolves it by moving quality arbitration off the constraint), Necessary But Not Sufficient (measuring a gate that raises first-pass yield, not PR counts). Also Little's Law (WIP in review falls as first-pass yield rises) and Seddon (failure demand vs. value demand)."
}
```

## Customer Value Link

```json
{
  "claim": "Review capacity is a fixed, shared budget for turning code into customer outcomes. Every bounce spends that budget on failure demand, pushing customer-linked work further down the T1 queue.",
  "mechanism": [
    "Eliminating a bounce returns ~2 review minutes/round x 35 min and ~6.45 hours of flow time (author rework + requeue wait + re-review) per averted round trip, measured per PR, never per person.",
    "The INTENT stage refuses to release review capacity to work that has no ticket / hypothesis / changelog link (targets C19: untraced customer outcome), shifting the constraint's minutes toward value demand.",
    "Shorter review queues shorten the loop between a shipped hypothesis and the customer feedback that validates it; shorter loops mean customer-requested value reaches production faster and failed hypotheses are killed sooner (pairs with the separate feature-sunset-clock).",
    "The ledger turns 'how much of our engineering start volume reaches a customer' into a single number the org can watch: rolled throughput yield and starts-per-landing (baseline from GUIDE s7: 2.87)."
  ],
  "non_goals": [
    "Does not score, rank, name, or gamify engineers; author logins and emails are stripped from every output.",
    "Does not decide whether a change is valuable — it only verifies that the packet makes the reviewer able to decide in one round.",
    "Does not replace post-approval drift auditing (#10), bounce-cause mining (#8), or correction-to-check codification (#12); it consumes their outputs as configuration."
  ]
}
```

## Inputs and Fixtures

```json
{
  "zero_filing_tax_statement": "Every input is either produced automatically (git diff, CI check-runs, PR metadata) or is a single fenced `kit` JSON block that the existing PR template already asks for. No dashboard to fill, no external service, no login.",
  "inputs": [
    {
      "name": "pr.json",
      "source": "GitHub REST: GET /repos/{o}/{r}/pulls/{n} joined with /pulls/{n}/files",
      "shape": "{ number, title, body, draft, head: { sha, ref }, base: { sha }, pushed_at, additions, deletions, changed_files, labels: [{name}], closingIssuesReferences: [{number}], files: [{ filename, status: added|modified|removed|renamed|changed, additions, deletions, changes, patch, previous_filename }], user: { login } }",
      "note": "`user`, `author`, `assignees`, `merged_by` are read only to be discarded — never emitted."
    },
    {
      "name": "checks.json",
      "source": "GitHub REST: GET /repos/{o}/{r}/commits/{sha}/check-runs (or actions/workflow runs)",
      "shape": "{ check_runs: [{ id, name, head_sha, status, conclusion, started_at, completed_at, html_url, app: { slug } }] }",
      "note": "Only head_sha, name, conclusion and completed_at are consumed."
    },
    {
      "name": "history.json",
      "source": "Aggregate stage ledger produced by the existing review-timeline harvest (counts only, no identities)",
      "shape": "{ window: {from,to}, items: { landed, starts, multi_start, bounced }, stages: [{ id, checked, failed }], round_trip: { review_minutes_per_round, author_rework_minutes, requeue_wait_minutes }, clean_residual_bounce_rate }",
      "note": "Drives per-stage yield, RTY, bounce-probability union and capacity pricing. Sample window is calibrated to GUIDE s7 (76 landed / 218 starts / 55 multi-start / 52 bounced)."
    },
    {
      "name": "gate.config.json (optional)",
      "source": "Repository config, checked in once",
      "shape": "{ protected_paths: [globs], advisory_max_churn, advisory_max_files, min_intent_chars, min_blast_radius_coverage, packet_map_min_coverage, large_review_churn, required_check_names: [], stage_weights: {} }"
    }
  ],
  "fixtures": [
    {
      "path": "fixtures/gate.config.json",
      "purpose": "Default thresholds.",
      "content": {
        "protected_paths": [
          ".github/**",
          "infra/**",
          "migrations/**",
          "**/auth/**",
          "**/payments/**",
          "package.json",
          "pyproject.toml",
          "Dockerfile*"
        ],
        "advisory_max_churn": 30,
        "advisory_max_files": 3,
        "min_intent_chars": 40,
        "min_blast_radius_coverage": 0.9,
        "packet_map_min_coverage": 0.75,
        "large_review_churn": 240,
        "required_check_names": [],
        "stage_weights": {
          "intent": 1,
          "blast_radius": 1.2,
          "test_delta": 1.2,
          "verification_freshness": 1,
          "packet_map": 0.8
        }
      }
    },
    {
      "path": "fixtures/history.json",
      "purpose": "Stage ledger used for RTY, bounce union probability and capacity pricing. Yields: intent 106/120=0.8833, blast_radius 103/120=0.8583, test_delta 89/120=0.7417, verification_freshness 96/120=0.8000, packet_map 99/120=0.8250 -> RTY 0.3711, starts_per_landing 2.6944.",
      "content": {
        "window": {
          "from": "2026-08-01",
          "to": "2026-10-31"
        },
        "items": {
          "landed": 76,
          "starts": 218,
          "multi_start": 55,
          "bounced": 52
        },
        "stages": [
          {
            "id": "intent",
            "checked": 120,
            "failed": 14
          },
          {
            "id": "blast_radius",
            "checked": 120,
            "failed": 17
          },
          {
            "id": "test_delta",
            "checked": 120,
            "failed": 31
          },
          {
            "id": "verification_freshness",
            "checked": 120,
            "failed": 24
          },
          {
            "id": "packet_map",
            "checked": 120,
            "failed": 21
          }
        ],
        "round_trip": {
          "review_minutes_per_round": 35,
          "author_rework_minutes": 42,
          "requeue_wait_minutes": 310
        },
        "clean_residual_bounce_rate": 0.05
      }
    },
    {
      "path": "fixtures/pr-complete.json",
      "purpose": "PR #4821, full kit, fresh green CI at head SHA. Expect verdict=pass, receipt.valid=true, kit_completeness=1.0, bounce_probability_if_submitted=0.05, bounces_averted_expected=0.0, constraint_minutes_protected=0, flow_hours_saved_expected=0.0, exit 0. risk_tier=standard, gate_mode=block.",
      "content": {
        "number": 4821,
        "title": "Add receipt verification to the review queue",
        "head": {
          "sha": "9f2c1ab0d4e5f6a7b8c9d0e1f2a3b4c5d6e7f801",
          "ref": "feat/review-receipt"
        },
        "pushed_at": "2026-10-30T10:31:00Z",
        "files": [
          {
            "filename": "src/review/queue.mjs",
            "status": "modified",
            "additions": 48,
            "deletions": 12
          },
          {
            "filename": "tests/review/queue.test.mjs",
            "status": "modified",
            "additions": 62,
            "deletions": 4
          },
          {
            "filename": "src/review/receipt.mjs",
            "status": "added",
            "additions": 30,
            "deletions": 0
          },
          {
            "filename": "tests/review/receipt.test.mjs",
            "status": "added",
            "additions": 25,
            "deletions": 0
          },
          {
            "filename": "docs/review-flow.md",
            "status": "modified",
            "additions": 9,
            "deletions": 2
          },
          {
            "filename": "CHANGELOG.md",
            "status": "modified",
            "additions": 3,
            "deletions": 0
          }
        ],
        "body_kit_block": {
          "intent": "Reviewers currently open PRs that state no goal; this adds a receipt so a review can start from a declared intent and a proof of verification instead of a cold diff.",
          "ticket": "#4711",
          "risk": "standard",
          "rollback": "Revert the single commit; the receipt is additive and read-only.",
          "blast_radius": {
            "files": 6,
            "areas": [
              "CHANGELOG.md",
              "docs",
              "src/review",
              "tests/review"
            ],
            "public_surface": true
          },
          "tests": {
            "new_assertions": 34,
            "exemption": null
          },
          "verification": {
            "command": "node --test tests/review/*.test.mjs",
            "run_id": 918273
          }
        },
        "body_changes_section": [
          "- `src/review` - receipt builder and queue hand-off",
          "- `tests/review` - 34 new assertions across queue and receipt",
          "- `docs` - review-flow documentation updated",
          "- `CHANGELOG.md` - one entry under Unreleased"
        ]
      }
    },
    {
      "path": "fixtures/pr-stale-evidence.json",
      "purpose": "PR #4830. CI is green but completed at 10:02Z, and the branch was force-pushed at 10:31Z to a new SHA. Expect BLOCKED, finding EVIDENCE_STALE, exit 2, bounce_probability_if_submitted=0.24, bounces_averted_expected=0.19, constraint_minutes_protected=13, flow_hours_saved_expected=1.2.",
      "content": "{ head.sha: 77ab…, pushed_at: 2026-10-30T10:31:00Z, check_runs: [{ head_sha: c31d… (old), conclusion: success, completed_at: 2026-10-30T10:02:00Z }] }"
    },
    {
      "path": "fixtures/pr-hollow-test-delta.json",
      "purpose": "PR #4833. Adds tests/pricing/rounding.test.mjs containing only three test.todo() stubs and deletes 6 assertions in tests/legacy/pricing.test.mjs. Expect BLOCKED test_delta with TEST_DELTA_HOLLOW, TEST_DELTA_GAMED, TEST_DELTA_NEGATIVE; bounce_probability 0.2954, minutes 17, hours 1.6, kit_completeness 0.7692.",
      "content": "{ files: [src/pricing/rounding.mjs +38/-6, tests/pricing/rounding.test.mjs +14/-0 (patches contain test.todo( x3, zero expect(, one describe.skip), tests/legacy/pricing.test.mjs +0/-18 (6 assertion lines removed), CHANGELOG.md +2/-0], churn 78 }"
    },
    {
      "path": "fixtures/pr-understated-blast.json",
      "purpose": "PR #4837. Declares risk=low, files=2, areas=[src/billing]; actual diff is 9 files / churn 312 including infra/prod/main.tf and .github/workflows/release.yml and a new `export` in src/billing/invoice.mjs. Expect BLOCKED blast_radius with BLAST_RADIUS_UNDERSTATED, BLAST_RADIUS_COUNT_MISMATCH, RISK_TIER_MISMATCH, PUBLIC_SURFACE_UNDECLARED plus advisory LARGE_REVIEW_NO_MAP; risk_tier=high, gate_mode=block; bounce_probability 0.1846, minutes 9, hours 0.9.",
      "content": "{ declared: { risk: low, blast_radius: { files: 2, areas: [src/billing], public_surface: false } }, actual: 9 files / 271 additions / 41 deletions }"
    },
    {
      "path": "fixtures/pr-docs-only.json",
      "purpose": "PR #4840. Two markdown files, churn 12, no source change, no CI run. Expect verdict=advisory, gate_mode=advisory, test_delta=not_applicable, receipt.valid=true, exit 0, kit_completeness=1.0.",
      "content": "{ files: [docs/review-flow.md +8/-2, README.md +2/-0] }"
    },
    {
      "path": "fixtures/pr-no-intent.json",
      "purpose": "PR #4844. Body is the unfilled template (HTML comments, TODO, no ticket), no kit block, empty blast-radius heading, no checks.json run. Expect BLOCKED with INTENT_BOILERPLATE, TICKET_UNLINKED, ROLLBACK_UNSTATED, BLAST_RADIUS_UNDECLARED, PACKET_MAP_GAPS, NO_VERIFICATION_ARTIFACT; bounce_probability 0.5245, minutes 33, hours 3.1, kit_completeness 0.2308.",
      "content": "{ body: '<!-- what changes and why -->\\n## Intent\\nTODO: describe the intent\\n## Blast radius\\n', files: [src/search/index.mjs +52/-7, src/search/rank.mjs +18/-4, tests/search/index.test.mjs +40/-3], check_runs: [] }"
    },
    {
      "path": "fixtures/checks-fresh.json",
      "purpose": "Two check runs on head 9f2c1ab…, both conclusion=success, completed_at 2026-10-30T10:44:00Z (after pushed_at 10:31:00Z). Used by pr-complete.",
      "content": "{ check_runs: [{ id: 918273, name: 'test', head_sha: '9f2c1ab…', conclusion: 'success', completed_at: '2026-10-30T10:44:00Z' }, { id: 918274, name: 'build', head_sha: '9f2c1ab…', conclusion: 'success', completed_at: '2026-10-30T10:47:00Z' }] }"
    },
    {
      "path": "fixtures/checks-stale.json",
      "purpose": "Green run recorded against the pre-force-push SHA. Used by pr-stale-evidence.",
      "content": "{ check_runs: [{ id: 919001, name: 'test', head_sha: 'c31d…', conclusion: 'success', completed_at: '2026-10-30T10:02:00Z' }] }"
    }
  ]
}
```

## CLI Contract

```json
{
  "entrypoint": "tools/full-kit-gate/cli.mjs",
  "runtime": "Node >= 20, ESM, zero external dependencies (node:fs, node:path, node:crypto, node:process only)",
  "commands": [
    {
      "name": "check",
      "usage": "node tools/full-kit-gate/cli.mjs check --pr <pr.json> [--checks <checks.json>] [--history <history.json>] [--config <gate.config.json>] [--format summary|json] [--strict] [--out <file>]",
      "behavior": "Evaluates the five stages for one PR and emits a full-kit-gate/receipt-v1 object. `--pr -` reads stdin. `--strict` turns advisory findings into blockers (exit 2). `--out` writes JSON to a file instead of stdout. Repeating `--pr` emits a batch envelope: { schema: 'full-kit-gate/batch-v1', count, blocked, advisory, receipts: [...] }."
    },
    {
      "name": "ledger",
      "usage": "node tools/full-kit-gate/cli.mjs ledger --history <history.json> [--pr <pr.json> ...] [--format summary|json]",
      "behavior": "Emits full-kit-gate/ledger-v1: per-stage yields, rolled throughput yield, starts-per-landing, observed GUIDE s7 calibration (landed 76, starts 218, 2.87 starts/landing, first-pass landing rate 0.349, 52/55 bounced), series-vs-observed gap, top_leak_stage, what-if ranking and capacity cost. With --pr, appends a `preview` block counting how many sampled PRs would be blocked."
    },
    {
      "name": "explain",
      "usage": "node tools/full-kit-gate/cli.mjs explain <FINDING_CODE>",
      "behavior": "Prints the cause, the empirical evidence and the exact remediation for a finding code. Deterministic text, no network."
    }
  ],
  "flags": {
    "--format": "summary (default) | json",
    "--strict": "boolean",
    "--out": "path",
    "--help": "usage text"
  },
  "exit_codes": {
    "0": "receipt valid (pass or advisory)",
    "1": "usage, IO or JSON parse error (message on stderr, nothing on stdout)",
    "2": "receipt blocked (or --strict with advisories)"
  },
  "determinism": "No wall-clock time, no randomness, no locale-dependent formatting; findings sorted by code; stage order fixed [intent, blast_radius, test_delta, verification_freshness, packet_map]; arrays of areas sorted. inputs_digest = first 12 hex chars of sha256 over the exact input bytes, for traceability.",
  "privacy": "Output never contains user.login, author, assignee, email or any per-person field; the PR fixture deliberately includes user.login to prove the stripping.",
  "receipt_json": {
    "schema": "full-kit-gate/receipt-v1",
    "pr": {
      "number": 4833,
      "title": "…",
      "head_sha": "3c91e0a…",
      "risk_tier": "standard",
      "gate_mode": "block",
      "changed_files": 5,
      "churn": 168,
      "areas": [
        "<root>",
        "src/pricing",
        "tests/legacy",
        "tests/pricing"
      ],
      "protected_paths_touched": []
    },
    "receipt": {
      "valid": false,
      "verdict": "blocked"
    },
    "stages": [
      {
        "id": "test_delta",
        "label": "Test delta & coupling",
        "weight": 1.2,
        "verdict": "fail",
        "facts": {
          "assertion_delta": -6,
          "test_case_delta": 3,
          "coupling_coverage": 0.5,
          "skip_markers": 3
        },
        "findings": [
          {
            "code": "TEST_DELTA_HOLLOW",
            "severity": "block",
            "message": "tests/pricing/rounding.test.mjs adds 0 assertions",
            "fix": "Replace the 3 test.todo(...) stubs with assertions over rounding boundaries."
          }
        ]
      }
    ],
    "kit_completeness": 0.7692,
    "bounce_probability_if_submitted": 0.2954,
    "bounces_averted_expected": 0.2454,
    "constraint_minutes_protected": 17,
    "flow_hours_saved_expected": 1.6,
    "residual_bounce_rate": 0.05,
    "next_best_action": {
      "stage": "test_delta",
      "code": "TEST_DELTA_HOLLOW",
      "fix": "Replace the 3 test.todo(...) stubs with assertions over rounding boundaries."
    },
    "advisories": [],
    "inputs_digest": "a91f0c3d2b7e"
  },
  "human_summary_example": "Full-Kit Gate v1 - PR #4833 \"Harden pricing rounding\"\n  head 3c91e0a | 5 files | 168 churn | risk=standard | gate=block\n  areas: <root>, src/pricing, tests/legacy, tests/pricing\n\n  [ ok ] intent ................. Intent & work linkage\n  [ ok ] blast_radius ........... Blast radius declaration\n  [FAIL] test_delta ............. Test delta & coupling\n           TEST_DELTA_HOLLOW     tests/pricing/rounding.test.mjs adds 0 assertions\n           TEST_DELTA_NEGATIVE   6 assertions removed in tests/legacy/pricing.test.mjs\n  [ ok ] verification_freshness . Verification evidence freshness\n  [ ok ] packet_map ............. Reviewer packet map\n\n  RECEIPT: BLOCKED (1 blocking stage)\n  bounce probability if submitted: 29.5%  (clean baseline 5.0%)\n  constraint minutes protected: 17 | flow hours saved: 1.6\n  NEXT: replace the 3 test.todo(...) stubs in tests/pricing/rounding.test.mjs with assertions",
  "ledger_json": {
    "schema": "full-kit-gate/ledger-v1",
    "window": {
      "from": "2026-08-01",
      "to": "2026-10-31"
    },
    "stages": [
      {
        "id": "test_delta",
        "checked": 120,
        "failed": 31,
        "yield": 0.7417,
        "leak_share": 0.2897
      }
    ],
    "rolled_throughput_yield": 0.3711,
    "starts_per_landing": 2.6944,
    "observed": {
      "landed": 76,
      "starts": 218,
      "starts_per_landing": 2.8684,
      "first_pass_landing_rate": 0.3486,
      "multi_start_items": 55,
      "bounced_items": 52,
      "bounce_share_of_multi_start": 0.9455
    },
    "gap": {
      "series_vs_observed": -0.015,
      "note": "The series product is optimistic relative to observed starts-per-landing because stage failures are correlated (a packet missing intent usually also misses verification)."
    },
    "top_leak_stage": "test_delta",
    "what_if": [
      {
        "stage": "test_delta",
        "raise_yield_to": 0.95,
        "rty": 0.4755,
        "rty_delta": 0.1044
      }
    ],
    "capacity": {
      "review_minutes_per_round": 35,
      "round_trips_per_landing": 2.8684,
      "reviewer_minutes_lost_per_100_starts": 10035
    },
    "preview": null
  }
}
```

## Interactive HTML UI Spec

```json
{
  "file": "tools/full-kit-gate/index.html",
  "self_contained": "Single file, inline <style> and <script>, no CDN, no external fonts, no build step, works over file:// and python3 -m http.server. JS is IIFE-scoped (window.FKG is the only export) mirroring the boxes/ architecture contract. Does not touch boxes/, index.html or GUIDE.html.",
  "panels": [
    {
      "id": "series-yield-ladder",
      "title": "Rolled Throughput Yield Ladder",
      "what": "Five stage rows. Each row has a range slider (0-100%) initialised from the embedded history yields (88.3%, 85.8%, 74.2%, 80.0%, 82.5%). A cumulative curve shows the multiplicative bite of each stage. Live readouts: RTY = PRODUCT(y_s) and starts-per-landing = 1/RTY, with a dashed marker at the GUIDE s7 observed 2.87 starts/landing and a caption '5 stages at 90% = 59% RTY'.",
      "interaction": "Arrow keys adjust the focused slider; pressing 1-5 focuses stage row n; the lowest-yield row is badged 'biggest leak -> fix first' and the what-if delta is shown per row."
    },
    {
      "id": "packet-inspector",
      "title": "PR Packet Inspector",
      "what": "Five selectable sample packets (complete / stale evidence / hollow test delta / understated blast radius / docs-only / no intent). For the selected packet: header strip (number, head SHA, files, churn, risk tier, gate mode), five stage cards with verdict chips (PASS / FAIL / WAIVED / N/A - each with a glyph and text, never colour alone), each failing card listing finding codes, message and the one-line remediation, and a 'receipt JSON' <pre> with a copy button.",
      "interaction": "Buttons 1-6 or a <select> choose the packet; Up/Down move between stage cards; Enter expands a card to reveal the derived facts (assertion_delta, coupling_coverage, stale lag in minutes, area coverage)."
    },
    {
      "id": "fix-simulator",
      "title": "Fix Simulator",
      "what": "A checklist of the selected packet's blocking findings. Ticking a finding marks it as fixed for that stage; when all findings in a stage are ticked the stage flips to PASS. The panel recomputes bounce_probability_if_submitted, bounces_averted_expected, constraint_minutes_protected, flow_hours_saved_expected and kit_completeness with the exact CLI formulas, and flips the receipt from BLOCKED to VALID.",
      "interaction": "Checkboxes (Space toggles); a Reset button restores the original packet. The formula used is printed under the readouts so the numbers are auditable on screen."
    }
  ],
  "embedded_data": "A single `const SAMPLES = {...}` literal containing gate.config.json, history.json, the pr/checks fixtures and the six precomputed receipts. The simulator recomputes only from those values with the documented formulas, so UI and CLI cannot drift.",
  "accessibility": "Skip link, semantic landmarks, aria-live='polite' status region announcing packet and receipt changes, visible :focus-visible outlines, 4.5:1 contrast, no colour-only signalling, all controls reachable and operable by keyboard, <details> block listing shortcuts.",
  "non_goals": "No network calls, no persistence, no analytics, no per-author anything."
}
```

## Acceptance Tests

1. ```json
{
  "name": "complete packet yields a valid block-mode receipt",
  "given": "pr-complete.json + checks-fresh.json + history.json",
  "expect": "verdict='pass', receipt.valid=true, all five stages pass, kit_completeness=1.0, bounce_probability_if_submitted=0.05, constraint_minutes_protected=0, exit 0"
}
```
2. ```json
{
  "name": "green CI captured before the last force-push is stale",
  "given": "pr-stale-evidence.json + checks-stale.json",
  "expect": "verdict='blocked', finding EVIDENCE_STALE on verification_freshness whose message contains both SHAs and the lag in minutes, exit 2"
}
```
3. ```json
{
  "name": "no check run for the head SHA is distinguishable from stale",
  "given": "pr-complete.json + empty check_runs",
  "expect": "finding NO_VERIFICATION_ARTIFACT (not EVIDENCE_STALE)"
}
```
4. ```json
{
  "name": "hollow test delta blocks",
  "given": "pr-hollow-test-delta.json",
  "expect": "test_delta verdict='fail', codes include TEST_DELTA_HOLLOW with assertion_delta=0 in facts; kit_completeness=0.7692"
}
```
5. ```json
{
  "name": "assertion deletion outweighing additions blocks",
  "given": "pr-hollow-test-delta.json",
  "expect": "facts.assertion_delta < 0 and TEST_DELTA_NEGATIVE present"
}
```
6. ```json
{
  "name": "skip/todo-only test file is treated as gamed",
  "given": "pr-hollow-test-delta.json",
  "expect": "TEST_DELTA_GAMED present, skip_markers=3"
}
```
7. ```json
{
  "name": "source change with no coupled test names the uncovered file",
  "given": "a source file with a sibling test removed from the diff",
  "expect": "TEST_COUPLING_MISSING with coupling_coverage < 1 and the uncovered path in the message"
}
```
8. ```json
{
  "name": "docs-only packet passes in advisory mode",
  "given": "pr-docs-only.json",
  "expect": "gate_mode='advisory', risk_tier='low', test_delta='not_applicable', receipt.valid=true, kit_completeness=1.0, exit 0 (and exit 2 under --strict only if advisories exist)"
}
```
9. ```json
{
  "name": "declared test exemption with rationale waives the stage",
  "given": "kit.tests.exemption of >= 20 chars",
  "expect": "test_delta verdict='waived', excluded from blocking, still counted in the completeness numerator"
}
```
10. ```json
{
  "name": "understated blast radius and low-risk labelling of protected paths block",
  "given": "pr-understated-blast.json",
  "expect": "BLAST_RADIUS_UNDERSTATED (naming infra/prod and .github/workflows), BLAST_RADIUS_COUNT_MISMATCH, RISK_TIER_MISMATCH, risk_tier='high', gate_mode='block'"
}
```
11. ```json
{
  "name": "undeclared public surface blocks",
  "given": "pr-understated-blast.json",
  "expect": "PUBLIC_SURFACE_UNDECLARED because an `export` line was added while public_surface=false"
}
```
12. ```json
{
  "name": "boilerplate intent and missing ticket block",
  "given": "pr-no-intent.json",
  "expect": "INTENT_BOILERPLATE, TICKET_UNLINKED, ROLLBACK_UNSTATED, BLAST_RADIUS_UNDECLARED, PACKET_MAP_GAPS, NO_VERIFICATION_ARTIFACT; kit_completeness=0.2308; bounce_probability_if_submitted=0.5245; constraint_minutes_protected=33; flow_hours_saved_expected=3.1"
}
```
13. ```json
{
  "name": "packet map coverage and the 240-line advisory",
  "given": "pr-understated-blast.json (churn 312)",
  "expect": "PACKET_MAP_GAPS reported with the coverage ratio when below 0.75, and advisory LARGE_REVIEW_NO_MAP raised because churn > 240 without a review map section"
}
```
14. ```json
{
  "name": "series yield math",
  "given": "history.json",
  "expect": "rolled_throughput_yield=0.3711 (within 1e-4 of 9235055808/24883200000), starts_per_landing=2.6944, leak_share sums to 1.0, top_leak_stage='test_delta' with what_if rty 0.4755"
}
```
15. ```json
{
  "name": "bounce-probability union and capacity pricing",
  "given": "pr-hollow-test-delta.json",
  "expect": "bounce_probability_if_submitted=0.2954, bounces_averted_expected=0.2454, constraint_minutes_protected=17, flow_hours_saved_expected=1.6"
}
```
16. ```json
{
  "name": "no personal data in output",
  "given": "pr fixture containing user.login='alice' and author email",
  "expect": "JSON.stringify(receipt) contains neither 'alice' nor an '@' address"
}
```
17. ```json
{
  "name": "determinism",
  "given": "same inputs run twice",
  "expect": "byte-identical JSON, no field value matches /\\d{4}-\\d{2}-\\d{2}T/ other than timestamps copied verbatim from inputs"
}
```
18. ```json
{
  "name": "graceful handling of degenerate inputs",
  "given": "empty files[], missing body, missing checks.json, kit block with invalid JSON, unknown stage id in history",
  "expect": "no exception; KIT_BLOCK_UNPARSEABLE / NO_VERIFICATION_ARTIFACT findings; unknown history stages ignored with a warning on stderr"
}
```
19. ```json
{
  "name": "usage and IO errors exit 1",
  "given": "malformed JSON or missing --pr file",
  "expect": "exit code 1, message on stderr, stdout empty"
}
```
20. ```json
{
  "name": "stdin and batch modes",
  "given": "`--pr -` piped input; two --pr flags",
  "expect": "identical receipt to the file path; batch envelope with count=2, blocked, advisory, receipts[]"
}
```
21. ```json
{
  "name": "glob matcher unit cases",
  "given": "patterns ['infra/**','**/auth/**','Dockerfile*','*.lock']",
  "expect": "correct match/no-match for infra/prod/main.tf, src/auth/session.mjs, Dockerfile.dev, yarn.lock, src/aDockerfile (no match)"
}
```
22. ```json
{
  "name": "index.html stays in sync with the CLI",
  "given": "the SAMPLES literal parsed out of index.html",
  "expect": "every embedded receipt deep-equals the receipt produced by the CLI for the same fixture files"
}
```

## Additional Spec Fields

### one_liner

A deterministic, sub-second pre-flight gate that refuses to let a PR enter the reviewer's queue until its packet (intent + work link, blast radius, coupled test delta, head-SHA-bound verification evidence, reviewer map) is complete — and pays for itself by pricing every averted bounce in constraint-minutes and flow-hours.

### cluster

2 - Full-Kit Pre-Review Gate & Rework Elimination

### crt_chain

```json
{
  "root": "R13 / R20 / R23 - agents make starting work nearly free, so starts are unpaced; R1 / R3 / R7 - one uniform human approval gate for every change size.",
  "arrow_1": "Unpaced starts + uniform gate -> E40 / E51: PR inventory grows (28x PR volume, flat changelog/revenue, U15).",
  "arrow_2": "Inventory + no full-kit requirement -> E15: PRs arrive in review carrying only code — no stated intent, no blast-radius declaration, no verification proof, no reader's map.",
  "arrow_3": "E15 -> U13: 52 of 55 multi-start items in GUIDE.html s7 bounced on review change requests; 76 landed items consumed 218 starts (2.87 starts per landing, observed first-pass landing rate 0.349).",
  "arrow_4": "U13 -> E7 / E8 and U1b (T2): every bounce re-pays the reviewer cognitive rebuild cost and inflates first-human-action-to-approval time.",
  "arrow_5": "Reviewer capacity is the constraint. Bounce rework is failure demand that steals constraint capacity from customer-linked changes (C19 untraced), which lengthens T1, which makes authors batch larger (U2/U5 -> ~240-line heavy tail), which lengthens review again.",
  "cut_point": "The gate breaks the arrow E15 -> U13 by moving packet verification from the constraint (human reviewer) to the non-constraint (author + deterministic machine check) before the review buffer is entered. No downstream node is improved by making the reviewer work harder; E15 is the cheapest interdictable arrow."
}
```

### stage_rules

1. {
  "id": "intent",
  "crt_node": "E15 / C19",
  "question": "Does the packet say what changes for whom and why now, and is it linked to a tracked item?",
  "derivation": "Parse the fenced ```kit JSON block (if present) plus markdown sections ## Intent, ## Rollback; fall back to closingIssuesReferences and `(refs?|closes?|fixes?) #N` regex on the body.",
  "pass_rule": "intent text present, >= min_intent_chars (40), contains none of [TODO, TBD, 'fill this in', '<!--', '...'] and is not byte-identical to the repo template stub; a ticket reference exists; a rollback sentence exists (or kit.rollback === 'revert').",
  "fail_codes": [
    "INTENT_MISSING",
    "INTENT_BOILERPLATE",
    "TICKET_UNLINKED",
    "ROLLBACK_UNSTATED",
    "KIT_BLOCK_UNPARSEABLE"
  ]
}
2. {
  "id": "blast_radius",
  "crt_node": "E15 / R3 / R7",
  "question": "Is the declared blast radius consistent with what the diff actually touches?",
  "derivation": "From files[]: changed_files count, churn = sum(additions + deletions), areas = areaOf(filename) (>=3 path segments -> first two segments, else first segment; root-level file -> '<root>'), protected_hits via glob match against protected_paths, public_surface_delta = count of added lines matching /^\\+\\s*(export |public |def [A-Za-z]|func [A-Z]|class [A-Z])/ minus removed matches.",
  "pass_rule": "kit.blast_radius present; coverage = |declared.areas covering derived areas| / |derived areas| >= min_blast_radius_coverage (0.9); declared.files >= derived changed_files; if derived public_surface_delta > 0 then declared.public_surface === true; if protected_hits.length > 0 then declared.risk must not be 'low'.",
  "fail_codes": [
    "BLAST_RADIUS_UNDECLARED",
    "BLAST_RADIUS_UNDERSTATED",
    "BLAST_RADIUS_COUNT_MISMATCH",
    "PUBLIC_SURFACE_UNDECLARED",
    "RISK_TIER_MISMATCH"
  ]
}
3. {
  "id": "test_delta",
  "crt_node": "E15",
  "question": "Is there proof of behaviour change, and is the proof coupled to the code that changed?",
  "derivation": "test files = path contains /test/, /tests/, __tests__/ or basename matches *.test.*, *_test.*, *.spec.*, test_*.py. Source files = non-test, non-doc code extensions (.js .mjs .cjs .ts .tsx .jsx .py .go .rs .java .rb .cs .kt .sql .sh). assertion lines = /(expect\\(|assert|assertEqual|assertThat|toBe\\(|toEqual\\(|toThrow\\(|pytest\\.raises|t\\.(Error|Fatal))/ on added vs removed patch lines inside test files. test_case_delta counts added minus removed /^\\+\\s*(test\\(|it\\(|describe\\(|def test_|func Test)/. skip markers = test.skip(, test.todo(, it.skip(, describe.skip(, xit(, @pytest.mark.skip.",
  "pass_rule": "If no source files changed -> verdict not_applicable (reason no_behavior_change) and the stage is excluded from the completeness denominator. If kit.tests.exemption is a string >= 20 chars -> verdict waived. Otherwise: at least one test file changed; assertion_delta > 0; test_case_delta >= 0; skip markers with assertion_delta <= 0 is gamed; coupling: every changed source file has a changed test file whose path contains the source basename without extension (or shares the last two directory segments) -> coupling_coverage = 1.",
  "fail_codes": [
    "TEST_DELTA_MISSING",
    "TEST_DELTA_HOLLOW",
    "TEST_DELTA_NEGATIVE",
    "TEST_DELTA_GAMED",
    "TEST_CASES_REMOVED",
    "TEST_COUPLING_MISSING"
  ]
}
4. {
  "id": "verification_freshness",
  "crt_node": "E15 / E7 / E8",
  "question": "Is there machine proof the change was verified — and does that proof belong to the commit being reviewed?",
  "derivation": "Select check_runs where head_sha === pr.head.sha. Green = conclusion === 'success'. Fresh = completed_at >= pr.head.pushed_at.",
  "pass_rule": "At least one green run bound to the exact head SHA, completed at or after the last push; if kit.verification.run_id is declared it must match a green head-SHA run; kit.verification.command must be non-empty.",
  "fail_codes": [
    "NO_VERIFICATION_ARTIFACT",
    "EVIDENCE_STALE",
    "VERIFICATION_NOT_GREEN",
    "VERIFICATION_RUN_MISMATCH",
    "VERIFICATION_COMMAND_MISSING"
  ],
  "novelty_note": "EVIDENCE_STALE is the core new control: a green CI run or screenshot captured before the last push is a silent control failure that guarantees a review round-trip and can never be caught by reading the PR page."
}
5. {
  "id": "packet_map",
  "crt_node": "E7 / E8",
  "question": "Can the reviewer rebuild the mental model in one pass instead of hunting through the diff (T2 / cognitive rebuild)?",
  "derivation": "Derived areas (same areaOf function). A body mention counts when the body text contains the area string, or, for '<root>', the basename of any changed root-level file.",
  "pass_rule": "map_coverage = mentioned_areas / derived_areas >= packet_map_min_coverage (0.75). If churn > large_review_churn (240) and no `## Review map` / `## Changes` section exists, emit advisory LARGE_REVIEW_NO_MAP (regime-2 heavy tail, Minh et al. MSR 2026).",
  "fail_codes": [
    "PACKET_MAP_GAPS"
  ]
}

### risk_tiers_and_gate_mode

```json
{
  "high": "protected_hits.length > 0 OR churn > 240 OR a removed line matches /^-\\s*(export |public |def [A-Z]|func [A-Z]|class [A-Z])/.",
  "low": "no source files changed AND churn <= advisory_max_churn (30) AND changed_files <= advisory_max_files (3) AND protected_hits.length === 0.",
  "standard": "everything else.",
  "gate_mode": "advisory for low tier (findings reported, receipt stays valid, exit 0); block for standard and high (any blocking finding invalidates the receipt, exit 2).",
  "why": "A gate that blocks everything becomes the new constraint. Low-risk packets pass through with advisories so the gate never creates its own queue."
}
```

### formulas

```json
{
  "stage_yield": "y_s = 1 - failed_s / checked_s   (from history.json)",
  "stage_bounce_rate": "r_s = 1 - y_s",
  "bounce_probability_if_submitted": "1 - (1 - residual) * PRODUCT over stages in {fail} of (1 - r_s), residual = history.clean_residual_bounce_rate (0.05)",
  "bounces_averted_expected": "bounce_probability_if_submitted - residual",
  "constraint_minutes_protected": "round(bounces_averted_expected * 2 * review_minutes_per_round)",
  "flow_hours_saved_expected": "round1(bounces_averted_expected * (author_rework_minutes + requeue_wait_minutes + review_minutes_per_round) / 60)",
  "kit_completeness": "sum(weight of passed+waived stages) / sum(weight of all applicable stages); not_applicable stages leave the denominator",
  "rolled_throughput_yield": "RTY = PRODUCT over stages of y_s",
  "starts_per_landing": "1 / RTY",
  "leak_share_s": "r_s / sum(r_j)",
  "what_if_s": "rty_if = RTY * (0.95 / y_s) for y_s < 0.95; delta = rty_if - RTY; ranked descending (this is top_leak_stage)",
  "rounding": "probabilities to 4 dp, kit_completeness and yields to 4 dp, minutes integer, hours 1 dp, implemented as Math.round(x * 10^d) / 10^d"
}
```

### gaming_guards

1. TEST_DELTA_HOLLOW: a new test file with zero added assertion lines.
2. TEST_DELTA_GAMED: skip/todo markers added while assertion delta <= 0.
3. TEST_DELTA_NEGATIVE / TEST_CASES_REMOVED: assertions or cases deleted to make a diff look green.
4. EVIDENCE_STALE: green evidence bound to an older SHA or completed before the last push (catches the force-push after CI pattern).
5. BLAST_RADIUS_UNDERSTATED / COUNT_MISMATCH / RISK_TIER_MISMATCH: declared radius smaller than the derived radius, or a low-risk label on a protected-path diff.
6. PUBLIC_SURFACE_UNDECLARED: exported symbols changed while the packet claims public_surface=false.
7. INTENT_BOILERPLATE: unfilled template text, TODO markers or text under min_intent_chars.

### file_layout

1. tools/full-kit-gate/README.md
2. tools/full-kit-gate/cli.mjs
3. tools/full-kit-gate/lib/glob.mjs  (zero-dep ** / * / ? matcher)
4. tools/full-kit-gate/lib/parse.mjs  (kit block + markdown section parsing)
5. tools/full-kit-gate/lib/derive.mjs  (areas, churn, protected hits, public surface delta, test coupling, assertion delta)
6. tools/full-kit-gate/lib/stages.mjs  (five deterministic evaluators)
7. tools/full-kit-gate/lib/yield.mjs  (RTY, bounce union, capacity pricing, what-if)
8. tools/full-kit-gate/lib/receipt.mjs  (receipt assembly, stable serialisation, human summary)
9. tools/full-kit-gate/lib/ledger.mjs
10. tools/full-kit-gate/index.html
11. tools/full-kit-gate/test.mjs
12. tools/full-kit-gate/fixtures/*.json  (10 fixtures listed above)

### readme_outline

1. What it is and the one question it answers: 'would a reviewer bounce this packet?'
2. CRT causal chain: R13/R20 + R1/R3 -> E40/E51 -> E15 -> U13 -> E7/E8/U1b -> T1 -> U2/U5 -> E11/U15, and exactly where the gate cuts the arrow.
3. Goldratt / TOC principles in play: subordination to the review drum, the receipt as a rope token, series-yield (RTY) multiplication, prevention over inspection, and why the gate is deterministic and tiered so it never becomes the new constraint.
4. Inputs and zero filing tax (the artifacts it already reads).
5. Usage: check, ledger, explain; exit codes; the JSON receipt and ledger schemas.
6. The five stages, their pass rules, finding codes and remediation.
7. Anti-gaming guards and what they defend against.
8. Fixtures and worked numbers (RTY 0.3711, 2.69 starts per landing, GUIDE s7 calibration 76/218/2.87).
9. The index.html visualiser: ladder, inspector, fix simulator; keyboard shortcuts.
10. Tests: node --test tools/full-kit-gate/test.mjs.
11. Customer-value impact and explicit non-goals (no per-person metrics, no replacement for #7/#8/#10/#11/#12).

### non_duplication

```json
{
  "vs_8_bounce_cause_pareto": "#8 mines past bounces to DERIVE a checklist and tracks gate effect retrospectively. full-kit-gate is the forward enforcement engine: it evaluates a concrete PR's artifacts against derived diff facts, binds evidence to the head SHA, and issues a receipt. #8 can export the stage weights and failure rates that history.json consumes.",
  "vs_12_correction_to_check": "#12 turns review comments into executable checks; full-kit-gate verifies the packet, not the code semantics — its test_delta stage is a coupling/freshness proof and can be satisfied by checks #12 synthesises.",
  "vs_10_approval_drift_audit": "#10 looks after approval (rebase/merge drift). full-kit-gate looks strictly before the first human touch.",
  "vs_11_batch_spiral_probe": "#11 measures whether review wait inflates the next PR size. full-kit-gate only emits a LARGE_REVIEW_NO_MAP advisory at the 240-line regime boundary.",
  "vs_7_review_cliff_gauge": "#7 locates the utilisation cliff from queue data; full-kit-gate reduces demand ON the cliff by removing bounce round-trips.",
  "vs_9_feature_sunset_clock": "#9 governs whether a shipped feature still deserves to exist; unrelated to pre-review packet completeness."
}
```

<!-- factory-spec-run: "run_1b8c7014f35242039bdaad5d58a04860" -->
