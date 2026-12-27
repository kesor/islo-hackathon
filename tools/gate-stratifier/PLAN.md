# Implementation Claim & Plan: `gate-stratifier`

- **Issue:** #gate-stratifier (https://github.com/kesor/islo-hackathon/issues/22)
- **Title:** [micro-tool] gate-stratifier: Gate Stratifier — Deterministic Blast-Radius Tiering with a Pre-Committed Seeded Acceptance Sampler (SOC 2 CC8.1 / PCI DSS 6.2.3 evidence)
- **Branch Mutex:** `tool/gate-stratifier`
- **Claimed At:** 2026-12-27T13:56:50Z
- **Claimed By Run:** `run_fe77f2bd849c41eb8c20ef550a256ae5`

## Specification

# Gate Stratifier — Deterministic Blast-Radius Tiering with a Pre-Committed Seeded Acceptance Sampler (SOC 2 CC8.1 / PCI DSS 6.2.3 evidence)

- **Slug:** `gate-stratifier`
- **Title:** Gate Stratifier — Deterministic Blast-Radius Tiering with a Pre-Committed Seeded Acceptance Sampler (SOC 2 CC8.1 / PCI DSS 6.2.3 evidence)
- **Spec Run:** `run_1b8c7014f35242039bdaad5d58a04860`
- **Repository:** `kesor/islo-hackathon`
- **CRT Nodes:** `R1`, `R3`, `R6`, `R7`, `U6`, `U1`, `E15`, `U13`, `E14`, `E11`

## TOC Mechanism & Causal Mapping

```json
{
  "constraint": "Human approval attention on a review gate — a genuinely capacity-constrained resource (empirically: 76 tracker items needed 218 starts; 52 of 55 multi-start items bounced back at review).",
  "exploit": "Never spend the constraint on changes whose blast radius is provably contained. Deterministic tiering removes low-risk changes from the human lane entirely: a 3-file, 22-line docs/refactor change with green required checks does not need a senior reviewer's attention to be safe — it needs evidence that it is safe.",
  "the_missing_piece_this_tool_adds": "Removing 100% inspection of low-risk changes normally destroys the control's credibility (that is exactly how U6 rubber-stamping happened from the other direction — approval without assurance). The tool replaces 100% inspection with acceptance sampling whose size is derived from a required statistical statement: 'with confidence C, the escape rate among auto-merged Tier-0 changes is at most p'. Sample size n = ceil(ln(1-C)/ln(1-p)) (zero-defect rule); achieved upper bound p_ub = 1 - (1-C)^(1/n); with observed escapes x the bound becomes the exact Clopper-Pearson one-sided limit found by bisection on the binomial CDF. The tool reports the ACHIEVED bound after clamping, so the control never claims more confidence than its sample paid for.",
  "subordinate_to_the_constraint": "Selection is not a human choice. The sample is drawn by sorting change ids on sha256(seed + ':' + id) and taking the first n, where seed = sha256(canonical({policy_digest, window, seed_commit})) and seed_commit must be a commit SHA that existed BEFORE the window closed. Nobody — not the author, not the reviewer, not the release manager — can decide which auto-merged change gets audited, and the auditor can replay the exact draw.",
  "elevate": "The same constraint capacity now covers 100% of high-blast-radius changes plus a statistically bounded fraction of low-risk ones, cutting gate touches per unit of risk covered. Capacity freed is reported as `net_constraint_minutes_returned`, which moves up the CRT into shorter T1 queue wait for the customer-facing changes that were stuck behind trivia.",
  "inertia_guard": "Goldratt's sixth step: prevent policy inertia. The policy JSON is hashed (`policy_digest`) and baked into every ledger record; the policy file and CODEOWNERS are self-protected paths that always route to Tier 2; and prior-period audit outcomes feed an adaptive loop that automatically flags `underpowered` sampling and emits a concrete tightening recommendation (a smaller `tier0_max_lines` or a larger n) when the observed escape rate breaches the tolerable bound.",
  "goldratt_principles": [
    "Identify the constraint: the human approval gate (not PR volume).",
    "Exploit: stop spending reviewer attention on zero-blast-radius diffs.",
    "Subordinate: the flow obeys a hashed, versioned, deterministic policy — never reviewer mood or memory.",
    "Elevate: acceptance sampling gives a defensible control at 1/k of the inspection cost.",
    "Overcome inertia: outcomes feed back into the tiering thresholds every period; the policy cannot silently rot.",
    "Seddon: the gate exists to catch failure demand; sampling measures how much failure demand the automated gate actually lets through."
  ],
  "empirical_evidence_used": [
    "28x PR output vs. flat customer changelog/revenue (notes-throughput-vs-prs.md) — uniform gating cannot survive this volume.",
    "52/55 multi-start items bounce at review (GUIDE.html §7) — the gate is already the constraint.",
    "Two-regime agent PR distribution: 85% at ~10 lines, 15% at ~240 lines (Minh et al., MSR 2026, 33,707 PRs) — a large low-risk mass is eligible for tiering; the heavy tail is not.",
    "87% of agent-started PRs touch multiple files (Octoverse 2026) — file-count and area-count are meaningful blast-radius inputs.",
    "Microsoft Nudge (Maddila et al., 2022): prioritisation and queue visibility dominate — so the tool publishes the queue composition, never individual speed."
  ]
}
```

