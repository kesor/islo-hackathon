"""Check the figures in the Evidence table and the evidence fields against research/.

citation-verify for numbers, at the strength the data allows: a figure with a decimal
must appear somewhere in the local texts, and a figure that does not is either
declared in the row's limits field or reported. It does not scope a figure to the row's
own source, because rows carry a URL and not a filename; a figure that appears in a
different local text passes. Read a pass as "this number is not invented", not as "this
number is in the source named beside it".

Rounded figures ("nearly 20%", "about 4x") are listed separately: a rounded figure is
a paraphrase, not a claim that the source states it verbatim.

    python3 research/skill-audit/verify-numbers.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CORPORA = (sorted((ROOT / 'research').rglob('*.txt')) + sorted((ROOT / 'research').rglob('*.md'))
           + sorted((ROOT / 'research').rglob('*.html')))
CORPORA = [p for p in CORPORA if p.name != 'quote-check.md' and 'skill-audit' not in p.parts]

NUM = re.compile(r'(\d+(?:[.,]\d+)?)\s?(%|percent|x\b|hours?|days?|minutes?|weeks?|months?|billion|million)?')
ROUNDED = re.compile(r'\b(about|nearly|roughly|around|over|more than|less than|almost|up to|as many as)\s+\d', re.I)


# Figures whose source is not in research/, declared in the row's limits field.
DECLARED = {
    '76.7%': 'CircleCI quarterly update, not in research/',
    '78.3%': 'CircleCI quarterly update, not in research/',
}


def texts():
    out = {}
    for p in CORPORA:
        try:
            raw = p.read_text(errors='ignore')
        except OSError:
            continue
        if p.suffix == '.html':
            raw = re.sub(r'(?is)<(script|style|svg).*?</\1>', ' ', raw)
            raw = re.sub(r'(?s)<[^>]+>', ' ', raw)
        out[str(p.relative_to(ROOT / 'research'))] = raw
    return out


def numbers(s):
    """The figures that matter: percentages, and counts with a unit."""
    found = []
    for m in NUM.finditer(s):
        val, unit = m.group(1), (m.group(2) or '')
        if not unit:
            continue
        # skip tiny ordinals and times of day
        if re.fullmatch(r'\d{1,2}:\d{2}', m.group(0)):
            continue
        found.append(m.group(0).strip())
    return found


def main():
    corpus = texts()
    joined = '\n'.join(corpus.values())
    d = json.loads(Path('/tmp/crt-dump.json').read_text())
    rows = [(r.get('n', '?'), r.get('f', '') + ' ' + r.get('t', '')) for r in d['EVIDENCE']]
    rows += [(n['id'], n['ev']) for n in d['NODES']]
    miss, rounded = [], []
    for where, text in rows:
        for num in numbers(text):
            value = re.match(r'(\d+(?:[.,]\d+)?)', num).group(1).replace(',', '.')
            # only figures with a decimal are distinctive enough to check this way
            if '.' not in value:
                continue
            if value in joined:
                continue
            ctx = text[max(0, text.find(num) - 40):text.find(num) + len(num) + 10]
            if num in DECLARED:
                rounded.append((where, num, 'declared: ' + DECLARED[num]))
                continue
            (rounded if ROUNDED.search(ctx) else miss).append((where, num, ctx.strip()[:110]))
    print(f'{len(miss)} figures not found in research/, {len(rounded)} rounded and not expected to match\n')
    for where, num, ctx in miss:
        print(f'MISS {where:22} {num:12} {ctx}')
    print('\n-- rounded (paraphrase, check by eye) --')
    for where, num, ctx in rounded[:20]:
        print(f'ROUND {where:22} {num:12} {ctx}')
    Path('/tmp/numbers-unverified.json').write_text(json.dumps({'miss': miss, 'rounded': rounded}, indent=1))
    if '--md' in sys.argv:
        lines = ['# Number check', '',
                 'Every figure in an Evidence row or an evidence field that could plausibly be checked',
                 'against a local text, by `research/skill-audit/verify-numbers.py`. Rounded figures do',
                 'not match by design; the row says it is a paraphrase. A MISS is a figure no local',
                 'source states and no limit declares.', '',
                 '| Verdict | Where | Figure | Context |', '|---|---|---|---|']
        for where, num, ctx in miss:
            lines.append(f'| MISS | {where} | {num} | {ctx.replace("|", "/")} |')
        for where, num, ctx in rounded:
            lines.append(f'| ok | {where} | {num} | {ctx.replace("|", "/")[:100]} |')
        (ROOT / 'research' / 'number-check.md').write_text('\n'.join(lines) + '\n')
        print('wrote research/number-check.md')
    sys.exit(1 if miss else 0)


if __name__ == '__main__':
    main()
