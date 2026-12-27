# dbr-release-rope — DBR Release Rope: constraint-paced WIP freeze &amp; start-permit board

Measure the beat of the review-to-merge constraint from pull-request history,
turn the open-PR queue into a **time buffer** in front of that constraint,
**freeze the bottom quartile** of in-flight work to hand capacity back to the
constraint today, and pace every new start through a **rope-length-limited
permit queue**.

Ranks streams, never people.

```
node tools/dbr-release-rope/cli.mjs --demo --format text
```

```
DBR RELEASE ROPE — constraint-paced WIP freeze & start-permit board
DRUM    0.321 merges/day  (9 merges / 28.0d, 2025-06-02..2025-06-30, confidence ok)
        median merge 2.00d · p75 review wait 2.40d · rework small 0.33 / medium 0.50 / large 0.00
BUFFER  40.4 queue days vs 4.8 target = 8.43x  [RED]
        in-flight beats 13.00 · after freeze 10.00 · freed 3.00 beats
ROPE    length 1 streams · active 8 -> 6 after freeze · slack -5 · slice ceiling 270 lines
FREEZE  bottom 25% of 8 active streams -> 2 frozen (target 2), freed 3.00 beats
  1. pr#438       FPI  26.7  freed 1.50 beat  [FROZEN]  PR #438 · no customer link
  2. ISLO-118     FPI  36.5  freed 0.00 beat  [FINISH-LINE]  PR #437 · finish-line: holds an approved, CI-green PR (#437)
  3. ISLO-136     FPI  37.9  freed 1.50 beat  [FROZEN]  PR #443 · customer-linked
  ...
START PERMITS  none: rope slack -5. Next trigger: ISLO-134 finishing (1 remaining step, ~3.1d)
BUFFER AFTER FREEZE  40.4 -> 31.1 queue days (target 4.8) — before red, after red
```

---

## 1. The CRT causal chain this tool breaks

The repository's Current Reality Tree (`index.html`, the CRT graph) puts the
constraint on the **human review-to-merge station**:

| node | text (abbreviated) |
| --- | --- |
| **C2** | *An agent can open a pull request in minutes … with no human having read the diff.* |
| **R20** | *No mechanism holds back new work that the constraint cannot absorb.* |
| **R21** | *No shared strategy tells engineers which work moves the company toward its goal.* |
| **E2** | *more pull requests ask for a human approval each day than the people allowed to approve those changes can clear* |
| **U2** | *A larger share of pull requests is past what one reviewer can hold in a pass (over roughly 400 changed lines or 10 files).* |
| **U5** | *A pull request carries small unrelated fixes alongside its stated change, and the share of pull requests that does is rising.* |
| **E40** | *Engineering produces more work than product asked for.* |
| **E51** | *Customers are offered more new features than they have time to learn.* |
| **U15** | *Throughput, the money from sales minus truly variable costs, does not rise with the number of pull requests engineering merges.* |

The chain the tool injects into:

```
C2 + R20 + R21  --(unpaced starts, no value ordering)-->
E2  review demand exceeds review capacity
  --> U2  PRs grow past one reviewer pass
  --> U5  unrelated fixes ride along while the author waits
  --> E40 unreviewed inventory piles up, E51 customers are handed more than they can learn
  --> U15 throughput does not rise with merged pull requests
```

**Injection point: R20.** Not "review faster" — a non-constraint cannot be sped
up into a solution. The injection is a *policy*: nothing enters the review
queue faster than the queue can drain, and the work that is already in the
queue is re-ordered by finish distance, dependency and customer value.

**Why freezing beats merely stopping new starts.** A rope alone changes
tomorrow's arrivals; it leaves today's queue exactly where it is. The queue in
front of the constraint is inventory that produces no changelog entry and no
revenue, and it is what makes every *other* pull request slower. Parking the
lowest-value quartile of in-flight streams returns capacity to the constraint
*this week*, which is the only way the buffer drops from 8.4× to anything near
target. Freezing is not cancellation: torn-down work is waste, parking is not,
and frozen streams re-enter through the same permit queue.

