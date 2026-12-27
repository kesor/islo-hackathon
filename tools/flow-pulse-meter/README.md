# Flow Pulse Meter — Queue Wait and Throughput Snapshot

`flow-pulse-meter` is a zero-dependency micro-tool that reads pull request event JSON and
reports the health of the **review queue** as a system: queue wait (`U1`), throughput and
time-weighted WIP by Little's Law (`E2`), bottleneck stage share, and failure demand in
review (`E15 → U13`). It prints a deterministic **before → after** bottleneck view so a team
can see whether an intervention actually moved the constraint or merely moved work around.

It never scores individuals. Author, reviewer, actor, login and email fields are counted and
discarded at parse time; every metric belongs to a pull request, a queue or a stage.

```bash
node tools/flow-pulse-meter/cli.mjs --demo
```

```
Flow Pulse Meter — before/after demo
CRT nodes U1 · E2 · E15 · schema flow-pulse-meter/v1

PULSE
  median queue wait 45.0h (p75 75.0h) · throughput 4.00 merged PRs/week · avg WIP 7.3 (peak 20) · Little's
  Law implies 306.3h lead time vs 72.3h observed → queue building · bottleneck queue_wait (72.0% of lead
  time)

BOTTLENECK SNAPSHOT — merged PRs in window, non-overlapping stage hours
  stage                total h     share      median         p75
  draft                  84.0h      7.3%        6.0h        7.0h
  queue_wait            832.0h     72.0%       45.0h       75.0h   ← constraint
  review_cycle          185.0h     16.0%        9.5h       13.5h
  merge_gate             55.0h      4.8%        3.0h        4.3h
  all stages           1156.0h    100.0%       67.0h      100.0h
... (queue wait, open queue, weekly buckets, Little's Law, failure demand, recommendation)
BEFORE → AFTER BOTTLENECK VIEW (abridged)
  metric                                    before           after         delta  direction
  bottleneck stage                      queue_wait    review_cycle       -26.6pp  shifted
  throughput (merged/week)                    4.00            6.00        +50.0%  better
  median queue wait                          45.0h            4.8h        -89.3%  better
  avg WIP                                      7.3             0.7        -90.4%  better
  first-pass yield                           43.8%           83.3%        +90.2%  better

  Bottleneck: shifted: queue_wait (72.0%) → review_cycle (45.4%)
```

---

## 1. CRT nodes this tool serves

| CRT node | What it means | How `flow-pulse-meter` measures it |
| --- | --- | --- |
| **`U1`** | Review queue wait is unowned (`T1`: review request → first non-author human action) | Median / p75 / p90 queue wait for merged PRs; open-queue age, waiting count and stale count at the snapshot |
| **`E2`** | More starts do not add capacity; they add queue | Time-weighted WIP, peak WIP, Little's Law implied lead time vs observed lead time, WIP trend, WIP cap |
| **`E15` → `U13`** | Changes enter review without what review asks for, so review capacity is spent on rework | First-pass yield, change requests per merged PR, average review rounds |

Supporting nodes: `E3` (utilisation cliff / variability: queue wait is a property of the
queue, not of effort), `R20` (unpaced starts), `R2` (nobody owns end-to-end wait).

## 2. Why this is a Theory-of-Constraints tool

- **Little's Law is an identity, not an opinion:** `WIP = throughput × lead time`. The meter
  computes the time-weighted average WIP in the observation window and the throughput
  (merged PRs per hour), then reports the **implied lead time** `WIP ÷ λ` next to the
  observed lead time. If the implied time exceeds the observed time by more than 15%, the
  queue is **building**: resident WIP is higher than the exit rate can clear. That is
  inventory in Goldratt's sense — work released faster than the constraint can absorb it.
- **An hour lost at the bottleneck is an hour lost for the whole factory.** The tool
  decomposes lead time into four non-overlapping stages (`draft`, `queue_wait`,
  `review_cycle`, `merge_gate`) and names the stage with the largest share of total hours as
  the current constraint. Improving anything else is a mirage.
- **Exploit → Subordinate → Elevate (DBR):**
  - *Exploit* the constraint: expose the queue publicly (`U1`, the Maddila "Nudge"
    mechanism — targeted blocker visibility cut average PR lifetime by 60.62% in the
    Microsoft study cited in `research/`).
  - *Subordinate*: cap WIP at `ceil(throughput per day × target lead days)` — the rope.
    Stop starting, start finishing (`R20`).
  - *Elevate*: only after the queue is exposed and subordinated does the full kit (`E15`,
    intent + blast radius + verification proof) pay off; then re-measure, because the
    constraint moves (in the bundled fixtures it moves from `queue_wait` to `review_cycle`).
