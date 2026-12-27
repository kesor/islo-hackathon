# Exemplar Quarantine Radar — quarantine the workaround before the agent copies it

`exemplar-quarantine` measures **what the repository teaches** and gates **what an incoming diff
copies**. It censuses the code corpus for workaround exemplars, detects whether a machine check
already guards each class, measures whether the corpus is compounding week over week from
`git log -p`, and refuses a diff that adds another copy of an unguarded exemplar **before a
reviewer is asked to look at it**.

- **CRT nodes:** `C20` (agents copy workarounds present in the repo) → `C21` (the imitation
  surface: the files that carry them) → `E10` (exemplars compound week over week) → `U13`
  (failure demand inside review) → `E11` (defects escape to customers).
- **Unit of measure:** patterns, directories, files, diffs, weeks, shared outcomes. Never a
  person: `git log -p` Author/Commit identity lines are dropped at parse time and no author,
  email, login or username ever enters an output (enforced by an acceptance test).

```bash
node tools/exemplar-quarantine/cli.mjs --demo
```

```
════════════════════════════════════════════════════════════════════════
 1 · CORPUS CENSUS
════════════════════════════════════════════════════════════════════════
Exemplar Quarantine Radar — corpus census (CRT C20 → E10 → E11)
repo fixtures/sample-repo · evaluated_on 2026-01-15
9 files scanned · 13 exemplar instances · 5 patterns · 4 teaching · 1 exception(s) (1 expired)

TEACHING EXEMPLARS (unguarded, imitated by agents today)
  pattern                  inst files  net/wk  alternative
  loose-any                   3     3  +0.167  Model the boundary with `unknown` + a parse/schema function.
  sleep-synchronization       3     3  +0.083  Await the real signal (event, condition variable, promise-returning API, or clock-injected scheduler).
  suppression-directive       3     3  +0.083  Fix the underlying diagnostic or add a justified config-level exception with an expiry.
  unowned-todo                2     2  +0.083  Reference an issue (`TODO(#412): ...`) or attach `until=YYYY-MM-DD`.

GUARDED (a machine check already catches these)
  swallowed-error           2 inst · guards: package.json, tests/guards/no-empty-catch.test.mjs

REJECTED GUARD CANDIDATES (a mention is not a guard)
  unowned-todo            tests/guards/todo-note.test.mjs — no assertion token

COMPOUNDING (last 12 weeks): +9 added / -3 removed = +6 net (+0.5/wk) ▲ compounding
CRT OVERLAY PREVIEW: C20=4 teaching patterns · C21=6 files carrying them · E10=+0.5 net exemplars/week (compounding)

DECAY CLOCK: 1 expired exception(s) force a fresh decision
  sleep-synchronization at src/util/sleep.mjs:5 — expired 2025-06-30 (legacy vendor throttle)

════════════════════════════════════════════════════════════════════════
 2 · DIFF GATE (a PR that copies three exemplars)
════════════════════════════════════════════════════════════════════════
Exemplar Quarantine Radar — diff gate
diff fixtures/sample-diff-copy.patch · repo fixtures/sample-repo · fail_on quarantine
VERDICT: QUARANTINE (2 quarantined · 0 advisory · 1 informational)

ADDED-LINE FINDINGS (only + lines inside hunks are evaluated)
  src/agents/newFlow.ts:1  [quarantine] suppression-directive  // @ts-ignore
      copied from 3 file(s), e.g. src/agents/loop.ts
  src/agents/newFlow.ts:2  [quarantine] loose-any  const v: any = readInput();
      copied from 3 file(s), e.g. src/agents/loop.ts
  src/agents/newFlow.ts:6  [info] swallowed-error  } catch (e) {}
      copied from 2 file(s), e.g. src/agents/loop.ts
      guarded by package.json, tests/guards/no-empty-catch.test.mjs

REMEDIES (three exits: codify the check, adopt the alternative, or time-box an exception)
  [codify-check] loose-any — Hand off a codify-check record to #12 so the class becomes machine-caught and stops being taught.
  [use-alternative] loose-any — Model the boundary with `unknown` + a parse/schema function.
  [scoped-exception] loose-any — Time-box the copy; the expiry forces a fresh decision on 2026-01-29.
  …