**The evaporating cloud.** *We must start everything now to ship faster* vs
*the review station can only finish `drumRate` pull requests per day*. The
resolution: starts are a permit-gated resource whose supply equals the
constraint's measured beat. Starting less is how the system ships more. The
freeze list makes the trade explicit and machine-computed instead of a
judgement call in a planning meeting.

---

## 2. Goldratt and the repository guide

**The Five Focusing Steps** (GUIDE.html) applied to a software team:

| step | this tool |
| --- | --- |
| **Identify** the constraint | derive the drum from the trailing window; refuse to assume it |
| **Exploit** it | raise the Finish Priority Index of streams the constraint can finish fastest, and never freeze one at the finish line |
| **Subordinate** everything else | the rope: nothing enters faster than the drum; the freeze returns capacity |
| **Elevate** it | when the beat stops moving the buffer, the tool's own numbers name the move |
| **Repeat** | re-run weekly; when the constraint moves, the drum moves with it |

**Drum-Buffer-Rope** (GUIDE.html, section *The constraint sets the drum: DBR*):
*"The drum is the constraint: it sets the beat the rest of the route can keep.
The buffer is time in front of the constraint, so it never starves. The rope
ties release to the drum: nothing enters the route faster than the constraint
can process it."* The tool implements exactly those three objects and nothing
else. The same section adds that the work-in-process queue of unmerged changes
is what plays the buffer's role here, because *"a queue anywhere else only adds
waiting"*.

**Critical Chain — "stop starting, start finishing"** (CCPM release protocol):
resource buffers, one priority system, and buffer consumption as the priority.
The Finish Priority Index *is* that single priority system for streams.

**Little's Law** (GUIDE.html, section *6. The arithmetic behind the rules* —
*"work in process = throughput × lead time"*):
`ropeLengthStreams = floor(drumRate × targetFlowDays)` is Little's Law solved
for WIP at a chosen flow time. Adding streams without raising `drumRate` does
not add throughput — it lengthens lead time. The repository guide puts the same
point mechanically: *"When a real limit appears, name it and make everything
else serve it."*

**25 % freeze protocol.** Goldratt's release protocol for projects is to stop
new starts *and* strip a slice of in-flight work. A quarter is large enough to
change the arithmetic and small enough to be reversible.

---

## 3. What it measures — the exact formulas

All thresholds are fixed, documented and stream-scoped. There is no statistical
test and no author-level variable anywhere in the tool.

### 3.1 Drum — the constraint's beat

```
windowStart          = now − drumWindowDays                       (default 28)
observedDays         = min(drumWindowDays, now − earliestTimestamp), floor 1
mergesPerDay         = PRs merged in (windowStart, now] / observedDays
medianMergeDays      = median(mergedAt − createdAt) over window merges
p75ReviewWaitDays    = p75(firstHumanReviewAt − reviewRequestedAt) over window merges
confidence           = "low" if mergesInWindow < 8 else "ok"
```

`now` is `--now`, or the **maximum timestamp present anywhere in the export**,
so a report is bit-reproducible from the data alone.

### 3.2 Buffer — the queue, expressed as time in front of the constraint

```
sizeClass(lines)     = small ≤ 100 · medium ≤ 400 · large > 400     (lines = additions + deletions)
expectedRework(cls)  = mean CHANGES_REQUESTED rounds of merged PRs in that class
                       (window merges; global mean as fallback; 0 with no history)
inFlightBeats        = Σ over OPEN, non-draft PRs of (1 + expectedRework(sizeClass))
queueDays            = inFlightBeats / mergesPerDay                 (null + warning at rate 0)
targetDays           = bufferMultiplier × p75ReviewWaitDays         (default 2.0)
ratio                = queueDays / targetDays
status               = green ≤ 1.0×  ·  amber ≤ 1.5×  ·  red > 1.5×
```

