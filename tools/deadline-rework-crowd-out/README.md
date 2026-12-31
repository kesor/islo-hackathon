# Deadline Rework Crowd-Out Ledger

This ledger connects a commitment's calendar constraint to failure demand. C19 identifies the missing link between work and customer outcomes; R13 describes unpaced starts. Rework consumes capacity inside a deadline window (E50/E51), potentially displacing customer value and leaving throughput unrealized (U15). A flag is a prompt to investigate, not proof of lost revenue or a measure of individual performance.

## Run

Node.js 18 or newer; no packages needed. Generate a standard, non-merge log, then run:

```sh
git log --no-merges --numstat > /tmp/ledger-log.txt
node tools/deadline-rework-crowd-out/cli.mjs --log /tmp/ledger-log.txt --commitments commitments.json --releases releases.json --format json > ledger.json
node tools/deadline-rework-crowd-out/cli.mjs --demo
node --test tools/deadline-rework-crowd-out/test.mjs
```

Use `--log -` for stdin, `--format md` for a Markdown table, `--json` for JSON, and `--threshold 0.25` to change the risk cutoff. `--help` lists options. Exit status 2 means at least one commitment is flagged, 0 means none, and 1 means bad input; the demonstration deliberately exits 2. Open `index.html` locally and load the JSON output. No data leaves the browser.

Commitments are a JSON array, for example `[{"id":"checkout","kind":"feature","start_ts":"2024-01-01T00:00:00Z","deadline_ts":"2024-01-05T23:59:59Z","tracker_key":"ABC-1"}]`. Alternatively omit `--commitments` and use existing `Commitment: checkout` and `Deadline: 2024-01-05T23:59:59Z` trailers together in a commit body; that commit's timestamp is the start. Use explicit time zones for reproducibility. Optional releases are a JSON array of timestamps, or objects like `{"commitment_id":"checkout","ts":"2024-01-05T12:00:00Z"}`. Unkeyed timestamps apply to every commitment; keyed marks apply only to that ID. Missing applicable release evidence produces null (unknown), not a negative claim. A release mark is evidence of timing, not proof that a particular change was included.

## Counting rules and limitations

The window includes both timestamp endpoints and counts inclusive UTC calendar dates. Commits are ordered by timestamp then SHA. A commit whose message contains the ID or tracker key establishes value files and contributes additions plus deletions. A later commit within the same window is failure when it touches an established file and its subject begins with fix, hotfix, revert, or rollback, has a `Fixes:` or `Reverts:` SHA trailer, or all of its files are already established files. Only touched established files contribute failure lines. Binary numstat entries count as zero lines. Overlapping commitments may count the same work; substring links, filename subsets, renames, and subject conventions are imperfect proxies. Inspect the source evidence before acting. Identity headers are ignored and never emitted.

Crowd-out share is failure lines / (value + failure lines), or zero with no lines. Window consumed is distinct UTC dates with failure commits / inclusive window dates. A row is at risk when failure lines are positive and its crowd-out share meets the threshold; absence of a flag does not mean a commitment shipped. The median is over commitment shares, rounded to six decimal places. Release timestamps and window accounting do not establish causation or measure actual capacity spent.