exit 1

OTHER SAMPLE DIFFS
  fixtures/sample-diff-clean.patch → PASS · 0 finding(s) · exit 0 at fail-on=quarantine
  fixtures/sample-diff-warn.patch → WARN · 1 finding(s) · exit 0 at fail-on=quarantine

════════════════════════════════════════════════════════════════════════
 3 · COMPOUNDING & CRT OVERLAY SIDECAR
════════════════════════════════════════════════════════════════════════
Exemplar Quarantine Radar — CRT overlay sidecar (xq.overlay.v1)
evaluated_on 2026-01-15
  C20  [alert]      4 unguarded teaching patterns        Workarounds the corpus currently teaches
       loose-any, sleep-synchronization, suppression-directive, unowned-todo
  C21  [alert]      6 files carrying teaching exemplars  Imitation surface an agent can read and copy
       9 files scanned · 13 exemplar instances
  E10  [alert]    0.5 net exemplars/week                 Net exemplar compounding per week
       9 added / 3 removed over 12 weeks · trend compounding
  E11  [alert]      2 quarantined copies                 Copies caught before review
       2 quarantined copies · 0 advisory · 1 informational in fixtures/sample-diff-copy.patch · verdict quarantine
diagram nodes found: C20, C21, E10, E11 · missing: none
```

---

## 1. What it does — the five focusing steps at the corpus, not at people

1. **Identify the constraint.** Human reviewer attention at the review station (`U1` / `T2`).
   Empirical anchor: 52 of 55 multi-start tracker items bounced on review change requests
   (`E15 → U13`); every repeated correction class consumes scarce constraint capacity.
2. **Exploit the constraint.** Never spend a reviewer round on a correction class a machine can
   catch *and that the repository currently teaches*. The gate runs at diff time, before review
   is requested, so `T1` is not spent on rework that `T2` would otherwise absorb.
3. **Subordinate everything else.** The gate is scoped to the repository's **own measured
   exemplar corpus** — files, lint config, guard tests and `git log -p`. Zero manual filing, no
   new forms, no per-person data. Agents get an explicit quarantine manifest as input instead
   of implicit imitation.
4. **Elevate the constraint.** Every quarantined exemplar is retired through one of three exits:
   - **codify-check** — hand a `xq.codify-check.v1` record to **#12** so the class becomes
     machine-caught forever;
   - **use-alternative** — adopt the documented compliant alternative;
   - **scoped-exception** — record a time-boxed `xq-allow: <pattern> until=YYYY-MM-DD reason="…"`
     whose expiry (§4, the decay clock) forces a fresh decision.
5. **Repeat.** The census recomputes weekly; `E10` (net exemplars/week) is the scoreboard and
   the goal is to drive it **negative**.

### Why this is Throughput, not local output

Shipping more agent PRs is overproduction (`E40`, `E51`): CodeRabbit's internal PR volume rose
28× while the customer-facing changelog peaked at 38/month and revenue growth stayed flat
(`notes-throughput-vs-prs.md`). Little's Law (`W = L / λ`) says that pushing more arrivals (λ)
into a fixed review capacity (μ) only grows the queue (`U1`, `U2`/`U5`) and the batch sizes that
inflate defect escape (`E11`). Goldratt's local-optima trap is exactly that move: maximising a
non-constraint station. This tool subordinates *arrivals* to the constraint: it lowers the
arrival of **rework** (failure demand, `U13`) instead of raising the arrival of PRs, so the same
reviewer capacity converts into shipped, defect-light change that actually reaches a customer
(`U15` closes). Every quarantined exemplar is one less recurring customer-facing regression
class and one less review round between a change and the outcome it serves.

## 2. The CRT causal chain this tool serves

```
C20  agents copy workarounds present in the repository
 │     (C2: agents lower the cost of starting work; an unguarded
 │      workaround in the tree is an exemplar with no counter-signal)
 ▼
