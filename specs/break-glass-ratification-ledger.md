# Break-Glass Ratification Ledger

Do zero-approval merges receive non-author review after the fact, and how long does unratified change stay live?

**CRT nodes:** R1, R3, R7, U6, E14, E11.

Zero-approval merges are an exemption lane that leaves unreviewed inventory live and defers a ratification draw onto review capacity. Treat ratification backlog as a queue; measure age/exposure by repo, tier, lane, and week, never person. Customer link: exposure-days of customer-exposed unreviewed changes and share of break-glass merges becoming value versus failure demand (fix/revert within 14 days).

**Inputs:** `merges.json` events (sha, merged_at, first_parent, paths, labels, approvals with submitted_at/state/reviewed_sha/reviewer_pool ID; no login/email); `releases.json` tags and exposure flag; `tier-rules.json` ordered path globs to tiers 0–3/default. Drop author/email/login/name keys and reject files containing them. Fixtures include no break-glass and a changes-requested ratification.

**CLI:** `node tools/break-glass-ratification-ledger/bin/ratify.mjs --merges <merges.json> --releases <releases.json> --tiers <tier-rules.json> --as-of <ISO-8601> [--window-days 5] [--failure-days 14] [--format json|md]`. Exit 0 ok, 2 missing/invalid args, 3 schema/identity-field error. Deterministic; ignore events after as-of. Report zero-approved merge count/share, ratified-within-window count/share, median/p90 lag (null if n=0), unratified customer-exposure days, changes-requested ratifications and failure followups, strata by tier/lane/ISO week.

**HTML:** self-contained, file://, keyboard navigable, light/dark. Three JSON pickers plus as-of; CLI-equivalent stratified table, inline SVG lag histogram, unratified exposed merges by SHA/tier only. No identity columns or person grouping.

**Acceptance:** Hotfix with zero non-author approvals is break-glass. Post-merge approval within window ratifies with correct lag. Exposure-days equal as-of minus merge date. Changes-requested then same-path fix within 14 days counts followup. Post-as-of events ignored. Empty cohort gives share 0/null lag. Output and HTML omit identity keys. Deterministic. Missing as-of exits 2; author key exits 3. No HTTP references/script src; `node --test` with no npm deps. Distinct from fast-lane volume, approval dwell, drift, conflict edits, and rubber-stamp sampling tools: this measures only retrospective ratification and unratified duration.