Draft pull requests are not offered to the constraint and are not counted; a
warning records how many were skipped.

### 3.3 Finish Priority Index (FPI, 0–100)

A stream is a linked issue key; an unlinked pull request becomes its own
`pr#<n>` stream. Six transparent, stream-scoped signals:

| signal | definition | weight | direction |
| --- | --- | --- | --- |
| `finishDistance` | `1 / (1 + remainingSteps)` | 0.35 | + |
| `agePressure` | `min(1, oldestOpenAgeDays / (2 × medianMergeDays))` | 0.15 | + |
| `blockingImpact` | `min(1, openDependents / 3)` from issue `dependsOn` | 0.20 | + |
| `valueLink` | `1` when the issue carries a `customerLink` hypothesis or metric | 0.15 | + |
| `batchCreep` | `1` when a spiral flag applies to the stream | 0.075 | **− penalty** |
| `wipDrag` | `1 − 1 / openPrCount` (more than one open PR on one stream) | 0.075 | **− penalty** |

```
remainingSteps = Σ over the stream's open PRs of
                   (no firstHumanReviewAt) + (no approvedAt) + (not CI-green)

FPI = 100 × ( Σ weight × score  −  w_creep × batchCreep  −  w_drag × wipDrag ) / Σ weights
```

`batchCreep` and `wipDrag` are *penalties* — they subtract. That is what makes
a spiral stream rank below an otherwise identical clean stream (by 7.5 points
on the default weights).

### 3.4 The freeze — bottom quartile, two hard guards

```
targetCount = freezeFraction == 0 ? 0 : max(1, round(freezeFraction × activeStreams))
            clamped to the number of eligible streams
```

Candidates are taken lowest-FPI first. Two statuses can **never** be frozen:

* **`finish-line`** — the stream holds a pull request that is *approved and
  CI-green*. Freezing work at the finish line destroys value that is already
  paid for.
* **`dependency-pinned`** — the stream has one or more **open dependents**
  (another open issue lists it in `dependsOn`). Parking it stalls downstream
  streams.

When a guarded stream lands inside the freeze band it is skipped, the
next-lowest eligible stream is substituted, and a note naming both is appended
to `report.warnings`. Each frozen stream returns

```
freedBeats                  = Σ over frozen streams of Σ over their open PRs of (1 + expectedRework)
buffer.queueDaysAfterFreeze = (inFlightBeats − freedBeats) / mergesPerDay
```

so the capacity returned is visible, not asserted.

### 3.5 Rope and start permits

```
ropeLengthStreams        = floor(mergesPerDay × targetFlowDays)        (default 5 days)
ropeSlack                = ropeLengthStreams − activeStreamsAfterFreeze
sliceCeilingLines        = round(medianMergedPrSize × sliceCeilingMultiple)   (default 1.5)
permitsIssued            = min(max(0, ropeSlack), queuedStreams)
```

`queuedStreams` are ready-but-unstarted issues: state open, labelled
`queue:ready` (configurable), and with no open pull request on the stream.
Permit order is total: **customer-linked first → smallest `estimatedLines` →
oldest `readySince` → key ascending**.

Each permit carries `sliceCeilingLines` — the largest first slice the stream
may release without blowing the constraint's buffer. When `ropeSlack ≤ 0`, no
permit is issued and `rope.nextTrigger` names the stream whose completion
unlocks the next start (highest FPI, then fewest remaining steps), with the
drum-time it needs.

### 3.6 Spirals — per stream, never per author

* **wait-growth** — from the PR's *own* commit timeline,
  `growthRatio = (pr.additions − additionsAtReviewRequest) / max(1, additionsAtReviewRequest)`,
  flagged at ≥ `waitGrowthThreshold` (0.25). `additionsAtReviewRequest` is the
  `additions` of the last `committed` event at or before `reviewRequestedAt`.
