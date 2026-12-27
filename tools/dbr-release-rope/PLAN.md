# Implementation Claim & Plan: `dbr-release-rope`

- **Issue:** #dbr-release-rope (https://github.com/kesor/islo-hackathon/issues/20)
- **Title:** [micro-tool] dbr-release-rope: DBR Release Rope: Constraint-Paced WIP Freeze & Start-Permit Board
- **Branch Mutex:** `tool/dbr-release-rope`
- **Claimed At:** 2026-12-27T13:56:34Z
- **Claimed By Run:** `run_fe77f2bd849c41eb8c20ef550a256ae5`

## Specification

# DBR Release Rope: Constraint-Paced WIP Freeze & Start-Permit Board

- **Slug:** `dbr-release-rope`
- **Title:** DBR Release Rope: Constraint-Paced WIP Freeze & Start-Permit Board
- **Spec Run:** `run_1b8c7014f35242039bdaad5d58a04860`
- **Repository:** `kesor/islo-hackathon`
- **CRT Nodes:** `[object Object]`, `[object Object]`, `[object Object]`, `[object Object]`, `[object Object]`, `[object Object]`, `[object Object]`, `[object Object]`, `[object Object]`

## TOC Mechanism & Causal Mapping

```json
{
  "principle": "Goldratt's Five Focusing Steps + Critical Chain ('stop starting, start finishing') applied to the review/merge station, which is the repository's constraint. The tool never asks anyone to work faster at a non-constraint; it subordinates releases (starts) to the constraint's measured pace and buys immediate capacity by freezing the lowest-value bottom quartile of in-flight work.",
  "drum": "The constraint is the human review-to-merge station. Its beat is derived, not assumed: drumRate (merges per day) = PRs merged in the trailing drumWindowDays (default 28 calendar days) / observed days; medianMergeDays and p75ReviewWaitDays are computed over the same window. Confidence is labelled 'low' if fewer than 8 merges are in the window. Everything else in the tool is expressed in this unit.",
  "buffer": "The queue in front of the constraint is treated as a time buffer, not as a backlog. inFlightBeats = sum over open non-draft PRs of (1 + expectedReworkRounds(sizeClass)), where expectedReworkRounds is the mean number of CHANGES_REQUESTED review rounds observed for merged PRs of the same size class (small <=100 lines, medium <=400, large >400; global mean as fallback, 0 if no history). bufferQueueDays = inFlightBeats / drumRate. bufferTargetDays = bufferMultiplier (default 2.0) * p75ReviewWaitDays. Status: green <= 1.0x target, amber <= 1.5x target, red > 1.5x target. Buffer is reported before and after the freeze so the capacity returned is visible.",
  "rope": "ropeLengthStreams = floor(drumRate * targetFlowDays) (default targetFlowDays = 5) is the maximum number of concurrently in-flight WIP streams the constraint can absorb without lengthening queue time (Little's Law: WIP = throughput * flow time). ropeSlack = ropeLengthStreams - activeStreamsAfterFreeze. Start permits are issued only up to max(0, ropeSlack), drawn from ready-but-unstarted issues (label queue:ready, no open linked PR) ordered by customer-link first, then smallest estimated slice, then oldest readySince, then key. Each permit carries sliceCeilingLines = round(medianMergedPrSize * sliceCeilingMultiple (1.5)), i.e. the largest first slice a stream may release so it fits the constraint buffer. When slack <= 0 no permits are issued and nextTrigger names the stream whose completion (or the number of beats) must occur first.",
  "freeze": "Goldratt CCPM release protocol: stopping new starts alone is too slow, so the bottom ~25% of active streams are frozen immediately to return in-system capacity to the constraint. Each active stream (grouped by linkedIssue key; unlinked PRs become their own 'pr#<n>' stream) receives a Finish Priority Index (FPI, 0-100) from six transparent, stream-scoped signals, never from people: finishDistance = 1/(1+remainingSteps) (weight .35; remainingSteps counts an un-reviewed PR, an un-approved PR, and a non-green CI state); agePressure = min(1, oldestOpenAgeDays / (2*medianMergeDays)) (weight .15, starvation rescue); blockingImpact = min(1, openDependents/3) from issue dependsOn (weight .20); valueLink = 1 when the issue carries a customerLink hypothesis/metric (weight .15); batchCreep penalty = 1 when wait-growth >= 25% or the stream escalated >= 50% PR size (weight .075); wipDrag penalty = 1 - 1/openPrCount, i.e. multiple open PRs on one stream (weight .075). FPI = 100 * sum(weight_i * score_i) / sum(weights). Freeze candidates are the lowest-FPI streams, count = max(1, round(freezeFraction * activeStreams)) with freezeFraction default 0.25, subject to two guards: a stream holding an approved, CI-green PR is 'finish-line' and is never frozen; a stream with open dependents is 'dependency-pinned' and is never frozen. The next-lowest eligible stream is substituted and a note is emitted. Output reports freedBeats and bufferQueueDaysAfterFreeze = (inFlightBeats - freedBeats) / drumRate.",
  "batch_spiral": "Per-stream, never per-author. (a) wait-growth: growthRatio = (pr.additions - additionsAtReviewRequest) / max(1, additionsAtReviewRequest) from the per-PR commit timeline, flagged when >= waitGrowthThreshold (0.25); (b) stream-escalation: newest PR in a stream >= (1 + streamEscalationThreshold (0.5)) * median size of the stream's earlier PRs, flagged when the stream has >= 2 PRs. Both feed the FPI batchCreep penalty and are reported in a spirals[] evidence list. This is a deterministic threshold rule over stream artifacts, not a statistical author-level test.",
  "evaporating_cloud": "Conflict: 'we must start everything now to ship faster' vs 'the review station can only finish drumRate PRs per day'. Resolution: starts are a permit-gated resource whose supply equals the constraint's beat, so starting less is how the system ships more; the freeze list makes the trade explicit and machine-computed instead of a judgement call."
}
```