- **Local output is not Throughput.** PR count can rise 28× while customer-facing changelog
  entries stay flat (`research/notes-throughput-vs-prs.md`, `U15`). The meter therefore
  reports merged throughput *with* WIP and lead time, so "more PRs" cannot be mistaken for
  more flow.
- **Failure demand, measured:** `GUIDE.html` §7 reports 76 tracker items taking 218 starts
  (4.1 starts per landing) with 52 of 55 multi-start items bouncing on change requests.
  The meter's first-pass yield turns the same signal into a per-window number.

## 3. Quick start

```bash
# Bundled before → after demo (byte-deterministic, no network, no wall clock)
node tools/flow-pulse-meter/cli.mjs --demo

# Machine-readable demo bundle
node tools/flow-pulse-meter/cli.mjs --demo --json

# One snapshot
node tools/flow-pulse-meter/cli.mjs --input tools/flow-pulse-meter/fixtures/before.json
node tools/flow-pulse-meter/cli.mjs tools/flow-pulse-meter/fixtures/after.json      # positional
cat snapshot.json | node tools/flow-pulse-meter/cli.mjs --input -                  # stdin

# Before → after comparison
node tools/flow-pulse-meter/cli.mjs \
  --input tools/flow-pulse-meter/fixtures/after.json \
  --baseline tools/flow-pulse-meter/fixtures/before.json

# Markdown / JSON / CI gate
node tools/flow-pulse-meter/cli.mjs -i snapshot.json --format md
node tools/flow-pulse-meter/cli.mjs -i snapshot.json --json
node tools/flow-pulse-meter/cli.mjs -i snapshot.json --max-median-queue-wait 8 --max-avg-wip 4
```

Open `tools/flow-pulse-meter/index.html` directly in a browser for the interactive version —
it is a single self-contained file with inline CSS/JS and the demo fixtures embedded.

## 4. What is computed

### Observation window

- `as_of` = latest timestamp found in the dataset (or `--now`). Never the wall clock, so two
  runs on the same file are byte-identical. Pull requests created after `as_of` are invisible;
  merges after `as_of` count as still open at the snapshot.
- `window.start` = earliest `created_at` (or `--since`); `window.end` = `as_of`.
- Weekly buckets are 7-day slices anchored at `window.start`; the final bucket may be short.

### Queue wait (`U1`)

- `queue_wait` = `ready_for_review_at` → first human action (`review_submitted` or
  `commented` event). Draft PRs start their flow at the `ready_for_review` event; non-drafts
  default to `created_at`.
- Completed quantiles (median, p75, p90, mean, max) are computed over **merged** PRs in the
  window using linear interpolation between closest ranks.
- Open queue: ready PRs in flight, count waiting for a first human action, idle time since
  the last human action, stale count (`idle ≥ stale threshold`, default 24h), and the three
  oldest PRs (number, queue, title — no people).

### Throughput (`E2`)

- Merged PRs in the window ÷ window weeks, plus weekly buckets (`opened`, `merged`,
  `wip_end`). Buckets reconcile with the headline counts and are covered by tests.

### Little's Law

- WIP interval: `created_at` → `merged_at` / `closed_at` / `as_of`, clipped to the window.
  Drafts count as WIP; closed-unmerged PRs leave the flow at `closed_at`.
- `avg_wip` is the time-weighted average (total in-flow hours ÷ window hours); `peak_wip` is
  a sweep-line maximum; `open_wip_end` counts PRs open at the snapshot.
- `throughput_per_hour = merged / window_hours`;
  `implied_lead_hours = avg_wip ÷ throughput_per_hour`.
- Status: `aligned` when implied lead time is within ±15% of observed mean lead time,
  `queue_building` above, `queue_draining` below, `no_throughput` when nothing merged.
- `wip_trend` compares average WIP in the first and second halves of the window.

### Bottleneck snapshot

Per merged PR, four **non-overlapping** stages that always sum to lead time:

| stage | interval |
| --- | --- |
| `draft` | `created_at` → `ready_for_review_at` |
| `queue_wait` | ready → first human action (or merge if nobody ever looked) |
| `review_cycle` | first human action → approval (or merge when no approval event exists) |
| `merge_gate` | approval → merge |

The constraint is the stage with the largest total hours across merged PRs; ties prefer the
constraint's own queue (`queue_wait` → `review_cycle` → `merge_gate` → `draft`).