* **stream-escalation** — the stream's newest PR is ≥ `(1 + streamEscalationThreshold)`
  (1.5×) the median size of that stream's earlier PRs, when the stream has ≥ 2 PRs.

Both feed the `batchCreep` penalty and are listed in `report.spirals` with their
evidence. This is a deterministic threshold rule over stream artefacts, not a
statistical test of people.

---

## 4. CLI

```
node tools/dbr-release-rope/cli.mjs analyze --prs <file> [options]
node tools/dbr-release-rope/cli.mjs --demo [--format text|json]
node tools/dbr-release-rope/cli.mjs --help
```

| flag | meaning |
| --- | --- |
| `--prs <file>` | **required.** PR export JSON (`gh pr list --json` shape plus review/commit/CI timeline) |
| `--issues <file>` | optional. issues export: `labels`, `dependsOn`, `customerLink`, `readySince`, `estimatedLines` |
| `--config <file>` | optional. any subset of the default config object |
| `--now <iso>` | optional. observation clock; default = max timestamp in the export |
| `--freeze-fraction <0..0.5>` | overrides `config.freezeFraction` |
| `--target-flow-days <n>` | overrides `config.targetFlowDays` |
| `--buffer-multiplier <n>` | overrides `config.bufferMultiplier` |
| `--drum-window-days <n>` | overrides `config.drumWindowDays` |
| `--format <json\|text>` | default `json` |
| `--out <file>` | write the report instead of stdout |
| `--demo` | run the bundled before/after fixtures |
| `--help` | usage, exit 0 |

**Exit codes:** `0` analysis completed (warnings may be present in
`report.warnings`) · `2` usage error, unknown flag, missing or unparseable JSON
· `3` inputs parsed but contained zero PR records.

### Input shape

```jsonc
// --prs
[{
  "number": 437, "title": "...", "state": "OPEN",        // MERGED | OPEN | CLOSED
  "isDraft": false,
  "createdAt": "2025-06-29T14:24:00Z",
  "reviewRequestedAt": "...", "firstHumanReviewAt": "...",
  "approvedAt": "...", "mergedAt": null,
  "additions": 92, "deletions": 8, "changedFiles": 3,
  "labels": ["flow"], "linkedIssue": "ISLO-118",         // or null, or an issue number
  "timeline": [
    { "type": "committed", "at": "...", "additions": 92 },
    { "type": "reviewed",  "at": "...", "state": "CHANGES_REQUESTED" },
    { "type": "ci",        "at": "...", "conclusion": "success" }
  ],
  "author": { "login": "..." }                            // accepted and dropped at parse time
}]
```

```jsonc
// --issues
[{ "number": 129, "key": "ISLO-129", "title": "...", "state": "open",
   "labels": ["flow"], "dependsOn": ["ISLO-134"],
   "customerLink": { "hypothesis": "...", "metric": "..." },
   "readySince": "2025-06-19T00:00:00Z", "estimatedLines": 140 }]
```

Provenance: `gh pr list --state all --json number,title,state,isDraft,createdAt,mergedAt,additions,deletions,changedFiles,labels,body`
enriched with review/commit/CI timelines, or an equivalent API export. No field
is hand-entered.

### Report shape (`--format json`)

```
generatedAt  ISO string = --now or the max timestamp in the data
window       { start, end, days }
drum         { mergesPerDay, mergesInWindow, observedDays, medianMergeDays,
               p75ReviewWaitDays, globalReworkRounds, sizeClassRework,
               medianMergedPrSize, confidence: ok|low }
buffer       { inFlightBeats, queueDays, targetDays, ratio, status: green|amber|red,
               inFlightBeatsAfterFreeze, queueDaysAfterFreeze }
rope         { lengthStreams, activeStreams, activeStreamsAfterFreeze, slack,
               permitsIssued, queuedStreams, sliceCeilingLines, nextTrigger }
freeze       { fraction, targetCount, frozenCount,
               candidates: [{ streamKey, title, fpi, status, reasons,
                              openPrNumbers, remainingSteps, freedBeats }],
               freedBeats, excludedByGuard: [{ streamKey, reason }] }
streams      [{ streamKey, title, fpi, remainingSteps, openPrNumbers,
                oldestOpenAgeDays, batchCreep, signals{...}, valueLinked,
                blockedBy, frozen, status }]        // fpi desc, then streamKey asc
spirals      [{ streamKey, type: wait-growth|stream-escalation, evidence{...} }]
permits      [{ streamKey, title, why, sliceCeilingLines, readySinceDays }]
warnings     [string]
```

