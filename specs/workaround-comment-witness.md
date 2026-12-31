# Workaround Comment Witness

How many workaround-justifying comments agent changes add, and how many have a witnessing check?

**CRT nodes:** C20, E10, E11, U13.

Measure the share of justification comments (`workaround`, `hack`, `temporary`, `for now`, `TODO-debt`) in agent-authored hunks without a witnessing test, lint rule, or ADR in the same change. Report unwitnessed share by blast-radius tier and trend after a codifying check merges. Copied workarounds are failure demand consuming review capacity; removing them frees capacity for value demand.

**Inputs:** unified git diff text file/stdin, or JSON array of `{pr,merged_at,author_kind:'agent'|'human',tier,files:[{path,hunks:[{added:[lines]}]}]}`. `author_kind` is a machine label, not a person. Fixtures cover witnessed/unwitnessed, human comment, and lint rule addition.

**CLI:** `node tools/workaround-comment-witness/src/cli.mjs --diff <file|-> [--json] [--codify-date YYYY-MM-DD] [--patterns <file>]`. Exit 0 success, 2 bad input. Per-PR/tier justification, witnessed, unwitnessed counts and before/after shares; no per-author output.

**HTML:** self-contained `index.html`, file://, table of PR/tier and witness status, before/after bar, default pattern legend.

**Acceptance:** Unwitnessed workaround without test/lint change counts unwitnessed; same comment with test change in PR is witnessed. Human hunks separate from agent share. Output only PR IDs, paths, tiers, no author IDs. Before/after uses either side of codify date; zero denominator is null, never NaN. `node --test tools/workaround-comment-witness/test` with no external dependencies.
