#!/usr/bin/env bash
set -eu
repo=${1:?provide a directory for the fixture repository}
mkdir -p "$repo"
git -C "$repo" init -q
git -C "$repo" config user.name 'Fixture'
git -C "$repo" config user.email 'fixture@example.invalid'
mkdir -p "$repo/src" "$repo/tests"
printf 'export const value = 1;\n' > "$repo/src/app.js"
printf 'test("works", () => { expect(1).toBe(1); });\n' > "$repo/tests/app.test.js"
printf '{"coverageThreshold": 80, "maxFailures": 2}\n' > "$repo/check-config.json"
git -C "$repo" add .
GIT_AUTHOR_DATE=2026-01-01T00:00:00Z GIT_COMMITTER_DATE=2026-01-01T00:00:00Z git -C "$repo" commit -qm 'Initial fixture'
printf 'export const value = 2;\n' > "$repo/src/app.js"
git -C "$repo" add .
GIT_AUTHOR_DATE=2026-01-02T00:00:00Z GIT_COMMITTER_DATE=2026-01-02T00:00:00Z git -C "$repo" commit -qm 'Correct value (#1)'
printf 'test.skip("works", () => { expect(1).toBe(1); });\n' > "$repo/tests/app.test.js"
git -C "$repo" add .
GIT_AUTHOR_DATE=2026-01-03T00:00:00Z GIT_COMMITTER_DATE=2026-01-03T00:00:00Z git -C "$repo" commit -qm 'Skip check (#2)'
printf '{"coverageThreshold": 60, "maxFailures": 2}\n' > "$repo/check-config.json"
git -C "$repo" add .
GIT_AUTHOR_DATE=2026-01-04T00:00:00Z GIT_COMMITTER_DATE=2026-01-04T00:00:00Z git -C "$repo" commit -qm 'Change threshold (#3)'
git -C "$repo" rm -q tests/app.test.js
GIT_AUTHOR_DATE=2026-01-05T00:00:00Z GIT_COMMITTER_DATE=2026-01-05T00:00:00Z git -C "$repo" commit -qm 'Remove check (#4)'
removed=$(git -C "$repo" rev-parse HEAD)
GIT_AUTHOR_DATE=2026-01-06T00:00:00Z GIT_COMMITTER_DATE=2026-01-06T00:00:00Z git -C "$repo" revert --no-edit "$removed" >/dev/null
: > "$repo/ci.ndjson"
git -C "$repo" log --first-parent --format='%H %s' | while read -r sha subject; do
  case "$subject" in *\(\#*\)) printf '{"sha":"%s","status":"success"}\n' "$sha" >> "$repo/ci.ndjson";; esac
done