Determinism: every sort has a total-order tie-break (`streamKey` asc, PR number
asc). No `Date.now()` is read unless `--now` is absent *and* the export contains
no timestamp at all, in which case a warning says so.

### Worked example on the fixtures

```
node tools/dbr-release-rope/cli.mjs --demo --format text
node tools/dbr-release-rope/cli.mjs analyze \
  --prs fixtures/prs-export.json --issues fixtures/issues-export.json \
  --config fixtures/dbr-config.json --format json
node tools/dbr-release-rope/cli.mjs analyze \
  --prs fixtures/prs-export.json --freeze-fraction 0.5 --target-flow-days 14 --out report.json
```

`fixtures/expected-summary.md` walks through every number the fixture produces
and what changes when you move a knob.

---

## 5. The HTML simulator

Open `tools/dbr-release-rope/index.html` — one file, no build, no network, works
over `file://`.

| area | what it does |
| --- | --- |
| **DRUM / BUFFER / ROPE** cards | the three DBR objects as large readouts; buffer carries a zoned bar (green ≤ 1.0×, amber ≤ 1.5×, red above) with a marker at the current ratio |
| **Freeze board** | every active stream, lowest FPI first, with its FPI bar, open PR numbers, age, remaining steps, beats and chips for value-link / blocks / batch-creep / finish-line / dependency-pinned / FROZEN |
| **Simulator** | range sliders for `targetFlowDays` (1–14), `bufferMultiplier` (1–4, step 0.1), `freezeFraction` (0–0.5, step 0.05) and a numeric drum override; every change recomputes every readout |
| **Start permit queue** | one row per permitted stream with its slice ceiling and why it leads, or the single `next trigger` sentence when slack ≤ 0 |
| **Load JSON…** | paste or upload your own export; author fields are stripped on load |

Keyboard: **Tab/Shift+Tab** move · **ArrowUp/ArrowDown** move between stream
rows · **Space/Enter** toggle a freeze on the focused stream (guarded streams
refuse) · **F** freeze the bottom 25 % · **R** reset manual overrides · **1/2/3**
jump to the buffer readout, the freeze board, the permit queue · **?** toggle
the shortcut dialog, **Esc** close it. Every control is a real `<button>`,
`<input type="range">` or `role="option"` row with a visible focus ring, and an
`aria-live="polite"` region announces the buffer status, queue days and freeze
count in words as well as colour.

The page embeds the same sample export as `fixtures/` (without `author` fields)
in `<script type="application/json" id="sample-data">` and re-implements the
same library logic inline, so the numbers on screen match the CLI byte for
byte.

---

## 6. Customer-value impact

Every unit of WIP the drum cannot absorb is inventory: no changelog entry, no
customer outcome, no revenue. That is the U15 pattern — pull-request volume up
many-fold while customer-facing output stays flat.

The tool attacks that in three moves:

1. **Measure honestly.** The beat is derived, never asserted, and labelled
   `low` confidence when fewer than eight merges back it. Promises about flow
   time are made in the only unit the constraint understands.
2. **Freeze the bottom quartile.** The lowest-FPI streams are the least
   customer-linked and the farthest from done — parking them converts
   constraint capacity from inventory into shipped, customer-linked outcomes.
   `freedBeats` and `queueDaysAfterFreeze` make the trade visible instead of
   rhetorical.
