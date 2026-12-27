# Gate Stratifier

**Deterministic blast-radius tiering with a pre-committed seeded acceptance sampler — SOC 2 CC8.1 / PCI DSS 6.2.3 evidence.**

The human approval gate is the capacity-constrained resource, not pull-request volume. Gate Stratifier removes provably contained, green, low-blast-radius changes from the human review lane and replaces 100% inspection of them with **acceptance sampling**: a seeded, replayable draw of `n` auto-merged Tier-0 changes whose size is derived from a required statistical statement, and whose *achieved* one-sided escape-rate bound is reported honestly — even when clamping makes it weaker than the target. Everything is hashed, versioned and emitted as a tamper-evident evidence ledger.

Zero external dependencies: Node.js ≥ 18 ESM (`lib.mjs`, `cli.mjs`, `test.mjs`) + one self-contained offline `index.html` (no CDN, no build, works over `file://`).

---

## Try it

Run from the repository root:

```sh
node tools/gate-stratifier/cli.mjs --demo
node tools/gate-stratifier/cli.mjs --demo --json
node tools/gate-stratifier/cli.mjs --help
node --test tools/gate-stratifier/test.mjs
```

Open `tools/gate-stratifier/index.html` in any browser for the interactive dashboard (embedded 40-change demo, lanes, inspector, live sampler, operating-characteristic curve, lever simulator, evidence export, JSON paste/upload).

The demo runs the bundled 28-day, 40-change window:

```
GATE STRATIFIER — window 2026-02-01..2026-02-28, 40 changes
Tier 2 (human, 2 reviewers): 6   Tier 1 (domain reviewer): 10   Tier 0 (automated + sample): 24
Sampling: required n=45 -> clamped to 10 of 24 Tier-0 changes (seed ca91ea9e…, committed at 9f3c1d2e)
CONTROL: With 90% confidence, escape rate among auto-merged Tier-0 changes ≤ 20.6% (target 5.0% — unmet; raise max_per_period to 45 to claim the target).
Constraint impact: 1080 review-minutes avoided on Tier 0, 450 spent auditing the sample, net 630 minutes (10.5 h) returned to the constraint.
```

---

## Why this tool exists — CRT nodes and Goldratt / Little's Law

| CRT node | What it says | What Gate Stratifier does about it |
| --- | --- | --- |
| **R1 / R3 / R7** (Uniform Gate Conflict) | A 5-line docs edit and a 500-line auth rewrite obey the same human approval rule, overloading senior reviewers. | Splits the gate into three deterministic, machine-decided lanes (`Tier 2` human escalation, `Tier 1` single domain reviewer, `Tier 0` automated checks + seeded sample). |
| **U6** (Rubber-stamping) | A uniform gate degenerates into approval without assurance — the control shows "approved" but inspects nothing. | Replaces silent policy erosion with a *measured* control: an achieved one-sided escape-rate bound backed by a replayable draw and a hash-chained ledger. |
| **U1 / T1** (Review queue wait) | Every change joins one queue; wait time is misattributed to people instead of policy. | Each Tier-0 change leaves the human queue entirely; `net_constraint_minutes_returned` quantifies the capacity moved to high-blast-radius and customer-linked work. |
| **E15 → U13** (Failure demand in review) | 52 of 55 multi-start items bounce back because PRs enter review without a full kit. | Tiering routes only changes that genuinely need judgment to humans; docs-only and generated-code diffs stop consuming reviewer rebuild time. |
| **E14 → E11** (Unreviewed merge-conflict deltas) | Hand-resolved rebase/conflict deltas after approval land code no gate inspected. | Imports `#10 approval-drift-audit` machine output (`drift.unreviewed_delta_lines`, `drift.audit_ref`): any non-empty unreviewed delta forces Tier 2 and permanent exclusion from the sample pool. No re-diffing here. |
| **R6 / R13 / R20 / R23** (Unpaced starts, 28× PR output) | Agent-era volume makes uniform gating mathematically impossible. | Tiering is deterministic and policy-hashed, so the gate scales with change volume without growing reviewer headcount. |

Goldratt's five focusing steps, made concrete:

