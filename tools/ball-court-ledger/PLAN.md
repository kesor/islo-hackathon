# Implementation Claim & Plan: `ball-court-ledger`

- **Issue:** #302 (https://github.com/kesor/islo-hackathon/issues/302)
- **Title:** [micro-tool] ball-court-ledger: Ball-Court Ledger: which court holds open review time, reviewer queue or author rework wait
- **Branch Mutex:** `tool/ball-court-ledger`
- **Claimed At:** 2026-12-31T23:36:06Z
- **Claimed By Run:** `01a2ce75-cc85-7244-9d9d-ad92a39540a9`

## Specification

# Ball-Court Ledger: which court holds open review time, reviewer queue or author rework wait

```json
{
  "slug": "ball-court-ledger",
  "title": "Ball-Court Ledger: which court holds open review time, reviewer queue or author rework wait",
  "crt_nodes": [
    "U1a",
    "U1b",
    "R2",
    "U14",
    "E2",
    "E3",
    "U2",
    "U5"
  ],
  "toc_mechanism": "Partition each PR's open interval into alternating courts from its review event timeline: reviewer court (opened or re-requested, waiting for first touch or re-review; the constraint queue) and author court (changes requested, waiting for the author to push or reply). Reviewer-court time is queue wait the drum must protect. Author-court time is buffer loss no review board counts and that authors fill by batching (U2). Shares are reported per reviewer pool and per repo, the court with the largest open-PR hours is named, and stale reviewer-court blockers are listed as a public board. Actor logins are dropped at ingest, so no individual is scored.",
  "customer_value_link": "Open-PR hours are delay between finished code and released customer value. The ledger converts non-value share (author-court hours plus reviewer-court hours beyond a threshold) into released-value days delayed per repo, using only merge and release timestamps already in the event log.",
  "inputs_and_fixtures": {
    "event_log": "JSON Lines: {pr, repo, pool, event: opened|review_requested|changes_requested|commit_pushed|approved|merged|closed, at (ISO-8601 UTC), actor_role: author|reviewer|bot}. Logins are not in the schema; the parser rejects keys named actor or login.",
    "court_rules": "opened and review_requested start reviewer court. changes_requested starts author court. commit_pushed during author court starts reviewer court. approved, merged, closed end the interval. Open intervals at --now are reported as open.",
    "fixtures": [
      "tools/ball-court-ledger/fixtures/events-basic.jsonl (3 repos, 2 pools, 12 PRs)",
      "tools/ball-court-ledger/fixtures/events-bounce-heavy.jsonl",
      "tools/ball-court-ledger/fixtures/events-empty.jsonl",
      "tools/ball-court-ledger/fixtures/events-malformed.jsonl (bad timestamp on line 4)",
      "tools/ball-court-ledger/fixtures/expected-basic.json (golden)"
    ]
  },
  "cli_contract": {
    "command": "node tools/ball-court-ledger/bin/ball-court.mjs --events <file.jsonl> [--now <ISO>] [--stale-hours 48] [--window-start <ISO>] [--window-end <ISO>] [--format json|text|html] [--out <path>]",
    "exit_codes": {
      "0": "success",
      "1": "unexpected failure",
      "2": "invalid input, message names line and field"
    },
    "json_output": {
      "window": "{start,end}",
      "totals": "{pr_hours,reviewer_court_hours,author_court_hours,open_hours}",
      "by_pool": "[{pool,prs,reviewer_court_share,author_court_share,median_court_hours}]",
      "by_repo": "same shape keyed by repo",
      "top_court": "{court,pool_or_repo,share}",
      "rounds_distribution": "{\"0\":n,\"1\":n}",
      "stale_blockers": "[{pr,pool,court:\"reviewer\",hours_waiting}] with no actor fields"
    },
    "text_output": "Plain-text board per pool of stale reviewer-court PRs with hours; no logins or names.",
    "deps": "Node.js >= 18 standard library only; no network; read-only input."
  },
  "html_ui_spec": {
    "file": "tools/ball-court-ledger/ui/index.html",
    "constraints": "single self-contained file; no external scripts, fonts, or CDNs; works from file://; loads JSON output via file picker or drag-and-drop; no localStorage, no network calls",
    "views": [
      "stacked bars per pool and repo: reviewer vs author court share, sorted by open hours",
      "headline tiles: open hours, reviewer share, author share, top_court",
      "stale blocker table with copy-as-text board",
      "rounds histogram"
    ],
    "accessibility": "keyboard-navigable; color paired with labels; light and dark schemes; no individual names rendered",
    "palette": "neutral two-color pair with labeled legend; validate via dataviz skill if changed"
  },
  "acceptance_tests": [
    "node --test tools/ball-court-ledger/test/*.test.mjs passes with zero dependencies",
    "Golden: events-basic.jsonl yields expected-basic.json with fixed --now",
    "changes_requested then commit_pushed returns interval to reviewer court; totals sum to pr_hours within 1e-6",
    "events-malformed.jsonl exits 2 naming line 4 and the bad field",
    "events-empty.jsonl exits 0 with zero totals",
    "Privacy: lines with actor or login keys are rejected; no output contains fixture login strings",
    "Stale threshold: 47h reviewer-court PR absent at --stale-hours 48, present at 24",
    "HTML UI makes no network requests (test scans index.html for http(s) URLs)"
  ]
}
```