### Failure demand in review (`E15 → U13`)

- **First-pass yield**: share of merged PRs with zero `changes_requested` reviews.
- **Change requests** total and **PRs with change requests**.
- **Average review rounds**: `review_submitted` events per merged PR (comments do not count
  as review rounds, but they do end the queue wait).

### Recommendation

- `wip_cap = ceil(throughput per day × target lead days)` (default 3 days, `--target-lead-days`).
- `wip_cap_breach = open WIP at snapshot − wip_cap` → "freeze N starts".
- `queue-cut projection`: halving median queue wait at constant throughput reduces median
  lead time by that half.
- 3–4 deterministic actions selected from the bottleneck stage, WIP cap, first-pass yield
  and Little's Law status.

### Before → after comparison

`compareReports` compares two reports row by row and labels each metric `better`, `worse`,
`same` or `changed` using the direction that metric should move (waits, WIP and change
requests down; throughput and first-pass yield up). The bottleneck row reports
`shifted: <before> (share) → <after> (share)` or `unchanged`, followed by a one-paragraph
verdict.

## 5. Input format

A JSON array of pull requests, or an object with a `pull_requests` array (aliases: `prs`,
`items`). Optional top-level `label` names the dataset.

```json
{
  "label": "after — WIP rope, public queue, full-kit readiness",
  "pull_requests": [
    {
      "number": 4901,
      "title": "Add idempotency key to refund webhook",
      "state": "merged",
      "queue": "payments",
      "draft": false,
      "created_at": "2026-03-09T08:00:00Z",
      "ready_for_review_at": "2026-03-09T09:00:00Z",
      "merged_at": "2026-03-10T04:00:00Z",
      "events": [
        { "type": "review_requested", "at": "2026-03-09T09:00:00Z", "queue": "payments" },
        { "type": "commented",         "at": "2026-03-09T13:00:00Z" },
        { "type": "review_submitted",  "at": "2026-03-09T20:00:00Z", "state": "approved" },
        { "type": "merged",            "at": "2026-03-10T04:00:00Z" }
      ]
    }
  ]
}
```

Accepted fields and aliases:

- Timestamps: `created_at` (`createdAt`, `opened_at`, `created`), `ready_for_review_at`
  (`ready_at`, `readyForReviewAt`), `merged_at`, `closed_at`. ISO 8601 (with offset or
  `Z`; naive values are treated as UTC), date-only strings, or epoch seconds/milliseconds.
- State: `merged` (requires `merged_at` or a `merged` event; otherwise it is treated as
  closed-unmerged with a warning), `closed`, or open. `draft` / `is_draft` / `state: "draft"`
  marks a draft PR.
- Events (`events` / `timeline`): `review_requested`, `review_submitted` (`state`:
  `approved`, `changes_requested`, `commented`, `dismissed`), `commented`,
  `ready_for_review`, `merged`, `closed`. Unknown event types are ignored. An event with
  `"by_author": true` is skipped. Events are sorted by timestamp before analysis; events
  after `merged_at`/`closed_at` are ignored for the completed flow.
- Queue (`queue` / `team`): explicit value, else the queue on the first `review_requested`
  event, else a label matching `queue:…`, `team:…`, `squad:…`, `stream:…`, else
  `unassigned`. Queue names are sanitised (email-like text is removed, length capped).
- Optional size metadata (`additions`, `deletions`, `changed_files`, `labels`) is accepted
  and ignored by the metrics.

Anything else — author, reviewer, actor, user, login, email, avatar, assignee, committer,
merged-by, owner, requested reviewers — is only counted (`inputs.dropped_person_fields`) and
never copied into the normalised dataset, report, JSON, Markdown or rendered HTML.

## 6. CLI reference

```
node tools/flow-pulse-meter/cli.mjs --input <pr-events.json> [options]
node tools/flow-pulse-meter/cli.mjs <pr-events.json> [options]
node tools/flow-pulse-meter/cli.mjs --demo [--json | --format md]
node tools/flow-pulse-meter/cli.mjs --input after.json --baseline before.json
```