C21  imitation surface: the files that currently carry unguarded exemplars
 │     (src/agents, src/legacy, src/api, src/payments, src/util in the fixture)
 ▼
E10  exemplars compound: +9 added / -3 removed over 12 weeks = +6 net (+0.5/wk)
 │
 ▼
U13  failure demand inside review — "52 of 55 multi-start items bounced on
 │    review change requests"; each round spends the constraint twice
 ▼
E11  defects escape to customers through copied workarounds that no reviewer
      or gate inspected
```

**Where the tool intervenes:** it cuts at `C20`/`C21` (stop teaching the workaround) and
measures `E10` (is the corpus compounding?) — the only node upstream of both `U13` and `E11`
that a repository can change without asking anyone to work faster.

### Boundary with #12 (`correction-to-check`)

| | #12 Correction-to-Check Codifier | `exemplar-quarantine` |
| --- | --- | --- |
| Input | human **review comment text** | the **code corpus** + the incoming **diff** |
| When | after a reviewer has already spent a round | **before** review is requested |
| Does | synthesises lint/AST/test checks from corrections | measures the imitation surface, gates copies, emits handoff records |
| Output | a check that blocks the correction class | `gate` verdict, quarantine manifest, `xq.codify-check.v1` **handoffs for #12**, CRT overlay sidecar |

This tool never reads review text and never synthesises checks. It produces the handoff that
#12 can consume — so the loop closes: *copy caught → codify-check → check blocks the class
forever → the pattern stops being taught*.

## 3. CLI

```bash
node tools/exemplar-quarantine/cli.mjs census  --repo <dir> [options]
node tools/exemplar-quarantine/cli.mjs gate    --repo <dir> --diff <file> [options]
node tools/exemplar-quarantine/cli.mjs overlay --census <file> [--gate <file>] [--diagram <file>]
node tools/exemplar-quarantine/cli.mjs demo [--json]      # alias: --demo
node tools/exemplar-quarantine/cli.mjs --help
```

| Option | Meaning |
| --- | --- |
| `--repo <dir>` | source tree (required for `census` and `gate`). Default include extensions `js,mjs,cjs,jsx,ts,tsx,py`; `.git`, `node_modules`, `dist`, `build`, `coverage`, `*.md`, `*.min.*` excluded |
| `--history <file>` | raw output of `git log -p --since=12.weeks > history.patch` |
| `--diff <file>` | unified diff (`PR patch` or `git diff origin/main...HEAD`) |
| `--rules <file>` | `{"patterns":[{id,title,regex,flags?,in_comment?,globs?,guard_rule_names?,guard_test_regex?,assertion_tokens?,alternative,remediation,alternative_example?,eslint_selector?}]}` — an existing `id` replaces the built-in, a new `id` appends |
| `--include <csv>` | replace the include globs/extensions, e.g. `ts,tsx` or `**/*.rs` |
| `--teach-instances <n>` / `--teach-files <n>` | teaching thresholds (defaults 2 / 2 — the fixture contract sets `unowned-todo` at 2 instances / 2 files as teaching) |
| `--window-weeks <n>` | history window for the compounding rate (default 12) |
| `--fail-on quarantine\|warn\|never` | gate blocking level (default `quarantine`) |
| `--now <iso>` | evaluation instant: fixes the exception decay clock and makes `--json` byte-identical |
| `--emit-check <file>` | (census) write the CI step + eslint selectors + quarantine manifest |
| `--out <file>` | write the JSON document to a file |
| `--json` | exactly one JSON document on stdout; diagnostics on stderr |
| `--diagram <file>` | boxes-and-arrows diagram JSON; only node ids are read, the file is never mutated |

**Exit codes:** `0` ok · `1` gate findings at or above `--fail-on` · `2` usage/IO error.
`--fail-on warn` blocks on **any** finding (including guarded-pattern `info`), `quarantine`
blocks only on copies of teaching exemplars, `never` never blocks.

### `census` JSON (`xq.census.v1`)

`patterns[]` `{id,title,instances,files,exceptions,expired_exceptions,guarded,guard_refs,
guard_ref_details,rejected_guards,teaching,introduced_recent,removed_recent,net_new_per_week,
alternative,remediation,eslint_selector,globs,in_comment}`, `directories[]`
`{path,instances,patterns[],teaching_patterns[],expired_exceptions}`, `compounding`
`{window_weeks,commits_recent,introduced,removed,net,net_per_week,trend,weekly[]}`, `totals`
`{files_scanned,instances,exceptions,expired_exceptions,teaching_patterns,teaching_instances,
unguarded_files,guarded_patterns}`, `instances[]` `{pattern,path,line,text}`, `exceptions[]`
`{pattern,path,line,until,reason,text,expired}`.

- **teaching** = `!guarded && instances >= --teach-instances && files >= --teach-files`.
- **trend** = `net_per_week > 0.25 → compounding`, `< -0.25 → shrinking`, otherwise `flat`.
- Order is deterministic: patterns by `instances desc, id asc`; instances by `path, line`.

### `gate` JSON (`xq.gate.v1`)

`{verdict, diff, fail_on, counts:{quarantine,warn,info,total}, exit_code, new_instances:[
{pattern,path,line,text,severity,guard_refs}], copied_from:[{pattern,count,files,sample_path}],
remedies:[{pattern,kind,detail,snippet}]}`.

- Only `+` lines **inside hunks** are evaluated, at their real new-file line numbers from the
  `@@ … +start,count @@` header. Removed lines and context lines never produce findings.
- `severity`: `quarantine` (teaching pattern), `info` (guarded pattern — an existing check
  already enforces it), `warn` (unguarded but below the teaching thresholds).
- `verdict`: `quarantine` if any quarantine finding, `warn` if any finding at all, else `pass`.
- `remedies`: one block per finding pattern — `codify-check` (teaching patterns only, a
  `xq.codify-check.v1` handoff JSON for #12), `use-alternative`, `scoped-exception`
  (`xq-allow: <pattern> until=<today+14d> reason="…"`).

### `overlay` JSON (`xq.overlay.v1`)

Reads a census JSON (and optionally a gate JSON and a diagram) and emits
`{schema:"xq.overlay.v1", overlays:[{target,badge,label,value,unit,detail,source,captured_at}],
crt_nodes_found[], crt_nodes_missing[], diagram_validated}`.

| target | value | source |
| --- | --- | --- |
| `C20` | unguarded **teaching pattern** count | `census.patterns` |
| `C21` | distinct **files** carrying teaching exemplars (the imitation surface) | `census.totals.unguarded_files` |
| `E10` | net exemplars per week + trend | `census.compounding` |
| `E11` | copies quarantined in the analysed diff (only with `--gate`) | `gate` |

If `--diagram` is supplied, `crt_nodes_found` / `crt_nodes_missing` validate the four target ids
against the diagram's `nodes[]` (reads `id`, `header`, `key`, `label`, `entity`, `source.id`, so
both a synthetic `{"nodes":[{"id":"C20"}]}` and a real `boxes/diagram-*.json` work). Missing
nodes are **warnings on stderr**, exit code stays 0, and overlays for absent nodes are dropped.
The diagram file is **never mutated** (a test compares its sha256 before and after).

Merging is an explicit, opt-in step on your side:

```js
// merge-overlay.mjs — opt-in; the radar never writes a diagram
import { readFileSync, writeFileSync } from 'node:fs';
const overlay = JSON.parse(readFileSync('overlay.json', 'utf8'));
const byTarget = new Map(overlay.overlays.map((o) => [o.target, o]));
const diagram = JSON.parse(readFileSync('boxes/diagram-crt.json', 'utf8'));
for (const node of diagram.nodes) {
  const target = node.header ?? node.source?.id ?? node.id;
  if (byTarget.has(target)) node.overlay = { ...byTarget.get(target) };
}
writeFileSync('boxes/diagram-crt.json', JSON.stringify(diagram, null, 2) + '\n');
```

## 4. Detection rules

**Built-in catalog** (5 patterns):

| id | matches | in comment? | globs | guards looked for |
| --- | --- | --- | --- | --- |
| `suppression-directive` | `eslint-disable*`, `@ts-ignore`, `@ts-expect-error`, `# type: ignore`, `# noqa`, `// nolint` | yes | js/ts/py | `no-inline-config`, `@typescript-eslint/ban-ts-comment` |
| `swallowed-error` | `catch (e) {}`, `.catch(() => {})`, `except: pass` | no | js/ts/py | `no-empty`, `no-empty-pattern` |
| `unowned-todo` | `TODO`/`FIXME`/`HACK` without `(#123)`, `#123`, `owner=`, `until=YYYY-MM-DD` | yes | js/ts/py | — (needs a guard test) |
| `sleep-synchronization` | `await new Promise(… setTimeout …)`, `setTimeout(resolve`, `sleep(100)`, `time.sleep(1)` | no | js/ts/py | `no-restricted-syntax`, `no-restricted-globals` |
| `loose-any` | `: any`, `as any`, `<any>` | no | ts/tsx | `@typescript-eslint/no-explicit-any` |

**Masking.** String literals are replaced by spaces (offsets preserved) for every pattern, so a
string that merely *names* a workaround is not an instance. Patterns with `in_comment: false`
additionally mask `//`, `/* */` and `#` comments, so the code-only classes are counted in code,
and comment classes are counted in comments.