## Customer Value Link

Every unit of WIP that the drum cannot absorb is inventory that produces no changelog entry, no customer outcome and no revenue - the U15 pattern where engineering PR volume rose 28x while customer-facing changelog entries plateaued. By (1) measuring the constraint's real beat, (2) freezing the bottom quartile of in-flight streams (which are typically the least customer-linked and farthest from done) and (3) routing the freed capacity to the high-FPI, customer-linked streams and to ready issues with the oldest value-link, the tool shortens time-to-customer for the work that actually pays, reduces the review queue that inflates every PR's latency, and curbs the heavy-tail 240-line PR regime that carries the highest defect-escape rate. Freezing is not cancellation: frozen streams are parked with their work intact and re-admitted through the permit queue when buffer occupancy drops below the green line, so the customer-value pipeline is paced, not starved.

## Inputs and Fixtures

```json
{
  "inputs": [
    {
      "flag": "--prs <path>",
      "required": true,
      "schema": "JSON array in `gh pr list --json` shape plus timeline fields: {number, title, state: MERGED|OPEN|CLOSED, isDraft, createdAt, reviewRequestedAt, firstHumanReviewAt, approvedAt, mergedAt, additions, deletions, changedFiles, labels[], linkedIssue|null, timeline[{type: committed|reviewed|ci, at, additions?, state?, conclusion?}], author?{login}}. The author field may exist in raw exports but MUST be dropped at parse time and never appear in any output or log line.",
      "provenance": "`gh pr list --state all --json number,title,state,isDraft,createdAt,mergedAt,additions,deletions,changedFiles,labels,author,body` enriched with review/commit/CI timeline events; or an equivalent GitHub API export. No hand-entered fields."
    },
    {
      "flag": "--issues <path>",
      "required": false,
      "schema": "JSON array of {number, key, title, state: open|closed, labels[], dependsOn[keys], customerLink|null{hypothesis, metric}, readySince, estimatedLines|null}. Supplies stream grouping for queued work, dependency edges, and the customer-value link.",
      "provenance": "`gh issue list --json number,title,state,labels,body` plus a project-field export; dependsOn parsed from issue links. Optional - if omitted, unlinked issues simply do not appear as start candidates."
    },
    {
      "flag": "--config <path>",
      "required": false,
      "schema": "JSON object: {freezeFraction: 0.25, targetFlowDays: 5, bufferMultiplier: 2.0, drumWindowDays: 28, waitGrowthThreshold: 0.25, streamEscalationThreshold: 0.5, sliceCeilingMultiple: 1.5, readyLabel: 'queue:ready', weights: {finishDistance: 0.35, agePressure: 0.15, blockingImpact: 0.20, valueLink: 0.15, batchCreep: 0.075, wipDrag: 0.075}}. Every knob is optional and falls back to these defaults.",
      "provenance": "A committed repository file; no interactive input required."
    },
    {
      "flag": "--now <iso>",
      "required": false,
      "schema": "ISO timestamp overriding the observation clock. Default: the maximum timestamp present anywhere in the PR export, so results are bit-reproducible from the data alone.",
      "provenance": "Explicit flag or derived."
    }
  ],
  "fixtures": [
    {
      "path": "tools/dbr-release-rope/fixtures/prs-export.json",
      "description": "14 PRs spanning a 6-week window ending 2025-06-30T00:00:00Z, with full review/commit/CI timelines. Composition: 9 PRs merged inside the trailing 28-day drum window on 9 distinct days (drumRate = 9/28 = 0.321 merges/day; 3 of them with a CHANGES_REQUESTED round so reworkFactor is non-trivial); 5 OPEN PRs across 4 active streams: ISLO-118 (one PR at 92 lines, review-requested 6 days ago, approved + CI green => finish-line guard fires), ISLO-121 (two open PRs, one of which grew from 90 to 260 additions after reviewRequestedAt => wait-growth spiral), ISLO-129 (single small PR, no customerLink, un-reviewed 9 days => natural freeze candidate), ISLO-134 (single PR blocking a dependsOn from ISLO-129), and PR #438 with linkedIssue null (becomes stream 'pr#438', valueLink 0). Every PR record carries an author.login field that the tool must strip."
    },
    {
      "path": "tools/dbr-release-rope/fixtures/issues-export.json",
      "description": "Issues covering the active streams plus 3 ready-but-unstarted issues labelled queue:ready (ISLO-140 with a customerLink, ISLO-141 without, ISLO-142 estimatedLines 480) and dependsOn edges so blockingImpact and 'dependency-pinned' guards are exercised. Also includes ISLO-150 with a customerLink and no open PR."
    },
    {
      "path": "tools/dbr-release-rope/fixtures/dbr-config.json",
      "description": "The default configuration object verbatim (freezeFraction 0.25, targetFlowDays 5, bufferMultiplier 2.0, drumWindowDays 28, the six FPI weights and the two spiral thresholds), so the fixture and the documented default in README cannot drift apart."
    },
    {
      "path": "tools/dbr-release-rope/fixtures/expected-summary.md",
      "description": "Human-readable narrative of the fixture's expected output (drum ~0.32 merges/day, buffer status computed, which 2 of 8 active streams are frozen, which are excluded by guards, 0 permits issued while over rope, nextTrigger naming the finish-line stream). Used as a sanity anchor, not asserted verbatim."
    }
  ]
}
```

