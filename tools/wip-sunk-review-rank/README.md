# WIP Sunk-Review Rank

A local decision aid for a Drum-Buffer-Rope freeze. Rank open PR streams by how much of their estimated review capacity has already been consumed; freeze the bottom share and move the rest toward landing. The stranded-minutes total makes the cost of the proposed freeze visible. It is a recommendation, not an automatic action or a measure of people.

R20 and R21 describe unpaced starts and competing WIP; E40 is growing PR inventory. With too much open work, authors may add to waiting batches (U2), and larger batches can worsen review delays (U5). Releasing less work and protecting streams with review already invested can free the review constraint to finish work and deliver customer value. The rank does not itself establish that a PR delivers value, and sunk effort alone is not a reason to continue work that is obsolete or blocked; apply product and dependency judgment before freezing.

## Run

Requires Node.js, no packages or network:

```sh
node tools/wip-sunk-review-rank/cli.mjs --demo
node tools/wip-sunk-review-rank/cli.mjs --demo --json
node tools/wip-sunk-review-rank/cli.mjs path/to/streams.json --share 0.25 --json
node tools/wip-sunk-review-rank/cli.mjs --help
node tools/wip-sunk-review-rank/src/rank.mjs path/to/streams.json 0.25
node --test tools/wip-sunk-review-rank/test.mjs
```

The lower-level command always emits JSON; both commands use exit 2 for usage errors and 1 for invalid input or unreadable files. Open `index.html` directly in a browser to load a JSON file or the embedded sample. All processing stays local.

## Input and calculation

Use the included `fixtures/streams.json` as the schema. Generate this snapshot from existing PR/review artifacts; no extra engineer forms are required. It has an ISO date or UTC timestamp `as_of`, a positive `median_review_minutes_per_round`, and a `streams` array. Each stream has a unique string `id`, `state` (`open` or `landed`), ISO date or UTC timestamp `created_at` no later than `as_of`, nonnegative `sunk_review_minutes`, and nonnegative estimated `remaining_rounds`. Date-only values mean midnight UTC. Supply estimates from historical review rounds or an existing forecast, and document their source in your pipeline. They are not measured future work; comparable inputs and a representative median matter. Landed records are validated but excluded.

Remaining minutes = remaining rounds × median minutes per round. Completion = sunk / (sunk + remaining); zero sunk gives 0, including when both are zero. Sort ascending by completion, then newest creation time first, then ID. Freeze `floor(open_count × freeze_share)` streams (default 0.25; share between 0 and 1 inclusive). Stranded minutes are the sum of their sunk minutes. The JSON result includes stream-level IDs and calculations only; author and reviewer fields in input are ignored. Do not put personal information into stream IDs.