**Guards** are detected three ways — a mention alone is not a guard:

1. **config** — the rule name enabled in `package.json` `eslintConfig.rules` (or `overrides[]`),
   `.eslintrc[.json]` `rules`, or a `'rule': 'error'|'warn'|2|1` line in `eslint.config.*`;
2. **guard-test** — a file under `guards/**`, `tests/guards/**` or named `*guard*.test.*` whose
   content matches the pattern's `guard_test_regex` **and** contains an assertion token
   (`assert`, `expect(`, `throw new`, `process.exit(1)`). A file that mentions the pattern with
   no assertion is reported in `rejected_guards` and does **not** guard anything;
3. **ci-step** — a `run:` line in `.github/workflows/*.yml` or `ci.yml` that greps/rgs the
   guard pattern.

**Exception decay clock.** `xq-allow: <pattern-id> until=YYYY-MM-DD reason="…"` on the same line
or the comment line directly above turns an instance into an **exception**. Exceptions are
counted separately from instances and never block a gate. Once `until` is before the evaluation
date the exception is **expired** (`expired_exceptions`), which forces a fresh decision in the
census summary and in `--emit-check`.

**History.** `census --history history.patch` parses `git log -p` hunks, counts matching `+`
lines as *introduced* and `-` lines as *removed*, buckets them into the `--window-weeks` window
anchored at `--now`, and derives `net_per_week` and `trend`. `Author:`, `Commit:`, `AuthorDate:`
and `CommitDate:` lines are dropped in `parsePatchStream` — they never reach any output.

