# Demand Mix Control Chart

A local, aggregate view of whether the failure-demand share of merged work changed after a pre-registered intervention. The tool reads existing git commit messages or a machine-readable history; it does not score people or require extra filing.

## Use

Requires Node.js; no packages. From the repository root:

```sh
node tools/demand-mix-control-chart/cli.mjs --demo
node tools/demand-mix-control-chart/mix-chart.mjs --git /path/to/repo --since 2026-01-01 --change 2026-04-27 --json --html report.html
node tools/demand-mix-control-chart/cli.mjs --history history.json --change 2026-04-27
node --test tools/demand-mix-control-chart/test.mjs
```

`--help` lists options. `--demo` uses the seeded shift fixture. Open `index.html` directly for an offline interactive demo or load a local history JSON array with `date`, `subject`, `body`, and optionally `sha`. Dates with offsets are converted to UTC. For reproducibility, regenerate fixtures with `node tools/demand-mix-control-chart/fixtures/generate.mjs` and the standalone interface with `node tools/demand-mix-control-chart/build-ui.mjs`. CLI errors exit 2; completed analyses exit 0 regardless of verdict.

## Method and interpretation

A subject starting with `revert` or `fix`, or a body containing “This reverts commit”, denotes failure demand; all other commits are value demand. A `Customer-Outcome: ...` body line marks linkage independently of demand class. The unlinked share uses value commits as its denominator, across the supplied history. This is a proxy for traceability, not evidence of a realized outcome. Commit conventions and incomplete history can bias results; non-merge commits are not equivalent to pull requests or customer outcomes.

Weeks start Monday UTC. A change on Monday starts the post period that week; otherwise the partially exposed week is excluded from both periods. Eight populated baseline weeks and eight populated post weeks are required; insufficient baseline and too-early verdicts take precedence over checking baseline stability. The pooled baseline failure share is the frozen center; each week's three-sigma p-chart limits use that center and that week's count, clipped to 0–100%. A baseline share of 0 or 100%, any baseline point outside its limits, or eight consecutive calendar weeks strictly on the same side of the center makes the baseline unstable. Post-change signals use the same rules, with runs reset at the intervention and gaps or points on the center breaking a run. Empty weeks are not plotted. A detected signal identifies a change in the observed series, not proof that the intervention caused it; a non-detection is not proof of no effect. Small counts produce wide limits. Pre-register the change before examining the result, and check context before acting.

The exported HTML contains only weekly aggregates, dates, verdict and summaries, without subjects, authors or hashes. The browser processes selected data locally. The bundled demo is synthetic.

## Theory of Constraints

R13's unpaced starts can increase repair inventory (E50/E51) while activity obscures customer throughput (U15). Separating failure from value demand makes that mix visible before and after a deliberate change; C19's missing outcome linkage appears as the unlinked value share. Use the signal to investigate whether scarce capacity is moving toward customer outcomes, then validate those outcomes with customers rather than equating commit volume with revenue.
