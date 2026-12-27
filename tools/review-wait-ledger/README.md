# Review Wait Ledger — T1/T2 Turn Clock and Public Stale-Queue Broadcast

`review-wait-ledger` splits every pull request's open lifetime into exactly one of four
non-overlapping **turns** — queue wait (`T1`), review turn, author turn, merge gate — measures
how the hours are actually spent per **team queue**, and publishes one aggregated stale-queue
digest to a public team channel. It never measures a person: author and reviewer logins are
dropped at parse time and every grouping key is a queue id, a PR number, a repo name or a
turn name.

The constraint this tool serves is the **human review attention pool**. An hour lost at the
bottleneck is an hour lost for the whole factory; an hour saved anywhere else is a mirage.
So the tool measures the constraint's own queue — not author output.

```bash
node tools/review-wait-ledger/cli.mjs --demo
```

```
Review Wait Ledger — T1/T2 Turn Clock & Public Stale-Queue Broadcast
as of 2026-03-13T17:00:00Z · schema review-wait-ledger/v1
38 PRs · 27 merged · 9 open · 1 draft · 1 closed-unmerged

READ THIS FIRST: 56.6% of a merged PR's open life is spent waiting for someone to look at it
for the first time (median T1 20h of 40h total); 6 open PRs sit past their turn threshold now.

WAIT LEDGER (merged PRs, hours)
  bucket               n    total   median      p75      p90   share of open life
  draft               27      168        0        0       24
  t1_queue_wait       27    682.5       20       40       54   56.6%
  t2_review_turn      27    205.5        6       10       16   17.0%
  t2_author_turn      27      261        6       12       24   21.7%
  merge_gate          27     56.5        2        3        4   4.7%
  open_to_close       27   1373.5       40     90.5      110
...
PUBLIC DIGEST (paste into the team channel)
  [T1 queue wait >8h] #4821 payments-team — 31.5h in queue ("Add idempotency key to refund webhook")
  [T2 review turn >12h] #4824 platform-team — 16h in review turn ("platform: rotate gateway signing keys on schedule")
  ...
  No individual reviewers are named. Queues only.
```

---

## 1. What it does

1. **Identify** — decompose every PR's lifetime into `draft → T1 queue wait → T2 review turn →
   T2 author turn → merge gate`. Nothing is left unattributed, and no two buckets overlap: the
   five bucket hours always sum to the PR's open lifetime.
2. **Exploit** — rank open PRs by **phase age inside their current turn** (not by raw age, not
   by person) and emit one paste-ready digest for the public channel. This is the Maddila
   "Nudge" mechanism without direct messages.
3. **Subordinate** — the output schema has no individual dimension: no reviewer speed, no
   author velocity, no per-person ranking, no leaderboard. The queue (R2) is the unit of
   accountability.
4. **Elevate** — the T1-vs-T2 split tells the team whether to fix routing/staleness (T1) or
   pre-review readiness (T2 / `E15 → U13`), instead of blindly adding review capacity.
5. **Drum–Buffer–Rope** — the review pool is the drum, the public stale board is the buffer
   signal, and `wip_cap` + `--gate` are the rope: *stop starting, start finishing* (`R20`/`R21`).

## 2. CRT causal chain

```
R2  unowned queue            C11 local station view            C26/C15 hidden DM review routing
  nobody owns end-to-end        each station sees only its         requests reach one busy person,
  wait                          own local task                     so queue state is invisible
        \                              |                                  /
         \                             |                                 /
          ▼                            ▼                                ▼
                 U1a  T1 queue starvation & routing          U1b  T2 iteration rounds
                 (review request → first non-author          (first human action → approval;
                  human action)                               rework + rebuild cost)
                          \                                        /
                           \                                      /
                            ▼                                    ▼
                    U1   nobody owns end-to-end queue wait  →  U14 delay misattributed to people
                                          |
                     ┌────────────────────┴────────────────────┐
                     ▼                                         ▼
     U13  failure demand in review              U2 / U5  batch-size spiral
     (PRs enter without the full kit            (authors batch more changes while
      and bounce for rework rounds)              waiting for a first look)
                     └────────────────────┬────────────────────┘
                                          ▼
        U15 / E40 / E51  PR volume without customer-value throughput
        (28× engineering output, flat changelog entries, flat revenue growth)

MEASUREMENT POINTS THIS TOOL INSERTS
  T1/T2 split   → at U1a / U1b      (identify + exploit)
  public board  → at R2 / C11 / C26 (makes the queue visible, kills the hidden DM route)
  wip_cap, --gate → at R20 / R21    (the rope that stops unpaced starts)
