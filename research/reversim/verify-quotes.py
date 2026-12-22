#!/usr/bin/env python3
"""Check every Hebrew quotation in research/reversim/quotes.tsv against the saved
source text.

    python3 research/reversim/verify-quotes.py

Each row is a source file and a quotation. Whitespace is collapsed on both sides
before the comparison, because the machine transcripts break sentences across
lines. Exit code 1 if any quotation is missing from its source.
"""
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent


def norm(s):
    return re.sub(r"\s+", " ", s).strip()


def main():
    rows = []
    for line in (HERE / "quotes.tsv").read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        src, quote = line.split("\t", 1)
        rows.append((src.strip(), quote.strip()))
    cache = {}
    missing = []
    for src, quote in rows:
        if src not in cache:
            path = HERE / src
            cache[src] = norm(path.read_text(encoding="utf-8")) if path.exists() else None
        text = cache[src]
        if text is None:
            missing.append((src, quote, "source file not found; run research/reversim/summit/fetch.sh"))
        elif norm(quote) not in text:
            missing.append((src, quote, "not in source"))
    for src, quote, why in missing:
        print(f"FAIL  {why}: {src}\n      {quote}")
    print(f"{len(rows) - len(missing)}/{len(rows)} quotations found in their source")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