## CLI Contract

```json
{
  "entrypoint": "node tools/dbr-release-rope/cli.mjs",
  "pure_library": "tools/dbr-release-rope/lib/dbr.mjs exports the pure functions (parsePrExport, stripIdentity, computeDrum, computeBuffer, buildStreams, scoreStreams, selectFreezeSet, computeRope, detectSpirals, analyze) with zero filesystem or clock access; cli.mjs is a thin argv/file wrapper. Dependencies: node:fs, node:path, node:url only for the CLI; node:test + node:assert for tests.",
  "invocations": [
    "node tools/dbr-release-rope/cli.mjs analyze --prs fixtures/prs-export.json --issues fixtures/issues-export.json --config fixtures/dbr-config.json --format json",
    "node tools/dbr-release-rope/cli.mjs analyze --prs fixtures/prs-export.json --format text",
    "node tools/dbr-release-rope/cli.mjs analyze --prs p.json --now 2025-07-01T00:00:00Z --freeze-fraction 0.3 --target-flow-days 4 --buffer-multiplier 1.5 --out report.json",
    "node tools/dbr-release-rope/cli.mjs --help"
  ],
  "flags": {
    "--prs <file>": "required; PR export JSON",
    "--issues <file>": "optional; issues export JSON",
    "--config <file>": "optional; config JSON",
    "--now <iso>": "optional; observation clock override",
    "--freeze-fraction <0..0.5>": "optional; overrides config.freezeFraction",
    "--target-flow-days <n>": "optional; overrides config.targetFlowDays",
    "--buffer-multiplier <n>": "optional; overrides config.bufferMultiplier",
    "--format <json|text>": "default json",
    "--out <file>": "optional; write the report instead of stdout",
    "--help": "usage text, exit 0"
  },
  "exit_codes": {
    "0": "analysis completed (warnings may be present in report.warnings)",
    "2": "usage error, unknown flag, or unparseable/missing required JSON",
    "3": "inputs parsed but contained zero PR records"
  },
  "json_report_shape": {
    "generatedAt": "ISO string = --now or max timestamp in data",
    "window": "{start, end, days}",
    "drum": "{mergesPerDay, mergesInWindow, observedDays, medianMergeDays, p75ReviewWaitDays, globalReworkRounds, sizeClassRework, confidence: ok|low}",
    "buffer": "{inFlightBeats, queueDays, targetDays, ratio, status: green|amber|red, inFlightBeatsAfterFreeze, queueDaysAfterFreeze}",
    "rope": "{lengthStreams, activeStreams, activeStreamsAfterFreeze, slack, permitsIssued, queuedStreams, sliceCeilingLines, nextTrigger: {when, streamKey, remainingSteps, expectedDays}|null}",
    "freeze": "{fraction, targetCount, frozenCount, candidates: [{streamKey, title, fpi, status: freeze|finish-line|dependency-pinned, reasons: [..], openPrNumbers: [..], freedBeats}], freedBeats, excludedByGuard: [{streamKey, reason}]}",
    "streams": "[{streamKey, title, fpi, remainingSteps, openPrNumbers, oldestOpenAgeDays, batchCreep, signals: {finishDistance, agePressure, blockingImpact, valueLink, batchCreep, wipDrag}, valueLinked, blockedBy: [..], frozen: bool, status}] sorted by fpi desc then streamKey asc",
    "spirals": "[{streamKey, type: wait-growth|stream-escalation, evidence: {prNumber?, additionsAtReviewRequest?, finalAdditions?, growthRatio?, sizes?}}]",
    "permits": "[{streamKey, title, why, sliceCeilingLines, readySinceDays}]",
    "warnings": "[strings; e.g. missing timestamps skipped, low drum confidence, no eligible freeze candidates]",
    "identity_guarantee": "No key or value anywhere in the report may contain author identity; test asserts a deep key scan finds none of author/login/actor/user/by."
  },
  "text_output": "<= 30 lines: drum line, buffer gauge with ratio and status word, rope line with slack, numbered FREEZE list with FPI and freed beats, START PERMITS list or the nextTrigger sentence, spiral warnings, and a closing line stating bufferQueueDays before vs after freeze.",
  "determinism": "All sorting has a total-order tie-break (streamKey asc; pr number asc). No Date.now() is used unless --now is absent and the dataset has no timestamps, in which case an explicit warning is emitted. Same inputs => byte-identical --format json output.",
  "panel_style": "Not applicable; this section is the CLI contract."
}
```