1. **Identify the constraint** — the human approval gate (empirical: 76 tracker items needed 218 starts; 52/55 multi-start items bounced at review).
2. **Exploit** — never spend the constraint on changes whose blast radius is provably contained: a 3-file, 22-line docs/refactor change with green required checks needs *evidence* that it is safe, not a senior reviewer's attention.
3. **Subordinate** — the flow obeys a hashed, versioned policy (`policy_digest` baked into every ledger record), never reviewer mood or memory. Selection is not a human choice: the sample is drawn by sorting change ids on `sha256(seed + ':' + id)`.
4. **Elevate** — acceptance sampling gives a defensible control at `1/k` of the inspection cost; the same reviewer capacity now covers 100% of high-blast-radius changes plus a statistically bounded fraction of low-risk ones.
5. **Overcome inertia (6th step)** — prior-period audit outcomes feed an adaptive loop that flags `underpowered` sampling and emits a concrete tightening recommendation (a larger `n'` or a halved `tier0_max_lines`).

**Little's Law** (`L = λ·W`): removing 24 Tier-0 changes from the human review lane shrinks the work-in-process `L` waiting at the gate. With reviewer capacity fixed, queue wait `W = L/λ` drops for everything that remains — most importantly the customer-facing changes that were stuck behind trivia. **Seddon's value vs. failure demand**: the gate exists to catch failure demand; the seeded sample measures how much failure demand the automated gate actually lets through, and the evidence map declares the gaps instead of overclaiming.

**Measure flow, never people.** No output contains author, reviewer, login, user or email identifiers; `origin` (`human`/`agent`) appears only as a repo-level aggregate counter. There is no per-person leaderboard anywhere in the CLI, reports or UI.

---

## CLI

```sh
node tools/gate-stratifier/cli.mjs --demo [--json]
node tools/gate-stratifier/cli.mjs run --changes <changes.json> --policy <policy.json> \
     [--outcomes <outcomes.json>] [--seed-commit <sha>] [--format json|text|md] \
     [--ledger-out <ledger.jsonl>] [--ledger-in <ledger.jsonl>] [--fail-on-gap] \
     [--repo <git-dir>] [--now <ISO-8601>]
node tools/gate-stratifier/cli.mjs verify --ledger <ledger.jsonl> \
     [--policy <policy.json>] [--changes <changes.json>] [--format json|text]
node tools/gate-stratifier/cli.mjs explain <change-id> --changes <changes.json> \
     --policy <policy.json> [--format text|json]
```

| Flag | Meaning |
| --- | --- |
| `--demo` | Run on the bundled 40-change sample window in `fixtures/`. |
| `--json` | Alias for `--format json`. |
| `--format` | `json` (default for `run`/`verify`) · `text` (human summary) · `md` (audit memo with control statement and sample list). |
| `--seed-commit` | Pre-committed commit SHA; overrides `policy.sampling.seed_commit`. Must be provably committed on or before `window.to` (timestamp read from `changes.seed_commits`, else `git show -s --format=%cI <sha>` in `--repo`). |
| `--ledger-out` | Write the hash-chained evidence ledger (JSONL, one record per change). |
| `--ledger-in` | Verify an existing ledger, then append this run's records continuing its chain. |
| `--fail-on-gap` | Exit `2` when any **blocking** gap exists (`SEED_NOT_PRECOMMITTED`, `FAILING_CHECK`, ledger verify failure). Default exit `0`. |
| `--out` | Also write the canonical JSON report to a file. |
| `--repo` | Git directory used to prove `seed_commit` existed before the window closed (default: cwd). |
| `--now` | Fixed clock (informational; the report is already time-independent). |

Exit codes: `0` report produced (advisory gaps may exist) · `1` usage/IO error · `2` blocking gap with `--fail-on-gap`, or ledger verification mismatch.

Default subcommand is `run` when the first argument starts with `--`.

### Examples

```sh
# run the sample window, human summary + audit memo
node tools/gate-stratifier/cli.mjs run \
  --changes tools/gate-stratifier/fixtures/changes.sample.json \
  --policy  tools/gate-stratifier/fixtures/policy.sample.json \
  --outcomes tools/gate-stratifier/fixtures/outcomes.sample.json --format md

# write and verify a hash-chained ledger
node tools/gate-stratifier/cli.mjs run --changes tools/gate-stratifier/fixtures/changes.sample.json \
  --policy tools/gate-stratifier/fixtures/policy.sample.json \
  --ledger-out /tmp/ledger.jsonl --format text
node tools/gate-stratifier/cli.mjs verify --ledger /tmp/ledger.jsonl \
  --policy tools/gate-stratifier/fixtures/policy.sample.json \
  --changes tools/gate-stratifier/fixtures/changes.sample.json

# why did this change land in Tier 2? show the ordered rule chain
node tools/gate-stratifier/cli.mjs explain PR#435 \
  --changes tools/gate-stratifier/fixtures/changes.sample.json \
  --policy tools/gate-stratifier/fixtures/policy.sample.json
```