## Customer Value Link

Senior engineering judgment is the shared capacity that turns code into shipped customer value, and today it is spent approving typo fixes while a 300-line payments change waits in the same queue. Every minute of reviewer attention returned by the Tier-0 lane is a minute moved to high-blast-radius work and to the customer-linked changes that were stuck behind it, shrinking T1 queue wait for the releases customers actually see. Simultaneously, the seeded sample converts a rubber-stamp (U6) into a measured escape-rate bound, so material defects (E11) reach customers less often, and the machine-generated hash-chained ledger lets compliance evidence (SOC 2 CC8.1, PCI DSS 6.2.3) be produced on demand rather than by a human filing tax that delays the release. The ultimate scoreboard is unchanged and belongs to the customer: fewer escaped defects per release and shorter time-to-value per shipped change.

## Inputs and Fixtures

```json
{
  "artifacts_ingested": [
    "changes.json — machine-assembled window bundle: per-change git diff stats (/commits or files[] with path, additions, deletions, status, binary), CI check conclusions, and optional drift block produced by #10 approval-drift-audit. No new form for any engineer to fill.",
    "policy.json — the versioned tiering + sampling policy (sensitive globs, size/area thresholds, required checks, self-protected paths, sampling confidence/tolerable rate/min-max per period). Hashed to policy_digest on every run.",
    "outcomes.json — optional prior-period retrospective audit results (which sampled Tier-0 changes later showed an escape: revert/hotfix/incident), used for the adaptive tightening loop.",
    "ledger.jsonl — optional append-only evidence ledger; each record carries prev_hash and record_hash (sha256 chain) for tamper-evident audit export."
  ],
  "changes_json_shape": {
    "repo": "string",
    "window": {
      "from": "ISO-8601",
      "to": "ISO-8601"
    },
    "origin_totals_hint": "optional aggregate only",
    "changes": [
      {
        "id": "PR#412",
        "merged_at": "ISO-8601",
        "state": "merged|open",
        "files": [
          {
            "path": "src/auth/session.js",
            "additions": 22,
            "deletions": 3,
            "status": "modified",
            "binary": false
          }
        ],
        "checks": [
          {
            "name": "unit",
            "conclusion": "success|failure|pending|missing"
          }
        ],
        "review": {
          "approvers": 1,
          "domain_owner_approved": false
        },
        "drift": {
          "approved_sha": "abc",
          "merge_sha": "def",
          "unreviewed_delta_lines": 0,
          "audit_ref": "approval-drift-audit:PR#412"
        },
        "dependents_count": 14,
        "outcome": {
          "kind": "none|revert|hotfix|incident",
          "linked_change": "PR#450"
        }
      }
    ],
    "review_time": {
      "median_review_minutes_standard": 45,
      "median_review_minutes_tier2": 120,
      "sample_audit_minutes": 45
    }
  },
  "policy_json_shape": {
    "policy_version": "2026.02.1",
    "tier_limits": {
      "tier0_max_files": 3,
      "tier0_max_lines": 40,
      "tier1_max_files": 20,
      "tier1_max_lines": 400,
      "area_tier2_threshold": 3,
      "dependents_tier2_threshold": 50
    },
    "sensitive_globs": [
      {
        "glob": "src/auth/**",
        "weight": "tier2"
      },
      {
        "glob": "db/migrations/**",
        "weight": "tier2"
      },
      {
        "glob": ".github/workflows/**",
        "weight": "tier2"
      },
      {
        "glob": "package-lock.json",
        "weight": "tier2"
      },
      {
        "glob": "docs/**",
        "weight": "docs"
      }
    ],
    "self_protected_paths": [
      "policy/gate-policy.json",
      ".github/CODEOWNERS"
    ],
    "required_checks": [
      "unit",
      "lint"
    ],
    "sampling": {
      "confidence": 0.9,
      "tolerable_escape_rate": 0.05,
      "min_per_period": 1,
      "max_per_period": 10,
      "seed_commit": null
    },
    "generated_patterns": [
      "dist/**",
      "*.snap",
      "**/lockfile.lock"
    ]
  },
  "fixtures": {
    "fixtures/policy.sample.json": "The policy above with policy_version 2026.02.1 and max_per_period 10.",
    "fixtures/changes.sample.json": "40 changes in a 28-day window with a deliberately realisable mix: 24 Tier-0 (of which 1 is a 380-line docs-only change that stays Tier 0 via the docs fast path, 2 are Tier 0 only because generated/lockfile lines are excluded from effective_lines, and 1 has a 2-line change inside src/auth/** that must escalate to Tier 2), 10 Tier-1, 6 Tier-2 (sensitive path, >400 lines, 6+ areas, policy self-protection, one drift-escalated with unreviewed_delta_lines=9, one blocked with a failing check). Includes 3 renames, 1 binary asset, 1 zero-line rename, and one origin mix of human/agent changes where origin is aggregated and never attached to a person.",
    "fixtures/outcomes.sample.json": "Prior-period audit of 10 sampled changes: 9 clean, 1 later reverted (x=1) — gives a Clopper-Pearson upper bound above the 5% tolerable rate and triggers sampling_status=underpowered plus a concrete tightening recommendation.",
    "fixtures/changes.blocked.json": "Small 6-change fixture used for gap/exit-code tests: 1 failing check, 1 drift delta, 3 missing required checks.",
    "fixtures/ledger.sample.jsonl": "A 40-record hash-chained ledger generated by `cli.mjs run --ledger-out`, plus a tampered variant (byte flipped in record 17) used by the verify test."
  }
}
```

