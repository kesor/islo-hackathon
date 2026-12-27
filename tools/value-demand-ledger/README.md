# Value Demand Ledger

**Cleared Customer Value vs. Failure-Demand Chargebacks**

`value-demand-ledger` answers one question that merge counts cannot: **of everything we merged, how much became cleared customer value, and how much was failure demand we created ourselves?**

Every merged entry is posted to a double-entry ledger as *value demand* (receipted to a customer request and a hypothesis) or *failure demand* (defect, regression, rework, revert), with conformance obligations and untraced changes as first-class accounts. A value entry only counts as Throughput after it survives a settlement window and is not charged back by later rework.

- **Slug:** `value-demand-ledger`
- **CRT nodes:** `C19`, `U15`, `R13`, `E50`, `E51`, `R20`, `E40`, `U1`, `U13`
- **Issue:** `#value-demand-ledger` (`https://github.com/kesor/islo-hackathon/issues/21`)
- **Measures:** releases, hypotheses, queues and shared customer outcomes — **never individuals**. Author identity is dropped at ingest.

---

## 1. The question it answers

Shipping more pull requests is overproduction when human review and customer validation are the constraint. The ledger shifts engineering accounting from merges to **cleared customer outcomes**:

- **Throughput** — Goldratt's money-generating output — is **cleared value**: a receipted value entry that survived the settlement window and was confirmed by an outcome observation.
- **Inventory** is merged-but-unreceipted, bounced, reverted or otherwise unsettled change waiting on scarce review and validation capacity.
- **Operating expense** is failure demand (defects, regressions, reverts, rework cascades) plus conformance obligations (dependencies, security, chores).

In the bundled `synthetic-saas` fixture (23 merged entries, 1 open PR excluded):

- 7 of 23 entries are failure demand and 3 are untraced; together they consume **35.3% of merge-age hours** (133 h of 377 h: 83 h failure + 50 h untraced). Failure demand alone is a **22.0% constraint burn**.
- 4 of 10 customer-value items bounce back through rework and 1 is reverted after release, so **only 5 of 10 shipped value items become cleared Throughput**.
- 3 hypotheses are measured late, 1 is in **hypothesis debt** (unmeasured past deadline), and **$34,000 ARR** sits at risk (`$174,000` anchored, `$140,000` cleared, `$121,000` cleared + validated).
- Blocking unreceipted work from the constraint lifts value demand share from **50.0% → 58.8%** and frees **50 h** of merge-age capacity (2.27 freed value slots).

---

## 2. CRT causal chain and where the ledger intervenes

```
R13 / R20  local-output incentives + unpaced agent starts (enabled by C2)
   │
   ├──► E40 / E51  overproduction: merges pushed into an already-saturated review queue
   │
   └──► C19  no machine-readable link from change → customer request / hypothesis / outcome
              │
              ▼
        constrained station: human review + customer validation (U1, U13, E15)
        spends scarce capacity on rework and untraced work
              │
              ▼
        U15  PR volume up 28× while customer-facing outcomes and revenue stay flat
```

The ledger breaks the **C19** measurement gap. It classifies every merged entry, attributes constraint burn to each demand class, settles value entries into `cleared / bounced / clawed_back / open`, attributes chargebacks and rework cascades back to the value entry and hypothesis that caused them, and recomputes the receipt-gate what-if. That makes the constrained review/customer-validation station visible and subordinate-able to cleared customer value instead of merge count.

---

## 3. TOC mapping

