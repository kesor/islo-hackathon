# Batch-Spiral Probe: Within-Author Test of Review Wait -> Next-PR Size (U1->U5->U2) with Rope Size Ceiling

CRT: U1, U1a, U5, U2, C2, E7, E8, E11, R20, R21, E40, U15.

## Mechanism and customer value

Test the unverified U1→U5→U2 branch (research/branches.md §2): regress each PR's log size on log T1 wait of the same author's preceding PR with author fixed effects. Hash author IDs in memory, use only for demeaning and discard. Report pooled elasticity, bootstrap 95% CI and spiral_confirmed, inconclusive or no_spiral. Fit a two-component lognormal mixture to distinguish rising median batching from the ~240-line agent-output tail (Minh et al. MSR 2026). Count scope creep where commits after review request touch top-level paths absent from original diff. If confirmed, derive a DBR new-PR size ceiling and T1 target that keeps predicted size near baseline median, reducing setup costs at the review constraint.

Optional CHANGELOG/release notes compare monthly median size and PR volume with customer-facing entries; flag E40/U15 overproduction when size and volume rise while entries are flat. Report projected lead-time days returned to customer-facing throughput.

## Contract

Node >=20, zero dependencies. Inputs: GitHub PR timeline JSON with created, request/ready, first non-author review and merge timestamps, additions/deletions, changed_files, commit timestamps and paths, author login; optional git log --numstat fallback, changelog/release JSON, and agent author regex used only to tag regime. Pure lib.mjs exports pairPrs, withinAuthorElasticity, bootstrapCI, fitTwoRegimes, scopeCreep, deriveRope, overproduction.

`node tools/batch-spiral-probe/cli.mjs --prs <file.json> [--git-log <numstat.txt>] [--changelog <file>] [--agent-pattern <regex>] [--min-pairs 30] [--bootstrap 1000] [--seed 42] [--format json|md|html] [--out <path>]`

JSON: verdict, pairs_used, elasticity, ci95 [lo,hi], regimes {main:{share,median_lines},tail:{share,mean_lines}}, diagnosis batching|agent_tail|both|neither, scope_creep_rate, rope {size_ceiling_lines,t1_target_hours,projected_lead_time_days_saved}, overproduction {flag,size_trend,changelog_entries_per_month}, monthly [{month,median_size,p90_size,median_t1_h,pr_count}]. Exit 0 no_spiral/inconclusive, 2 confirmed, 1 input error. No login, hash or per-author output; suppress aggregates with fewer than five contributing authors.

Offline tools/batch-spiral-probe/index.html loads JSON via file picker or drop. Provide verdict/CI whisker, de-meaned binned log scatter and fitted line/rope band, two-regime histogram, monthly median/p90/T1/count/changelog small multiples, scope-creep tile and rope recommendation. Keys 1–5 focus panels, ? opens help; accessible light/dark colors; no individual view.

## Fixtures and acceptance

spiral.json: 400 PRs, planted elasticity ~0.35, rising median and post-request creep; confirmed, elasticity within 0.1 and CI excludes zero; exit 2. agent-tail.json: stable median, 15% ~240-line tail and no link; no_spiral or inconclusive, agent_tail, share 0.10–0.20, mean 180–300. healthy.json: short T1, flat size and creep <0.05; no_spiral/neither. CHANGELOG.sample.md has flat customer entries and makes spiral overproduction flag true.

Fewer than --min-pairs is inconclusive; fewer than five authors suppresses elasticity. Rope ceiling <= baseline 75th percentile and deterministic for fixed seed. Count only post-request commits touching new top-level paths. Recursively scan JSON, MD, HTML for author identifiers and fields. Offline fixture rendering without network; node --test tools/batch-spiral-probe/tests/*.test.mjs passes; boxes/, root index.html and GUIDE.html untouched.
