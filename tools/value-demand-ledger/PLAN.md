# Implementation Claim & Plan: `value-demand-ledger`

- **Issue:** #value-demand-ledger (https://github.com/kesor/islo-hackathon/issues/21)
- **Title:** [micro-tool] value-demand-ledger: Value Demand Ledger — Cleared Customer Value vs. Failure-Demand Chargebacks
- **Branch Mutex:** `tool/value-demand-ledger`
- **Claimed At:** 2026-12-27T13:57:07Z
- **Claimed By Run:** `run_fe77f2bd849c41eb8c20ef550a256ae5`

## Specification

# Value Demand Ledger — Cleared Customer Value vs. Failure-Demand Chargebacks

- **Slug:** `value-demand-ledger`
- **Title:** Value Demand Ledger — Cleared Customer Value vs. Failure-Demand Chargebacks
- **Spec Run:** `run_1b8c7014f35242039bdaad5d58a04860`
- **Repository:** `kesor/islo-hackathon`
- **CRT Nodes:** `C19`, `U15`, `R13`, `E50`, `E51`, `R20`, `E40`, `U1`, `U13`

## TOC Mechanism & Causal Mapping

Constraint subordinated: the human review / customer-validation station (U1, U13, E15). Throughput is defined Goldratt-style as money-generating customer value that CLEARS (survives a settlement window and is confirmed by an outcome observation), not merges. Inventory = merged-but-unreceipted or bounced change. Operating expense = failure demand + conformance obligations. Five focusing steps: (1) IDENTIFY — classify every merged entry as value / failure / obligation / untraced and attribute constraint burn (merge-age hours proxy) to each class. (2) EXPLOIT — publish the ledger per period and per hypothesis: Cleared Value Throughput, chargeback rate, cascade depth, receipt coverage, with zero new forms (receipts harvested from git trailers, PR bodies/labels, changelog anchors, request->hypothesis inference). (3) SUBORDINATE — receipt gate: work with no customer/hypothesis receipt does not consume constrained review minutes (simulated in-app as freed hours and projected value share); charged-back rework is attributed to the hypothesis that caused it. (4) ELEVATE — rework cascades show which files/hypotheses consume the constraint twice; hypothesis debt makes outcome measurement part of 'done' (Necessary But Not Sufficient). (5) PREVENT INERTIA — the settlement window, the cleared/bounced/clawed-back distinction, and cleared-value-per-100-constraint-hours become the standing scoreboard instead of PR count. Seddon split: value demand reaches the customer and is hypothesised to create value; failure demand is demand the organization creates for itself (defects, regressions, reverts, rework).

## Customer Value Link

Shifts engineering accounting from merges to cleared customer outcomes. In the fixture: 7 of 23 merged entries are failure demand and 3 are untraced, consuming 35% of merge-age constraint hours; 4 of 10 customer-value items bounce back through rework and 1 is reverted after release, so only 5 of 10 shipped value items survive to deliver their promised outcome. Every bounced item means a customer request re-enters the queue for a second round of scarce review capacity; every hypothesis in debt (19k ARR at risk) shipped with nobody measuring whether the customer got value. The ledger raises cleared value per constraint hour directly: blocking unreceipted work from the constraint lifts value demand share 50.0% -> 58.8% and frees 50 h in the fixture.

## Inputs and Fixtures

