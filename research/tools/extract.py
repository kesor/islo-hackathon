#!/usr/bin/env python3
"""Strip tags from an EPUB/HTML file and write plain text.

Usage:
    python3 extract.py input.html output.txt
    python3 extract.py dir/ output.txt      # concatenates every .xhtml/.html under dir
"""
import html
import re
import sys
from pathlib import Path


def clean(text: str) -> str:
    text = re.sub(r"(?s)<script.*?</script>|<style.*?</style>", "", text)
    text = re.sub(r"(?s)<[^>]+>", " ", text)
    text = html.unescape(text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n\s*\n+", "\n", text)
    return text.strip()


def main() -> None:
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    if src.is_dir():
        parts = [
            clean(p.read_text(encoding="utf-8", errors="ignore"))
            for p in sorted(src.rglob("*"))
            if p.suffix.lower() in {".html", ".xhtml", ".htm"}
        ]
        out = "\n\n".join(parts)
    else:
        out = clean(src.read_text(encoding="utf-8", errors="ignore"))
    dst.write_text(out, encoding="utf-8")
    print(f"{len(out)} chars -> {dst}")


if __name__ == "__main__":
    main()
