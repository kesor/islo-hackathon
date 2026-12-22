# DBR WIP Freezer

Freeze the lowest-priority open work, protect the review or validation
constraint, and release prepared work when the constraint has room for it.
The CLI and offline board read the same snapshot format and calculate the
same recommendation. The tool reports a plan for the current snapshot.

## Run it

Use Node.js 20 or later and run these commands from the repository root.

```sh
node tools/dbr-wip-freezer/cli.mjs --demo
node tools/dbr-wip-freezer/cli.mjs --demo --json
node tools/dbr-wip-freezer/cli.mjs snapshot.json --freeze-ratio 0.25 --buffer-size 5
node tools/dbr-wip-freezer/cli.mjs - --json < snapshot.json
node tools/dbr-wip-freezer/cli.mjs --help
node --test tools/dbr-wip-freezer/test.mjs
```

With no input the CLI runs both demo snapshots. JSON mode writes an array
for the demo and an object for a single snapshot. The `constraint.current`
and `constraint.afterFreeze` entries contain the signal, available slots
and ordered release candidates.

Open [index.html](index.html) directly from disk or serve it as a static
file. Select a demo or open a snapshot JSON file. Tab moves between controls,
and the arrow keys, Home and End adjust the freeze slider. Set the buffer
target to experiment with release pacing. Enter a delivery rate to model
lead time at that rate, or clear the override to use the observed rate.

## Snapshot input

Feed the CLI or board a JSON export from your existing repository, tracker,
CI and customer systems. The fields are machine-readable facts from those
systems. The tool calculates age, readiness and rank from the facts.

| Field | Source and interpretation |
| --- | --- |
| `name`, `asOf` | Name and UTC timestamp of the export, for example `2026-12-01T09:00:00Z`. |
| `constraint.stage`, `constraint.bufferSize` | The measured constraint for this scope (`review` or `validation`) and the whole-item buffer target from team configuration. |
| `flow.windowDays`, `flow.constraintCompleted` | The whole-day observation window ending at `asOf` and the number of work units that cleared the constraint in that window, from review or validation events. |
| `flow.delivered.value`, `flow.delivered.failure`, `flow.delivered.unclassified` | Deliveries during the same window, from customer validation or release records joined to their originating demand. Supply a count for each category. |
| `items[].id`, `title`, `kind`, `openedAt` | Stable work ID, display title, artifact kind (`branch`, `pr`, or `epic`) and UTC opening timestamp. Keep one representative per work unit. For example, join a branch to an open PR by head ref and use the PR as the representative. An epic can represent the unit when the export is scoped to epics. |
| `items[].stage` | `backlog` for work that can be released, `upstream` for work started before review, `review` or `validation` at those stages, `frozen` for started work already paused, or `closed` for completed items retained in an export. |
| `items[].customer` | Optional `{ "ref": "...", "demand": "value" }` from an existing support, CRM or product request linkage. Use `failure` for fixes to value previously delivered and `unclassified` when a link exists but demand type is unknown. Omit the object when there is no link. |
| `items[].verification` | Optional `{ "ref": "...", "status": "passed" }` from a CI check or an acceptance artifact. Use `ready` for a runnable acceptance check and `pending` or `failed` for incomplete evidence. |

See [before.json](fixtures/before.json) for a complete example. Use the
same scope and work unit for WIP, constraint departures and delivery counts
so that the buffer and rate calculations use comparable units. Team-wide
observations and work artifacts are sufficient input.

## Freeze, drum, buffer and rope

1. **Rank.** A customer link plus a ready or passed verification artifact
   makes a full kit. Full-kit work ranks first, followed by customer-linked
   work, work with verification only, and work with neither. The oldest
   item wins a readiness tie, then stable ID breaks an exact tie. Value
   and failure demand stay visible in both the queue and delivery counts.
2. **Freeze.** Round the ratio times open started work (active plus already
   frozen) to the nearest item. Already-frozen items satisfy the target
   first. Propose freezing eligible upstream items from the bottom of the
   ranking. Protect work in review and validation and report any remaining
   shortfall. Frozen items stay frozen when the target is lowered.
3. **Drum and buffer.** The drum is the selected constraint. The report
   shows its observed departures per day. Buffer commitments are items at
   that stage plus active work still upstream of it, including review when
   validation is the constraint. Work beyond the constraint has already
   cleared the buffer. Frozen items are outside active commitments.
4. **Rope.** Free slots equal the buffer target minus commitments, with
   a floor of zero. Release the smaller of the free-slot count and the
   full-kit backlog count, taking items in priority order. A zero result
   yields `HOLD`. A departure frees a slot once the buffer is filled.
   Use the current signal for the current state and the projected signal
   after applying the freeze. Recompute with a fresh snapshot after work
   moves to `upstream`, where it counts as committed.

The lead-time calculator divides active WIP by the observed end-to-end
delivery rate, or by the entered override, to estimate days at that rate.
Both projections within the same snapshot use the same rate. A zero
delivery rate leaves the estimate unavailable. These are steady-flow
approximations using snapshot WIP as a proxy for average active WIP.

| Demo | Active WIP | Deliveries/day | Estimated lead time | Current rope |
| --- | ---: | ---: | ---: | --- |
| Before freeze | 8 | 8 ÷ 14 | 14 days | `HOLD` |
| Before freeze, applying the two proposed freezes | 6 | 8 ÷ 14 | 10.5 days | `HOLD` after freeze |
| Later snapshot with the two freezes applied | 5 | 10 ÷ 14 | 7 days | `RELEASE 2` |

## CRT and TOC

**R20** leaves new starts unpaced. The rope ties starts to open buffer
slots. **R21** and **R22** leave engineers without shared direction and
without a chosen queue. The readiness rank supplies a queue grounded in
linked customer demand and verification. That addresses **E44** and
**E45**, which feed **E40** when teams start work product did not ask for.
The freeze addresses already-started inventory. By reducing this queue
pressure, the intervention aims to weaken the wait-to-batching loop in
which unrelated additions (**U5**) enlarge PRs (**U2**), making review
slower. See the [Current Reality Tree](../../index.html) and the
[direction and release mechanism](../../research/frt-candidates.md#direction-and-a-release-mechanism-owner-16-december-2026).

Goldratt's Critical Chain sequence freezes open projects, prepares a full
kit, and staggers new work at the constraint's pace. The TOC goal is
customer outcomes that contribute to sales and retention. Delivery counts
pace work and estimate lead time. The value-demand split shows how much
delivery answers customer demand versus repairing earlier failures.
Customer validation and downstream outcome data determine the contribution
to Throughput. See the [customer requests proposal](../../research/frt-candidates.md#count-the-customer-requests-answered-not-the-pull-requests-owner-20-december-2026)
and [throughput versus PR volume](../../research/notes-throughput-vs-prs.md).

## Maintain the offline board

The committed HTML embeds the model and the demo fixtures for direct use
over `file://`. After editing either source, refresh the embedded data
with `node tools/dbr-wip-freezer/sync-board.mjs`. The test suite checks
that the embedded model and fixtures match the CLI.
