#!/usr/bin/env bash
# Re-download the Reversim Summit archive used by ../README.md.
#
#   research/reversim/summit/fetch.sh
#
# Downloads the talk metadata and all 629 machine transcripts (about 19 MB) into
# this directory. Existing transcripts are kept. The transcripts are static
# Markdown files; nothing here needs a key.
set -euo pipefail
cd "$(dirname "$0")"

base=https://summit.reversim.com
years=(2025 2024 2022 2021 2020 2019 2018 2017 2016 2015 2014 2013)

curl -sSfL -o talks.jsonl "$base/wiki/talks.jsonl"

mkdir -p transcripts
: > urls.txt
for y in "${years[@]}"; do
  curl -sSfL "$base/transcripts/$y/index.md" -o "index-$y.md"
  grep -o "transcripts/$y/[0-9A-Za-z_-]*\.md" "index-$y.md" >> urls.txt
done
sort -u urls.txt -o urls.txt
echo "$(wc -l < urls.txt) transcripts listed"

xargs -P 12 -I{} sh -c 'f=transcripts/$(basename {}); [ -s "$f" ] || curl -sSfL --max-time 60 "'"$base"'/{}" -o "$f"' < urls.txt
echo "$(ls transcripts | wc -l) transcripts on disk"