```json
{
  "formats": {
    "git_log": "fixtures/synthetic-saas/git-log.txt — output of: git log --no-merges --date=iso-strict --format='%H%x1f%aI%x1f%s%x1f%b%x1e' --name-only. Record = hash 0x1F date 0x1F subject 0x1F body+trailers 0x1E, then newline-separated file paths. Parser tolerates CRLF, blank lines, missing trailing 0x1E. Trailers: 'Hypothesis:', 'Customer-Request:', 'Outcome-Metric:', 'Reverts:' (comma-separated lists allowed). Author identity is never parsed (no %an/%ae).",
    "pulls": "fixtures/synthetic-saas/pulls.json — array of {number,title,body,labels:[{name}],created_at,merged_at|null,merge_commit_sha,additions,deletions,changed_files:[string],user:{login}}. normalizePulls drops user/author/email/login; merge_age_hours = (merged_at - created_at) in hours; merged_at null -> excluded and counted as open_pull_requests_excluded.",
    "requests": "fixtures/synthetic-saas/requests.json — array of {id,source:'customer'|'support'|'incident'|'internal',opened_at,title,arr_usd,account_ref}. Only source customer|support is value-demand eligible.",
    "hypotheses": "fixtures/synthetic-saas/hypotheses.json — array of {id,statement,area,request_ids,metric,target_delta,deadline}. Resolves a request receipt to its hypothesis so a PR only has to name a request; supplies deadlines for hypothesis debt.",
    "outcomes": "fixtures/synthetic-saas/outcomes.csv — columns hypothesis_id,metric,target_delta,observed_delta,deadline,measured_at. Missing row past deadline = hypothesis debt; measured_at > deadline = measured_late.",
    "changelog": "fixtures/synthetic-saas/changelog.md — Keep-a-Changelog with [req-xxxx] and [hyp-xx] anchors per bullet. Optional: supplies a receipt when the PR lacks one, counts customer-facing entries, flags value entries missing from changelog; absent -> warning CHANGELOG_ABSENT."
  },
  "join_and_receipt_rules": [
    "Join PR <-> commit on merge_commit_sha (case-insensitive) or subject suffix ' (#N)'.",
    "pulls.json is the primary source; git-log contributes trailers/files and is the sole source when --pulls is absent.",
    "Unmatched commit -> id 'git:<sha7>' + warning UNMATCHED_COMMIT; merged PR without commit -> warning UNMATCHED_PULL.",
    "Receipt present if any of: git trailer, PR body line 'Customer-Request:'/'Hypothesis:', label 'source:customer', changelog anchor for that request. traced = receipt present.",
    "Hypothesis inferred via hypotheses.json request_ids when only a Customer-Request receipt exists."
  ],
  "fixture_name": "synthetic-saas",
  "fixture_as_of": "2026-04-15",
  "fixture_window": "2026-01-01..2026-03-31",
  "fixture_counts": {
    "merged_entries": 23,
    "open_pulls_excluded": 1,
    "requests": 7,
    "hypotheses": 4,
    "outcome_rows": 3
  },
  "requests_data": [
    {
      "id": "req-1001",
      "source": "customer",
      "opened_at": "2026-01-03",
      "title": "Start a trial without talking to sales",
      "arr_usd": 48000,
      "account_ref": "acct-01"
    },
    {
      "id": "req-1002",
      "source": "support",
      "opened_at": "2026-01-05",
      "title": "Setup wizard forgets my timezone",
      "arr_usd": 12000,
      "account_ref": "acct-02"
    },
    {
      "id": "req-1003",
      "source": "customer",
      "opened_at": "2026-01-19",
      "title": "Bulk import of our 40k rows",
      "arr_usd": 26000,
      "account_ref": "acct-03"
    },
    {
      "id": "req-1004",
      "source": "customer",
      "opened_at": "2026-01-27",
      "title": "Alert me before usage overage",
      "arr_usd": 61000,
      "account_ref": "acct-04"
    },
    {
      "id": "req-1005",
      "source": "customer",
      "opened_at": "2026-01-12",
      "title": "One-click SSO onboarding",
      "arr_usd": 19000,
      "account_ref": "acct-05"
    },
    {
      "id": "req-1006",
      "source": "support",
      "opened_at": "2026-02-20",
      "title": "Export invoices to CSV",
      "arr_usd": 8000,
      "account_ref": "acct-06"
    },
    {
      "id": "req-2001",
      "source": "incident",
      "opened_at": "2026-03-17",
      "title": "Invoice rounding drift reported by finance",
      "arr_usd": 0,
      "account_ref": "internal"
    }
  ],
  "hypotheses_data": [
    {
      "id": "hyp-01",
      "statement": "Self-serve trial shortens time-to-first-value",
      "area": "signup",
      "request_ids": [
        "req-1001",
        "req-1002"
      ],
      "metric": "activation_rate_pp",
      "target_delta": 5,
      "deadline": "2026-02-15"
    },
    {
      "id": "hyp-02",
      "statement": "Bulk CSV import removes manual data entry",
      "area": "import",
      "request_ids": [
        "req-1003"
      ],
      "metric": "import_minutes_saved",
      "target_delta": 30,
      "deadline": "2026-03-01"
    },
    {
      "id": "hyp-03",
      "statement": "Usage-based alerts reduce churn",
      "area": "alerts",
      "request_ids": [
        "req-1004"
      ],
      "metric": "churn_pp_reduction",
      "target_delta": 2,
      "deadline": "2026-02-28"
    },
    {
      "id": "hyp-04",
      "statement": "One-click SSO onboarding",
      "area": "sso",
      "request_ids": [
        "req-1005"
      ],
      "metric": "sso_completion_rate_pp",
      "target_delta": 8,
      "deadline": "2026-01-31"
    }
  ],
  "outcomes_data": [
    {
      "hypothesis_id": "hyp-01",
      "metric": "activation_rate_pp",
      "target_delta": 5,
      "observed_delta": 4.2,
      "deadline": "2026-02-15",
      "measured_at": "2026-02-20"
    },
    {
      "hypothesis_id": "hyp-02",
      "metric": "import_minutes_saved",
      "target_delta": 30,
      "observed_delta": 34,
      "deadline": "2026-03-01",
      "measured_at": "2026-03-10"
    },
    {
      "hypothesis_id": "hyp-03",
      "metric": "churn_pp_reduction",
      "target_delta": 2,
      "observed_delta": 0.4,
      "deadline": "2026-02-28",
      "measured_at": "2026-03-12"
    }
  ],
  "entries_row_format": "pr|merged_at|demand_class|hypothesis|request|files|added|deleted|merge_age_hours",
  "entries_note": "value rows carry git trailers 'Hypothesis: hyp-0X' + 'Customer-Request: req-XXXX'; #105 carries only 'Customer-Request: req-1002' (traced failure); #119 carries 'Customer-Request: req-2001' (incident-sourced, standalone defect); #123 carries label 'revert' + body 'Reverts: #112'; obligations carry labels dependencies/security; untraced rows carry no label and no receipt; created_at = merged_at minus merge_age_hours.",
  "entries_data": [
    "#101|2026-01-08|value|hyp-01|req-1001|web/signup/trial.ts|120|30|30",
    "#102|2026-01-15|value|hyp-01|req-1002|web/signup/wizard.ts|80|10|20",
    "#103|2026-01-20|value|hyp-04|req-1005|auth/sso/onboard.ts|200|40|40",
    "#104|2026-01-22|obligation|||package-lock.json|400|200|2",
    "#105|2026-01-28|failure|hyp-01|req-1002|web/signup/wizard.ts|15|5|12",
    "#106|2026-01-30|untraced|||web/signup/state.ts|60|60|16",
    "#107|2026-02-03|value|hyp-02|req-1003|import/csv.ts|180|20|26",
    "#108|2026-02-06|value|hyp-01|req-1001|web/signup/trial.ts|40|5|14",
    "#109|2026-02-10|value|hyp-03|req-1004|alerts/rules.ts|140|30|34",
    "#110|2026-02-13|failure|hyp-01||web/signup/trial.ts|25|12|9",
    "#111|2026-02-16|failure|hyp-02||import/csv.ts|30|15|22",
    "#112|2026-02-19|value|hyp-03|req-1004|alerts/digest.ts|90|10|18",
    "#113|2026-02-24|untraced|||docs/onboarding.md|50|10|6",
    "#114|2026-02-26|failure|hyp-02||import/csv.ts|18|9|15",
    "#115|2026-02-27|obligation|||package-lock.json|210|90|3",
    "#116|2026-03-04|value|hyp-02|req-1003|import/mapping.ts|110|25|24",
    "#117|2026-03-09|value|hyp-03|req-1004|alerts/thresholds.ts|60|8|12",
    "#118|2026-03-16|failure|hyp-02||import/mapping.ts|14|6|11",
    "#119|2026-03-18|failure||req-2001|billing/invoice.ts|20|10|8",
    "#120|2026-03-20|value|hyp-01|req-1002|web/signup/timezone.ts|70|20|19",
    "#121|2026-03-24|untraced|||web/legacy/cleanup.ts|300|260|28",
    "#122|2026-03-27|obligation|||package-lock.json|80|60|2",
    "#123|2026-03-30|failure|hyp-03||alerts/digest.ts|100|100|6"
  ],
  "open_pull": {
    "number": 124,
    "title": "feat(alerts): slack notifications",
    "created_at": "2026-03-28",
    "merged_at": null,
    "note": "excluded from totals, reported as open_pull_requests_excluded=1"
  },
  "changelog_data": "# Changelog\n\n## 2026-03-31\n### Added\n- Store customer timezone during signup ([req-1002], [hyp-01])\n- Per-account alert thresholds ([req-1004], [hyp-03])\n- Column mapping UI for bulk import ([req-1003], [hyp-02])\n### Reverted\n- Daily digest email reverted ([req-1004], [hyp-03])\n\n## 2026-02-28\n### Added\n- Daily digest email ([req-1004], [hyp-03])\n- Usage rule engine ([req-1004], [hyp-03])\n- Trial progress checklist ([req-1001], [hyp-01])\n- Bulk CSV importer ([req-1003], [hyp-02])\n\n## 2026-01-31\n### Added\n- One-click SSO onboarding ([req-1005], [hyp-04])\n- Guided setup wizard ([req-1002], [hyp-01])\n- Self-serve trial flow ([req-1001], [hyp-01])\n",
  "expected_default_results": {
    "entries": 23,
    "open_pull_requests_excluded": 1,
    "by_class": {
      "value": 10,
      "failure": 7,
      "obligation": 3,
      "untraced": 3
    },
    "lines_by_class": {
      "value": 1288,
      "failure": 379,
      "obligation": 1040,
      "untraced": 740
    },
    "hours_by_class": {
      "value": 237,
      "failure": 83,
      "obligation": 7,
      "untraced": 50
    },
    "hours_total": 377,
    "value_demand_share": 0.5,
    "failure_share_of_demand": 0.4118,
    "value_settlement": {
      "cleared": 5,
      "bounced": 4,
      "clawed_back": 1,
      "open": 0
    },
    "cleared_value_throughput": 5,
    "chargebacks": 6,
    "standalone_defects": 1,
    "max_cascade_depth": 3,
    "late_cascades": 0,
    "failure_per_cleared_value": 1.4,
    "traced_lines": 1538,
    "non_obligation_lines": 2407,
    "receipt_coverage": 0.6389,
    "constraint_burn_share": 0.2202,
    "cleared_value_per_100_hours": 1.3263,
    "hypothesis_debt": 1,
    "measured_late": 3,
    "outcome": {
      "hit": 1,
      "missed": 2,
      "unmeasured": 1
    },
    "orphan_requests": 1,
    "anchored_arr_usd": {
      "cleared": 140000,
      "cleared_validated": 121000,
      "at_risk": 34000,
      "total": 174000
    },
    "changelog": {
      "value_entries": 10,
      "bounced": 4,
      "clawed_back": 1,
      "missing": 0
    },
    "cascades": [
      "#107 hyp-02 chain #107>#111>#114 depth 3 import/csv.ts in_window",
      "#102 hyp-01 chain #102>#105 depth 2 web/signup/wizard.ts in_window",
      "#108 hyp-01 chain #108>#110 depth 2 web/signup/trial.ts in_window",
      "#116 hyp-02 chain #116>#118 depth 2 import/mapping.ts in_window",
      "#112 hyp-03 chain #112>#123 depth 2 alerts/digest.ts reversal"
    ]
  }
}
```