| Option | Behaviour |
| --- | --- |
| `-i, --input <path>` | Snapshot file; `-` reads stdin. A bare positional path is also accepted |
| `-b, --baseline <path>` | Earlier snapshot; prints the before → after comparison after the report |
| `--demo` | Bundled `fixtures/before.json` → `fixtures/after.json` with comparison |
| `--json` | Full machine-readable JSON (`--format json` is equivalent) |
| `--format <fmt>` | `human` (default), `json`, or `md` |
| `--now <iso>` | Observation instant instead of the latest timestamp in the data |
| `--since <iso>` | Window start instead of the earliest `created_at` |
| `--label <text>` | Override the dataset label in headings and verdicts |
| `--target-lead-days <n>` | Target lead time for the WIP cap (default 3) |
| `--stale-hours <n>` | Idle threshold for stale open PRs (default 24) |
| `--max-median-queue-wait <h>` | Gate: fail (exit 3) when median queue wait exceeds `h` |
| `--max-avg-wip <n>` | Gate: fail (exit 3) when average WIP exceeds `n` |
| `--gate` | Enable gating with defaults (queue wait 8h, average WIP 4) |
| `-h, --help` | Usage text |

Exit codes: `0` ok · `2` usage error, unreadable file or malformed input · `3` gate breach
(the report is still printed; the breach is written to stderr).

Output is deterministic: no wall clock, no network, no locale-dependent sorting.

## 7. Interactive UI (`index.html`)

One self-contained HTML file — inline CSS, inline JS, no external requests, no build step at
runtime. Open it directly; the bundled demo (before + after) loads immediately.

- **Views:** `Before`, `After`, `Compare` (the default). `Compare` shows the bottleneck shift
  hero, a metric delta table, side-by-side snapshot summaries, charts and recommendations.
- **Charts (inline SVG, generated by the page):** queue wait histogram with median and p75
  markers; weekly opened/merged bars with a WIP line; bottleneck stage share bars.
- **Data:** file pickers for snapshot and baseline, drag and drop onto the data panel, a
  JSON paste box with explicit "as snapshot" / "as baseline" buttons, and "Reset demo".
  Invalid input shows an inline error and leaves the last good snapshot intact.
- **Controls:** target lead time (drives the WIP cap) and stale threshold recompute the
  report live; the PR table has a text filter; each PR row is a pull request (no people).
- **Theme:** follows `prefers-color-scheme`, with a toggle for `auto → light → dark`.
- **Keyboard:** `1` / `2` / `3` switch views, `T` cycles theme, `D` resets the demo fixtures,
  `/` opens and focuses the paste box, `?` toggles the shortcut list. Shortcuts are ignored
  while typing in a field.
- **Accessibility:** labelled inputs, `aria-pressed` view buttons, `role="status"` live
  region for messages, `role="img"` charts with descriptive labels, skip link, reduced
  motion support.

`build.mjs` embeds `core.mjs` (minus `export` keywords) and the two fixtures into
`index.html` so the browser and CLI share one engine. After editing `core.mjs` or the
fixtures run:

```bash
node tools/flow-pulse-meter/build.mjs          # rewrite index.html
node tools/flow-pulse-meter/build.mjs --check  # verify it is in sync (exit 1 if not)
```

The tests assert that the embedded core produces byte-identical reports to the Node engine.

## 8. Bundled fixtures

Both fixtures are synthetic GitHub-style pull request timelines with no people fields at all.
They demonstrate a Theory-of-Constraints transformation rather than a tooling change:

| | `fixtures/before.json` | `fixtures/after.json` |
| --- | --- | --- |
| Window | 2026-02-02 → 2026-03-02 (4 weeks) | 2026-03-09 → 2026-04-06 (4 weeks) |
| Scenario | one shared review gate, unpaced starts, hidden review routing | WIP rope, public queue board, full-kit readiness, stratified merge gate |
| PRs | 38 (16 merged, 20 open, 2 closed) | 28 (24 merged, 3 open, 1 closed) |
| Throughput | 4.00 merged PRs/week | 6.00 merged PRs/week (+50%) |
| Median queue wait | 45.0h (p75 75.0h, p90 102.0h) | 4.8h (p75 7.3h, p90 11.4h) |
| Open queue | 18 ready, 18 stale ≥24h, 12 never looked at | 2 ready, 0 stale |
| Avg WIP / peak | 7.3 / 20 | 0.7 / 3 |
| Little's Law | implied 306.3h vs observed 72.3h → **queue building** | implied 20.9h vs 18.7h → **aligned** |
| Bottleneck | `queue_wait` 72.0% of lead time | `review_cycle` 45.4% of lead time |
| First-pass yield | 43.8% (11 change requests) | 83.3% (4 change requests) |

The `after` snapshot shows the point of the exercise: throughput rose 50% while WIP fell
90% and median queue wait fell 89%. The constraint then **moved** to `review_cycle`, which is
the next thing to exploit (full-kit readiness) — not a reason to add parallel starts.

## 9. Privacy and measurement discipline