| Goldratt / Seddon principle | How the ledger applies it |
|---|---|
| **Identify the constraint** | Constraint subordinated: human review + customer-validation station (`U1`, `U13`, `E15`). The ledger exposes how much of its capacity (merge-age proxy) goes to failure, obligation and untraced work. |
| **Exploit the constraint** | Publish per-period and per-hypothesis: Cleared Value Throughput, chargeback rate, cascade depth, receipt coverage — with zero new forms. |
| **Subordinate the constraint** | Receipt gate what-if: unreceipted work waits outside the constrained review queue, freeing hours and raising value-demand share. Charged-back rework is attributed to the hypothesis that caused it. |
| **Elevate the constraint** | Rework cascades show which files and hypotheses consume the constraint twice. Hypothesis debt makes outcome measurement part of “done”. |
| **Prevent inertia** | The settlement window, cleared/bounced/clawed-back distinction and **cleared value per 100 constraint hours** replace PR count as the standing scoreboard. |
| **Throughput vs Inventory vs OpEx** | Throughput = cleared value; Inventory = merged-unreceipted / bounced / open change; OpEx = failure demand + conformance obligations. |
| **Necessary But Not Sufficient** | A hit outcome with zero cleared delivery (`hyp-02`: outcome hit, 2/2 items bounced) is flagged `OUTCOME_HIT_DELIVERY_BOUNCED`: shipping and measuring are both necessary, but neither alone is sufficient. |
| **Seddon value vs failure demand** | Value demand reaches the customer and is hypothesised to create value; failure demand is demand the organisation creates for itself (defects, regressions, reverts, rework). Obligation and untraced are explicit first-class accounts, not hidden in the denominator. |
| **Little's Law** (`WIP = throughput × flow time`) | Merge-age (`merged_at − created_at`) is the per-entry flow-time proxy that consumes the constrained station. Failure and untraced entries add WIP that cannot become cleared Throughput; the settlement window measures how long value sits at risk before it can count. |

See `GUIDE.html` (repository root) for the full CRT, the Goldratt citations and the empirical flow evidence behind these nodes.

---

## 4. Zero-filing-tax receipts

No new form is required. Receipts are harvested from artifacts engineers already produce:

1. **Git trailers** in the commit body: `Hypothesis:`, `Customer-Request:`, `Outcome-Metric:`, `Reverts:` (comma-separated lists allowed).
2. **PR body lines** with the same trailer syntax.
3. **PR labels**: `source:customer` (or `bug`, `regression`, `dependencies`, `security`, `revert`, … for classification).
4. **Changelog anchors**: Keep-a-Changelog bullets carrying `[req-xxxx]` / `[hyp-xx]`, which also count customer-facing entries and flag value entries missing from the changelog.
5. **Request → hypothesis inference**: a PR only has to name a request; `hypotheses.json` maps `request_ids` to a hypothesis.

Author identity is never parsed (no `%an/%ae`). `normalizePulls` whitelists fields and drops `user`, `author`, `email`, `login` and similar keys at ingest.

---

## 5. Data model, join rules and fixtures

Fixture: `fixtures/synthetic-saas/`

| File | Contents |
|---|---|
| `git-log.txt` | `git log --no-merges --date=iso-strict --format='%H%x1f%aI%x1f%s%x1f%b%x1e' --name-only` output. Records are hash `0x1F` date `0x1F` subject `0x1F` body+trailers `0x1E`, then newline-separated paths. Parser tolerates CRLF, blank lines, missing trailing `0x1E`. |
| `pulls.json` | `{number,title,body,labels:[{name}],created_at,merged_at|null,merge_commit_sha,additions,deletions,changed_files:[string],user:{login}}`. `normalizePulls` drops user/login; `merge_age_hours = merged_at − created_at`; unmerged pulls are excluded and counted as `open_pull_requests_excluded`. |
| `requests.json` | `{id,source,opened_at,title,arr_usd,account_ref}`. Only `customer` and `support` sources are value-demand eligible. |
| `hypotheses.json` | `{id,statement,area,request_ids,metric,target_delta,deadline}`. |
| `outcomes.csv` | `hypothesis_id,metric,target_delta,observed_delta,deadline,measured_at`. Missing row past deadline = hypothesis debt; `measured_at > deadline` = measured late. |
| `changelog.md` | Keep-a-Changelog with `[req-…]` and `[hyp-…]` anchors. Optional; absent → `CHANGELOG_ABSENT`. |
| `fixture.json` | Optional fixture metadata (`as_of: 2026-04-15`, default settlement window). |

Join rules:

