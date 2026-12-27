# Expected output on the bundled fixtures (sanity anchor)

Run it yourself:

```
node tools/dbr-release-rope/cli.mjs --demo --format text
```

Every number below is derived from `fixtures/prs-export.json`,
`fixtures/issues-export.json` and `fixtures/dbr-config.json` with the default
configuration and no `--now` flag (the observation clock is the maximum
timestamp in the export, `2025-06-30T00:00:00Z`). Nothing here is asserted
verbatim by the test suite — the tests assert the invariants, this file is the
narrative.

## Data shape

| group | count | note |
| --- | --- | --- |
| merged inside the trailing 28 days | 9 | one per day, offsets 1..25 days before the clock |
| merged before the window | 2 | #412 and #413, 40 and 35 days ago; they set the 6-week span |
| open, non-draft (in flight) | 9 | across 8 streams |
| closed issues | 2 | ISLO-101, ISLO-102 (the pre-window work) |
| open issues | 11 | 6 active streams + 1 unlinked stream, 4 `queue:ready` |

Every pull request in the export carries an `author.login` field. The tool
strips it at parse time; no output contains it.

## Before the freeze — the system as it is

```
DRUM    0.321 merges/day   (9 merges / 28.0d, confidence ok)
        median merge 2.00d · p75 review wait 2.40d
        rework rounds: small 0.33 · medium 0.50 · large 0.00
BUFFER  40.4 queue days vs 4.8 target = 8.43x   [RED]
ROPE    length 1 stream · active 8 · slack -5
```

* `drum.mergesPerDay = 9/28 = 0.321428571…`. The constraint finishes one
  review-to-merge cycle every ~3.1 days. Nine merges in the window clears the
  eight-merge confidence bar, so `confidence` is `ok`.
* `buffer.inFlightBeats = 13.00`: nine open pull requests, each worth
  `1 + expectedReworkRounds(sizeClass)` = 1.33 (small) or 1.50 (medium).
* `buffer.targetDays = 2.0 × p75(2.40) = 4.8` days. `40.4 / 4.8 = 8.43x` —
  the queue in front of the constraint is more than eight times the time
  buffer the constraint needs. Red.
* `rope.lengthStreams = floor(0.3214 × 5) = 1`. Six active streams will
  remain after the freeze, so slack is `1 − 6 = −5`: no start permit can be
  issued.

## The freeze — bottom quartile, guards honoured

`targetCount = round(0.25 × 8) = 2`. Streams are ranked by Finish Priority
Index (lowest first):

| rank | stream | FPI | status | why |
| --- | --- | --- | --- | --- |
| 1 | `pr#438` | 26.7 | **frozen** | unlinked PR, no customer link, reviewed once, CI red, 8 days old |
| 2 | `ISLO-118` | 36.5 | **finish-line — skipped** | carries an approved, CI-green PR (#437) |
| 3 | `ISLO-136` | 37.9 | **frozen (substitute)** | customer-linked but 2 remaining steps and CI red |
| 4 | `ISLO-138` | 38.8 | active | un-reviewed, CI still pending |
| 5 | `ISLO-129` | 41.7 | active | 2 remaining steps, 9 days old |
| 6 | `ISLO-121` | 45.8 | **dependency-pinned — skipped** | 3 open dependents (ISLO-136, ISLO-138, ISLO-139) |
| 7 | `ISLO-139` | 47.5 | active | 1 remaining step, 300-line PR |
| 8 | `ISLO-134` | 54.2 | **dependency-pinned — skipped** | 1 open dependent (ISLO-129); 1 step from done |

* `ISLO-118` sits inside the freeze band (rank 2 of 8) but holds an approved,
  CI-green pull request, so the finish-line guard refuses to park it. The next
  lowest eligible stream, `ISLO-136`, is frozen in its place and a note is
  emitted in `report.warnings`.
* `ISLO-121` and `ISLO-134` are `dependency-pinned`: other open issues list
  them in `dependsOn`, so parking them would stall downstream streams. They
  appear in `freeze.excludedByGuard`.
* `freeze.freedBeats = 1.50 + 1.50 = 3.00` beats returned to the constraint.
  Both frozen pull requests are `medium`, so each is worth `1 + 0.5` beats.
* `buffer.queueDaysAfterFreeze = (13.00 − 3.00) / 0.3214 = 31.1` days. The
  buffer drops from 8.43x to 6.48x of target — still red, which is the honest
  answer: a 25% freeze does not fix a queue this far over the line, it is the
  first step of the five focusing steps.

## Spirals — two flags, both on `ISLO-121`, never on a person

* **wait-growth** — PR #439 recorded 90 additions when review was requested and
  carries 260 now: `(260 − 90) / 90 = 1.889`, well past the 0.25 threshold.
* **stream-escalation** — `ISLO-121`'s newest PR (#439, 275 changed lines) is
  more than 1.5x the median of its earlier PR (#440, 90 lines).

Both flags set `batchCreep = 1` on `ISLO-121`, which costs it 7.5 FPI points
and, together with `wipDrag = 0.5` for holding two open pull requests, pushes
it 3.75 points further down. It only survives the freeze because three other
streams depend on it.

## Rope and start permits — nothing may start

`slack = 1 − 6 = −5`, so `permits` is empty and `rope.nextTrigger` names the
stream whose completion unlocks the next start:

```
nextTrigger = { streamKey: "ISLO-134", remainingSteps: 1, expectedDays: 3.11 }
```

`ISLO-134` has the highest FPI and the fewest remaining steps (one: its CI is
red after an approval). Against the rope arithmetic it needs three beats of
drum time, recorded as `expectedDays = 1 / 0.3214 = 3.11` days. Four
`queue:ready` issues wait behind it (ISLO-140, ISLO-150, ISLO-142, ISLO-141 —
customer-linked first, then smallest estimated slice, then oldest `readySince`).
If the freeze valve were opened further or the drum were faster, the first
permit would go to `ISLO-140`, with a slice ceiling of
`round(180 × 1.5) = 270` lines.

## The simulation — what changes when you move a knob

| change | drum | buffer | freeze | rope |
| --- | --- | --- | --- | --- |
| baseline | 0.321 | 40.4d red | 2 frozen, −3.00 beats | slack −5, 0 permits |
| `targetFlowDays = 14` | 0.321 | 40.4d red | 2 frozen | rope length 4, slack −2, still 0 permits |
| `freezeFraction = 0` | 0.321 | 40.4d red | 0 frozen, 0 beats freed | slack −7 |
| `freezeFraction = 0.5` | 0.321 | 40.4d red | 4 frozen, 5.83 beats freed → 22.3d after | slack −3 |
| drum override 1.0 | 1.000 | 13.0d red | 2 frozen | rope length 5, slack −1 |

The point of the board is that the *constraint's* beat is the only number that
moves anything else. Nothing in this fixture asks a reviewer to work faster at
a non-constraint, and nothing ranks a person.