## CLI Contract

```json
{
  "entrypoint": "node tools/value-demand-ledger/cli.mjs",
  "flags": [
    [
      "--fixture <name>",
      "null",
      "load fixtures/<name>/ (synthetic-saas)"
    ],
    [
      "--git-log <path>",
      "null",
      "git log extract with 0x1F/0x1E separators and --name-only"
    ],
    [
      "--pulls <path>",
      "null",
      "PR export JSON array"
    ],
    [
      "--requests <path>",
      "null",
      "customer request export JSON array"
    ],
    [
      "--hypotheses <path>",
      "null",
      "hypothesis registry JSON array"
    ],
    [
      "--outcomes <path>",
      "null",
      "outcome observation CSV"
    ],
    [
      "--changelog <path>",
      "null",
      "changelog markdown with [req-…]/[hyp-…] anchors"
    ],
    [
      "--settlement-days <n>",
      "14",
      "settlement window in days, inclusive boundary, 3..365"
    ],
    [
      "--as-of <YYYY-MM-DD>",
      "max(merged_at)+1d",
      "observation instant; later merges excluded"
    ],
    [
      "--since <YYYY-MM-DD>",
      "null",
      "include entries merged on/after"
    ],
    [
      "--until <YYYY-MM-DD>",
      "null",
      "include entries merged on/before"
    ],
    [
      "--format summary|json|csv",
      "summary",
      "output format"
    ],
    [
      "--out <path>",
      "null",
      "write to file instead of stdout"
    ],
    [
      "--no-color",
      "false",
      "disable ANSI (auto when stdout not a TTY)"
    ],
    [
      "--help",
      "false",
      "usage to stdout, exit 0"
    ]
  ],
  "exit_codes": {
    "0": "success (including empty dataset)",
    "2": "usage error: unknown flag, missing flag value, invalid number/date, no input source",
    "3": "input error: file missing/unreadable, malformed JSON, unparseable git log or CSV"
  },
  "json_output_schema": {
    "schema_value": "value-demand-ledger/v1",
    "top_level": [
      "schema",
      "source",
      "as_of",
      "settlement_days",
      "window",
      "totals",
      "periods",
      "hypotheses",
      "cascades",
      "orphan_requests",
      "warnings",
      "entries"
    ],
    "totals_keys": [
      "entries",
      "open_pull_requests_excluded",
      "by_class",
      "lines_by_class",
      "hours_by_class",
      "hours_total",
      "value_demand_share",
      "failure_share_of_demand",
      "value_settlement",
      "cleared_value_throughput",
      "chargebacks",
      "standalone_defects",
      "max_cascade_depth",
      "late_cascades",
      "failure_per_cleared_value",
      "traced_lines",
      "non_obligation_lines",
      "receipt_coverage",
      "constraint_burn_share",
      "cleared_value_per_100_hours",
      "hypothesis_debt",
      "measured_late",
      "outcome",
      "orphan_requests",
      "anchored_arr_usd",
      "changelog",
      "cascade_degraded"
    ],
    "period_keys": [
      "period (YYYY-MM)",
      "same class/settlement/hours/coverage keys as totals"
    ],
    "entry_keys": [
      "pr",
      "merged_at",
      "demand_class",
      "subcause",
      "hypothesis",
      "request",
      "traced",
      "traced_via",
      "files",
      "lines_added",
      "lines_removed",
      "lines_total",
      "merge_age_hours",
      "settlement",
      "chargeback_of",
      "linked_via",
      "cascade_depth"
    ],
    "forbidden_keys": [
      "author",
      "authors",
      "user",
      "login",
      "email",
      "reviewer",
      "assignee"
    ],
    "warning_codes": [
      "UNTRACED_CHANGE",
      "HYPOTHESIS_DEBT",
      "MEASURED_LATE",
      "OUTCOME_MISSED",
      "OUTCOME_HIT_DELIVERY_BOUNCED",
      "ORPHAN_CUSTOMER_REQUEST",
      "UNMATCHED_COMMIT",
      "UNMATCHED_PULL",
      "FILES_ABSENT",
      "CHANGELOG_ABSENT",
      "EMPTY_DATASET"
    ]
  },
  "summary_format": {
    "shape": "fixed-width plain text, deterministic, no free-form prose",
    "required_lines": [
      "VALUE DEMAND LEDGER  fixture=<name|none>  as_of=<date>  settlement=<n>d  window=<since>..<until>",
      "DEMAND SPLIT        value=<n> failure=<n> obligation=<n> untraced=<n>  entries=<n>",
      "VALUE DEMAND SHARE  <pct>%  (value / value+failure+untraced)",
      "FAILURE SHARE       <pct>%  (failure / value+failure)",
      "CLEARED VALUE       <n>  [cleared=<n> bounced=<n> clawed_back=<n> open=<n>]",
      "CHARGEBACKS         <n>  standalone_defects=<n>  max_cascade_depth=<n>  failure_per_cleared_value=<n.nn>",
      "RECEIPT COVERAGE    <pct>%  (C19; traced_lines=<n> of <n> non-obligation lines)",
      "CONSTRAINT BURN     <n.n>h of <n.n>h merge-age on failure demand (<pct>%)",
      "CLEARED PER 100H    <n.nn>",
      "HYPOTHESIS DEBT     <n> unmeasured past deadline; measured_late=<n>/<n>; outcome hit=<n> missed=<n>",
      "ANCHORED ARR        cleared=$<n> (validated $<n>) at_risk=$<n> total=$<n>",
      "BY PERIOD           table: period entries V F O U cleared bounced clawed receipt_coverage cleared_per_100h",
      "HYPOTHESES          table: id outcome miss_delta late_days cleared/total chargebacks max_depth arr",
      "WARNINGS            one line per warning code with count"
    ]
  },
  "csv_output": {
    "columns": [
      "period",
      "pr",
      "merged_at",
      "demand_class",
      "subcause",
      "hypothesis",
      "request",
      "traced",
      "lines_added",
      "lines_removed",
      "lines_total",
      "merge_age_hours",
      "settlement",
      "chargeback_of",
      "linked_via",
      "cascade_depth"
    ],
    "escaping": "RFC4180 minimal quoting",
    "row_order": "merged_at ascending"
  },
  "library_module": {
    "path": "tools/value-demand-ledger/ledger.mjs",
    "exports": [
      "parseGitLog",
      "parseCsv",
      "normalizePulls",
      "normalizeRequests",
      "normalizeHypotheses",
      "resolveReceipts",
      "classifyEntry",
      "resolveChargebacks",
      "settleLedger",
      "computeHypotheses",
      "computeCascades",
      "summarizeByPeriod",
      "summarizeTotals",
      "whatIfReceiptGate",
      "renderSummary",
      "toCsv",
      "buildLedger",
      "SCHEMA_VERSION"
    ],
    "purity": "pure, synchronous, no fs, no Date.now(), no process access; cli.mjs owns all I/O"
  },
  "examples": [
    "node tools/value-demand-ledger/cli.mjs --fixture synthetic-saas",
    "node tools/value-demand-ledger/cli.mjs --fixture synthetic-saas --format json",
    "node tools/value-demand-ledger/cli.mjs --fixture synthetic-saas --settlement-days 10",
    "node tools/value-demand-ledger/cli.mjs --fixture synthetic-saas --format csv --out ledger.csv",
    "node tools/value-demand-ledger/cli.mjs --git-log fixtures/synthetic-saas/git-log.txt --pulls fixtures/synthetic-saas/pulls.json --requests fixtures/synthetic-saas/requests.json --hypotheses fixtures/synthetic-saas/hypotheses.json --outcomes fixtures/synthetic-saas/outcomes.csv --as-of 2026-04-15",
    "node --test tools/value-demand-ledger/test.mjs"
  ]
}
```