## Interactive HTML UI Spec

```json
{
  "file": "tools/dbr-release-rope/index.html - one self-contained file, inline CSS + inline JS, no external scripts, styles, fonts or CDN URLs; the sample fixtures are embedded as a JSON script tag (id=\"sample-data\") so the page works over file:// with zero build.",
  "purpose": "A live DBR simulator: change the rope length, buffer multiplier or freeze fraction and see buffer-days in front of the constraint and the start-permit count recompute instantly.",
  "layout": [
    "Header: three big readouts - DRUM (merges/day), BUFFER (queueDays vs targetDays with a text status word green/amber/red and a zoned bar), ROPE (active streams vs rope length with slack sign).",
    "Freeze board (left, main): stream rows sorted by FPI, each row shows stream key, title, an FPI bar with numeric value, open PR count, the oldest-open age, remaining steps, and chips for value-link / blocking / batch-creep / finish-line / dependency-pinned / FROZEN. Roving tabindex; Enter/Space toggles the focused stream's frozen state and immediately recalculates buffer-days after freeze.",
    "Simulator panel (right): range sliders for targetFlowDays (1-14), bufferMultiplier (1-4, step 0.1), freezeFraction (0-0.5, step 0.05), plus a numeric drum override. Each change re-runs the same lib/dbr.mjs logic inlined into the page and updates all readouts.",
    "Bottom: START PERMIT queue - one row per permitted queued stream with its slice ceiling and the reason it leads, or, when slack <= 0, a single 'next trigger' sentence naming the stream whose completion unlocks the next start.",
    "Banner unobtrUSive footnote: 'Ranks streams, never people. Author fields are stripped at load.'"
  ],
  "keyboard": [
    "Tab/Shift+Tab: normal focus order across sliders, buttons and the stream list",
    "ArrowUp / ArrowDown: move the focused stream row",
    "Space or Enter: toggle freeze on the focused stream",
    "F: apply 'Freeze bottom 25%' to the current freezeFraction",
    "R: reset manual overrides back to the computed freeze set",
    "1 / 2 / 3: jump focus to the buffer readout, the freeze board, the permit queue",
    "?: toggle the shortcut help dialog (Esc closes)",
    "Every interactive element is a real <button>, <input type=range> or role=\"option\" row with a visible focus ring; no mouse-only affordance."
  ],
  "accessibility": "aria-live=\"polite\" status region announces 'Buffer status red, 11.2 queue days, 2 streams frozen'; status is always conveyed with words as well as colour; all sliders have <label> and aria-valuetext; contrast >= 4.5:1.",
  "sample_data": "The embedded JSON is identical in shape to fixtures/prs-export.json, fixtures/issues-export.json and fixtures/dbr-config.json (can be copy-pasted from the fixtures by the implementing agent). Author fields are omitted from the embedded copy to make the identity guarantee visible.",
  "non_goals": "No login, no persistence, no network calls, no per-person display, no build step."
}
```