- PR ↔ commit on `merge_commit_sha` (case-insensitive) or commit subject suffix ` (#N)`.
- `pulls.json` is the primary source; git-log contributes trailers/files and is the sole source when `--pulls` is absent.
- Unmatched commit → entry id `git:<sha7>` + `UNMATCHED_COMMIT`.
- Merged PR with no matching commit → still an entry + `UNMATCHED_PULL`.
- PR files win when present; otherwise git-log file lists are used. Missing files → `FILES_ABSENT` and `cascade_degraded`.

---

## 6. Classification and settlement algorithm

### Classification precedence (strict)

```
1. revert      label 'revert' OR subject starts with 'Revert "' OR body 'Reverts: #N'
               -> failure / revert
2. failure     label in {bug,defect,hotfix,incident,regression}
               OR title matches /^(fix|bugfix|hotfix)(\(|:|!)/
               -> failure / regression (label regression) else failure / defect
3. obligation  label in {dependencies,security,compliance,chore,deps}
               OR title matches /^(chore|build|ci)(\(|:|!)/
               -> obligation
4. value       hypothesis resolved (trailer or request->hypothesis)
               AND (request source in {customer,support} OR hypothesis trailer with no request)
               -> value
5. untraced    everything else  (C19 evidence)
```

### Chargeback resolution (failures, merged_at ascending then PR number)

```
(a) explicit revert  -> named '#N' or title match; kind = in_window if delta <= window else reversal
(b) cascade          -> prior linked failure on overlapping files within window;
                        root = that failure's value root, linked_via = prior failure, depth = prior.depth + 1
(c) direct           -> most recent prior value entry on overlapping files within window; depth 2
(d) standalone defect-> no link (counted, never attributed to value)
```

Failure entries inherit the root hypothesis for accounting, without inventing a receipt (`traced` stays false).

### Settlement (value entries)

```
in_window = failures charging back V with (F.merged_at - V.merged_at) <= settlement_days  (inclusive)
reversal  = any failure charging back V with kind == 'reversal' (revert older than the window)

if in_window > 0                         -> bounced
else if reversal                         -> clawed_back
else if age(as_of, V) < open window     -> open
else                                     -> cleared
```

- `cleared_value_throughput` = count of value entries in state `cleared`; `clawed_back` is **not** cleared.
- Bounced/clawed-back value is attributed to the value entry's merge period; the charging failure is attributed to its own merge period (double entry).
- A late cascade on an otherwise cleared root leaves the root cleared, increments `cascade_depth`, and increments `late_cascades`.
- Settlement boundaries are inclusive: 13 days is in a 14-day window; 12 days is in a 12-day window.

---

## 7. Metric glossary (exact formulas)

| Metric | Formula |
|---|---|
| `value_demand_share` | `value / (value + failure + untraced)` — obligations excluded by design |
| `failure_share_of_demand` | `failure / (value + failure)` — the Seddon split |
| `cleared_value_throughput` | value entries settled `cleared` — the only quantity counted as Throughput |
| `chargebacks` | failures attributable to a previously merged value entry (in-window defect, cascade, or revert) |
| `standalone_defects` | failures with no value root (`chargeback_of: null`) |
| `max_cascade_depth` | longest chain `value → failure → failure …`; root = 1, direct failure = 2, each cascade +1 |
| `failure_per_cleared_value` | `failure entries / cleared value entries` |
| `traced_lines` | changed lines of traced non-obligation entries (`lines_added + lines_removed`) |
| `non_obligation_lines` | changed lines of value + failure + untraced entries |
| `receipt_coverage` (C19) | `traced_lines / non_obligation_lines` |
| `constraint_burn_share` | `failure merge-age hours / total merge-age hours` |
| `cleared_value_per_100_hours` | `cleared_value_throughput / hours_total × 100` |
| `hypothesis_debt` | hypotheses with `deadline < as_of` and no outcome row |
| `measured_late` | outcome rows with `measured_at > deadline` |
| `outcome` | `hit` if `observed_delta >= target_delta`; `missed` otherwise; `unmeasured` with no row |
| `anchored_arr_usd.cleared` | distinct request ARR behind at least one cleared value entry |
| `anchored_arr_usd.cleared_validated` | cleared ARR excluding hypotheses whose outcome is unmeasured |
| `anchored_arr_usd.at_risk` | eligible request ARR with no cleared value entry (includes orphan requests) |
| `orphan_requests` | customer/support request opened `<= as_of` with no merged value entry |
| `whatIf.freed_slots` | `untraced_hours / median(value entry merge_age_hours)` |

