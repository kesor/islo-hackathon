# Blast-Radius Understatement Gate

Compare a PR's declared scope with the base snapshot's reverse-dependency closure before review. Missing scope is a full-kit gap (E15) that can trigger review rework (U13) and force reviewers to rebuild context (E7, E8). Surfacing gaps earlier protects the constrained review queue for customer-linked work. An incomplete declaration is a **potential** failure-demand signal; this tool does not measure time spent, customer outcomes, or prove that a dependent is affected.

## Run

Requires Node.js; no packages or build step.

```sh
node tools/blast-radius-understatement/cli.mjs --demo
node tools/blast-radius-understatement/cli.mjs tools/blast-radius-understatement/fixtures/sample.json --depth 2 --json --gate
node --test tools/blast-radius-understatement/test.mjs
```

`analyze.mjs` is an equivalent entry point. `--help` lists options. The default depth is unlimited; `--depth 0` considers only changed files, and N follows at most N reverse-dependency edges. Text lists incomplete PRs; `--json` returns all rows and aggregates. Normally analysis exits 0; `--gate` exits 2 for any understated or undeclared PR. Invalid input or options exit 1.

Open `index.html` directly in a browser for the built-in demo, a JSON file picker, depth control, and PR table. Data stays local. The browser and CLI share `core.cjs` and require all files in this directory to remain together.

## Input and interpretation

Provide machine-generated JSON from existing PR metadata and a dependency graph of the **base snapshot**, for example `fixtures/sample.json`:

- `reverse_deps`: map each repository-relative file path to an array of files that import it. Include all known edges; missing keys mean no known dependents.
- `prs`: array of objects with `id` (string or number), `customer_linked` (boolean), `changed_files` (array of paths), and `declared_blast_radius` (array of paths or `null`). Paths must be nonempty strings in the same normalized, case-sensitive format. A declaration ending in `/` covers descendants of that directory; other entries cover exact paths. `null` means undeclared; an empty array is a declaration that covers nothing.

The closure includes changed files and all reachable dependents within depth, with duplicates and cycles removed. An understated row lists uncovered closure files; its fraction is missed files divided by closure size. An undeclared row lists the whole closure as missed and always fails the gate, including when the closure is empty (fraction zero). Complete declarations have no misses. The report splits totals into customer-linked and other PRs, and counts incomplete declarations within each group; these dimensions overlap. It includes no author or login fields.

The result is only as complete as the supplied base graph and declared paths: dynamic imports, external systems, missing edges, graph changes in the PR, and depth limits can hide impact. This tool consumes existing artifacts; it does not collect declarations or create additional forms.