## Interactive HTML UI Spec

```json
{
  "file": "tools/value-demand-ledger/index.html",
  "self_containment": [
    "single file, inline <style> and inline <script> IIFE, zero external requests (no CDN, no fonts, no fetch)",
    "works over file:// and python3 -m http.server",
    "system font stack; prefers-color-scheme and prefers-reduced-motion support",
    "data rendered with document.createElement + textContent; no innerHTML for data"
  ],
  "embedded_fixture": "<script id=\"fixture\" type=\"application/json\"> containing {as_of:'2026-04-15', settlement_days:14, entries:[23 rows], requests, hypotheses, outcomes, changelog} — content equal to fixtures/synthetic-saas/*",
  "state": {
    "settlementDays": 14,
    "filters": {
      "value": true,
      "failure": true,
      "obligation": true,
      "untraced": true
    },
    "period": "ALL",
    "gate": false,
    "helpOpen": false
  },
  "sections": [
    {
      "id": "header",
      "content": "Title 'Value Demand Ledger'; subtitle 'Cleared customer value vs. failure-demand chargebacks'; badges for as_of, settlement window, fixture name"
    },
    {
      "id": "kpi-strip",
      "tiles": [
        "kpi-value-share",
        "kpi-cvt (cleared / bounced / clawed back)",
        "kpi-chargeback (chargebacks & cascade depth)",
        "kpi-coverage (receipt coverage C19)",
        "kpi-burn (constraint burn on failure demand)",
        "kpi-debt (hypothesis debt)"
      ]
    },
    {
      "id": "controls",
      "items": [
        "settlement: input[type=range] min 3 max 60 step 1, label 'Settlement window (days)', keys [ ]",
        "filter-value | filter-failure | filter-obligation | filter-untraced: button[aria-pressed], keys 1 2 3 4",
        "period-prev | period-next: button, cycles ALL, 2026-01, 2026-02, 2026-03, keys ArrowLeft/ArrowRight",
        "gate-toggle: button[aria-pressed], 'What-if: receipt gate (unreceipted merges wait outside the review queue)', key g",
        "reset (r), export-json (e), help-open (?)"
      ]
    },
    {
      "id": "ledger-table",
      "content": "one row per month: period, entries, V/F/O/U counts, changed lines by class (stacked CSS bar with text values), cleared/bounced/clawed_back, receipt coverage, cleared value per 100 constraint hours"
    },
    {
      "id": "entries-table",
      "content": "filtered entry list: PR, merged date, class pill (text label + colour), hypothesis, request, files, +/-, merge-age h, settlement state (cleared/bounced/clawed_back/open), chargeback_of, cascade depth; scroll container tabindex=0 with table semantics"
    },
    {
      "id": "hypothesis-table",
      "content": "per hypothesis: statement, deadline, metric target vs observed delta, outcome chip (HIT / MISSED / UNMEASURED-DEBT), delivery chip (CLEARED n/m, BOUNCED n/m), chargebacks, max cascade depth, anchored ARR, 'measured +Nd late'"
    },
    {
      "id": "cascade-svg",
      "content": "inline SVG of top cascades sorted by depth then root date: value node -> failure nodes labelled with file and PR id; each node focusable with aria-label; default highlight hyp-02 chain #107 > #111 > #114 on import/csv.ts; caption 'rework repayment: value entry charged back N times'"
    },
    {
      "id": "whatif-panel",
      "content": "shown when gate is on: untraced blocked (count, lines, hours), constraint hours before/after, value demand share before/after, cleared value per 100 h before/after, freed value slots"
    },
    {
      "id": "status-live",
      "content": "single aria-live=polite region announcing each state change, e.g. 'Settlement 14 days. 5 cleared value items, 4 bounced, 1 clawed back. Value demand share 50.0%.'"
    },
    {
      "id": "help-dialog",
      "content": "role=dialog, closes on Escape and backdrop click, lists all shortcuts"
    },
    {
      "id": "footer",
      "content": "CRT legend (C19, U15, R13, E50, E51) and 'Measures releases, hypotheses, queues and shared customer outcomes — never individuals.'"
    }
  ],
  "whatif_math": {
    "formulas": {
      "untraced_blocked": "count/lines/hours where demand_class = untraced",
      "hours_after": "hours_total - untraced_hours",
      "value_share_after": "value / (value + failure)",
      "cleared_per_100h_after": "cleared_value_throughput / hours_after * 100",
      "freed_slots": "untraced_hours / median(value entry merge_age_hours)"
    },
    "fixture_defaults": {
      "untraced_blocked": 3,
      "untraced_lines": 740,
      "untraced_hours": 50,
      "hours_total": 377,
      "hours_after": 327,
      "value_share_before": 0.5,
      "value_share_after": 0.5882,
      "cleared_per_100h_before": 1.3263,
      "cleared_per_100h_after": 1.5275,
      "median_value_hours": 22,
      "freed_slots": 2.27
    }
  },
  "settlement_slider_behaviour": {
    "10": "cleared 8, bounced 1, clawed_back 1, chargebacks 2, max depth 2",
    "14": "cleared 5, bounced 4, clawed_back 1, chargebacks 6, max depth 3",
    "45": "cleared 5, bounced 5, clawed_back 0, chargebacks 6, max depth 3"
  },
  "keyboard_map": {
    "1": "toggle value filter",
    "2": "toggle failure filter",
    "3": "toggle obligation filter",
    "4": "toggle untraced filter",
    "[": "settlement -1 day (Shift: -7)",
    "]": "settlement +1 day (Shift: +7)",
    "ArrowLeft": "previous period",
    "ArrowRight": "next period",
    "g": "toggle receipt gate",
    "r": "reset state",
    "e": "download JSON snapshot via Blob",
    "?": "open help",
    "Escape": "close help",
    "guard": "shortcuts ignored while focus is inside an input/select or any modifier key is held"
  },
  "accessibility": [
    "native button/input controls in DOM order; visible :focus-visible ring",
    "aria-pressed on toggles, aria-label on range and SVG nodes",
    "class and settlement states carry text labels, never colour alone",
    "contrast >= 4.5:1 in light and dark schemes",
    "prefers-reduced-motion respected; no timing-dependent motion",
    "single polite live region for announcements"
  ],
  "error_states": "if the embedded JSON fails to parse, render a non-blocking banner with the parse error and an empty-state table; never throw"
}
```

