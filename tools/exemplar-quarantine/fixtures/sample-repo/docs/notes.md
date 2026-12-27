# Notes on the legacy corpus

The dashboard still ships with `eslint-disable-next-line no-console` sprinkled through
`src/legacy/`. There is a `TODO` in the merge helper about removing it after the
migration lands, and a few `@ts-ignore` comments around the API client.

Markdown is prose, not code: the census include globs skip `*.md`, so nothing in this
file is counted as an exemplar instance.