```

## 3. Goldratt and Little's Law, concretely

| Principle | How it shows up in the code |
| --- | --- |
| The constraint is the review attention pool (`U1a`/`U1b`, `E2`/`E3`) | Only the constraint's own queue is measured and published; author output is never scored. |
| An hour saved at a non-constraint is a mirage | The ledger separates T1 (waiting the constraint never asked for) from T2 (service the constraint actually performed). |
| Measure queues, never people | `normalizeSnapshot()` drops logins before any metric is computed; no function signature, sort key or grouping key takes a person. |
| Drum–Buffer–Rope | `config.wip_cap` and `--gate` (`gate.max_stale`, `gate.max_open_wip`) block new work release when the buffer signal is breached. Exit code `3`. |
| Little's Law `WIP = λ × sojourn` | `computeLittleLaw()` reports `arrival_rate_per_day`, `mean_sojourn_h`, `predicted_wip`, `observed_wip`, `drift` and a `consistent / wip_drift_high / wip_drift_low` verdict. |
| `ΔWIP = λ · ΔT1` | `simulateT1Cut()` returns `predictedWip`, `wipAvoided`, `staleCount` and `pctUnderThreshold` for any T1 cut; the HTML lever animates it. |
| Value demand vs failure demand | `rework_rounds` counts `changes_requested` events **inside T2**, so avoidable iteration is separated from queue starvation (`U13`). |

## 4. The turn clock

### Buckets

| bucket | meaning |
| --- | --- |
| `draft` | author, pre-queue. Never stale, never queue demand, excluded from board lanes and T1/T2. |
| `t1_queue_wait` | ready → first non-author human action. Queue starvation & routing. |
| `t2_review_turn` | the review pool holds the PR (including re-queue after a re-request). |
| `t2_author_turn` | `changes_requested` → author push or author re-request. |
| `merge_gate` | approved → merged. |

**Invariant:** `draft + t1 + t2_review + t2_author + merge_gate == open_to_close` for every PR
(asserted for all 38 fixture PRs by `T12`).

### State machine

| canonical event | effect |
| --- | --- |
| `ready_for_review` | `draft → t1_queue_wait` |
| `convert_to_draft` | any → `draft` |
| `review_requested` | routing metadata only — **never** ends T1. A re-request during the author turn returns the turn to the review pool. |
| `check_run` | updates the CI badge only; never moves the turn clock |
| bot actors (login ending `[bot]`, `ci-bot`, …) | ignored for first-human-touch and for every turn flip |
| `review` + `changes_requested` | → `t2_author_turn`, `rework_rounds += 1` |
| `review` + `approved` | → `merge_gate` |
| `review` + `commented`/`dismissed` | ends T1 if it is the first human touch; otherwise keeps the current turn |
| non-author human `comment` | ends T1 → `t2_review_turn`; during the author turn it does **not** flip the turn |
| author `commit` | inside T1: no change (an author push never shortens the queue); inside the author turn: → `t2_review_turn` |
| merged / closed / as-of | closes the active segment and freezes the buckets |

### Age vs phase age

`phase_age_h = evaluation instant − timestamp of the last turn transition`.
`ready_age_h = evaluation instant − ready_at` (raw age).

Staleness **always** uses phase age. A ten-day-old PR that is two hours into its current turn
is not stale (`T05`, fixture PR `#4740`).

### GitHub timeline → canonical event map

| GitHub artifact | canonical event |
| --- | --- |
| `pull_request_review` (submitted) | `review` + `review_state` (`approved` / `changes_requested` / `commented`) |
| `issue_comment` (created) | `comment` |
| `synchronize`, `committed` | `commit` |
| `ready_for_review` | `ready_for_review` |
| `convert_to_draft` | `convert_to_draft` |
| `review_requested` | `review_requested` |
| `check_run` (completed) | `check_run` + `conclusion` |
| actor login ending `[bot]` | `actor_type: "bot"` (or `"actor": "…[bot]"` in the raw snapshot) |

## 5. Inputs, schemas and the zero-filing recipe

### Snapshot schema

```jsonc
{
  "prs": [
    {
      "number": 4821,
      "title": "Add idempotency key to refund webhook",
      "state": "open",                    // open | merged | closed
      "is_draft": false,
      "created_at": "2026-03-12T09:30:00Z",
      "ready_for_review_at": null,        // optional; synthesized as a ready event when absent from events
      "merged_at": null,                  // required when state == merged
      "closed_at": null,                  // required when state == closed (falls back to as_of + warning)
      "labels": ["area/payments"],
      "files": ["src/payments/refund.ts"],
      "author": "ravi.p",                 // used ONLY to derive the `self` flag, then dropped
      "events": [
        { "type": "review_requested", "at": "2026-03-12T11:00:00Z", "actor": "ravi.p" },
        { "type": "check_run", "at": "2026-03-12T11:40:00Z", "actor": "ci-bot[bot]", "conclusion": "success" },
        { "type": "review", "at": "2026-03-12T15:00:00Z", "actor": "mina.s", "review_state": "changes_requested" }
      ]
    }
  ]
}
```

