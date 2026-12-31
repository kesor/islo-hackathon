#!/usr/bin/env bash
set -eu
repo=$1
git init -q "$repo"
git -C "$repo" config user.name 'Fixture'
git -C "$repo" config user.email 'fixture@example.invalid'
export GIT_AUTHOR_DATE='2020-01-01T00:00:00Z' GIT_COMMITTER_DATE='2020-01-01T00:00:00Z'
printf 'old defect\n' > "$repo/old.txt"
git -C "$repo" add .
git -C "$repo" commit -qm 'Initial old change'
git -C "$repo" tag baseline
printf 'feature defect\n' > "$repo/feature.txt"
git -C "$repo" add .
git -C "$repo" commit -qm $'feat: customer feature\n\nTier: low\nRelease-note: customer feature'
printf 'feature repaired\n' > "$repo/feature.txt"
git -C "$repo" commit -qam 'fix: repair feature'
git -C "$repo" tag v1.0
feature=$(git -C "$repo" rev-parse HEAD~1)
git -C "$repo" revert --no-edit "$feature" >/dev/null 2>&1 || { git -C "$repo" revert --abort; git -C "$repo" rm -q feature.txt; git -C "$repo" commit -qm "Revert feature

This reverts commit $feature."; }
printf 'old repaired\n' > "$repo/old.txt"
git -C "$repo" commit -qam 'fix: repair old defect'
git -C "$repo" tag v2.0