**No individual people are parsed, stored or printed.** Everything below follows from that
one rule.

- **No per-person metrics.** No per-developer rankings, personal velocity scores, per-person
  leaderboards, reviewer speed tables or author scoreboards exist in the schema, the CLI,
  the UI or the fixtures. The test suite scans every emitted key and text for them.
- **No logins or emails in outputs.** Person fields are counted and dropped during
  normalisation, before any analysis; uploaded fixtures containing sentinel names and email
  addresses are tested end-to-end through the CLI, JSON, Markdown and the browser UI.
- **No manual filing tax.** The input is the pull request timeline data teams already
  produce (GitHub/GitLab exports, webhook archives, `pr-timeline` JSON). Nothing is typed in
  by engineers.
- **Deterministic by construction.** No wall clock, no randomness, no network calls, no
  locale-sensitive sorting.
- **Metrics belong to queues and stages.** Overdue-queue visibility replaces direct-message
  routing (`C26`): the unit of accountability is the queue, not a person.

## 10. Files

| File | Purpose |
| --- | --- |
| `cli.mjs` | Node ≥ 18 ESM CLI: argument parsing, file/stdin loading, rendering, exit codes |
| `core.mjs` | Pure engine shared by CLI, tests and the browser UI (normalisation, metrics, compare, renderers) |
| `fixtures/before.json` | Pre-intervention snapshot: review queue starved, WIP unbounded |
| `fixtures/after.json` | Post-intervention snapshot: rope + public queue + full kit; constraint moved |
| `index.html` | Self-contained interactive UI (inline CSS/JS, embedded demo, SVG charts, keyboard shortcuts) |
| `build.mjs` | Dev sync script: embeds `core.mjs` and fixtures into `index.html` (`--check` verifies) |
| `test.mjs` | `node --test` suite: math, invariants, edge cases, CLI, privacy, HTML parity and UI boot |
| `PLAN.md` | Implementation claim and plan for issue #30 |
| `README.md` | This document |

## 11. Tests

```bash
node --test tools/flow-pulse-meter/test.mjs
node tools/flow-pulse-meter/cli.mjs --demo
node tools/flow-pulse-meter/build.mjs --check
```

The suite covers:

- percentile / rounding / timestamp math and Little's Law (`WIP = throughput × lead time`)
  identities, including a steady-state synthetic flow (deviation 0), a building queue and a
  draining queue;
- stage decomposition invariants (stages are non-negative and sum exactly to lead time for
  every merged PR), bottleneck classification and tie-break priority;
- failure demand counts, throughput bucket reconciliation, `--now` / `--since` windows;
- input edge cases: empty datasets, missing timestamps, impossible timelines, drafts,
  comments vs reviews, `by_author` events, unknown events, duplicates, all-open data;
- CLI contract: `--help`, `--demo` determinism, `--json`, `--format md`, positional and stdin
  input, `--baseline`, label/window/target/stale options, gate exit code 3, exit code 2 cases;
- privacy: sentinel person fields and emails never reach stdout, JSON, Markdown or rendered
  HTML; no per-person metric identifiers exist in the code or fixtures;
- HTML self-containment (no external URLs/scripts/links), embedded core and fixtures in sync
  with source, byte-identical reports between the embedded and Node engine, and the real UI
  script booted against a minimal DOM stub to exercise views, theme, shortcuts, filters,
  paste, upload, validation and reset.

## 12. How this increases customer value and company throughput

Constraint capacity is the company's throughput ceiling. When review attention is spent on
rework (`E15`) and lost to invisible queues (`U1`), approved changes sit as inventory: work
in progress that has cost money and delivered no customer outcome. By making queue wait,
time-weighted WIP, throughput and failure demand visible in one snapshot — and by comparing
before and after so a team can tell whether the constraint actually moved — the meter helps
a team:

1. **Stop starting, start finishing:** hold WIP at `throughput × target lead time` so work
   already funded reaches customers instead of waiting behind unpaced starts.
2. **Spend the constraint's hours where they convert:** expose queue wait and route review
   publicly so nobody waits for a hidden direct message; require a full kit so review turns
   converge in one round rather than two or three.
3. **Prove the improvement is real:** throughput up *with* lead time and WIP down, and a
   named next constraint. If only PR count rises, the meter says so — that is overproduction,
   not throughput.

`flow-pulse-meter` is deliberately scoped to flow physics. Pair it with the value-side tools
(`value-demand-ledger`, `value-vs-failure-ledger`) to confirm that released flow is linked to
customer value rather than internal inventory.