## 5. A copy-paste CI step

Emit the artifacts from the census, commit the manifest, and gate every PR diff:

```bash
# weekly (or on main push): census + handoff manifests
node tools/exemplar-quarantine/cli.mjs census \
  --repo . \
  --history history.patch \
  --out exemplar-census.json \
  --emit-check exemplar-check.json

# on every pull request: the copy gate (exit 1 blocks the PR before review is requested)
git diff origin/main...HEAD > pr.diff
node tools/exemplar-quarantine/cli.mjs gate \
  --repo . --diff pr.diff --fail-on quarantine --out exemplar-gate.json
```

`--emit-check` writes:

```jsonc
{
  "version": 1,
  "schema": "xq.emit-check.v1",
  "ci_step": "node tools/exemplar-quarantine/cli.mjs gate --repo . --diff \"$PR_DIFF\" --fail-on quarantine",
  "eslint_no_restricted_syntax": { "no-restricted-syntax": ["error", "TSAnyKeyword", "CallExpression[callee.name='setTimeout']", "Program:has(Comment) > :matches(Program)", "Program:has(Comment)"] },
  "manifest": {
    "quarantined": ["loose-any", "sleep-synchronization", "suppression-directive", "unowned-todo"],
    "guards": [{ "pattern": "swallowed-error", "guard_refs": ["package.json", "tests/guards/no-empty-catch.test.mjs"] }],
    "exceptions": [{ "pattern": "sleep-synchronization", "path": "src/util/sleep.mjs", "line": 5, "until": "2025-06-30", "expired": true }],
    "expired_exceptions": 1
  }
}
```

