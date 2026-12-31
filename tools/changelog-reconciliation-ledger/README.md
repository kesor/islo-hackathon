# Changelog Reconciliation Ledger

Compare dated changelog claims with first-parent Git inventory, without people attribution or network access. C19's missing customer linkage and R13's unpaced starts can turn local output into inventory (E50/E51) while customer throughput lags (U15). Release-level unclaimed merges and phantom claims make that gap visible; surviving claims and same-file rework expose potential failure demand. These are signals for investigation, not proof of customer outcomes or causal defects.

## Run

Requires Node.js 18 or later; no dependencies. From the repository root:

```sh
git log --first-parent --numstat --date=iso-strict > git-log.txt
node tools/changelog-reconciliation-ledger/bin/ccl.mjs --log git-log.txt --changelog CHANGELOG.md --window-days 14 --format json
node tools/changelog-reconciliation-ledger/cli.mjs --demo
node tools/changelog-reconciliation-ledger/cli.mjs --demo --json
node --test tools/changelog-reconciliation-ledger/test.mjs
```

Use `--format md` or `--format html` and optionally `--out path`; `--help` lists options. Open `index.html` directly for an offline interactive report with a demo and local file inputs. Input files never leave the browser.

## Interpretation and conventions

- A release heading at Markdown levels 1–3 must contain an ISO date (`YYYY-MM-DD`); its bucket ends at 23:59:59.999 UTC that day and begins immediately after the previous release date. The earliest bucket includes all earlier history. A heading containing `Unreleased` creates an open-ended final bucket; otherwise it is added when newer commits exist. Headings must have unique dates.
- Each list item containing a PR reference (`#123`) or hexadecimal SHA of at least seven characters is one claim; multiple references in that item may match multiple commits. A claim matches commits in its own bucket by PR number in the commit message or SHA prefix. Matching is local to the supplied first-parent log. A cited item with no match is phantom; uncited items are ignored. Duplicate claim bullets count separately. Claimed is the number of matched bullets; unclaimed is the number of commits matched by no bullet, so they need not sum to merged.
- A matched claim has churn if any matched commit is followed strictly later, through the inclusive window endpoint, by a commit whose message contains `fix`, `fixes`, `fixed`, `revert`, `reverted`, `reverts`, `hotfix`, or `hotfixes` and whose numstat contains an identical file path. Rework can fall in a later release. Churn counts affected claims once; surviving equals claimed minus churn. A fix can itself be unclaimed inventory. An incomplete log or a recent commit with an incomplete observation window can undercount rework.
- Exact paths are used, including Git's displayed rename notation; rename tracking, uncited customer changes, ambiguous identifiers, semantic causality, and changes omitted by the supplied Git log are not resolved. Use complete history and consistent release dates. Merge commits with no numstat cannot have file overlap detected. A claim is a changelog assertion, not verified customer value.