A bare array of PRs and a single PR object are also accepted. A directory of per-PR JSON files
is accepted and loaded in filename order for determinism. Pre-de-identified events may instead
carry `actor_type` (`human` / `bot` / `author`) and `self` — that is exactly what
`index.html` embeds.

### Queue map schema (`queue-map.json`)

```json
{
  "queues": [
    { "id": "payments-team", "labels": ["area/payments"], "paths": ["src/payments/**"] },
    { "id": "growth-team",   "labels": ["area/growth"],   "paths": ["src/growth/**"] },
    { "id": "platform-team", "labels": ["area/platform"], "paths": ["src/platform/**"] }
  ],
  "fallback": "unowned-queue"
}
```

Resolution order: first queue **in file order** whose label matches exactly → else first queue
whose path glob matches (`*` = one segment, `**` = any depth) → else `fallback`. The fallback
queue exists so that unowned waits (`R2`) are visible instead of invisible.

### Config schema (`config.json`)

```json
{
  "thresholds_hours": { "t1_queue_wait": 8, "t2_review_turn": 12, "t2_author_turn": 24, "merge_gate": 4 },
  "wip_cap": 6,
  "gate": { "max_stale": 8, "max_open_wip": 12 },
  "percentiles": [50, 75, 90]
}
```

### Building a real snapshot with `gh` and `jq` (no manual filing)

```bash
REPO=owner/name
OUT=snap
mkdir -p "$OUT/maps"
gh api --paginate "repos/$REPO/pulls?state=all&per_page=100" > "$OUT/pulls.json"

# per PR: reviews, issue timeline, files and commits (the canonical event sources)
jq -r '.[].number' "$OUT/pulls.json" | while read -r n; do
  gh api --paginate "repos/$REPO/pulls/$n/reviews"    > "$OUT/$n.reviews.json"
  gh api --paginate "repos/$REPO/issues/$n/timeline"  > "$OUT/$n.timeline.json"
  gh api --paginate "repos/$REPO/pulls/$n/files"      > "$OUT/$n.files.json"
  gh api --paginate "repos/$REPO/pulls/$n/commits"    > "$OUT/$n.commits.json"
done

# collapse the per-PR sidecars into {"<number>": [ ... ]} maps
for kind in reviews timeline files commits; do
  jq -n 'reduce inputs as $in ({};
    (input_filename | capture("(?<n>[0-9]+)\\.").n) as $n | .[$n] = $in)
  ' "$OUT"/*."$kind".json > "$OUT/maps/$kind.json"
done

# one consolidated snapshot in the canonical schema
jq -n \
  --slurpfile pulls "$OUT/pulls.json" \
  --slurpfile reviews "$OUT/maps/reviews.json" \
  --slurpfile timeline "$OUT/maps/timeline.json" \
  --slurpfile files "$OUT/maps/files.json" \
  --slurpfile commits "$OUT/maps/commits.json" '
  { prs: ($pulls[0] | map(
      . as $p | ($p.number | tostring) as $n |
      {
        number: $p.number,
        title: $p.title,
        state: (if $p.merged_at then "merged" elif $p.state == "open" then "open" else "closed" end),
        is_draft: ($p.draft // false),
        created_at: $p.created_at,
        ready_for_review_at: null,
        merged_at: $p.merged_at,
        closed_at: (if ($p.merged_at == null and $p.state == "closed") then $p.closed_at else null end),
        labels: [($p.labels // [])[].name],
        files: [($files[0][$n] // [])[].filename],
        author: $p.user.login,
        events: (
          [ ($reviews[0][$n] // [])[]
            | { type: "review", at: .submitted_at, actor: .user.login,
                review_state: (.state | ascii_downcase) } ]
          + [ ($timeline[0][$n] // [])[]
              | select(.event == "commented" or .event == "review_requested"
                       or .event == "ready_for_review" or .event == "convert_to_draft")
              | { type: (if .event == "commented" then "comment" else .event end),
                  at: .created_at, actor: (.actor.login // "") } ]
          + [ ($commits[0][$n] // [])[]
              | { type: "commit", at: .commit.author.date,
                  actor: (.author.login // .commit.author.email) } ]
          | sort_by(.at)
        )
      }
  )) }
' > "$OUT/snapshot.json"

node tools/review-wait-ledger/cli.mjs --input "$OUT/snapshot.json" \
  --queues tools/review-wait-ledger/fixtures/queue-map.json \
  --config tools/review-wait-ledger/fixtures/config.json
```

Notes:
- `labels`, `files` and `author` are what the queue map and the `self` flag need; everything
  else is timestamps and event types. Review comment **text** is never read.
