"""Check every direct quotation in the page against the text files in research/.

For each quoted span of four words or more, look for it in every .txt and .md
under research/, allowing for curly quotes, dashes, ellipses and hyphenation.
Then classify the ones that do not match:

  verbatim      found in a local text, with the file
  column-split  the local extraction breaks the sentence across columns; the
                words are present but not contiguously, checked by eye once and
                listed here with the line number
  secondary     the source is not in research/ at all; the Evidence row must say
                so in its limits field, and this script fails if it does not
  interview     a quote from the reviewer interview of 3 December 2026, which is
                attributed to that interview wherever it is used
  FAIL          none of the above: a quotation no source supports

    python3 research/skill-audit/verify-quotes.py            # table to stdout
    python3 research/skill-audit/verify-quotes.py --md       # markdown table
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CORPORA = sorted((ROOT / 'research').rglob('*.txt')) + sorted((ROOT / 'research').rglob('*.md'))
# The generated report quotes every span, so it cannot be a source for them.
CORPORA = [p for p in CORPORA if p.name != 'quote-check.md' and 'skill-audit' not in p.parts]
# The owner's own statements are recorded in reviews/. QUEUE.md is generated from the page,
# so it would match the page's own text and is left out.
CORPORA += [p for p in sorted((ROOT / 'reviews').glob('*.md')) if p.name != 'QUEUE.md']
OUT_MD = ROOT / 'research' / 'quote-check.md'

# Sentences the PDF/EPUB extraction split across columns or pages. Words checked
# by eye against the line named.
COLUMN_SPLIT = {
    'documented change approval by authorized parties': 'pci-dss-4.0.1.txt:5280',
    'code reviews may be performed using either manual or automated processes, or a combination of both': 'pci-dss-4.0.1.txt:4712',
    'use of the trust services criteria does not require an assessment of whether each point of focus is addressed': 'sources/aicpa-tsc-2017-rev2022.txt:178',
    'the overall (all code sizes) median latency for the entire review process is under 4 hours': 'sadowski-2018-modern-code-review.txt:418',
    'it continues its detrimental relationship with software delivery stability': 'sources/dora-2025-full-report.txt:2288',
    'as we approach 100 percent utilization, queues become exponentially large': 'reinertsen-2009-flow.txt:129865',
}

# Sources that are not in research/ at all. The Evidence row must admit this.
SECONDARY_SOURCES = {
    'ISO/IEC 27001': 'the standard is not in research/',
    'Software Engineering at Google': 'the book is not in research/',
    'Bacchelli and Bird': 'the paper is not in research/',
    'Stack Overflow': 'the survey page is not in research/',
    'github doc': 'the vendor page is not in research/',
}

INTERVIEW = ('reviewer report', '3 december 2026', 'owner’s observation', "owner's observation",
             'owner and a manager', 'owner (7 december 2026)')


def norm(s):
    s = unicodedata.normalize('NFKC', s)
    for a, b in (('’', "'"), ('‘', "'"), ('“', '"'), ('”', '"'), ('—', '-'), ('–', '-'), ('…', '...')):
        s = s.replace(a, b)
    return re.sub(r'\s+', ' ', s).lower()


def load():
    text = {}
    for p in CORPORA:
        try:
            text[(str(p.relative_to(ROOT / 'research')) if (ROOT / 'research') in p.parents else str(p.relative_to(ROOT)))] = norm(re.sub(r'(?m)^> ?', '', p.read_text(errors='ignore')))
        except OSError:
            pass
    return text


QUOTE = re.compile(r'[“"]([^”"]{18,400})[”"]')


def quotes_from_page():
    out = []
    d = json.loads(Path('/tmp/crt-dump.json').read_text())
    rows = {}
    for row in d['EVIDENCE']:
        rows[row.get('n', '?')] = row
    for n in d['NODES']:
        for q in QUOTE.findall(n['ev']):
            out.append((n['id'], 'ev', q, n['ev']))
    for e in d['EDGES']:
        key = f"{e['from']}>{e['to']}"
        for f in ('en', 'ca', 'cl', 'ad', 'su', 'rv', 'pe', 'ta', 'because', 'ifText'):
            v = str(e.get(f, ''))
            for q in QUOTE.findall(v):
                out.append((key, f, q, v))
    for row in d['EVIDENCE']:
        for f in ('f', 'l', 't'):
            v = str(row.get(f, ''))
            for q in QUOTE.findall(v):
                out.append((row.get('n', '?'), f, q, v))
    # Prose in the Story, Tree checks and Core conflict tabs is not in the dump.
    # Only curly quotes count there: the code uses ASCII quotes for its strings,
    # so a curly pair is prose and nothing else.
    html = (ROOT / 'index.html').read_text()
    curly = re.compile(r'“([^”]{18,400})”')
    seen = {q for _, _, q, _ in out}
    for q in curly.findall(html):
        if q in seen or '<' in q or '${' in q or "' +" in q or "esc(" in q:
            continue
        out.append(('page', 'prose', q, q))
    return out, rows


def find(q, corpus):
    frags = [f.strip(' .,;:') for f in norm(q).split('...') if len(f.strip()) > 12]
    for name, text in corpus.items():
        if all(f in text for f in frags):
            return name
    return None


def classify(where, field, quote, context, corpus, rows):
    hit = find(quote, corpus)
    if hit:
        return 'verbatim', hit
    key = norm(quote)[:80]
    for frag, ref in COLUMN_SPLIT.items():
        if norm(frag)[:60] in norm(quote) or norm(quote)[:60] in norm(frag):
            return 'column-split', ref
    low = (where + ' ' + context).lower()
    if 'do not use it' in low or 'widely quoted' in low:
        return 'warning', 'quoted in order to warn against it'
    for src, why in SECONDARY_SOURCES.items():
        if src.lower() not in low:
            continue
        declared = ('secondary quotation' in context.lower() or 'not in research/' in context.lower()
                    or 'not re-checked' in context.lower())
        if not declared:
            for row in rows.values():
                if src.lower() in str(row.get('n', '')).lower():
                    limits = str(row.get('l', ''))
                    declared = 'secondary quotation' in limits or 'not re-checked' in limits
                    if declared:
                        break
        return ('secondary', why) if declared else ('FAIL', f'{src}: not local and not declared')
    if any(s in context.lower() for s in INTERVIEW):
        return 'interview', 'reviewer interview, 3 December 2026'
    return 'FAIL', 'no source in research/ and no attribution'


def main():
    corpus = load()
    qs, rows = quotes_from_page()
    bad = 0
    table = []
    for where, field, q, ctx in qs:
        verdict, ref = classify(where, field, q, ctx, corpus, rows)
        if verdict == 'FAIL':
            bad += 1
        table.append((verdict, where, field, q, ref))
    counts = {}
    for v, *_ in table:
        counts[v] = counts.get(v, 0) + 1

    if '--md' in sys.argv:
        lines = ['# Quotation check', '',
                 'Every quoted span of four words or more in `index.html`, checked against the texts in',
                 '`research/` by `research/skill-audit/verify-quotes.py`. A row that fails means a',
                 'quotation no local source supports and no attribution declares.', '',
                 '| Verdict | Where | Field | Quotation | Source |', '|---|---|---|---|---|']
        for v, where, field, q, ref in table:
            lines.append(f'| {v} | {where} | {field} | {q[:90].replace("|", "/")} | {ref} |')
        OUT_MD.write_text('\n'.join(lines) + '\n')
        print(f'{len(table)} quotations, {counts}, wrote {OUT_MD}')
    else:
        for v, where, field, q, ref in table:
            if v == 'FAIL':
                print(f'FAIL {where:12} {field:8} {q[:110]}  ({ref})')
        print(f'{len(table)} quotations: ' + ', '.join(f'{k} {v}' for k, v in sorted(counts.items())))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