GitHub Actions shape:

```yaml
name: exemplar-quarantine
on: [pull_request]
jobs:
  copy-gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: git diff origin/${{ github.base_ref }}...HEAD > pr.diff
      - run: node tools/exemplar-quarantine/cli.mjs gate --repo . --diff pr.diff --fail-on quarantine
```

The quarantine manifest is also the artefact an agent should be handed as **input**: a list of
pattern ids plus the compliant alternative for each, instead of relying on the agent to infer
the house style from whatever happens to sit in the tree.

## 6. Interactive workbench (`index.html`)

Open `tools/exemplar-quarantine/index.html` directly (works over `file://`, no build, no
network, no storage APIs):

- **1 · Corpus Census** — the five built-ins with a teaching/guarded badge, instances, files,
  net/week, exceptions; `j`/`k` move the row selection; selecting a row redraws the
  **directory-block strip** (sized by instance count — directories, never people) and the
  `path:line` instance list.
- **2 · Diff Gate Simulator** — pick `copy` / `clean` / `warn` (`d` cycles), see the unified
  diff with only `+` lines highlighted, findings anchored as chips
  (`severity · pattern · copied from N files`), a verdict banner announced through an
  `aria-live` region, and the three copy-able remedies (codify-check handoff JSON, compliant
  alternative, inline `xq-allow` with expiry).
- **3 · Compounding & CRT Overlay** — an inline SVG chart of weekly introduced vs removed with
  a net line and trend label, plus the four CRT node cards carrying the `xq.overlay.v1` badge,
  value, unit, source and `captured_at`; `o` toggles the sidecar JSON preview.
- **Load your own data** — paste or upload either a fixture bundle JSON
  (`{files:{path:content}, history, diffs:{copy,clean,warn}, diagram, now}`) or a raw unified
  diff (it gates against the loaded corpus).

Keyboard: `1`/`2`/`3` panes · `j`/`k` or `↑`/`↓` rows · `Enter` open · `g` run gate · `d` cycle
diff · `o` sidecar · `t` theme (auto → light → dark) · `?` help (the keyboard map in the spec
uses `j`/`k`, `1`–`3`, `g`, `d`, `o`, `?`; the extra `t` is the theme toggle) · `Esc` closes.
The URL hash mirrors the active pane (`#census`, `#gate`, `#overlay`) so links are shareable.

The page recomputes everything in the browser from `<script id="xq-fixtures"
type="application/json">`, which carries **the same bytes** as `fixtures/` (files, history,
diffs, diagram, rules) and a `fixture_sha256` digest the test suite recomputes. A test extracts
the inline script, runs it in a `vm` context and asserts the browser census, all three gate
verdicts and the overlay equal the CLI's output.

## 7. Fixtures

