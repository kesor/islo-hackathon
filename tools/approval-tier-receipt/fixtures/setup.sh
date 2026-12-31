#!/usr/bin/env bash
set -eu
repo=$1
mkdir -p "$repo"
git -C "$repo" init -q
git -C "$repo" config user.name Fixture
git -C "$repo" config user.email fixture@example.invalid
export GIT_AUTHOR_DATE='2024-01-01T00:00:00Z' GIT_COMMITTER_DATE='2024-01-01T00:00:00Z'
printf 'base\n' > "$repo/base.txt"
git -C "$repo" add .
git -C "$repo" commit -qm base
git -C "$repo" tag base
main=$(git -C "$repo" branch --show-current)
events=''
for n in 1 2 3 4 5; do
  git -C "$repo" checkout -qb "change$n"
  case "$n" in 2) file=service/two;; 3) file=security/three;; *) file="docs/$n";; esac
  mkdir -p "$repo/$(dirname "$file")"
  printf '%s\n' "$n" > "$repo/$file"
  git -C "$repo" add .
  git -C "$repo" commit -qm "change $n"
  git -C "$repo" checkout -q "$main"
  if [ "$n" = 4 ]; then
    # Simulate a conflict resolution that adds a sensitive file during merge.
    git -C "$repo" merge --no-ff --no-commit "change$n" >/dev/null 2>&1
    mkdir -p "$repo/security"
    printf 'resolution\n' > "$repo/security/resolution"
    git -C "$repo" add security/resolution
    git -C "$repo" commit -qm 'merge change 4 with resolution'
  else
    git -C "$repo" merge --no-ff -qm "merge change $n" "change$n"
  fi
  sha=$(git -C "$repo" rev-parse HEAD)
  case "$n" in 1) tier=low;; 2) tier=medium;; 3) tier=high;; 4) tier=low;; 5) continue;; esac
  if [ -n "$events" ]; then events="$events,"; fi
  events="$events{\"merge\":\"$sha\",\"tier\":\"$tier\",\"at\":\"2023-12-31T00:00:00Z\",\"outcomes\":[\"customer-$n\"],\"gate_minutes\":15}"
done
printf '{"events":[%s]}\n' "$events" > "$repo/approvals.json"
