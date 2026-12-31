# Review Coverage Gap

Split first-review wait (T1) into hours with at least one pool shift open (queue) and hours with none (calendar gap). This makes the U1a first-touch delay visible as a coverage or queue problem, helping R2 queue ownership address E2 without attributing U14 delays to individuals. It does not measure U1b review iterations after first action.

Customer-linked gap days sum the elapsed calendar-gap hours on linked PRs divided by 24, by pool. They indicate potential handoff opportunity for customer release, not a forecast of guaranteed release acceleration: PRs can overlap, shifts may not be staffed in practice, and downstream work can still constrain delivery. Censored waits contribute observed hours but not median T1; they are lower bounds.

## Run

Requires Node.js with full IANA time zone data, no dependencies.

```sh
node tools/review-coverage-gap/cli.mjs --demo
node tools/review-coverage-gap/src/cli.mjs --prs prs.json --calendar calendar.json --as-of 2024-03-12T18:00:00Z --format md --out report.md
node --test tools/review-coverage-gap/test.mjs
```

`--help` shows options. JSON is the default; `--json` selects it explicitly. The demo has a fixed observation time. Provide `--as-of` for any censored record; there is no implicit current time. Invalid inputs exit 2; internal errors exit 1. Output is only written after validation. The UI opens directly from `index.html`, with sample data and a JSON paste panel; it makes no network requests. The embedded copy of `src/core.mjs` must be updated when the shared calculation changes; the test verifies it stays identical.

## Input

See the machine-readable fixtures. PRs are an array with a unique string or number `id`, `pool`, `customer_link` (URL/string, boolean, or null), `review_requested_at`, nullable `first_human_action_at`, and nullable `merged_at`. Timestamps must be ISO 8601 with an explicit offset. Person-keyed fields (including author, reviewer and login) anywhere in input are rejected; only aggregate pool information is displayed. Extract these fields from existing PR and review events rather than filing new forms.

The calendar is `{ "pools": [{ "pool": "name", "bands": [{ "timezone": "America/Los_Angeles", "days": ["Mon", "Tue"], "start": "09:00", "end": "17:00" }] }] }`. Times are local, minute-aligned, and end-exclusive; bands cannot cross midnight (split them into two). `24:00` is allowed only as an end. Multiple bands are unioned, including overlapping bands in different IANA zones; daylight saving changes are evaluated against zone rules. This models recurring weekly availability, not holidays, time off, or actual staffing. Waits are limited to five years.

Hours and shares are rounded to two decimals. Queue hours are rounded first and gap is the rounded wall time less queue, so displayed components conserve displayed wall hours. A completed PR is `calendar_bound` when its gap exceeds its queue time, otherwise `queue_bound`; ties are queue-bound. A censored PR is always `censored`. Pool gap share is weighted by observed wall hours, and the pool-size filter uses the unfiltered PR count.
