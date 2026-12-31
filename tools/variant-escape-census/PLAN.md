# Implementation Claim & Plan: `variant-escape-census`

- **Issue:** #246 (https://github.com/kesor/islo-hackathon/issues/246)
- **Title:** [micro-tool] variant-escape-census: Variant Escape Census: after a correction is codified, how often does the same mistake return in a shape the check does not match?
- **Branch Mutex:** `tool/variant-escape-census`
- **Claimed At:** 2026-12-31T22:37:30Z
- **Claimed By Run:** `01a2ce3f-b588-77c5-8a03-31060b1374c0`

## Specification

# Variant Escape Census: after a correction is codified, how often does the same mistake return in a shape the check does not match?

- **Slug:** `variant-escape-census`
- **CRT nodes:** C20, C21, E10, E11, E8, E7, U15

## TOC mechanism and customer value

The human review gate is constraint. A codified check helps only when it removes corrected mistakes from the queue. For each landed check compute escape ratio: post-codification added lines whose canonical token shape contains the corrected shape but the check matcher does not flag. Expose variants to widen matchers. Track escaped-rework share of merged lines and gate hours per release beside customer-linked shipped value.

## Inputs and fixtures

corrections.json review corrections with removed hunk lines and codified_at; checks.json matcher kind/pattern and scope_glob from lint/test/type-config changes; git-history.json merged commits added/removed lines, release tag, customer_linked. No author field. Fixtures exact recurrence caught, renamed identifier escapes, recurrence out of scope.

## CLI contract

node tools/variant-escape-census/bin/census.mjs --corrections <file> --checks <file> --history <file> [--window-days 90] [--format json|md] [--out <path>]. Normalize identifiers to $ID, literals to $LIT; drop whitespace/comments. Exit 0 success, 2 invalid/author-bearing record, 3 insufficient post-codification sample (no ratio). Standard library only.

## HTML UI

tools/variant-escape-census/index.html self-contained/no network/no people fields or rankings; display sample size beside every ratio.

## Acceptance tests

Exact recurrence escape ratio 0; renamed identifier listed; out-of-scope separate; precodification excluded; author-bearing record exits 2 identifying record id; low sample exits 3 with no ratio; deterministic bytes; fixture loads without network.

