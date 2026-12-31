# Implementation Claim & Plan: `verdict-closure-ledger`

- **Issue:** #199 (https://github.com/kesor/islo-hackathon/issues/199)
- **Title:** [micro-tool] verdict-closure-ledger: Verdict Closure Ledger
- **Branch Mutex:** `tool/verdict-closure-ledger`
- **Claimed At:** 2026-12-31T22:03:10Z
- **Claimed By Run:** `01a2ce20-7868-75d0-a6bd-ded9f12423ef`

## Specification

# Verdict Closure Ledger

**Slug:** `verdict-closure-ledger`  
**Title:** Verdict Closure Ledger: how much shipped customer value closes its hypothesis loop with a measured outcome, per release, with repair runs split out as failure demand  
**CRT:** C19 Untraced Customer Outcome, U15 Output without revenue growth, R13 Local output incentives, E50, E51 PR volume without changelog/revenue growth.

## Mechanism and customer value

Throughput is money only when customers receive value and the outcome is read. Treat hypothesis → shipped release → outcome reading as the drum-side measure; show released value with a closed verdict. Repairs are failure demand. Expose unconfirmed released value so starts can be subordinated to closing open verdicts. Judge each release by value shipped with an outcome verdict, not merged PR count; open verdicts are unrealised throughput.

## Inputs and CLI

Git log with commit SHA/date/subject and `Refs: #<issue>`, `Release: <tag>` trailers (`fixtures/git-log.txt`); tracker JSON issues `{id,labels:[hypothesis,value,repair],milestone,created,closed,hypothesis_id,verdict_due}` (`fixtures/tracker.json`); release tag/date JSON (`fixtures/releases.json`); outcomes CSV `{hypothesis_id,read_date,metric,observed,threshold,direction}` (`fixtures/outcomes.csv`, shape to confirm with real analytics export). Edge fixtures: released value without reading; reading pre-release; repair referencing hypothesis; overdue verdict.

Node.js 20+, zero-dependency ESM: `node tools/verdict-closure-ledger/bin/vcl.mjs --git <logfile> --tracker <json> --releases <json> --outcomes <csv> [--window-days 30] [--format json|md|html] [--out <path>]`. Exit 0 report; 2 usage/input error; 3 malformed input. JSON: `releases[{tag,date,value_items_shipped,value_with_verdict,value_open,repair_commits,failure_demand_share,open_verdict_ids}]`, `hypotheses[{hypothesis_id,shipped_in,read_within_window,verdict:confirmed|refuted|no_reading|pending,days_to_verdict}]`, `totals{verdict_closure_rate,unrealised_value_items}`. No person fields.

## HTML and acceptance

Single-file UI row per release with stacked value-with-verdict/value-open/repair bar and closure-rate sparkline. Arrow keys move releases; Enter lists open verdict ids; toggle hypothesis view. Load output JSON by file/drop, no network; text values alongside bars and no colour-only signal.

Readings inside window after release confirm/refute; pre-release reading never closes; repair issue refs count as repair commits, not value; value_with_verdict + value_open = shipped value; output lacks author/email/login; deterministic; malformed tracker JSON exits 3 naming file; HTML loads sample without network.