3. **Route the freed capacity.** Permits go customer-linked first, with the
   oldest value link and the smallest slice, and each carries a slice ceiling
   that keeps the first PR under the review threshold. That both shortens
   time-to-customer for the work that pays and curbs the heavy-tail PR regime
   that carries the highest defect-escape rate.

What to expect after running it week over week:

* queue time in front of review falls as frozen streams leave the buffer;
* the share of pull requests over one reviewer pass declines, because the slice
  ceiling caps the first release of every stream;
* value-linked streams finish first and show up in the changelog the week they
  merge;
* when the buffer drops to green, the rope slack turns positive and the permit
  queue starts issuing — the constraint has moved and the numbers say so.

Re-run weekly. When the constraint moves (a different station becomes the
limit), the drum moves with it and the tool follows without changing anything
but the input export.

---

## 7. Non-goals and privacy

* **Never ranks or names people.** There is no per-author aggregation anywhere.
  Author fields may exist in a raw export; `stripIdentity()` removes every
  identity-shaped key (`author`, `login`, `actor`, `user`, `by`, `reviewer`,
  `assignee`, …) before any other processing, and a test asserts a deep scan of
  every output finds none of them and none of the fixture login strings.
* **No author-level statistics.** No regression, no significance test, no
  within-person comparison. The two spiral rules are fixed thresholds over a
  single PR's own commit timeline and a single stream's own PR-size sequence.
* **No login, no persistence, no network calls, no build step.** The CLI is
  zero-dependency Node ESM; the page is one self-contained file.
* **No hand-entered fields.** Everything comes from a PR/issue export.

---

## 8. How it complements the neighbouring tools

| tool | does | this tool |
| --- | --- | --- |
| #11 `batch-spiral-probe` | within-author statistical test of review wait → next-PR size, with a rope size ceiling | no author analysis and no regression: fixed, documented thresholds over one PR's own timeline (`wait-growth`) and one stream's own size sequence (`stream-escalation`), used only as a ranking input and a slicing hint |
| #7 `review-cliff-gauge` | locates the Kingman utilisation cliff | takes the constraint rate as given and acts on the other side of the equation: caps in-flight work (rope), freezes the bottom quartile, issues start permits |
| #8 `bounce-cause-pareto` | why PRs bounce for lacking a full kit | never reads review comments or kit completeness; works on stream flow state only (remaining steps, age, dependencies, value link) |
| #9 `feature-sunset-clock` | retires shipped features | freezes unstarted and in-flight streams *before* they ship |
| #10 `approval-drift-audit`, #12 `correction-to-check` | post-approval diffs and review-correction mining | neither touches WIP limits or release pacing |

---

## 9. Files

| path | role |
| --- | --- |
| `cli.mjs` | thin argv + file wrapper; `--help`, `--demo`, `--format`, `--out` |
| `lib/dbr.mjs` | pure library: `parsePrExport`, `stripIdentity`, `computeDrum`, `computeBuffer`, `buildStreamGroups`, `buildStreams`, `detectSpirals`, `scoreStreams`, `selectFreezeSet`, `computeRope`, `analyze`, `renderText`. No I/O, no clock |
| `index.html` | self-contained interactive simulator |
| `test.mjs` | `node --test` acceptance suite (13 groups) |
| `fixtures/prs-export.json` | 20 pull requests over six weeks, nine merged inside the trailing window, nine open across eight streams, every record carrying an `author.login` the tool must strip |
| `fixtures/issues-export.json` | active streams, dependency edges, `customerLink`s and four `queue:ready` issues |
| `fixtures/dbr-config.json` | the default configuration verbatim |
| `fixtures/expected-summary.md` | the fixture's expected output in prose |

```
node --test tools/dbr-release-rope/test.mjs
node tools/dbr-release-rope/cli.mjs --demo --format text
```