## Acceptance Tests

1. ```json
{
  "id": "T01",
  "name": "git log parser: separators, CRLF, missing trailing 0x1E, multi-value trailers",
  "expect": "parseGitLog returns records with body, trailers {Hypothesis:['hyp-01','hyp-02'], Customer-Request:['req-1001']} and file lists; no throw on missing trailing 0x1E or blank body lines"
}
```
2. ```json
{
  "id": "T02",
  "name": "classification precedence revert > failure > obligation > value > untraced",
  "expect": "'Revert \"feat: x\"'+'Reverts: #112' -> failure/revert; label bug + 'Hypothesis: hyp-01' -> failure/defect; label dependencies + hypothesis -> obligation; hypothesis only -> value; nothing -> untraced"
}
```
3. ```json
{
  "id": "T03",
  "name": "join by sha and (#N); open PR excluded; unmatched sides warned",
  "expect": "entries 23; open_pull_requests_excluded 1; no UNMATCHED_* on fixture; removing one commit yields UNMATCHED_PULL and still 23 entries"
}
```
4. ```json
{
  "id": "T04",
  "name": "fixture totals at settlement 14 / as_of 2026-04-15",
  "expect": "by_class {value:10,failure:7,obligation:3,untraced:3}; lines {1288,379,1040,740}; hours {237,83,7,50}, hours_total 377; value_demand_share 0.5; failure_share_of_demand 0.4118; settlement {cleared:5,bounced:4,clawed_back:1,open:0}; chargebacks 6; standalone_defects 1; max_cascade_depth 3; late_cascades 0; failure_per_cleared_value 1.4; traced_lines 1538; non_obligation_lines 2407; receipt_coverage 0.6389; constraint_burn_share 0.2202; cleared_value_per_100_hours 1.3263"
}
```
5. ```json
{
  "id": "T05",
  "name": "chargeback targeting prefers cascade, then most recent in-window value entry",
  "expect": "#105->#102 (13d); #110->#108 (7d, not #101 at 36d); #111->#107 (13d); #114->#107 linked_via #111 depth 3; #118->#116 (12d); #123->#112 reversal; #119 standalone (chargeback_of null)"
}
```
6. ```json
{
  "id": "T06",
  "name": "settlement 10 dissolves out-of-window chargebacks and cascades",
  "expect": "cleared 8; bounced 1 (#108); clawed_back 1 (#112); chargebacks 2; standalone_defects 5 (#105,#111,#114,#118,#119); max_cascade_depth 2; cascades length 1 ([#112,#123])"
}
```
7. ```json
{
  "id": "T07",
  "name": "settlement 45 turns the late reversal into an in-window bounce",
  "expect": "cleared 5; bounced 5 (#102,#107,#108,#112,#116); clawed_back 0; chargebacks 6; standalone_defects 1; max_cascade_depth 3; #112/#123 kind in_window"
}
```
8. ```json
{
  "id": "T08",
  "name": "settlement boundary is inclusive",
  "expect": "13d: cleared 5, bounced 4; 12d: cleared 7, bounced 2 (#108 7d, #116 12d), clawed_back 1, chargebacks 3, standalone_defects 4, max_cascade_depth 2"
}
```
9. ```json
{
  "id": "T09",
  "name": "as-of filter excludes future merges and marks unsettled value open",
  "expect": "--as-of 2026-03-25: entries 21 (#122,#123 excluded); cleared 5 (#101,#103,#109,#112,#117); bounced 4; open 1 (#120); clawed_back 0; chargebacks 5; max_cascade_depth 3"
}
```
10. ```json
{
  "id": "T10",
  "name": "per-period rollups match the fixture month by month",
  "expect": "2026-01: entries 6, V3 F1 O1 U1, cleared 2, bounced 1, receipt_coverage 0.8065, cleared_per_100h 1.6667; 2026-02: entries 9, V4 F3 O1 U1, cleared 1, bounced 2, clawed_back 1, chargebacks 3, max_cascade_depth 3, receipt_coverage 0.7529, cleared_per_100h 0.6803; 2026-03: entries 8, V3 F3 O1 U1, cleared 2, bounced 1, standalone_defects 1, receipt_coverage 0.4742, cleared_per_100h 1.8182"
}
```
11. ```json
{
  "id": "T11",
  "name": "hypothesis ledger, outcome reconciliation, debt, orphan requests",
  "expect": "hyp-01 cleared 2/4 chargebacks 2 missed late 5d arr 60000; hyp-02 cleared 0/2 chargebacks 3 max depth 3 hit late 9d arr 0 (delivery bounced); hyp-03 cleared 2/3 clawed_back 1 chargebacks 1 missed late 12d arr 61000; hyp-04 cleared 1/1 unmeasured; hypothesis_debt 1; measured_late 3; outcome {hit:1,missed:2,unmeasured:1}; orphan_requests 1 (req-1006, 8000); anchored_arr_usd {cleared:140000, cleared_validated:121000, at_risk:34000, total:174000}"
}
```
12. ```json
{
  "id": "T12",
  "name": "no individual-level data retained or emitted; deterministic output",
  "expect": "normalizePulls drops user/author/email/login; deep scan of CLI JSON finds no key matching /^(author|authors|user|login|email|reviewer|assignee)$/i; two consecutive runs byte-identical"
}
```
13. ```json
{
  "id": "T13",
  "name": "empty dataset yields zeros, not NaN, exit 0",
  "expect": "entries 0; all ratios 0; no NaN/Infinity; warning EMPTY_DATASET; exit 0; summary prints header block"
}
```
14. ```json
{
  "id": "T14",
  "name": "degraded / absent optional inputs warn and degrade",
  "expect": "no changed_files -> cascade_degraded true, chargebacks 0, warning FILES_ABSENT; no changelog -> CHANGELOG_ABSENT, changelog fields null; no outcomes.csv -> hypothesis_debt 4 (as_of 2026-04-15); no throw"
}
```
15. ```json
{
  "id": "T15",
  "name": "CLI contract: formats and exit codes",
  "expect": "json parses with schema 'value-demand-ledger/v1' and required keys; summary contains every required labeled line plus BY PERIOD / HYPOTHESES / WARNINGS; csv has 16-column header + 23 rows ordered by merged_at; --help exit 0; unknown flag exit 2 with usage on stderr and empty stdout; missing file exit 3"
}
```
16. ```json
{
  "id": "T16",
  "name": "summary numbers and rounding stable, no ANSI when piped or --no-color",
  "expect": "contains 'VALUE DEMAND SHARE  50.0%', 'FAILURE SHARE       41.2%', 'CLEARED VALUE       5  [cleared=5 bounced=4 clawed_back=1 open=0]', 'RECEIPT COVERAGE    63.9%  (C19; traced_lines=1538 of 2407 non-obligation lines)', 'CONSTRAINT BURN     83.0h of 377.0h merge-age on failure demand (22.0%)', 'CLEARED PER 100H    1.33'; zero 0x1B bytes"
}
```
17. ```json
{
  "id": "T17",
  "name": "index.html self-contained, accessible, embeds the same fixture",
  "expect": "no http:// or https:// URLs, no <script src>, no <link href>, no fetch( or XMLHttpRequest; <script id=\"fixture\" type=\"application/json\"> parses to as_of '2026-04-15', entries.length 23, 4 hypotheses; contains ids kpi-value-share, kpi-cvt, kpi-chargeback, kpi-coverage, kpi-burn, kpi-debt, settlement, filter-value, filter-failure, filter-obligation, filter-untraced, period-prev, period-next, gate-toggle, ledger-table, entries-table, hypothesis-table, cascade-svg, whatif-panel, status-live, help-dialog; contains aria-live=\"polite\", aria-pressed, keydown handler covering 1 2 3 4 g r e ? Escape [ ] ArrowLeft ArrowRight; no document.write, no innerHTML assignment"
}
```
18. ```json
{
  "id": "T18",
  "name": "fixture internal consistency (anti-rot)",
  "expect": "every value entry hypothesis exists in hypotheses.json and its request in requests.json; every hypotheses.request_ids id exists; each of 23 PRs has a matching git-log sha; every changelog anchor references an existing request; total lines 3447 and total hours 377; open PR has merged_at null"
}
```
19. ```json
{
  "id": "T19",
  "name": "whatIfReceiptGate math",
  "expect": "untraced_blocked 3; untraced_lines 740; untraced_hours 50; hours_after 327; value_share_after 0.5882; cleared_per_100h_after 1.5275; median_value_hours 22; freed_slots 2.27"
}
```