## CLI Contract

```json
{
  "runtime": "Node.js >= 18, ESM, zero external dependencies. Files: cli.mjs (arg parsing + IO), lib.mjs (pure functions, no IO), index.html, test.mjs, README.md, fixtures/.",
  "subcommands": [
    {
      "cmd": "run",
      "usage": "node tools/gate-stratifier/cli.mjs run --changes fixtures/changes.sample.json --policy fixtures/policy.sample.json [--outcomes fixtures/outcomes.sample.json] [--seed-commit <sha>] [--format json|text|md] [--ledger-out ledger.jsonl] [--ledger-in ledger.jsonl] [--fail-on-gap]",
      "behaviour": "Classifies every change deterministically, computes the required and actual sample size, draws the seeded sample, builds the SOC 2 CC8.1 / PCI DSS 6.2.3 evidence map, computes constraint impact, emits the report. Default subcommand when the first argument starts with `--`."
    },
    {
      "cmd": "verify",
      "usage": "node tools/gate-stratifier/cli.mjs verify --ledger ledger.jsonl --policy fixtures/policy.sample.json --changes fixtures/changes.sample.json",
      "behaviour": "Recomputes every record_hash and the prev_hash chain, then replays classification against the recorded policy_digest and reports the first index where the chain breaks, the digest mismatches, or a tier no longer reproduces."
    },
    {
      "cmd": "explain",
      "usage": "node tools/gate-stratifier/cli.mjs explain PR#412 --changes ... --policy ...",
      "behaviour": "Prints the ordered reason chain for a single change: every rule evaluated, the evidence that fired it, the resulting tier, and whether it was eligible for sampling and why."
    }
  ],
  "flags": {
    "--format": "json (default) | text (human summary) | md (audit memo with the control-confidence statement and sample list)",
    "--seed-commit": "Commit SHA that existed before window.to; overrides policy.sampling.seed_commit. Missing or post-window timestamps produce gap SEED_NOT_PRECOMMITTED.",
    "--ledger-out / --ledger-in": "Write or extend the hash-chained evidence ledger (JSONL).",
    "--fail-on-gap": "Exit 2 when any blocking gap exists (SEED_NOT_PRECOMMITTED, FAILING_CHECK, ledger verify failure). Default exit 0.",
    "--now": "Optional fixed clock (ISO) so fixtures and tests are time-independent."
  },
  "classification_order_deterministic": [
    "1. Normalise file paths, classify each as generated/docs/code; effective_lines = sum(additions+deletions over non-generated, non-docs files); docs_only = every file is docs/markdown.",
    "2. Sensitive glob scan against policy.sensitive_globs; weight tier2 forces tier 2, weight tier1 forces at least tier 1 (SENSITIVE_PATH).",
    "3. Self-protected path scan (policy file, CODEOWNERS) -> tier 2 (POLICY_SELF_PROTECTED).",
    "4. Size and spread: effective_lines > tier0_max_lines or files > tier0_max_files -> at least tier 1 (SIZE_EXCEEDS_TIER0); > tier1_max_* -> tier 2 (SIZE_EXCEEDS_TIER1). blast_areas = distinct top-level owner areas >= area_tier2_threshold -> tier 2 (BLAST_AREAS).",
    "5. Reach: dependents_count >= dependents_tier2_threshold -> tier 2 (DEPENDENTS_HIGH).",
    "6. Verification: any required check missing -> tier = min(2, tier+1) (MISSING_REQUIRED_CHECK); any required check failed -> tier 2 AND blocked=true (FAILING_CHECK).",
    "7. Drift (imported from #10 approval-drift-audit): unreviewed_delta_lines > 0 -> tier 2 and excluded from the sample pool (DRIFT_UNREVIEWED_DELTA).",
    "8. Cumulative area creep: changes merged within a 72h window whose combined effective_lines in the same owner area exceed tier1_max_lines escalate the later one by one tier (AREA_CUMULATIVE_CREEP) — closes split evasion without ever attributing anything to a person.",
    "9. Relaxation: docs_only with no sensitive hit stays Tier 0 even above tier0_max_lines (DOCS_FAST_PATH)."
  ],
  "sampling_math": {
    "required_n": "ceil(ln(1-confidence)/ln(1-tolerable_escape_rate)); for confidence=0.90, tolerable=0.05 -> 45",
    "clamping": "n = clamp(required_n, min_per_period, min(max_per_period, pool_size)); clamped=true reported whenever n != required_n",
    "achieved_upper_bound": "1 - (1-confidence)^(1/n) when zero escapes are known in advance; with x observed escapes, the exact one-sided Clopper-Pearson bound obtained by bisection on the binomial CDF sum_{k=0..x} C(n,k) p^k (1-p)^(n-k) = 1-confidence",
    "seed": "seed = sha256(canonical({policy_digest, window.from, window.to, seed_commit})); selection key = sha256(seed + ':' + change_id); sort ascending, take n. Input ordering is irrelevant (stable by key), so the draw is replayable by an auditor.",
    "adaptive_loop": "Given outcomes.json, if the Clopper-Pearson upper bound exceeds tolerable_escape_rate -> sampling_status='underpowered', emit gap RECOMMEND_TIGHTEN with the search result for the smallest n' (n' scanned from n upward) whose bound would fall under tolerable at the observed rate, plus a fallback suggestion to halve tier0_max_lines."
  },
  "output_shape": {
    "schema": "gate-stratifier/report@1",
    "keys": [
      "schema",
      "policy{version,digest}",
      "window{from,to,changes}",
      "tier_histogram{0,1,2}",
      "blocked[]",
      "gaps[{code,severity,detail}]",
      "sampling{confidence,tolerable_escape_rate,required_n_unclamped,n,clamped,achieved_upper_bound,seed,seed_commit,seed_committed,pool_size,sample[],sampling_status}",
      "control_confidence_statement",
      "constraint_impact{median_review_minutes_standard,review_minutes_avoided,sample_audit_minutes,net_constraint_minutes_returned}",
      "evidence_map[2 — SOC 2 CC8.1, PCI DSS 6.2.3]",
      "changes[{id,tier,blocked,reasons[{code,detail}],sampled,evidence_hash}]",
      "ledger_head"
    ],
    "no_person_fields": "Output never contains author/user/reviewer identifiers or per-person aggregates. `origin` (human|agent) may appear only as a repo-level aggregate counter.",
    "stability": "Canonical JSON (sorted keys, no whitespace), floats rounded to 4 decimals, arrays sorted by a documented key, so two runs on the same inputs are byte-identical."
  },
  "exit_codes": {
    "0": "report produced (gaps may still be listed)",
    "1": "usage/IO error",
    "2": "blocking gap present with --fail-on-gap, or ledger verify mismatch"
  },
  "sample_text_output": "GATE STRATIFIER — window 2026-02-01..2026-02-28, 40 changes\nTier 2 (human, 2 reviewers): 6   Tier 1 (domain reviewer): 10   Tier 0 (automated + sample): 24\nSampling: required n=45 -> clamped to 10 of 24 Tier-0 changes (seed 4f9c…, committed at 9f3c1d2e)\nCONTROL: With 90% confidence, escape rate among auto-merged Tier-0 changes <= 20.6% (target 5.0% — raise max_per_period to 45 to claim the target).\nConstraint impact: 1080 review-minutes avoided on Tier 0, 450 spent auditing the sample, net 630 minutes (10.5 h) returned to the constraint."
}
```

