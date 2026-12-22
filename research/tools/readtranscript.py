#!/usr/bin/env python3
"""Print paragraphs of a saved Reversim transcript (JSON from reversim.py
transcript) that match a regex.

    readtranscript.py /tmp/rev/ep/522_0_1200.txt 'review|אישור' [--ctx 1] [--all]
"""
import argparse
import json
import re


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("file")
    ap.add_argument("pattern", nargs="?", default=".")
    ap.add_argument("--ctx", type=int, default=0)
    ap.add_argument("--all", action="store_true", help="print every paragraph")
    ap.add_argument("--max", type=int, default=40)
    a = ap.parse_args()
    d = json.load(open(a.file, encoding="utf-8"))
    text = d["transcript"]
    paras = [p.strip() for p in re.split(r"\n(?=\[\d+:\d{2}(?::\d{2})?\])", text) if p.strip()]
    rx = re.compile(a.pattern, re.I)
    print(f"# {d['title']} | {d['url']} | {d['from']}–{d['to']} of {d['duration_seconds']}s | {len(paras)} paragraphs")
    shown = 0
    for i, p in enumerate(paras):
        if a.all or rx.search(p):
            for q in paras[i:i + 1 + a.ctx]:
                print(q[:900])
            print()
            shown += 1
            if shown >= a.max:
                print(f"[stopped at --max {a.max}]")
                return


if __name__ == "__main__":
    main()