Ratios are rounded half-up to 4 decimals in JSON; hours are 1 decimal in the summary and 4 in JSON; money is integer. The output is byte-deterministic: no wall-clock values.

---

## 8. CLI usage

```bash
# bundled fixture (as_of 2026-04-15, settlement 14 days)
node tools/value-demand-ledger/cli.mjs --fixture synthetic-saas
node tools/value-demand-ledger/cli.mjs --demo --json
node tools/value-demand-ledger/cli.mjs --fixture synthetic-saas --format csv --out ledger.csv

# settlement window and window filters
node tools/value-demand-ledger/cli.mjs --fixture synthetic-saas --settlement-days 10
node tools/value-demand-ledger/cli.mjs --fixture synthetic-saas --as-of 2026-03-25
node tools/value-demand-ledger/cli.mjs --fixture synthetic-saas --since 2026-02-01 --until 2026-02-29

# explicit files (git-log is the sole change source when --pulls is absent)
node tools/value-demand-ledger/cli.mjs \
  --git-log fixtures/synthetic-saas/git-log.txt \
  --pulls fixtures/synthetic-saas/pulls.json \
  --requests fixtures/synthetic-saas/requests.json \
  --hypotheses fixtures/synthetic-saas/hypotheses.json \
  --outcomes fixtures/synthetic-saas/outcomes.csv \
  --changelog fixtures/synthetic-saas/changelog.md \
  --as-of 2026-04-15

node tools/value-demand-ledger/cli.mjs --help
node --test tools/value-demand-ledger/test.mjs
```

Flags: `--fixture <name>`, `--demo`, `--git-log`, `--pulls`, `--requests`, `--hypotheses`, `--outcomes`, `--changelog`, `--settlement-days <3..365>` (default 14), `--as-of`, `--since`, `--until`, `--format summary|json|csv`, `--json`, `--out`, `--no-color`, `--help`.

Exit codes: `0` success (including empty dataset), `2` usage error (unknown flag, missing value, invalid number/date, no input source), `3` input error (missing/unreadable file, malformed JSON, unparseable git log or CSV). Summary output never emits ANSI when piped or with `--no-color`.

### Sample summary (verbatim, `--fixture synthetic-saas`)

```
VALUE DEMAND LEDGER  fixture=synthetic-saas  as_of=2026-04-15  settlement=14d  window=none..none
DEMAND SPLIT        value=10 failure=7 obligation=3 untraced=3  entries=23
VALUE DEMAND SHARE  50.0%  (value / value+failure+untraced)
FAILURE SHARE       41.2%  (failure / value+failure)
CLEARED VALUE       5  [cleared=5 bounced=4 clawed_back=1 open=0]
CHARGEBACKS         6  standalone_defects=1  max_cascade_depth=3  failure_per_cleared_value=1.40
RECEIPT COVERAGE    63.9%  (C19; traced_lines=1538 of 2407 non-obligation lines)
CONSTRAINT BURN     83.0h of 377.0h merge-age on failure demand (22.0%)
CLEARED PER 100H    1.33
HYPOTHESIS DEBT     1 unmeasured past deadline; measured_late=3/4; outcome hit=1 missed=2
ANCHORED ARR        cleared=$140000 (validated $121000) at_risk=$34000 total=$174000
BY PERIOD           period  entries  V  F  O  U  cleared  bounced  clawed  receipt_coverage  cleared_per_100h
                    2026-01  6  3  1  1  1  2  1  0  80.7%  1.67
                    2026-02  9  4  3  1  1  1  2  1  75.3%  0.68
                    2026-03  8  3  3  1  1  2  1  0  47.4%  1.82
HYPOTHESES          id  outcome  miss_delta  late_days  cleared/total  chargebacks  max_depth  arr
                    hyp-01  MISSED  0.8  +5d  2/4  2  2  $60000
                    hyp-02  HIT  0.0  +9d  0/2  3  3  $0
                    hyp-03  MISSED  1.6  +12d  2/3  1  2  $61000
                    hyp-04  UNMEASURED  -  0d  1/1  0  1  $19000
WARNINGS            UNTRACED_CHANGE x3
WARNINGS            HYPOTHESIS_DEBT x1
WARNINGS            MEASURED_LATE x3
WARNINGS            OUTCOME_MISSED x2
WARNINGS            OUTCOME_HIT_DELIVERY_BOUNCED x1
WARNINGS            ORPHAN_CUSTOMER_REQUEST x1
```