---

## What it computes

### 1. Deterministic classification (fixed rule order)

For every change the same nine rules run in the same order, so replay is byte-identical regardless of input ordering or JSON key order:

1. **Normalise** file paths; classify each file as `code`, `docs`, `generated` or `binary`.
   `effective_lines = Σ(additions + deletions)` over **code** files only — generated (`dist/**`, `*.snap`, `**/lockfile.lock`, configurable) and docs lines are excluded and reported separately (`generated_lines_excluded`, `docs_lines`). `docs_only` = every file is docs/`.md`.
2. **Sensitive glob scan** (`policy.sensitive_globs`): `weight: tier2` ⇒ Tier 2 (`SENSITIVE_PATH`); `weight: tier1` ⇒ at least Tier 1.
3. **Self-protected paths** (`policy.self_protected_paths`, default `policy/gate-policy.json`, `.github/CODEOWNERS`) ⇒ Tier 2 (`POLICY_SELF_PROTECTED`) — the tiering rules cannot be quietly loosened.
4. **Size & spread**: `effective_lines > tier1_max_lines` or `files > tier1_max_files` ⇒ Tier 2 (`SIZE_EXCEEDS_TIER1`); otherwise `> tier0_max_lines` or `> tier0_max_files` ⇒ at least Tier 1 (`SIZE_EXCEEDS_TIER0`). Distinct top-level owner areas `>= area_tier2_threshold` ⇒ Tier 2 (`BLAST_AREAS`).
5. **Reach**: `dependents_count >= dependents_tier2_threshold` ⇒ Tier 2 (`DEPENDENTS_HIGH`).
6. **Required checks**: any required check `failure` ⇒ Tier 2 **and blocked** (`FAILING_CHECK`, blocking gap, excluded from sampling); any required check missing/pending ⇒ `tier = min(2, tier+1)` (`MISSING_REQUIRED_CHECK`).
7. **Drift** (imported verbatim from `#10 approval-drift-audit`): `drift.unreviewed_delta_lines > 0` ⇒ Tier 2 and permanent sample exclusion (`DRIFT_UNREVIEWED_DELTA`); `drift.audit_ref` is recorded verbatim and never re-diffed here.
8. **Cumulative area creep** (split-evasion guard): merged changes that individually fit within `tier1_max_lines`, whose combined `effective_lines` in the same owner area within a rolling 72 h window exceed `tier1_max_lines`, escalate the later change one tier (`AREA_CUMULATIVE_CREEP`). Oversized single changes are already Tier 2 and do not poison neighbours' windows. Nothing here is ever attributed to a person.
9. **Docs relaxation** (`DOCS_FAST_PATH`): a docs-only change with no sensitive/self-protected/check/drift hit stays Tier 0 even above `tier0_max_lines` (e.g. the sample's 380-line docs change).

### 2. Pre-committed seeded sample (no human choice)

```
policy_digest = sha256(canonicalJson(policy))                # policy is hashed on every run
seed          = sha256(canonicalJson({ policy_digest, window: { from, to }, seed_commit }))
selection key = sha256(seed + ':' + change_id)               # sort ascending, take n
```

`canonicalJson` = sorted keys, no whitespace, numbers rounded to 4 decimals. Input order is irrelevant, so an auditor can replay the exact draw from the policy, the window, the `seed_commit` and the change ids alone.

`seed_commit` must be a commit that existed **before the window closed** (`committed_at <= window.to`), proven via `changes.seed_commits[sha]` or `git show -s --format=%cI <sha>`. Missing, unknown or post-window timestamps produce a **blocking** gap `SEED_NOT_PRECOMMITTED`, `seed_committed: false`, and a control statement prefixed `UNCOMMITTED DRAW — NOT AUDIT-READY`.

**Sample pool** = merged, non-blocked, non-drift Tier-0 changes (docs fast-path changes included).

### 3. Sample size, clamping and the achieved bound

```
required_n = ceil( ln(1 - C) / ln(1 - p) )          # zero-defect rule; C=0.90, p=0.05 -> 45
n          = clamp(required_n, min_per_period, min(max_per_period, pool_size))
achieved   = 1 - (1 - C)^(1/n)                       # reported AFTER clamping
```

`clamped: true` whenever `n ≠ required_n`, and the report never claims more confidence than the sample paid for. With prior-period audit outcomes (x escapes in m audited changes), the bound becomes the exact one-sided **Clopper–Pearson** limit found by bisection on the binomial CDF:

```
Σ_{k=0..x} C(m,k) p^k (1-p)^(m-k) = 1 - C
```

For x = 0 the bisection equals `1 - (1-C)^(1/m)` to within 1e-9.

When the prior-period bound (or the achieved bound) exceeds the tolerable rate, `sampling_status = "underpowered"` and a `RECOMMEND_TIGHTEN` gap carries a concrete tightening recommendation: the smallest `n'` whose Clopper–Pearson bound at the observed escape count falls under the tolerable rate, plus a fallback to halve `tier0_max_lines`. The policy cannot silently rot.

The control-confidence statement is generated from the achieved bound, e.g.

```
With 90% confidence, escape rate among auto-merged Tier-0 changes ≤ 20.6% (target 5.0% — unmet; raise max_per_period to 45 to claim the target).
```

### 4. Constraint impact (the "elevate" arithmetic)

```
review_minutes_avoided          = (#Tier-0 non-blocked merged changes) × median_review_minutes_standard
sample_audit_minutes            = n × sample_audit_minutes
net_constraint_minutes_returned = review_minutes_avoided − sample_audit_minutes
```

Tier-1, Tier-2 and blocked changes contribute nothing to avoided minutes. For the sample fixture: `24 × 45 = 1080`, `10 × 45 = 450`, net `630 minutes (10.5 h)` returned to the constraint.

### 5. Evidence map (no overclaiming)

Two rows — **SOC 2 CC8.1** and **PCI DSS 6.2.3** — each with a claim, `covered_changes`, tier breakdown, sample coverage, the artifact field names relied on, and an explicit `gaps[]` array. PCI DSS 6.2.3 explicitly states that Tier-0 changes are **not** covered by pre-merge human review; they are covered by required automated checks plus a pre-committed seeded retrospective acceptance sample with its achieved one-sided bound. Underpowered samples, uncommitted seeds, blocked changes and drift escalations are listed as gaps in both rows.

### 6. Hash-chained ledger and `verify`

`run --ledger-out` writes one JSONL record per change (`index`, `change_id`, `tier`, `blocked`, `reasons`, `sampled`, `evidence_hash`, `policy_digest`, `policy_version`, `window`, `seed`, `seed_commit`, `prev_hash`, `record_hash`). `record_hash = sha256(canonicalJson(record without record_hash))`; `prev_hash` links to the previous `record_hash` (`0…0` genesis).

`verify` recomputes the whole chain and:
- reports the **first** index where `index`, `prev_hash` or `record_hash` breaks (`prev_hash_intact_up_to`), exit `2` on any mismatch;
- compares the supplied policy digest with the recorded `policy_digest` (`POLICY_DIGEST_MISMATCH`);
- replays classification against the recorded policy digest and lists every change id whose recorded tier no longer reproduces.

The bundled `fixtures/ledger.tampered.jsonl` differs from `ledger.sample.jsonl` by one flipped field in record index 17: `verify` exits `2`, names index 17 as `LEDGER_RECORD_HASH_MISMATCH`, and reports 17 valid records with `prev_hash_intact_up_to: 16`.

### `explain`

`explain <change-id>` prints the ordered reason chain for one change: every one of the nine rules evaluated, the evidence that fired it, the resulting tier, and whether the change is eligible for the sample pool (and its sample rank if drawn).

---

## Inputs

### `changes.json`

```json
{
  "repo": "kesor/islo-hackathon",
  "window": { "from": "2026-02-01T00:00:00Z", "to": "2026-02-28T23:59:59Z" },
  "seed_commits": { "<sha>": "2026-02-15T09:00:00Z" },
  "review_time": {
    "median_review_minutes_standard": 45,
    "median_review_minutes_tier2": 120,
    "sample_audit_minutes": 45
  },
  "changes": [
    {
      "id": "PR#412",
      "merged_at": "2026-02-13T10:45:00Z",
      "state": "merged",
      "files": [
        { "path": "src/ui/modal.js", "additions": 20, "deletions": 10, "status": "modified", "binary": false }
      ],
      "checks": [
        { "name": "unit", "conclusion": "success" },
        { "name": "lint", "conclusion": "success" }
      ],
      "dependents_count": 2,
      "drift": {
        "approved_sha": "abc", "merge_sha": "def",
        "unreviewed_delta_lines": 0, "audit_ref": "approval-drift-audit:PR#412"
      },
      "origin": "agent"
    }
  ]
}
```

- `checks[].conclusion` ∈ `success | failure | pending | missing`; an absent required check counts as missing.
- `origin` (`human`/`agent`) is optional and is only ever reported as the repo-level `origin_totals` aggregate — never per change or per person.
- `drift` is the machine output of `#10 approval-drift-audit`, consumed as an escalation input only.

### `policy.json`

See `fixtures/policy.sample.json`: `policy_version`, `tier_limits` (`tier0_max_files`, `tier0_max_lines`, `tier1_max_files`, `tier1_max_lines`, `area_tier2_threshold`, `dependents_tier2_threshold`), `sensitive_globs` (`weight: tier2 | tier1 | docs`), `self_protected_paths`, `required_checks`, `sampling` (`confidence`, `tolerable_escape_rate`, `min_per_period`, `max_per_period`, `seed_commit`), `generated_patterns`. Malformed entries and unknown weights produce non-blocking `policy_warnings` instead of crashing. Any policy change changes `policy_digest`, which changes the seed — a policy edit can never be hidden behind a reused draw.

Glob semantics: `**` crosses directories, `*` and `?` do not; a pattern without a `/` (e.g. `*.snap`, `package-lock.json`) matches the basename at any depth; patterns containing `/` are anchored at the repo root.

### `outcomes.json`

```json
{
  "period": "2026-01",
  "audited": 10,
  "confidence": 0.9,
  "results": [
    { "id": "PR#301", "outcome": "none" },
    { "id": "PR#310", "outcome": "revert", "linked_change": "PR#350" }
  ]
}
```

Any outcome other than `none` (`revert`, `hotfix`, `incident`) counts as an escape; `escapes` (number or array) and `audited` are also accepted directly.

---

## Fixtures

| File | What it shows |
| --- | --- |
| `fixtures/policy.sample.json` | Policy `2026.02.1`: Tier-0 doors (3 files / 40 lines), Tier-1 ceiling (20 / 400), 3-area blast threshold, sensitive globs, self-protected paths, required checks `unit`+`lint`, sampling `C=0.90`, `p=0.05`, `min=1`, `max=10`, pre-committed `seed_commit`. |
| `fixtures/changes.sample.json` | 40 changes over 28 days: **24 Tier 0** (incl. one 380-line docs-only change via `DOCS_FAST_PATH`, two changes that are Tier 0 only because generated/lockfile lines are excluded, 3 renames, 1 zero-line rename, 1 binary asset), **10 Tier 1** (size/file thresholds), **6 Tier 2** (2-line `src/auth/**` change, 520-line change, 6-area change, `policy/gate-policy.json` edit, drift-escalated with 9 unreviewed lines, blocked on a failing `unit` check). Pool 24, required n 45 → clamped n 10, achieved bound **20.57%**. |
| `fixtures/outcomes.sample.json` | Prior-period audit of 10 sampled changes: 9 clean, 1 revert (x=1) → Clopper–Pearson 33.7% > 5.0% → `underpowered` + `RECOMMEND_TIGHTEN` (n' = 77 at the observed escape count, or halve `tier0_max_lines` 40 → 20). |
| `fixtures/changes.blocked.json` | 6-change gap/exit-code fixture: 1 clean Tier-0, 1 failing check (blocking), 1 drift delta, 3 changes with missing/pending required checks. |
| `fixtures/ledger.sample.jsonl` | 40-record hash-chained ledger emitted by `run --ledger-out` on the sample window. |
| `fixtures/ledger.tampered.jsonl` | Same ledger with one flipped field in record index 17 — used by the tamper-detection test. |

---

## Interactive UI (`index.html`)

Self-contained, offline, dark high-contrast default with a light theme toggle, `prefers-reduced-motion` respected, no external resources.

- **A · Gate lanes** — three columns (Tier 2 / Tier 1 / Tier 0) of change chips labelled `T0/T1/T2` with distinct border patterns, file/line counts and ◆ for sampled. Filter buttons (and keys `1` `2` `3`, `s` for sample-only). Click a chip — or arrow-key through them — to inspect.
- **B · Change inspector** — reason codes with human sentences and evidence, per-file add/delete bars with generated/docs flags, required-check status, drift block with `audit_ref`, and the full nine-step rule chain.
- **C · Acceptance sampler** — sliders for confidence (0.80–0.99) and tolerable escape rate (1–20%), numeric `max_per_period`, `seed_commit` field + **Reseed**. Live readouts: unclamped required n, clamped n, pool size, achieved bound, the rendered control-confidence sentence, the seed and the ordered sample list. Copy: *"The sample is drawn by sha256(seed:id), never by a human choosing."* Clear the seed field to see `SEED_NOT_PRECOMMITTED` and the `UNCOMMITTED DRAW — NOT AUDIT-READY` prefix.
- **D · Operating-characteristic curve** — inline SVG of `P(detect ≥ 1 escape) = 1 − (1 − p)^n` against true escape rate p (0–30%) for the current n, required n and a user-controlled comparison n, with the tolerable rate marked; it makes visible that n=10 buys 20.6% assurance while n=45 buys the 5% target.
- **E · Lever simulator** — sliders for `tier0_max_lines`, `tier0_max_files`, `area_tier2_threshold`, toggles for each sensitive glob and the drift rule. Every move recomputes the tier histogram, pool size, sample, achieved bound and `net_constraint_minutes_returned` — the Goldratt trade-off live: raise the Tier-0 ceiling and the constraint minutes rise, but the sample pool (and the n needed to defend the claim) rises with it.
- **F · Evidence & export** — SOC 2 CC8.1 and PCI DSS 6.2.3 cards with claim, coverage, artifacts and explicit gaps; copy evidence JSON, download the hash-chained `ledger.jsonl`, download the canonical `report.json`, copy the control statement. A JSON paste box and file upload accept a `changes` document, a `policy` document, or a `{changes, policy, outcomes}` bundle — everything runs locally.

Keyboard: `Tab`/`Shift+Tab` move between panels; arrow keys move the chip selection; `1`/`2`/`3` filter Tier 0/1/2; `s` toggles sample-only; `r` reseeds; `?` opens the shortcut overlay; `Esc` closes the overlay or clears filters.

The core classification/sampling functions are inlined verbatim from `lib.mjs` between the `// <core>` and `// </core>` markers (with `export ` stripped), so the browser app and the Node CLI are the same engine — the test suite evaluates that block in Node and asserts byte-identical reports and ledgers (`T23`).

---

## How to audit / replay

1. Take `policy.json`, `changes.json` and the ledger.
2. `sha256(canonicalJson(policy))` must equal the ledger's `policy_digest`; otherwise `verify` reports `POLICY_DIGEST_MISMATCH`.
3. Recompute `seed = sha256(canonical({policy_digest, window:{from,to}, seed_commit}))`; confirm the `seed_commit` timestamp is on or before `window.to`.
4. Sort the Tier-0 pool ids by `sha256(seed + ':' + id)` ascending and take the first `n`; the ids must equal `sampling.sample` in order, and every `sampled` flag must agree.
5. Run `cli.mjs verify --ledger ledger.jsonl --policy policy.json --changes changes.json`: chain, digests and replayed tiers all check out with exit `0`.

## Files

```
tools/gate-stratifier/
  PLAN.md                 implementation claim + full specification
  README.md               this document
  lib.mjs                 pure classification, sampling math, ledger, formatters (zero imports)
  cli.mjs                 run / verify / explain CLI (Node built-ins only: fs, child_process, url, path)
  index.html              self-contained interactive app (embedded demo + inlined core)
  test.mjs                node --test suite (T01–T24 + extras)
  fixtures/
    policy.sample.json
    changes.sample.json
    outcomes.sample.json
    changes.blocked.json
    ledger.sample.jsonl
    ledger.tampered.jsonl
```

## How this increases customer value and company throughput

Senior engineering judgment is the shared capacity that turns code into shipped customer value — and today it is spent approving typo fixes while a 300-line payments change waits in the same queue. Every minute of reviewer attention that the Tier-0 lane returns is a minute moved to the high-blast-radius work and to the customer-linked changes that were stuck behind it, shrinking `T1` queue wait for the releases customers actually see. At the same time, the seeded sample converts a rubber-stamp (`U6`) into a measured escape-rate bound, so material defects (`E11`) reach customers less often, and the hash-chained ledger produces SOC 2 CC8.1 / PCI DSS 6.2.3 evidence on demand instead of through a human filing tax that delays releases. The ultimate scoreboard stays with the customer: fewer escaped defects per release and shorter time-to-value per shipped change.