## Acceptance Tests

1. ```json
{
  "name": "determinism",
  "assert": "Running analyze twice on the three fixtures with the same --now produces byte-identical --format json output."
}
```
2. ```json
{
  "name": "identity_never_leaks",
  "assert": "Fixtures intentionally include author.login on every PR; a deep scan of the JSON report (keys and string values) finds no author/login/actor/user key and no fixture login string; the text report contains none either."
}
```
3. ```json
{
  "name": "drum_rate_math",
  "assert": "On the fixture (9 merges inside the trailing 28 calendar days, max timestamp 2025-06-30T00:00:00Z), drum.mergesPerDay === 9/28 within 1e-9 and drum.confidence === 'ok'; a variant fixture with 4 merges yields confidence 'low'."
}
```
4. ```json
{
  "name": "buffer_occupancy_little_law",
  "assert": "buffer.inFlightBeats equals the sum over open non-draft PRs of (1 + expectedReworkRounds(sizeClass)) and buffer.queueDays === inFlightBeats / drum.mergesPerDay within 1e-6; status thresholds are green<=1.0x, amber<=1.5x, red>1.5x targetDays; drumRate 0 yields queueDays null, status 'red' and a warning, not a crash or NaN in JSON."
}
```
5. ```json
{
  "name": "freeze_picks_bottom_quartile_with_guards",
  "assert": "8 active streams, freezeFraction 0.25 => targetCount 2; the two lowest-FPI streams among eligible streams are frozen; the stream holding an approved + CI-green PR is reported as finish-line and never frozen even though its FPI is low; a stream with an open dependent is reported dependency-pinned and never frozen; the substitution is reflected in freeze.candidates and a warning/notes entry."
}
```
6. ```json
{
  "name": "freeze_returns_capacity",
  "assert": "buffer.queueDaysAfterFreeze === (inFlightBeats - freeze.freedBeats) / drum.mergesPerDay within 1e-6 and freedBeats equals the frozen streams' 1 + expectedRework contribution; with freezeFraction 0 no stream is frozen and queueDaysAfterFreeze equals queueDays."
}
```
7. ```json
{
  "name": "rope_and_permits",
  "assert": "rope.lengthStreams === floor(drum.mergesPerDay * targetFlowDays); when activeStreamsAfterFreeze >= lengthStreams then rope.slack <= 0, permits.length === 0 and rope.nextTrigger names the highest-FPI, fewest-remaining-steps stream; when slack > 0, permits.length === min(slack, queuedStreams) and the first permit is the customer-linked queue:ready issue with the oldest readySince."
}
```
8. ```json
{
  "name": "spiral_detection_thresholds",
  "assert": "The fixture PR that grew 90 -> 260 additions after reviewRequestedAt is reported as wait-growth with growthRatio ~1.89; a PR that grew 100 -> 120 (20%) is not; a stream with PR sizes 120 then 300 is flagged stream-escalation while 120 then 150 is not; flagged streams carry batchCreep 1 and a lower FPI than an otherwise identical unflagged stream."
}
```
9. ```json
{
  "name": "freeze_fraction_bounds_and_rounding",
  "assert": "freezeFraction 0.25 on 5 eligible streams yields round(1.25)=1 candidate; freezeFraction 0 yields none; freezeFraction 0.5 on 3 eligible yields 2; freezeCount never exceeds the eligible count and never exceeds activeCount."
}
```
10. ```json
{
  "name": "empty_and_malformed_inputs",
  "assert": "An empty PR array exits 3 with a message; a missing --prs flag, an unknown flag, or a JSON file containing invalid JSON exits 2; PRs with null createdAt or null mergedAt are skipped into warnings rather than producing NaN; a dataset with only merged PRs yields 0 active streams, 0 freeze candidates and a note, exit 0."
}
```
11. ```json
{
  "name": "cli_formats",
  "assert": "`--help` exits 0 and prints usage containing 'analyze', '--prs' and '--freeze-fraction'; `--format text` output contains 'DRUM', 'BUFFER', 'ROPE' and 'FREEZE' headings; `--format json` output is parseable by JSON.parse; `--out` writes the same bytes it would have printed."
}
```
12. ```json
{
  "name": "html_self_contained_and_accessible",
  "assert": "index.html contains no 'http://' or 'https://' reference, no <script src>, and no <link rel=stylesheet>; it contains the embedded sample-data JSON block, at least one <input type=\"range\">, an aria-live region, and a keydown handler covering 'f', 'r' and 'ArrowUp'/'ArrowDown'; a headless regex check confirms the embedded JSON parses and produces a non-empty streams array when fed to the library logic."
}
```
13. ```json
{
  "name": "no_person_level_aggregation",
  "assert": "Searching the entire source tree of the tool for author/login grouping shows the identifier is referenced only in the strip/ignore path; lib.dbr.buildStreams and scoreStreams take no author argument; output.permits and output.streams contain only streamKey/title/PR numbers and numeric signals."
}
```

