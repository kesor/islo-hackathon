# Implementation Claim & Plan: `gate-lane-leakage`

- **Issue:** #245 (https://github.com/kesor/islo-hackathon/issues/245)
- **Title:** [micro-tool] gate-lane-leakage: Gate Lane Leakage: how much change takes the fast lane when its blast radius needed the full gate, and how much failure demand that leak returns
- **Branch Mutex:** `tool/gate-lane-leakage`
- **Claimed At:** 2026-12-31T22:37:25Z
- **Claimed By Run:** `01a2ce3f-b588-77c5-8a03-31060b1374c0`

## Specification

# Gate Lane Leakage: how much change takes the fast lane when its blast radius needed the full gate, and how much failure demand that leak returns

- **Slug:** `gate-lane-leakage`
- **CRT nodes:** R1, R3, R7, U6, E14, E11

## TOC mechanism and customer value

The uniform approval gate is constraint. Derive lane from expedite/hotfix labels or zero non-author approvals; tier from deterministic path/diff policy. A fast-lane standard/high-tier merge is a leak. Match fixes/reverts touching its files within 14 days as returning failure demand. Per window report leaked-high-tier failure demand per customer-linked merge and fast-lane share of customer-linked value. Value-linked MR title/body request pattern.

## Inputs and fixtures

GitLab-shaped reduced merged MR records: iid,title,description,merged_at,labels,files(path/additions/deletions),events(type/at/actor_role),reverts_iid; actor identities hashed/omitted. Policy JSON ordered path globs, diff ceilings, fast labels, REQ-[0-9]+, follow-up window. 12-20 fixtures covering controls, leaks, bypasses, post-approval push, revert dedupe, policy shift.

## CLI contract

node tools/gate-lane-leakage/src/cli.mjs --mrs <file> --policy <file> [--window-days 30] [--format json|text] [--out <file>]. Exit 0 report; 1 invalid input/policy, no partial; 2 usage. JSON includes source SHA256, windows with totals/lanes/leaks/follow-ups/customer-value rates, leak rows iid/tier/reason/followed_by/days, ignored notes. Sorted deterministic UTC; no actor/author/login/reviewer.

## HTML UI

tools/gate-lane-leakage/index.html standalone zero-build; picker/drop MR and policy JSON, shared pure module; 30/60/90 day lane bars, leak table, failure-demand sparkline, policy-diff panel. Keyboard, labels, text paired with color, no hover-only information.

## Acceptance tests

Fixtures for tiers/lanes/follow-ups/revert dedupe/boundaries; deterministic; low tier zero leak, high tier follow-up leak; standard post-approval push not leak; scan identities; invalid glob exit 1/no report. README states definitions, 14-day assumption and label dependence. Protected editor files unchanged.