## Additional Spec Fields

### one_liner

A double-entry ledger for shipped change: every merged PR posts either value demand (receipted to a customer request + hypothesis) or failure demand (defect, regression, revert chargeback); only value that survives a settlement window counts as Throughput.

### crt_chain

R13/R20 (local-output incentives + unpaced agent starts, enabled by C2) -> E40/E51 (overproduction: merges pushed into an already-saturated review queue) + C19 (no machine-readable link from change to customer request / hypothesis / outcome) -> the constrained station (human review and customer validation: U1, U13, E15) spends capacity on rework and untraced work while validated customer outcomes stay flat -> U15 (28x PR volume, flat changelog and revenue). The ledger closes the C19 measurement gap that hides how much constraint capacity failure demand consumes, so the constraint can be exploited and subordinated toward cleared customer value instead of merge count.

### novelty_vs_registry

Distinct from #9 feature-sunset-clock (#9 is a per-feature clock on deadline countdown, adoption telemetry and carrying cost; this tool is a release/commit-level demand ledger over ALL merged change with no adoption or carrying-cost modelling). Unmatched mechanisms here: (a) Seddon demand classification with untraced and obligation as first-class accounts; (b) double-entry settlement of each value item into cleared / bounced / clawed_back / open against a configurable window; (c) chargeback and rework-cascade attribution linking a defect or revert back to the value entry and hypothesis whose file it breaks, with cascade depth; (d) C19 receipt coverage by changed lines and constraint-hour burn by demand class; (e) anchored-ARR risk accounting (cleared vs validated vs at-risk vs orphaned customer requests); (f) a receipt-gate what-if simulator. Also distinct from #12, #11, #10, #8, #7, none of which link merges to customer requests/hypotheses/outcomes or separate value from failure demand.

