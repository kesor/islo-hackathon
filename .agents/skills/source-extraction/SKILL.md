---
name: source-extraction
description: Extract text from PDFs, EPUBs and HTML so passages and numbers can be checked, and keep the extracts with provenance. Use when reading papers or books for evidence, when a PDF will not parse, or when research files need to be reproducible.
---

# Source extraction

Reading a source means getting its text into something you can search, then
quoting from the sentence, not from memory. This skill gets the text and keeps
it; `citation-verify` covers checking a specific quote or number against it.

## Commands

PDF:

```sh
nix shell nixpkgs#poppler-utils -c pdftotext -layout input.pdf output.txt
```

`-layout` keeps tables and columns readable. Without it, two-column papers
interleave.

EPUB:

```sh
unzip -q book.epub -d book
```

Then strip tags from `OEBPS/text/*.xhtml` or `*.html`. The script for this is
`research/tools/extract.py` in this repo.

HTML pages: fetch, strip `script`/`style`, unescape entities, collapse
whitespace. Same script.

## Traps

- **KFX (Amazon) is not readable** with common tools. Ask for EPUB or PDF.
  Do not claim you read a KFX book.
- **arXiv HTML puts the table of contents first.** Searching for a section
  heading finds the TOC entry, not the section. Use the last match, or search
  for a body sentence.
- **Custom fonts extract as garbage.** Some PDFs use embedded fonts with no
  Unicode mapping. Check the abstract and one body paragraph before trusting the
  file. If tables are garbled, report the direction of the finding and say the
  coefficients could not be read.
- **Publishers block.** ACM and IEEE return 403 to scripted fetches. Look for an
  author-hosted copy, a lab page, a university mirror, or a Google Research
  storage URL. If you only get a snippet, mark the citation secondary.
- **Two-column layouts** merge mid-sentence without `-layout`.
- **Hyphenation** splits words across lines. Search for fragments.

## Finding a passage

```sh
grep -n -i "median\|participants\|sample\|N =" file.txt
```

Print the sentence around the match, not just the line. Numbers lose their
meaning when the denominator is on the previous page.

## Keep the extracts

Put them in one folder with a README that states, for each file:

- the source and year,
- the format and how it was extracted,
- whether it is the full text or a partial extract,
- what it is used for.

Do not leave the only copy in `/tmp`. A claim that cannot be re-checked is a
claim you will have to withdraw later.

## Copyright

Keep full texts for local checking, not for redistribution. Quote short passages
in anything published. Say where the full text lives.