## Interactive HTML UI Spec

```json
{
  "file": "tools/gate-stratifier/index.html — single self-contained file, no CDN, no build, works over file://, keyboard-first, dark high-contrast theme, prefers-reduced-motion respected.",
  "embedded_data": "The 40-change fixture, the policy, and the prior-period outcomes are inlined as `const SAMPLE = {...}`. The core classification/sampling functions are inlined between the markers `// <core>` and `// </core>` and are pure (no DOM), so test.mjs can extract and execute that block in Node to assert parity with lib.mjs.",
  "panels": [
    {
      "id": "A — Gate lanes",
      "detail": "Three columns (Tier 2 Human Escalation / Tier 1 Single Domain Reviewer / Tier 0 Automated + Retrospective Sample) with change chips showing file count and effective lines; counts above each lane; filter buttons 1/2/3 and 's' for sample-only."
    },
    {
      "id": "B — Change inspector",
      "detail": "On selecting a chip (arrow keys + Enter): full reason chain (reason code, human sentence, and the exact evidence that fired it), file list with add/del bars and generated/docs flags, required-check status, drift block if present, and whether the change is in the sample pool."
    },
    {
      "id": "C — Sampler",
      "detail": "Sliders for confidence (0.80-0.99) and tolerable escape rate (1%-20%), numeric input for max_per_period; live readouts of required_n (unclamped), clamped n, achieved upper bound in percent, and the rendered control-confidence sentence. A seed-commit field with a 'reseed' button demonstrates that the draw is a function of the seed: identical seed reproduces identical ids, changing it changes which ids are sampled. Explicit copy: 'The sample is drawn by sha256(seed:id), never by a human choosing.'"
    },
    {
      "id": "D — Operating-characteristic curve",
      "detail": "Inline SVG chart of P(detect at least one escape) = 1-(1-p)^n against true escape rate p (0-30%), one curve per candidate n (current n, required n, and a user-toggled n), with the tolerable rate marked; makes visible that n=10 buys 20.6% assurance while n=45 buys 5%."
    },
    {
      "id": "E — Lever simulator (constraint exploit)",
      "detail": "Sliders for tier0_max_lines, tier0_max_files, area_tier2_threshold, plus toggles for each sensitive glob and the drift rule. Every change re-renders the tier histogram, net_constraint_minutes_returned, sample pool size, and the achieved control bound — showing the Goldratt trade-off directly: push the Tier-0 ceiling up and constraint minutes rise while the required n rises with the pool."
    },
    {
      "id": "F — Evidence & export",
      "detail": "SOC 2 CC8.1 and PCI DSS 6.2.3 rows showing claim, covered change count, artifacts relied on, and gaps; buttons to 'Copy evidence JSON' and 'Download ledger.jsonl' (Blob, hash-chained) so an auditor can replay the run."
    }
  ],
  "keyboard_map": {
    "Tab/Shift+Tab": "move between panels",
    "Arrow keys": "move selection inside a lane grid",
    "1 / 2 / 3": "filter lane",
    "s": "toggle sample-only view",
    "r": "reseed with a new seed",
    "?": "shortcut overlay",
    "Esc": "clear filters"
  },
  "accessibility": "Semantic landmarks and headings, role=tablist/tab for lanes, aria-live=polite on the control-confidence and constraint readouts, visible focus rings, no color-only encoding of tier (each chip carries a T0/T1/T2 label and a distinct border pattern)."
}
```

## Acceptance Tests

1. ```json
{
  "name": "T01 deterministic_classification",
  "given": "fixtures/changes.sample.json + policy.sample.json, run twice with shuffled input arrays and reordered object keys",
  "expect": "Byte-identical canonical JSON reports; tier and reasons identical per change id; key order and input order provably irrelevant."
}
```
2. ```json
{
  "name": "T02 sensitive_path_floor",
  "given": "A 2-line change in src/auth/session.js that is otherwise Tier-0 sized, checks green",
  "expect": "tier === 2 with reason SENSITIVE_PATH; not in the sample pool."
}
```
3. ```json
{
  "name": "T03 size_ceiling_never_auto",
  "given": "A 500-line code change across 1 area with all checks green",
  "expect": "tier === 2 via SIZE_EXCEEDS_TIER1; a 60-line change is tier 1 via SIZE_EXCEEDS_TIER0; neither is Tier 0."
}
```
4. ```json
{
  "name": "T04 docs_fast_path",
  "given": "A 380-line docs-only change (no sensitive glob)",
  "expect": "tier === 0 with reason DOCS_FAST_PATH; counted in the sample pool."
}
```
5. ```json
{
  "name": "T05 generated_lines_excluded",
  "given": "A change whose diff is 900 lines of dist/** plus 12 lines of src code",
  "expect": "effective_lines === 12, tier === 0; the report shows the excluded generated line count."
}
```
6. ```json
{
  "name": "T06 missing_vs_failing_check",
  "given": "One Tier-0 candidate with a missing required check, and one with conclusion=failure",
  "expect": "Missing -> tier = min(2, tier+1) with MISSING_REQUIRED_CHECK; failure -> tier 2 AND blocked=true with FAILING_CHECK, excluded from sampling, emitted as a blocking gap."
}
```
7. ```json
{
  "name": "T07 drift_escalation_not_reimplemented",
  "given": "A Tier-0-sized change whose drift.unreviewed_delta_lines = 9 (imported from #10 approval-drift-audit)",
  "expect": "tier === 2 with DRIFT_UNREVIEWED_DELTA and excluded from the sample pool; the tool performs no diffing of its own and records drift.audit_ref verbatim."
}
```
8. ```json
{
  "name": "T08 self_protected_policy",
  "given": "A 3-line edit to policy/gate-policy.json",
  "expect": "tier === 2 with POLICY_SELF_PROTECTED (the tiering rules cannot be quietly loosened)."
}
```
9. ```json
{
  "name": "T09 area_creep_split_evasion",
  "given": "Four 15-line changes in the same owner area merged within 72 hours",
  "expect": "The first two stay Tier 0, the third and fourth escalate by one tier with AREA_CUMULATIVE_CREEP; no author or reviewer identity appears anywhere in the output."
}
```
10. ```json
{
  "name": "T10 required_sample_size_exact",
  "given": "confidence 0.90, tolerable 0.05, no clamping (max_per_period 100)",
  "expect": "required_n === 45 and achieved_upper_bound === 0.0499 ± 1e-4 (by construction just under the tolerable rate)."
}
```
11. ```json
{
  "name": "T11 clamping_reports_honest_bound",
  "given": "The 40-change fixture (pool 24) with confidence 0.90, tolerable 0.05, max_per_period 10",
  "expect": "required_n_unclamped === 45, n === 10, clamped === true, achieved_upper_bound === 0.2057 ± 1e-4, and the control_confidence_statement says '≤ 20.6%' with the target 5.0% called out as unmet."
}
```
12. ```json
{
  "name": "T12 n_never_exceeds_pool",
  "given": "A pool of 3 Tier-0 changes",
  "expect": "n === 3, clamped true, achieved_upper_bound recomputed from n=3 (0.5358 ± 1e-4); no crash, no duplicate sample ids."
}
```
13. ```json
{
  "name": "T13 sample_determinism_and_uncheatable",
  "given": "Same seed + window, then a different seed_commit, then the same seed with a re-ordered change array",
  "expect": "Identical seed reproduces the identical ordered sample regardless of input order; a different seed yields a different set (asserted as set inequality); the sample is a subset of the Tier-0 pool of size exactly n."
}
```
14. ```json
{
  "name": "T14 seed_must_be_precommitted",
  "given": "seed_commit missing, or a commit whose committer date is after window.to",
  "expect": "gap SEED_NOT_PRECOMMITTED (severity blocking), seed_committed=false, and the control statement is prefixed 'UNCOMMITTED DRAW — NOT AUDIT-READY'."
}
```
15. ```json
{
  "name": "T15 clopper_pearson_and_tightening",
  "given": "fixtures/outcomes.sample.json (n=10, x=1) and a synthetic n=10, x=2",
  "expect": "For x=0 the bisection result equals 1-(1-confidence)^(1/n) within 1e-9; x=1 gives a bound in [0.28,0.34] and x=2 in [0.40,0.48]; both exceed tolerable 0.05, so sampling_status === 'underpowered' and a RECOMMEND_TIGHTEN gap carries the smallest n' whose bound falls under 5% at the observed rate, plus the halve-tier0_max_lines fallback."
}
```
16. ```json
{
  "name": "T16 ledger_hash_chain_and_tamper",
  "given": "A ledger written by `run --ledger-out`, then a copy with one byte changed in record 17",
  "expect": "verify exits 0 on the clean ledger and reports 40 valid records + ledger_head; on the tampered copy verify exits 2 and names index 17 as the first break (record_hash mismatch) with prev_hash intact up to 16."
}
```
17. ```json
{
  "name": "T17 verify_replays_classification",
  "given": "A ledger produced under policy 2026.02.1 verified against a policy file with one changed threshold",
  "expect": "Digest mismatch is reported with gap POLICY_DIGEST_MISMATCH, and the verify output lists the change ids whose recorded tier no longer reproduces."
}
```
18. ```json
{
  "name": "T18 constraint_impact_arithmetic",
  "given": "The 40-change fixture: 24 Tier-0, median_review_minutes_standard 45, sample_audit_minutes 45, n=10",
  "expect": "review_minutes_avoided === 1080, sample_audit_minutes === 450, net_constraint_minutes_returned === 630; blocked changes and Tier-2 changes contribute nothing to avoided minutes."
}
```
19. ```json
{
  "name": "T19 evidence_map_frameworks",
  "given": "The sample fixture report",
  "expect": "evidence_map contains exactly SOC 2 CC8.1 and PCI DSS 6.2.3 rows, each with a claim, covered_changes count, the artifact field names relied on, and an explicit gaps array (PCI 6.2.3 must state that Tier-0 changes are covered by seeded retrospective sample rather than pre-merge human review — no overclaiming)."
}
```
20. ```json
{
  "name": "T20 no_person_metrics",
  "given": "Any report from any fixture",
  "expect": "A recursive scan of the output JSON finds no key matching /author|login|reviewer_name|user(_id)?|email/ and no per-person count; only aggregate `origin` totals are permitted."
}
```
21. ```json
{
  "name": "T21 empty_and_degenerate_windows",
  "given": "Zero changes; a single binary-file change; a rename-only zero-line change; an unknown glob in policy",
  "expect": "Empty window returns a valid report with n=0, zero histogram, no crash and a 'no changes in window' note; binary and zero-line changes classify without division by zero; the unknown glob produces a non-blocking policy_warnings entry."
}
```
22. ```json
{
  "name": "T22 cli_formats_and_exit_codes",
  "given": "`run --format json|text|md` on the sample fixture, and `run --fail-on-gap` on changes.blocked.json",
  "expect": "JSON parses and equals the lib.mjs return value; text matches the documented human-summary line format; md contains the control-confidence statement and the sample id list; blocked fixture exits 0 without the flag and 2 with it; a bad flag exits 1."
}
```
23. ```json
{
  "name": "T23 html_core_parity",
  "given": "The block between `// <core>` and `// </core>` in index.html, evaluated in Node via new Function",
  "expect": "On the embedded sample it reproduces lib.mjs exactly: tier_histogram {0:24,1:10,2:6}, sample pool 24, n 10, achieved_upper_bound 0.2057, and the same ordered sample ids."
}
```
24. ```json
{
  "name": "T24 zero_dependency_and_syntax",
  "given": "A scan of tools/gate-stratifier/**",
  "expect": "No package.json, no node_modules, no `import` of any non-relative module, no CDN or external script/link in index.html; `node --check` passes on cli.mjs, lib.mjs and test.mjs; `node --test tools/gate-stratifier/test.mjs` passes offline."
}
```

## Additional Spec Fields

### crt_chain

R1/R3/R7 (Uniform Gate Conflict: a 5-line docs edit and a 500-line auth rewrite obey the same human approval rule) -> the human approval gate is the capacity-constrained resource, so every change joins one queue (U1/T1) and senior reviewers spend scarce attention on changes that carry no blast radius -> fatigue forces inspection to degenerate into rubber-stamping (U6: the control shows 'approved' but inspects nothing) -> the same gate that should catch failure demand (E15 -> U13) misses real risk, and post-approval rebase/conflict deltas (E14) slip through uninspected to merge (E11). Gate Stratifier attacks the conflict at its source: it splits the gate into three deterministic, machine-decided lanes and makes the move of low-risk work OFF the human lane a statistically bounded, auditable act rather than a silent policy erosion.

### dedup_boundary

Cluster 5 contains three sub-capabilities. Post-approval rebase/conflict drift is already tracked as #10 approval-drift-audit, so this tool does NOT re-implement drift diffing: it consumes #10's machine output (`drift.audit_ref`, `drift.unreviewed_delta_lines`) as an escalation input only (any non-empty unreviewed delta is forced to Tier 2 and permanently excluded from the sample pool). #12 correction-to-check is a different mechanism (mining review comments into lint checks). What is new here is the pair: (a) a deterministic, policy-digest-versioned blast-radius classifier, and (b) a pre-committed seeded acceptance sampler with a binomial confidence bound and an operating-characteristic curve — the mechanism that lets a SOC 2 / PCI auditor accept <100% human review of low-risk changes without the control becoming theatre.

<!-- factory-spec-run: "run_1b8c7014f35242039bdaad5d58a04860" -->