### files

1. tools/value-demand-ledger/cli.mjs
2. tools/value-demand-ledger/ledger.mjs
3. tools/value-demand-ledger/index.html
4. tools/value-demand-ledger/test.mjs
5. tools/value-demand-ledger/README.md
6. tools/value-demand-ledger/fixtures/synthetic-saas/git-log.txt
7. tools/value-demand-ledger/fixtures/synthetic-saas/pulls.json
8. tools/value-demand-ledger/fixtures/synthetic-saas/requests.json
9. tools/value-demand-ledger/fixtures/synthetic-saas/hypotheses.json
10. tools/value-demand-ledger/fixtures/synthetic-saas/outcomes.csv
11. tools/value-demand-ledger/fixtures/synthetic-saas/changelog.md

### algorithm

```json
{
  "classify_precedence": [
    "revert: label 'revert', subject starts with 'Revert \"', or body 'Reverts: #N' -> failure/revert",
    "failure: label in {bug,defect,hotfix,incident,regression} or title matches /^(fix|bugfix|hotfix)(\\(|:|!)/i -> failure/regression if label regression else failure/defect",
    "obligation: label in {dependencies,security,compliance,chore,deps} or title matches /^(chore|build|ci)(\\(|:|!)/i -> obligation",
    "value: hypothesis resolved (trailer, or request->hypothesis map) and request source in {customer,support} (or hypothesis trailer with no request) -> value",
    "untraced: everything else (C19 evidence)"
  ],
  "chargeback_resolution": [
    "Sort entries merged_at ascending, tie-break numeric PR.",
    "For each failure F, in priority order:",
    "(a) explicit revert: chargeback_of = entry named by 'Reverts: #N' (or title match); kind='reversal'.",
    "(b) cascade: most recent prior failure P with overlapping files and (F.merged_at - P.merged_at) <= settlement_days, where P is already linked to value root R -> chargeback_of = R, linked_via = P, kind='cascade', cascade_depth = depth(P)+1.",
    "(c) direct: most recent value entry V with overlapping files, merged before F, (F.merged_at - V.merged_at) <= settlement_days -> chargeback_of = V, kind='in_window', cascade_depth 2.",
    "(d) else standalone defect (counted, never linked to value).",
    "If files are unavailable on both sides: cascade_degraded=true, warning FILES_ABSENT."
  ],
  "settlement": [
    "in_window = failures charging back V with (F.merged_at - V.merged_at) <= settlement_days (inclusive).",
    "reversal = any failure charging back V with kind='reversal' (any time).",
    "if in_window > 0 -> 'bounced'; else if reversal -> 'clawed_back'; else if (as_of - V.merged_at) < settlement_days -> 'open'; else 'cleared'.",
    "cleared_value_throughput = count of value entries in state 'cleared'; clawed_back is NOT cleared throughput.",
    "bounced/clawed_back attributed to the value entry's merge period; the charging failure entry to its own merge period (double entry).",
    "A cascade chargeback on an already-cleared root outside the window leaves the root cleared, increments cascade_depth and late_cascades."
  ],
  "hypothesis_balances": [
    "Per hypothesis: value_entries, cleared, bounced, clawed_back, chargebacks, max_cascade_depth, anchored_arr_usd (distinct request ARR behind cleared entries), outcome_status in {hit,missed,unmeasured} (hit if observed_delta >= target_delta), measured_late_days = max(0, measured_at - deadline).",
    "hypothesis_debt = hypotheses with deadline < as_of and no outcome row.",
    "cleared_validated excludes requests attached only to cleared hypotheses whose outcome is unmeasured.",
    "A customer request opened <= as_of with no merged value entry is an orphan request -> at_risk ARR + warning ORPHAN_CUSTOMER_REQUEST."
  ],
  "determinism": [
    "No wall-clock values in output: as_of defaults to max(merged_at) + 1 day.",
    "Ratios rounded half-up to 4 decimals (JSON), hours 1 decimal in summary / 4 in JSON, money integers.",
    "Byte-identical stdout across runs for identical inputs."
  ]
}
```

