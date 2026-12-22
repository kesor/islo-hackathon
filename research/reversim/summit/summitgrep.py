#!/usr/bin/env python3
"""Grep the downloaded Reversim Summit transcripts and print each hit with its
talk, speaker, video link and timestamp.

    summitgrep.py 'code review|קוד ריוויו' [--year 2025] [--ctx 0] [--max 40]

The transcripts live in research/reversim/summit/transcripts, one Markdown file
per talk, each paragraph starting with [mm:ss] or [h:mm:ss].
"""
import argparse
import glob
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
TRANSCRIPTS = os.path.join(HERE, "transcripts")
META = os.path.join(HERE, "talks.jsonl")


def load_meta():
    import json
    meta = {}
    with open(META, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            d = json.loads(line)
            key = os.path.basename(d.get("transcript") or "")
            if key:
                meta[key] = d
    return meta


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pattern")
    ap.add_argument("--year")
    ap.add_argument("--ctx", type=int, default=0, help="paragraphs of context after a hit")
    ap.add_argument("--max", type=int, default=40)
    ap.add_argument("--files", help="regex on file names, to restrict the search")
    a = ap.parse_args()
    if not glob.glob(os.path.join(TRANSCRIPTS, "*.md")):
        sys.exit("No transcripts in " + TRANSCRIPTS + ". Run research/reversim/summit/fetch.sh first.")
    rx = re.compile(a.pattern, re.I)
    meta = load_meta()
    shown = 0
    for path in sorted(glob.glob(os.path.join(TRANSCRIPTS, "*.md"))):
        name = os.path.basename(path)
        if a.year and f"/{a.year}/" not in path and not name.startswith(a.year):
            pass
        if a.year and not re.search(rf"\b{a.year}\b", open(path, encoding="utf-8").read(400)):
            continue
        if a.files and not re.search(a.files, name):
            continue
        text = open(path, encoding="utf-8").read()
        paras = re.split(r"\n(?=\[\d+:\d{2}(?::\d{2})?\])", text)
        header = text.split("---", 1)[0]
        m = meta.get(name, {})
        title = m.get("title") or re.search(r"^# (.+)$", header, re.M).group(1)
        speaker = m.get("speaker") or ""
        video = m.get("youtube") or ""
        year = m.get("year") or ""
        for i, p in enumerate(paras):
            if rx.search(p):
                ts = re.match(r"\[(\d+):(\d{2})(?::(\d{2}))?\]", p)
                sec = 0
                if ts:
                    g = [int(x) if x else 0 for x in ts.groups()]
                    sec = g[0] * 3600 + g[1] * 60 + g[2] if ts.group(3) else g[0] * 60 + g[1]
                print(f"\n### {year} · {title} · {speaker} · {name} · {video}&t={sec}s")
                print(" ".join(x.strip() for x in paras[i:i + 1 + a.ctx]))
                shown += 1
                if shown >= a.max:
                    print(f"\n[stopped at --max {a.max}]")
                    return


if __name__ == "__main__":
    main()