- Commits come from `pulls/{n}/commits` rather than timeline `committed` events so the commit
  carries `.author.login`; that is what lets the tool tell an author push (returns the PR from
  the author turn to the review pool) from a reviewer's push.
- Without `--now`, the CLI evaluates open PRs at the latest timestamp in the snapshot; pass
  `--now $(date -u +%Y-%m-%dT%H:%M:%SZ)` in a cron job when you want the live instant.
- If CI state matters, add `check_run` events from
  `gh api repos/$REPO/commits/<sha>/check-runs` with `{type:"check_run", at, actor, conclusion}`.
- The tool itself performs **no network calls**: the snapshot is the only input.

## 6. CLI reference

```
node tools/review-wait-ledger/cli.mjs --input <snapshot.json|dir> [options]
node tools/review-wait-ledger/cli.mjs --demo [--gate] [--format md]
```

| flag | behaviour |
| --- | --- |
| `-i, --input <path>` | snapshot file (`{prs:[…]}`, bare array, single PR) or directory of per-PR JSON files (filename order) |
| `-q, --queues <path>` | queue map. Default: `queue-map.json` next to the input, else one fallback queue |
| `-c, --config <path>` | thresholds, `wip_cap`, gate limits, percentiles. Default: `config.json` next to the input, else built-in defaults |
| `--now <iso>` | evaluation instant. Default: latest timestamp in the snapshot (never the wall clock, so runs are byte-deterministic) |
| `--format <human\|json\|md>` | rendering. `human` (default), `json`, or `md` (paste-ready digest + markdown tables) |
| `--json` | alias for `--format json` |
| `--section <ledger\|board\|all>` | limit rendered sections in human/md. JSON is always whole and schema-stable |
| `--gate` | CI mode: exit `3` when `stale_total > gate.max_stale` **or** `open_non_draft > gate.max_open_wip` (each `null`-disabled). Gate messages go to stderr so stdout stays parseable |
| `--demo` | run the bundled 38-PR fixtures (`2026-03-02T09:00Z → 2026-03-13T17:00Z`) |
| `-h, --help` | usage text |

Exit codes: `0` ok · `2` usage error or malformed input (message names the offending PR) ·
`3` gate breach (only with `--gate`).

```bash
# the ledger, human readable
node tools/review-wait-ledger/cli.mjs --input tools/review-wait-ledger/fixtures/repo-snapshot.json \
  --now 2026-03-13T17:00:00Z

# machine readable, for a dashboard or another tool
node tools/review-wait-ledger/cli.mjs --demo --json | jq '.ledger.wait_share, .board.stale_total'

# the public digest only, markdown, for an issue or a channel
node tools/review-wait-ledger/cli.mjs --demo --format md --section board

# the rope: fail CI when the queue is past the buffer signal
node tools/review-wait-ledger/cli.mjs --demo --gate     # exits 0 on the fixture (6 ≤ 8, 9 ≤ 12)
```

## 7. JSON output contract (`review-wait-ledger/v1`)

Top level: `schema`, `generated_at`, `as_of`, `inputs`, `ledger`, `board`, `privacy`, `warnings`.
`generated_at === as_of` — the tool never reads the wall clock.