### metrics_glossary

```json
{
  "value_demand_share": "value / (value + failure + untraced); obligations excluded from the denominator (conformance work carries no customer receipt by design)",
  "failure_share_of_demand": "failure / (value + failure) — the Seddon split",
  "cleared_value_throughput": "value entries that survived the settlement window with no in-window chargeback and were never reverted; the only quantity counted as Throughput",
  "chargeback": "a failure entry attributable to a previously merged value entry (in-window defect, cascade regression, or revert)",
  "cascade_depth": "length of the chain value -> failure -> failure ... rooted at one value entry",
  "failure_per_cleared_value": "failure entries / cleared value entries",
  "receipt_coverage": "traced changed lines / non-obligation changed lines (C19)",
  "constraint_burn_share": "merge-age hours of failure demand / total merge-age hours (proxy of constrained-stage time lost to rework)",
  "cleared_value_per_100_hours": "cleared value entries per 100 merge-age hours",
  "hypothesis_debt": "hypotheses past deadline with no outcome observation",
  "anchored_arr_usd": "context weight of customer requests behind cleared / validated / at-risk / orphaned change; not attributable revenue"
}
```

### readme_outline

1. What it is and the question it answers: of everything we merged, how much became cleared customer value and how much was rework we created ourselves?
2. CRT causal chain (ASCII): R13/R20 -> E40/E51 + C19 -> U15, and where the ledger breaks the C19 link
3. TOC mapping: constraint identification, five focusing steps, Throughput vs Inventory vs Operating Expense, Necessary But Not Sufficient, Seddon value vs failure demand
4. Zero-filing-tax receipts: git trailers, PR labels/body lines, changelog anchors, request->hypothesis inference
5. Data model and join rules
6. Classification and settlement algorithm with pseudo-code, precedence and inclusive boundaries
7. Metric glossary with exact formulas
8. CLI usage, formats, exit codes and a verbatim sample summary
9. HTML visualizer and keyboard map
10. Fixture walkthrough: receipt coverage 80.7% -> 75.3% -> 47.4%; hyp-02 outcome hit while every shipped item bounced
11. Tests: node --test tools/value-demand-ledger/test.mjs
12. Limitations and anti-goals: merge-age is a proxy for constrained-stage time; ARR is context weight not attributable revenue; the settlement window is a policy dial; no individual metrics
13. Customer-value impact summary

### non_goals

1. No per-author, per-reviewer or per-team leaderboards, rankings or velocity scores; author identity dropped at ingest
2. Not a feature adoption/carrying-cost tracker (that is #9 feature-sunset-clock)
3. Not a review-bounce-cause classifier (#8), batch-size study (#11), approval-drift audit (#10), review-cliff gauge (#7), or correction-to-check miner (#12)
4. No monetary attribution claim: ARR is a context weight attached to customer requests, not measured revenue lift
5. No network or LLM calls, no external dependencies, no writes outside tools/value-demand-ledger/

<!-- factory-spec-run: "run_1b8c7014f35242039bdaad5d58a04860" -->
