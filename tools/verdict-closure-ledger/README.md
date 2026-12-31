# Verdict Closure Ledger

C19 leaves customer outcomes untraced, while R13, E50 and E51 reward local output and U15 shows that more PRs need not produce customer value or revenue. This ledger connects released value to a subsequent measured hypothesis verdict and keeps repair demand visible. Use open verdicts to focus the constraint on reading outcomes before starting more work. A measured verdict is evidence of a closed learning loop, not proof of revenue or causal impact.

## Run

Requires Node.js 20 or newer; no dependencies or network. From the repository root:

```sh
node tools/verdict-closure-ledger/cli.mjs --demo
node tools/verdict-closure-ledger/cli.mjs --demo --json
node tools/verdict-closure-ledger/bin/vcl.mjs --git git-log.txt --tracker tracker.json --releases releases.json --outcomes outcomes.csv --window-days 30 --format json --out report.json
node --test tools/verdict-closure-ledger/test.mjs
```

`--help` lists options. Formats are `json` (default), `md`, and `html`; without `--out`, output goes to stdout. Exit codes: 0 success, 2 usage or file access, 3 malformed data. `--demo` supplies fixture paths, which individual input flags can override. Open `index.html` directly to explore its built-in sample, or load/drop a JSON report; `--format html --out report.html` embeds a report in the same offline viewer. Arrow keys move through release rows, Enter reveals open IDs, and the button switches to hypothesis rows. Text and screen-reader labels accompany the chart.

## Data and interpretation

* Git log records start with `commit <hex SHA>` and contain `Refs: #1 #2` and `Release: <tag>` trailers. Records without a release are ignored. Referenced tracker issues labeled `value` count once per issue per release; any commit referencing a `repair` issue counts once as a repair and contributes no value, even if it also references value. Unknown issue references are ignored. Release tags must exist in the release file.
* Tracker is an array, or an object with an `issues` array. Each issue has a numeric `id`, string `labels`, optional `hypothesis_id` and `verdict_due` (YYYY-MM-DD). Value without a hypothesis ID uses its issue ID so missing linkage remains visible. Other tracker fields are ignored. Releases are an array, or an object with a `releases` array, of unique `tag` and YYYY-MM-DD `date` objects.
* Outcomes CSV has headers `hypothesis_id,read_date,metric,observed,threshold,direction`. Dates are YYYY-MM-DD, numbers are finite, and direction is `up`, `higher`, `>=`, `down`, `lower` or `<=`. Quoted CSV fields are supported. Confirmed means observed meets or exceeds the threshold for upward directions, or meets or falls below it for downward directions; otherwise the reading refutes. The earliest eligible reading per hypothesis and release is used; same-day ties sort by metric and reading fields. The real analytics export shape still needs confirmation.
* Only readings on or after release and within the inclusive window (default 30 days) close the verdict. Both confirmed and refuted readings close it. Pre-release and late readings do not. `pending` means the window has not elapsed; otherwise it is `no_reading`. To keep reports reproducible, the as-of date is the latest release or outcome date, not the current clock. `overdue` means an open item's due date is earlier than that as-of date. This as-of convention can lag reality if exports are stale.
* Closure rate is value items with a verdict divided by released value items; unrealised value is the open item count. Failure demand share is repair commits divided by value items plus repair commits: these are different units and the share is a workload proxy, not a financial measure. Empty denominators produce zero. Multiple value items may share a hypothesis and are counted separately. A value issue referenced in multiple releases is counted in each release. No individual or person metrics are generated.