```jsonc
{
  "schema": "review-wait-ledger/v1",
  "generated_at": "2026-03-13T17:00:00Z",
  "as_of": "2026-03-13T17:00:00Z",
  "inputs": { "snapshot": "repo-snapshot.json", "queues": "queue-map.json", "config": "config.json",
              "pr_count": 38, "queue_count": 4, "event_count": 202, "as_of_source": "snapshot_max" },
  "ledger": {
    "completed": { "n": 27, "median_h": 40, "p75_h": 90.5, "p90_h": 110,
                   "t1_median_h": 20, "t1_p90_h": 54, "t2_median_h": 12, "t2_p90_h": 38 },
    "by_bucket": {
      "t1_queue_wait": { "n": 27, "total_h": 682.5, "median_h": 20, "p75_h": 40, "p90_h": 54,
                         "pct": { "50": 20, "75": 40, "90": 54 } }
      /* draft, t2_review_turn, t2_author_turn, merge_gate, open_to_close */
    },
    "wait_share": { "t1": 0.566, "t2_review": 0.17, "t2_author": 0.217, "merge_gate": 0.047 },
    "multi_round_share": 0.81,
    "rework_rounds": { "median": 1, "p90": 2, "total": 29 },
    "by_queue": [
      { "queue": "payments-team", "is_fallback": false, "merged_prs": 9,
        "t1_median_h": 18, "t1_p90_h": 54, "t2_median_h": 12, "lifetime_p90_h": 137.5,
        "rework_rounds_median": 1, "open_now": 4, "stale_now": 2, "multi_round_share": 0.67 }
    ],
    "open_snapshot": { "open_non_draft": 9, "open_draft": 1, "closed_unmerged": 1,
                       "wip_by_turn": { "t1_queue_wait": 4, "t2_review_turn": 3,
                                        "t2_author_turn": 1, "merge_gate": 1 },
                       "wip_by_queue": { "growth-team": 1, "payments-team": 4,
                                         "platform-team": 2, "unowned-queue": 2 } },
    "open_t1_ages_h": [5, 30, 31.5, 40],
    "wip_cap": 6,
    "little_law": { "window_days": 11.33, "arrival_rate_per_day": 3.35, "mean_sojourn_h": 50.9,
                    "predicted_wip": 7.1, "observed_wip": 9, "drift": 0.21, "verdict": "consistent",
                    "wip_removed_if_t1_halved": 1.4, "t1_median_h": 20 }
  },
  "board": {
    "as_of": "2026-03-13T17:00:00Z",
    "stale_total": 6,
    "lanes": [
      { "turn": "t1_queue_wait", "label": "T1 queue wait", "threshold_h": 8,
        "count": 4, "stale_count": 3, "oldest_phase_age_h": 40,
        "items": [ { "ref": "#4823", "number": 4823, "title_truncated_56": "…", "queue": "unowned-queue",
                     "is_unowned": true, "turn": "t1_queue_wait", "phase_age_h": 40, "ready_age_h": 40,
                     "rework_rounds": 0, "ci_state": "none", "threshold_h": 8,
                     "stale": true, "priority": "stale" } ],
        "stale_items": [ /* the stale subset, same shape */ ] }
      /* t2_review_turn, t2_author_turn, merge_gate — always in this fixed order */
    ],
    "digest_text": "Review Wait Ledger — public stale-queue digest (as of 2026-03-13T17:00:00Z)\n…\nNo individual reviewers are named. Queues only."
  },
  "privacy": { "identities_emitted": false, "note": "…" },
  "warnings": []
}
```

Lane order is fixed (`t1_queue_wait, t2_review_turn, t2_author_turn, merge_gate`) and items are
sorted `phase_age_h` descending then PR number ascending — never by reviewer or author.
`t2_median_h` in `by_queue` and `completed` is the T2 sum (`t2_review_turn + t2_author_turn`),
i.e. *first human action → approval*.

## 8. The public digest, and why a broadcast

```
Review Wait Ledger — public stale-queue digest (as of 2026-03-13T17:00:00Z)
[T1 queue wait >8h] #4823 unowned-queue — 40h in queue ("Spike: move invoice numbering onto a sequence table")
[T1 queue wait >8h] #4821 payments-team — 31.5h in queue ("Add idempotency key to refund webhook")
[T1 queue wait >8h] #4822 payments-team — 30h in queue ("payments: add idempotency key to refund webhook (part 2)")
[T2 review turn >12h] #4824 platform-team — 16h in review turn ("platform: rotate gateway signing keys on schedule")
[T2 author turn >24h] #4825 growth-team — 30h in author turn ("growth: add funnel drop-off dashboard query")
[Merge gate >4h] #4826 platform-team — 6h in merge gate ("platform: harden auth token cache eviction")
6 stale PRs across 4 lanes. One aggregated broadcast to the public team channel — no direct messages.
No individual reviewers are named. Queues only.
```

**Evidence for the mechanism**
- **Maddila et al., Microsoft "Nudge" (2022)** — 147 repos, 12,356 overdue PRs. Overdue-blocker
  nudges cut average PR lifetime **60.62%**, from **197h to 77h**. Prioritisation and queue
  visibility dominate raw awareness. That is exactly the `exploit` step: rank by phase age
  inside the turn, and broadcast once to a public channel instead of direct messages (`C26`).
- **Sadowski et al. (Google, 2018) & Rigby/Bird** — review latency decomposes into
  *request → first non-author human action* (`T1`) and *first action → approval* (`T2`). Google's
  median first feedback is under an hour for small changes; the AMD/ChromeOS/Microsoft range is
  14.7–24h. Splitting T1 from T2 is what tells you whether to fix routing or readiness.
- **Failure demand in review** — 76 tracker items required 218 starts; 52 of 55 multi-start
  items bounced on review change requests because PRs shipped without intent and verification
  evidence (`E15 → U13`). This is why `rework_rounds` is counted *inside* T2.
- **Throughput vs PR volume** — internal PR output rose 28× while customer-facing changelog
  entries peaked and revenue growth stayed flat (`U15`/`E40`/`E51`). The ledger reports queue
  inventory, not PR counts.

## 9. Privacy design

