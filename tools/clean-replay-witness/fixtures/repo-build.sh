#!/usr/bin/env bash
set -eu
repo=${1:?destination required}
mkdir -p "$repo"
git -C "$repo" init -q -b main
git -C "$repo" config user.name Fixture
git -C "$repo" config user.email fixture@example.test
export GIT_AUTHOR_DATE='2024-01-01T00:00:00Z' GIT_COMMITTER_DATE='2024-01-01T00:00:00Z'
mkdir -p "$repo/high" "$repo/low"
printf 'base\n' > "$repo/high/data.txt"
printf 'base\n' > "$repo/low/data.txt"
git -C "$repo" add .
git -C "$repo" commit -qm base
for n in 1 2 3; do
  git -C "$repo" checkout -qb "feature$n"
  printf 'feature%s\n' "$n" > "$repo/high/data.txt"
  git -C "$repo" commit -qam "feature$n"
  if [ "$n" = 2 ]; then printf "approved2\n" >> "$repo/high/data.txt"; git -C "$repo" commit -qam "approved push"; fi
  git -C "$repo" checkout -q main
  printf 'target%s\n' "$n" > "$repo/high/data.txt"
  git -C "$repo" commit -qam "target$n"
  git -C "$repo" merge --no-commit --no-ff "feature$n" >/dev/null 2>&1 || :
  if [ "$n" = 2 ]; then printf 'approved2\nfeature2\n' > "$repo/high/data.txt"; else printf 'resolution%s\n' "$n" > "$repo/high/data.txt"; fi
  if [ "$n" = 1 ]; then printf 'extra hand edit\n' >> "$repo/low/data.txt"; fi
  git -C "$repo" add .
  git -C "$repo" commit -qm "merge$n"
  git -C "$repo" update-ref "refs/fixtures/merge$n" HEAD
done
git -C "$repo" checkout -qb clean
printf 'clean\n' > "$repo/low/clean.txt"
git -C "$repo" add .
git -C "$repo" commit -qm clean
git -C "$repo" checkout -q main
git -C "$repo" merge --no-ff -qm 'clean merge' clean
git -C "$repo" tag v1
