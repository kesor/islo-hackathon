# Approval Dwell Clock

Approval clears work for merge, but an invisible merge queue can hold that value back. This tool splits classified PR lead time into T1 reviewer queue (U1a), T2 review iteration (U1b), A1 rework, A2 approved idle, and CI wait. The stale board exposes an unowned queue (R2), helping teams address queue policy instead of blaming individuals (U14). It makes the delay between reviewer capacity (E2/E3) and merged value visible (U15). Merge is a proxy for a step toward customer value, not proof of release or customer impact; post-merge delivery is outside this tool's scope.

## Run

Node 20 or newer; no dependencies. For a fixed sample:

```sh
node tools/approval-dwell-clock/cli.mjs --demo
node --test tools/approval-dwell-clock/test.mjs
```

For a JSON export:

```sh
node tools/approval-dwell-clock/cli.mjs --events events.json --as-of 2026-01-10T00:00:00Z --window-days 30 --stale-hours 24 --format json --out report.json
```

`--format` also accepts `md` and `html`; `--json` selects JSON. `--help` lists options. A timestamp with a timezone is required except for `--demo`, which uses a fixed timestamp. Invalid input exits 2. `--git PATH` optionally reads merge timestamps via `git log --merges`; without timelines these merges are counted as unclassified and never assigned approval times. This fallback does not infer PR numbers or lead times.

Open `index.html` directly in a browser, load a JSON file or drop it onto the input, and set the UTC as-of time. Adjust the stale threshold to filter the board and use its column headings to sort. The page contains the same analysis engine and requires no server or external scripts. After changing the engine, rebuild with `node tools/approval-dwell-clock/build-ui.mjs`.

## Input and interpretation

Input is a JSON array, or an object with a `prs` array. Each record has a unique positive integer `iid`, ISO `created_at`, nullable `merged_at` and `closed_at`, optional boolean `draft`, and `events`. Each event has `type`, ISO `timestamp` (or `created_at`), and `actor_role` (`author`, `reviewer`, or `bot`). See the fixtures for examples. Other identity fields are ignored and never copied to a report.

- Time begins in T1, including drafts. A non-bot reviewer submission starts T2; changes requested start A1; a push returns to T2 once review has begun. A reviewer approval starts A2. A push invalidates that approval and reclassifies its elapsed A2/CI time as T2, until another approval. Events after the terminal timestamp are ignored, and late approvals are counted in notes.
- CI wait is observable only when a push has `ci_status: "pending"` or a `ci_completed` event has status `pending`, `failure`, `failed`, or `error`. While approval is current, that evidence assigns time to CI; a subsequent successful `ci_completed` returns it to A2. With no pending CI evidence, approved time is A2 and the blocker is `merge-slot`. This convention does not infer missing CI starts.
- The board contains open PRs whose current approval is at least the threshold old, including time in CI. It identifies only PR number, current approval timestamp, elapsed hours and observed blocker. Closed PRs are excluded.
- Only classified merges in `(as-of − window, as-of]` contribute to shares, percentiles and Little's Law. Percentiles use linear interpolation. Shares weight each hour equally, not each PR equally. Eventless records are unclassified; a record with events but no approval is still classified. A zero-length cohort yields zero shares.
- Arrival rate is classified merges divided by window days; average dwell is the mean complete lifetime in each state for that cohort. Estimated WIP is rate × dwell hours / 24. This cohort-based Little's Law estimate assumes stable flow and is not a direct count of work in progress; long-running open work and incomplete exports can bias it. `unclassified_count` covers eventless records created by as-of, not just the merge cohort.

The input export is analyzed locally. There are no individual metrics, rankings, or extra filing steps. Provide an existing machine-readable timeline export; incomplete event or CI coverage limits what the clock can establish.