JSON schema: `value-demand-ledger/v1` with top-level `schema, source, as_of, settlement_days, window, totals, periods, hypotheses, cascades, orphan_requests, warnings, entries`. CSV: 16 columns (`period, pr, merged_at, demand_class, subcause, hypothesis, request, traced, lines_added, lines_removed, lines_total, merge_age_hours, settlement, chargeback_of, linked_via, cascade_depth`), RFC4180 minimal quoting, rows ordered by `merged_at`.

---

## 9. HTML visualizer

Open `tools/value-demand-ledger/index.html` directly (works over `file://` or any static server). It is a single self-contained file with inline CSS and JS, zero external requests, system fonts, light/dark via `prefers-color-scheme`, and `prefers-reduced-motion` support.

- **KPI strip:** value demand share, cleared value throughput, chargebacks/cascade depth, receipt coverage (C19), constraint burn, hypothesis debt.
- **Period ledger:** per-month entries, class mix, stacked changed-lines bar, cleared/bounced/clawed-back, receipt coverage, cleared value per 100 h.
- **Entries table:** every merged entry with class pill, hypothesis, request, files, lines, merge-age, settlement, chargeback root and cascade depth.
- **Hypothesis balances:** deadline, metric target vs observed, outcome chip (`HIT / MISSED / UNMEASURED-DEBT`), delivery chip (`CLEARED n/m / BOUNCED n/m`), chargebacks, max depth, anchored ARR, measured-late note.
- **Rework cascade SVG:** focusable nodes labelled with PR, role, hypothesis, settlement and file; default highlight is the `hyp-02` chain `#107 > #111 > #114` on `import/csv.ts`; caption reports `rework repayment: value entry charged back N times`.
- **Receipt-gate what-if:** untraced blocked count/lines/hours, constraint hours before→after, value share before→after, cleared value per 100 h before→after, freed value slots.
- **Snapshot loader:** paste or upload a snapshot JSON or a CLI ledger JSON; parse errors render a non-blocking banner and never throw. If the embedded fixture fails to parse, the page shows a banner and an empty-state table.
- **Accessibility:** native buttons/range in DOM order, `aria-pressed` toggles, visible `:focus-visible` ring, text labels alongside colour, single `aria-live="polite"` status region, `role="dialog"` help with Escape/backdrop close.

### Keyboard map

Shortcuts are ignored while focus is inside an input/select/textarea and while Ctrl/Alt/Meta is held (Shift + `[`/`]` jumps 7 days).

| Key | Action |
|---|---|
| `1` `2` `3` `4` | Toggle value / failure / obligation / untraced filters |
| `[` `]` | Settlement −1 / +1 day (Shift: −7 / +7) |
| `←` `→` | Previous / next period (`ALL`, `2026-01`, `2026-02`, `2026-03`) |
| `g` | Toggle receipt-gate what-if |
| `r` | Reset state |
| `e` | Download JSON snapshot (Blob) |
| `?` | Open help dialog |
| `Escape` | Close help dialog |

---

## 10. Fixture walkthrough

The `synthetic-saas` fixture is a small SaaS release history (Jan–Mar 2026, observed `as_of 2026-04-15`):

