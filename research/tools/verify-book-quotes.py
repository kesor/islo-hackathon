#!/usr/bin/env python3
"""Check every quotation in research/book-quotes.tsv against the full text of its book.

    python3 research/tools/verify-book-quotes.py [cache-dir]

Books are read from the owner's library under /mnt/data and converted to text once, into
the cache directory (default: ~/.cache/att-pitch-books). The full texts are not copied
into this repository. Needs `ebook-convert` (Calibre) and `nix` for PDFs. Exit code 1 if
a quotation or a book is missing.
"""
import pathlib
import re
import subprocess
import sys

REPO = pathlib.Path(__file__).resolve().parents[2]
CALIBRE = pathlib.Path("/mnt/data/Calibre")
TALKS = pathlib.Path("/mnt/data/Videos/Goldratt")
CACHE = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path.home() / ".cache/att-pitch-books")

SOURCES = {
    "goal": (CALIBRE, "Eliyahu M. Goldratt/The Goal_*/*.epub"),
    "shoulders": (pathlib.Path("/mnt/data/Videos/Goldratt"), "Standing-on-the-Shoulders-of-Giants.pdf"),
    "ohno": (CALIBRE, "Taiichi Ohno/Toyota Production System_*/*.epub"),
    "tocway": (CALIBRE, "Eliyahu M. Goldratt/Production the TOC Way*/*.azw3"),
    "criticalchain": (CALIBRE, "Eliyahu M. Goldratt/Critical Chain_*/*.epub"),
    "haystack": (CALIBRE, "Eliyahu M. Goldratt/The Haystack Syndrome_*/*.epub"),
    "deming": (CALIBRE, "W. Edwards Deming/Out of the Crisis*/*.epub"),
    "seddon": (CALIBRE, "John Seddon/Systems Thinking in the Public Sector_*/*.epub"),
    "shingo": (CALIBRE, "Shigeo Shingo/*SMED*/*.pdf"),
    "spear": (CALIBRE, "Steven Spear/The High-Velocity Edge*/*.epub"),
    "brooks": (CALIBRE, "Frederick P. Brooks/Mythical*/*.epub"),
    "ccpm1": (TALKS, "CCPM-2008/01/en/CCPM_ENG_1_H_*_timestamped.txt"),
    "ccpm2": (TALKS, "CCPM-2008/02/en/CCPM_ENG_2_H_*_timestamped.txt"),
    "freeze": (TALKS, "CCPM-2008/01/en/Freezing projects_H_*_timestamped.txt"),
    "insider885": (TALKS, "TOC_Insider/885_en/fullvideo/mp4/*_720p_timestamped.txt"),
    "satalk": (TALKS, "AboutTOC/en/Strategy_and_Tactics_512_timestamped.txt"),
    "anderson2004": (TALKS, "TOCICO/2004/David_Anderson_512_timestamped.txt"),
    "ccpm2020": (TALKS, "TOCICO/CCPM-2020/Five Critical Chain Case Studies FINAL TOCICO_timestamped.txt"),
    "ns3": (TALKS, "NandS/03/en/NS3_EN_512_timestamped.txt"),
    "ns7": (TALKS, "NandS/07/en/NS7_EN_512_timestamped.txt"),
    "holistic": (TALKS, "How To Change Organizations Holistically*_timestamped.txt"),
    "nbns": (REPO, "research/text/goldratt-2000-necessary-but-not-sufficient.txt"),
    "handbook": (REPO, "research/text/cox-schleier-2010-toc-handbook.txt"),
    "reinertsen": (REPO, "research/text/reinertsen-2009-flow.txt"),
}


def norm(s):
    s = re.sub(r"[­-]\s*\n\s*", "", s)
    s = re.sub(r"\[\d+\.\d+-\d+\.\d+\]", " ", s)  # talk transcripts: [start-end]
    s = re.sub(r"[‘’`]", "'", s)
    s = re.sub(r"''|[“”]", '"', s)
    return re.sub(r"\s+", " ", s).strip().lower()


def text_of(key):
    root, pattern = SOURCES[key]
    book = next(iter(sorted(root.glob(pattern))), None)
    if book is None:
        return None
    if book.suffix == ".txt":
        return norm(book.read_text(encoding="utf-8"))
    out = CACHE / (key + ".txt")
    if not out.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        cmd = (["nix", "shell", "nixpkgs#poppler-utils", "-c", "pdftotext", "-layout", str(book), str(out)]
               if book.suffix == ".pdf" else ["ebook-convert", str(book), str(out)])
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return norm(out.read_text(encoding="utf-8", errors="replace"))


def main():
    texts, checked, missing = {}, 0, []
    for line in (REPO / "research/book-quotes.tsv").read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        key, where, quote = line.split("\t", 2)
        if key not in texts:
            texts[key] = text_of(key)
        checked += 1
        if texts[key] is None:
            missing.append((key, where, "book not found"))
        elif norm(quote) not in texts[key]:
            missing.append((key, where, quote))
    for m in missing:
        print("MISSING", *m, sep="  ")
    print(f"{checked} quotations, {len(texts)} sources, {len(missing)} missing")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