1. Logins (author, reviewer, commenter) are used **only** at parse time, to set two booleans:
   `actor_type` (`human`/`bot`) and `self` (did the actor act as the PR's own author). The flag
   is deliberately named `self` so the word "author" can never appear as a key.
2. Every event retains only `{type, at, actor_type, self, review_state?, conclusion?}`.
3. Every grouping key in the output is a queue id, PR number, repo name or turn name.
4. No function signature, sort key or grouping key takes a person; there is no ranking,
   scoring, velocity or leaderboard code path in `core.mjs` or `cli.mjs` (`T09` greps for them).
5. Board items sort by phase age then PR number. The digest footer says it out loud:
   *No individual reviewers are named. Queues only.*
6. `T09` asserts that `dana.k`, `ravi.p`, `mina.s` and `ci-bot[bot]` appear in **none** of the
   JSON, human, markdown, digest or HTML outputs, and that no key named `author`, `reviewer`,
   `by_author`, `assignee`, `commenter`, `login` or `username` exists anywhere in the output.

Why: measuring people is what produced `U14` — queue delay misattributed to individuals — in
the first place. The constraint is the queue.

## 10. Fixtures, provenance and expected outcomes

| file | what it is |
| --- | --- |
| `fixtures/repo-snapshot.json` | **BEFORE** — 38 PRs, `2026-03-02T09:00Z → as_of 2026-03-13T17:00Z`: 27 merged, 9 open non-draft, 1 open draft, 1 closed-unmerged |
| `fixtures/repo-snapshot-after.json` | **AFTER** — the same 27 merged PRs after the public board, the rope and full-kit pre-review: first human touch in hours, nothing stale, fewer rework rounds |
| `fixtures/queue-map.json` | 3 team queues + `unowned-queue` fallback (labels and path globs) |
| `fixtures/config.json` | thresholds `{t1:8, review:12, author:24, gate:4}`, `wip_cap 6`, gate `{max_stale:8, max_open_wip:12}`, percentiles `[50,75,90]` |

The BEFORE snapshot deliberately contains: a PR where only a bot comment + CI + author push
occur after ready (still T1, `#4822`); a PR with 3 rework rounds; a draft that sat 72h before
`ready_for_review`; an approved PR with a 6h merge-gate dwell and a failing `check_run`
(`#4826`); an unowned-queue PR stale in T1 for 40h (`#4823`); and a 10-day-old open PR only 2h
into its current turn (`#4740`, not stale). Actor logins exist in the file only to derive the
`self` flag — `normalizeSnapshot()` drops them before any metric is computed.

### Expected outcomes (`--now 2026-03-13T17:00:00Z`)

| metric | BEFORE | AFTER |
| --- | ---: | ---: |
| PRs / merged / open non-draft / draft / closed-unmerged | 38 / 27 / 9 / 1 / 1 | 31 / 27 / 2 / 1 / 1 |
| median T1 queue wait | **20.0h** | **5.5h** |
| p90 T1 queue wait | 54.0h | 9.5h |
| median T2 (first human action → approval) | 12.0h | 0h |
| median open→merge lifetime | **40.0h** | **7.0h** |
| T1 share of open life | 56.6% | 55.2% |
| stale right now | **6** (t1 3, review 1, author 1, merge 1) | **0** |
| rework rounds total / multi-round share | 29 / 81% | 5 / 15% |
| mean sojourn (Little's Law) | 50.9h | 16.8h |
| predicted vs observed WIP | 7.10 vs 9 → consistent | 1.92 vs 2 → consistent |
| initial `--gate` | pass (6 ≤ 8, 9 ≤ 12) | pass (0 ≤ 8, 2 ≤ 12) |
| `--gate` with `max_stale: 5` | **exit 3** | exit 0 |

The AFTER snapshot is not "more output" — the same 27 merged PRs are delivered with the same
arrival rate; the wait disappeared, the failure demand dropped, and the rope held fewer PRs in
flight. That is the `identify → exploit → subordinate → elevate` sequence, measured.

## 11. The interactive page

`index.html` is one self-contained file: inline CSS, inline JS, no `http(s)` resource loads, no
`<script src>`, no `<link>`, works straight from `file://`, readable in light and dark
(`prefers-color-scheme`), and `prefers-reduced-motion` honoured. It renders at 380px and 1280px.

| tab | contents |
| --- | --- |
| **1 · Wait Ledger** | KPI strip (median T1, median T2, T1 share of open life, stale count, open WIP vs `wip_cap`); stacked-turn bars for the per-bucket **median** PR and **p90** PR; per-queue table; the plain-language sentence ("56.6% of a merged PR's open life is spent waiting for someone to look at it for the first time"); failure-demand read-out. |
| **2 · Public Queue Board** | the four lanes in CRT order as cards (PR ref, title, queue badge, phase age vs threshold, CI badge, `STALE` flag, dashed outline for unowned queues) plus **Copy public digest** and the paste-ready digest text. |
| **3 · Little's Law Lever** | sliders for *cut T1 by 0–90%*, *arrival-rate multiplier 0.5–2.0×*, *T1 stale threshold 2–48h*; live read-outs for predicted WIP, WIP avoided, open WIP vs cap, stale count and share under threshold; a counterfactual turn stack for the median PR; the arithmetic spelled out. |
| **4 · CRT & Method** | the boxes-and-arrows chain with this tool's measurement points highlighted, the turn state-machine table, the empirical evidence footnotes and the privacy note. |

**Keyboard:** `1`–`4` switch tabs · `d` copies the public digest · `?` toggles the shortcut
overlay · `Esc` closes it · `Tab` reaches every control · arrow keys move a focused slider.
Changes are announced in an `aria-live="polite"` region. Every focusable element has a visible
`focus-visible` ring.

**Load your own data:** the *Load your own snapshot* panel accepts a pasted snapshot JSON or a
chosen file (`{prs:[…]}`, a bare array, or a single PR). Optional `queues` and `config` keys in
the payload override the embedded queue map and thresholds. Parsing happens in the page —
nothing is uploaded anywhere.

**Why the page always matches the CLI.** `index.html` cannot `import` `core.mjs` over
`file://`, so `embed.mjs` inlines the pure core functions into `<script id="mirror-core">`
verbatim (minus the `export` keywords) and inlines the de-identified fixture into
`<script id="embedded-data" type="application/json">`. `T14` evaluates that inlined block and
asserts that the numbers it computes — median T1, median T2, `stale_total`, the whole ledger
object and the digest text — are identical to the CLI's JSON output. `T16` goes one step further
and runs the page's own app script against a zero-dependency DOM stub, so the markup, the tab
switching, the sliders, the digest copy and the paste/upload loader are executed by
`node --test` without a browser. There is no second copy of the logic to drift.

```bash
node tools/review-wait-ledger/embed.mjs            # re-patch index.html after editing core.mjs or fixtures
node tools/review-wait-ledger/embed.mjs --check    # exit 1 if index.html is stale (also run by the tests)
```

## 12. Tests

```bash
node --test tools/review-wait-ledger/test.mjs
```

33 tests covering the acceptance matrix `T01`–`T16`:

| id | what it locks down |
| --- | --- |
| `T01` | exact T1/T2 arithmetic; buckets sum to the open lifetime |
| `T02` | bots, CI, author commits and review requests never end T1; a non-author comment does |
| `T03` | draft time is excluded from T1 and from staleness; open drafts are counted separately |
| `T03b` | the turn state machine (not a stale raw `is_draft` flag) decides whether a PR is draft-shaped |
| `T04` | 3 rework rounds, author-turn hand-back, reviewer comment that does **not** flip the turn, re-request returning to the pool |
| `T05` | phase age vs raw age (`ready_age_h 240` / `phase_age_h 2` / not stale) |
| `T06` | nearest-rank percentile edge cases |
| `T07` | label-before-path queue resolution, `**` glob, `unowned-queue` fallback reaching the digest |
| `T08` | Little's Law verdicts (`consistent` / `wip_drift_high` / `wip_drift_low`) and `ΔWIP = λ·ΔT1` + monotonic stale count |
| `T09` | zero identities in every output, no identity key, no per-person vocabulary in the source |
| `T10` | byte-identical repeat runs, schema keys, fixed lane order, item sort order |
| `T11` | `--gate` pass/exit 3 (stale and WIP), malformed input and usage errors exit 2 naming the PR, `--help` |
| `T12` | fixture composition, stale split `{t1:3, review:1, author:1, merge:1}`, per-PR bucket-sum invariant, `wait_share` sums to 1, unowned stale PR, closed-unmerged excluded from completed stats |
| `T13` | PR with no events stays in T1 with a warning; closed-unmerged never enters the board; missing `merged_at` is a hard error |
| `T14` | `index.html` self-containment, embedded mirror parity with the CLI, `data-embedded-*` values, keyboard and a11y hooks |
| `T15` | the AFTER fixture demonstrates the TOC transformation (T1 halved+, zero stale, fewer rework rounds, rope respected) |
| `T16` | the real `index.html` app script boots on a hand-rolled DOM stub and renders the CLI's numbers (five KPI cards, four lanes, per-queue rows, lever read-outs, digest text identical to the CLI digest) |
| `T16b` | page interaction: the Little's Law sliders move predicted WIP monotonically, `1`–`4` switch tabs and hide the inactive panels, `d` copies the public digest (with no names in it), `?`/`Esc` toggle the shortcut overlay |
| `T16c` | pasting / uploading a snapshot re-renders the page, a payload's own queue map is honoured, malformed JSON is reported inline instead of throwing, and reset restores the embedded 38-PR demo |

Plus CLI rendering tests (`--json` alias, `--format md`, `--section`, directory input with
sibling `queue-map.json`/`config.json` detection, `--queues`/`--config` overrides) and unit tests
for the render helpers.

## 13. Reading the ledger over time — customer-value impact

| signal | what to do with it |
| --- | --- |
| median / p90 **T1** per queue rising | routing or staleness problem. Do **not** add reviewers — the queue is starving, not overloaded. Fix the public board cadence, the review-request routing, or the queue map (`R2`, `C11`, `C26`). |
| median **T2 review turn** rising | the constraint is genuinely saturated, or PRs are too big to review in one sitting (`U2`/`U5`). |
| **T2 author turn** rising | the change went back for rework. This is failure demand (`U13`) — fix pre-review readiness (full kit: intent, blast radius, verification proof), not review capacity. |
| `multi_round_share` rising | `E15 → U13`: PRs are entering review without the full kit. |
| **observed WIP ≫ predicted WIP** (`wip_drift_high`) | more work is being started than the constraint can absorb. Pull the rope: lower `wip_cap`, run with `--gate`. |
| **observed WIP ≪ predicted WIP** (`wip_drift_low`) | the system is starved or the measurement window is short; check the arrival rate. |
| `unowned-queue` growing | work is arriving with no owning team. That is `R2` in its purest form — assign ownership before optimising anything else. |

**Customer value link.** Shorter, visible queue wait → smaller review WIP → shorter sojourn per
change → fewer batch-size spirals (`U5`) and less unreviewed, aged inventory in flight → faster
conversion of engineering work into shippable, customer-visible increments (`U15`).

What the customer feels: customer-facing changes reach production sooner after being started;
small low-risk fixes are no longer starved behind a three-day queue; and the 28× PR-volume
versus flat changelog/revenue gap (`E40`/`E51`) is measured as queue inventory instead of
celebrated as output.

Every metric in this tool is a **team-level** metric: median and p90 T1 per queue, T1 share of
open-to-merge lifetime, stale count per turn lane over time, observed WIP versus the Little's
Law prediction, and multi-round share as a failure-demand signal.

## 14. Non-goals and the rest of the registry

**Non-goals**

1. Per-person reviewer speed, author velocity, or any ranking / leaderboard.
2. Predicting PR size or the next-PR batch spiral — that is `#11 batch-spiral-probe`.
3. Modelling utilisation cliffs (Kingman) — that is `#7 review-cliff-gauge`.
4. Posting to Slack or GitHub. The tool emits a paste-ready digest and JSON; delivery is the
   operator's job and the tool makes **zero** network calls.
5. Business-hours / calendar arithmetic in v1: wall-clock hours only, thresholds configurable.

**How this differs from its neighbours**

| neighbour | difference |
| --- | --- |
| `#7 review-cliff-gauge` | Models utilisation cliffs and locates ρ→1 headroom from arrival/service rates. This tool does not model utilisation; it measures where the elapsed time actually went per PR and which PRs are stale right now. |
| `#8 bounce-cause-pareto` | Mines *why* review bounced (cause categories, checklists). This tool counts rework rounds only as timing structure and never classifies causes. |
| `#9 feature-sunset-clock` | Feature-level hypothesis and carrying cost — a different unit of analysis. |
| `#10 approval-drift-audit` | Audits post-approval tree drift. This tool's `merge_gate` bucket is *time* after approval, not diff inspection. |
| `#11 batch-spiral-probe` | A within-author statistical test of T1 → next-PR size. This tool never groups by a person and never analyses next-PR size. |
| `#12 correction-to-check` | Mines review comment text into executable checks. This tool consumes only event timestamps and types — never comment text. |

## Files

| file | role |
| --- | --- |
| `core.mjs` | pure functions: `percentile`, `round1/2`, `normalizeSnapshot`, `classifyTurns`, `computeLedger`, `computeLittleLaw`, `buildBoard`, `buildDigest`, `buildReport`, `simulateT1Cut`, `renderHuman`, `renderMarkdown` |
| `cli.mjs` | argument parsing, file/dir loading, sibling config discovery, section selection, rendering, gate exit codes |
| `index.html` | self-contained 4-tab visualiser with the inlined core and the embedded de-identified sample |
| `embed.mjs` | keeps `index.html` in sync with `core.mjs` and `fixtures/` (`--check` for CI) |
| `test.mjs` | `node --test` suite (`T01`–`T16` + CLI contract + page runtime on a DOM stub) |
| `fixtures/repo-snapshot.json` | BEFORE snapshot: 38 PRs |
| `fixtures/repo-snapshot-after.json` | AFTER snapshot: 31 PRs showing the transformation |
| `fixtures/queue-map.json` | team queue map (labels + path globs) |
| `fixtures/config.json` | thresholds, `wip_cap`, gate limits, percentiles |

Zero external dependencies. Node ≥ 18, ESM `.mjs`. No network. No clock reads.