| path | purpose |
| --- | --- |
| `fixtures/sample-repo/package.json` | `eslintConfig.rules = {"no-empty":"error"}` → guards `swallowed-error` |
| `fixtures/sample-repo/src/legacy/retry.js` | line 1 `// eslint-disable-next-line no-console`, line 12 `await new Promise(r => setTimeout(r, 500));` |
| `fixtures/sample-repo/src/legacy/sync.js` | line 3 `// TODO: remove after migration`, line 7 `} catch (e) {}` |
| `fixtures/sample-repo/src/api/client.ts` | line 2 `// @ts-ignore`, line 8 `const payload: any = …` |
| `fixtures/sample-repo/src/payments/refund.ts` | line 4 `// TODO(#412): …` (owned → not counted), line 11 `function parse(x: any)` |
| `fixtures/sample-repo/src/agents/loop.ts` | lines 1, 6, 9, 14, 20 — one instance of five different patterns |
| `fixtures/sample-repo/src/util/backoff.mjs` | line 7 `await sleep(100)` |
| `fixtures/sample-repo/src/util/sleep.mjs` | line 5 `… sleep(2000); // xq-allow: sleep-synchronization until=2025-06-30 …` → exception, expired at `--now 2026-01-15` |
| `fixtures/sample-repo/tests/guards/no-empty-catch.test.mjs` | scans `src/` and asserts the count is 0 → a real guard for `swallowed-error` |
| `fixtures/sample-repo/tests/guards/todo-note.test.mjs` | mentions `TODO` with **no** assertion token → rejected guard candidate |
| `fixtures/sample-repo/docs/notes.md` | prose mentioning `eslint-disable` and `TODO` → excluded by include globs |
| `fixtures/sample-history.patch` | synthetic `git log -p`, 4 commits over 12 weeks, identity lines present and dropped, 9 added / 3 removed → net +6, +0.5/wk, `compounding` |
| `fixtures/sample-diff-copy.patch` | new file adding `// @ts-ignore` (line 1), `const v: any` (line 2), `} catch (e) {}` (line 6) → `quarantine` |
| `fixtures/sample-diff-clean.patch` | clean diff → `pass` |
| `fixtures/sample-diff-warn.patch` | owned `// TODO(#77)` + one guarded-pattern hit → `warn` (info only) |
| `fixtures/sample-diagram.json` | CRT nodes `C20, C21, E10, E11, U13` → validates all four targets |
| `fixtures/sample-diagram-missing-e11.json` | no `E11` → `crt_nodes_missing: ["E11"]`, exit 0 |
| `fixtures/exemplar-rules.json` | appends a `console-log` pattern → proves catalog extensibility |

The fixture numbers are a **contract** (9 files scanned, 13 instances, 4 teaching patterns, 1
expired exception, history 9/3/6/+0.5): if you edit fixture content, update `test.mjs` goldens
in the same commit.

## 8. Tests

```bash
node --test tools/exemplar-quarantine/test.mjs   # 26 tests, node:test, zero dependencies
node tools/exemplar-quarantine/cli.mjs --demo    # human summary over the fixtures
```

The suite covers the golden census contract, guard detection (config / guard test / CI step),
gamed-guard rejection, the exception decay clock, literal and markdown masking, configurable
teaching thresholds, history compounding, empty/malformed history, the copy gate and its
`--fail-on` levels, ignored removed/context lines, the overlay schema and diagram hash
stability, missing diagram nodes, `--emit-check` artifacts, byte determinism, measurement
neutrality/privacy (no key matching `author|email|login|username|user$|rank|leaderboard|…`,
no email-shaped string anywhere), CLI usage errors, and the self-contained UI (embedded
fixtures byte-equal to `fixtures/`, reproducible `fixture_sha256`, inline script `node --check`
clean, browser engine output equal to the CLI output).

## 9. Limits and non-goals

1. **Regex, not a parser.** Patterns are single-line comment-aware regexes. A multi-line empty
   catch, a suppression inside a template literal, or an AST-level construct is out of scope —
   that is check-synthesis territory, i.e. **#12**'s job, fed by the `codify-check` handoff.
2. **Diagram schema tolerance.** Only `nodes[]` ids are read (`id`, `header`, `key`, `label`,
   `entity`, `source.id`). Schema drift degrades to a `crt_nodes_missing` warning, never a
   failure, and the file is never written by this tool.
3. **No cross-repo benchmarking.** The gate is scoped to *your* measured corpus; a pattern that
   is common elsewhere is irrelevant unless your tree teaches it.
4. **No people.** There is no per-author, per-reviewer or per-team dimension anywhere in the
   schema, on purpose: the constraint is reviewer attention, not a person's speed.
5. **Fixture numbers are a contract**, not a live measurement of this repository.
