# Untraced Release Mass

- **Slug:** `untraced-release-mass`
- **CRT:** C19, U15, R13

## TOC mechanism and customer value

Orphan line-weight per release is unlabelled inventory consuming review and CI capacity; headline orphan share makes that capacity visible at the release boundary. Separate work traceable to a customer request, hypothesis, or changelog entry from work with no stated outcome.

## Inputs and CLI

Fixtures: `fixtures/repo-log.txt` (synthetic git log with trailers), `fixtures/CHANGELOG.md` (synthetic release notes citing some SHAs), `fixtures/expected.json`.

`node tools/untraced-release-mass/untraced-release-mass.mjs --log <file> --changelog <file> [--tag-pattern 'v*'] [--json]`. Exit 0 success, 2 bad input. Emit one row per release with traced value, traced failure, orphan line mass, and orphan share.

## HTML

Self-contained single file; stacked bar per release (traced value, traced failure, orphan) with orphan share labelled; keyboard-accessible table fallback; works over file://.

## Acceptance

Request-ID commit is traced; revert is failure demand even when citing request; changelog SHA citation traces that commit; line weights sum to release total; output has no author field; empty release has zero share, not NaN.