- **Receipt coverage decays month over month:** `80.7% → 75.3% → 47.4%` (overall `63.9%`, 1538 traced of 2407 non-obligation lines). The constraint is losing visibility exactly as merge volume grows.
- **Settlement 14 days:** `cleared 5 · bounced 4 · clawed_back 1 · open 0`; `6 chargebacks`, `1 standalone defect`, `max_cascade_depth 3`.
- **Settlement 10 days:** out-of-window chargebacks dissolve: `cleared 8`, only `#108` bounced, `#112` clawed back by the late revert, 5 standalone defects.
- **Settlement 45 days:** the late revert `#123 → #112` (39 days) becomes an in-window bounce: `cleared 5`, `bounced 5`, `clawed_back 0`.
- **`hyp-02` (bulk CSV import):** outcome **HIT** (`observed 34 >= target 30`, measured 9 days late) while **both shipped value entries bounced** and all three chargebacks (`#111`, `#114` cascade depth 3, `#118`) consume the constraint a second time. Anchored ARR behind cleared entries: `$0`. This is *Necessary But Not Sufficient* in one row: measuring the outcome did not make the delivery survive.
- **`hyp-04` (SSO):** one cleared value entry (`$19,000` ARR) but no outcome row past its 2026-01-31 deadline → **hypothesis debt**; `$19,000` is excluded from `cleared_validated`.
- **`req-1006` (CSV invoice export):** opened 2026-02-20, never linked to a merged value entry → orphan request, `$8,000` at risk.
- **Receipt gate what-if:** blocking 3 untraced entries (740 lines, 50 h) leaves 327 h of constraint merge-age, lifts value demand share `50.0% → 58.8%`, raises cleared value per 100 h from `1.33` to `1.53`, and frees `2.27` median-sized value slots.

---

## 11. Tests

```bash
node --test tools/value-demand-ledger/test.mjs
node tools/value-demand-ledger/cli.mjs --demo
```

The `node --test` suite covers the git-log and CSV parsers (CRLF, missing trailing `0x1E`, multi-value trailers, RFC4180 quoting), classification precedence, PR↔commit joins and unmatched warnings, fixture totals, chargeback targeting and cascade depth, settlement windows (10/12/13/14/45), `--as-of` filtering and open state, monthly rollups, hypothesis/outcome/debt/orphan/ARR accounting, no individual-level keys, deterministic output, empty and degraded datasets, the full CLI contract (formats, exit codes, `--out`, `--help`), summary rounding/no-ANSI, `index.html` self-containment and accessibility, fixture anti-rot invariants, and receipt-gate math.

---

## 12. Limitations and anti-goals

- **Merge-age is a proxy** for constrained-stage time; it is computed from `merged_at − created_at` and does not model reviewer minutes directly. The settlement window and gate what-if are policy dials, not forecasts.
- **ARR is a context weight**, not attributable revenue lift. `anchored_arr_usd` weights requests behind cleared, validated and at-risk change.
- **No per-author, per-reviewer or per-team leaderboards, rankings or velocity scores.** Author identity is dropped at ingest and forbidden from output.
- **Not a feature adoption / carrying-cost tracker** (that is `#9 feature-sunset-clock`), nor a review-bounce-cause classifier (`#8`), batch-size study (`#11`), approval-drift audit (`#10`), review-cliff gauge (`#7`) or correction-to-check miner (`#12`).
- **No network, LLM calls or external dependencies.** Reads only local files; writes only the requested `--out` file (or downloads a snapshot from the browser).
- **Degraded modes are explicit:** no file lists → `FILES_ABSENT` and `cascade_degraded`; no changelog → `CHANGELOG_ABSENT` with `changelog: null`; no outcomes → all past-deadline hypotheses become debt; empty input → zeros with `EMPTY_DATASET`, exit 0.

---

## 13. Customer-value impact

Every bounced value item means a customer request re-enters the queue for a second round of scarce review and validation capacity. Every hypothesis in debt means shipped work whose customer outcome nobody measured. The Value Demand Ledger makes both visible in units a constraint can act on:

- **cleared customer value per 100 constraint hours** replaces PR count as the scoreboard;
- **failure-demand chargebacks and rework cascades** are attributed to the hypothesis and files that caused them, so rework is paid back by the work that created it;
- **the receipt gate** keeps unreceipted merges from consuming constrained review minutes, directly raising the share of constrained capacity spent on value demand;
- **outcome reconciliation** turns measurement into part of “done”, closing the loop between C19, U15 and real customer value.