## Additional Spec Fields

### one_liner

Measures the review/merge constraint's drum beat from PR history, converts the open-PR queue into a time buffer, freezes the bottom ~25% of active WIP streams to return capacity to the constraint immediately, and paces every new start through a rope-length-limited permit queue.

### differentiation_from_tracked

1. #11 batch-spiral-probe runs a within-author statistical test of review wait -> next-PR size with a rope size ceiling. This tool performs no author-level analysis and no statistical regression: it applies fixed, documented thresholds to a single PR's own commit timeline (wait-growth) and to a stream's PR size sequence (stream-escalation) purely as a ranking input and release-slicing hint.
2. #7 review-cliff-gauge locates the Kingman utilisation cliff. This tool takes the constraint rate as given (drum beat) and acts on the other side of the equation: it caps in-flight work (rope), freezes the bottom quartile, and issues start permits.
3. #8 bounce-cause-pareto analyses why PRs bounce for lacking a full kit. This tool does not inspect review comments or kit completeness; it operates on stream-level flow state (remaining steps, age, dependencies, value link).
4. #9 feature-sunset-clock retires shipped features. This tool freezes unstarted/in-flight streams before they ship.
5. #10 approval-drift-audit and #12 correction-to-check address post-approval diffs and review-correction mining; neither touches WIP limits or release pacing.

### file_layout

1. tools/dbr-release-rope/README.md
2. tools/dbr-release-rope/cli.mjs
3. tools/dbr-release-rope/lib/dbr.mjs
4. tools/dbr-release-rope/index.html
5. tools/dbr-release-rope/test.mjs
6. tools/dbr-release-rope/fixtures/prs-export.json
7. tools/dbr-release-rope/fixtures/issues-export.json
8. tools/dbr-release-rope/fixtures/dbr-config.json
9. tools/dbr-release-rope/fixtures/expected-summary.md

### readme_outline

1. Title + one-liner
2. The CRT causal chain it breaks: C2/R20/R21 unpaced starts -> WIP rises above the review/merge constraint's beat -> U2 queue wait rises -> U5 authors batch more while waiting -> heavy-tail PRs slow review further -> E40/E51 unreviewed inventory with flat customer output (U15). Injection point and why freezing beats merely stopping new starts.
3. Goldratt & TOC principles: Five Focusing Steps, subordination, Drum-Buffer-Rope, Critical Chain 'stop starting, start finishing', Little's Law (WIP = throughput x flow time), the 25% freeze protocol.
4. What it measures, with the exact formulas for drum beat, buffer-days, FPI and its six weights, freeze guards, rope length and permit ordering, and the two spiral thresholds.
5. CLI usage, flags, exit codes, report shape, and a worked example on the fixtures.
6. HTML simulator: how to open, what each control does, keyboard shortcuts.
7. Customer-value impact: converting constraint capacity from inventory to shipped, customer-linked outcomes; what to expect after running it (shorter queue time, fewer heavy-tail PRs, faster value-link turnaround); how to re-run weekly as the constraint moves.
8. Non-goals and privacy: never ranks or names people; author fields are stripped; ranks streams only.
9. How it complements #7, #8, #9, #10, #11, #12 and does not duplicate them.

<!-- factory-spec-run: "run_1b8c7014f35242039bdaad5d58a04860" -->
