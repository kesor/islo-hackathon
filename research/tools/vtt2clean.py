"""Turn a YouTube auto-caption .vtt into paragraphs of ~30 s, each prefixed [hh:mm:ss].
Auto captions repeat each line as it scrolls, so lines already emitted are dropped."""
import re, sys, html
src, dst = sys.argv[1], sys.argv[2]
cues, t = [], None
for line in open(src, encoding='utf8'):
    line = line.rstrip('\n')
    m = re.match(r'(\d+):(\d\d):(\d\d)\.\d+ --> ', line)
    if m:
        t = int(m[1]) * 3600 + int(m[2]) * 60 + int(m[3]); continue
    if t is None or not line.strip() or line.startswith(('WEBVTT', 'Kind:', 'Language:')):
        continue
    text = html.unescape(re.sub(r'<[^>]+>', '', line)).strip()
    if text and (not cues or cues[-1][1] != text):
        cues.append((t, text))
seen, words = set(), []
for t, text in cues:
    if text in seen: continue
    seen.add(text); words.append((t, text))
out, start, buf = [], None, []
for t, text in words:
    if start is None: start = t
    buf.append(text)
    if t - start >= 30 and re.search(r'[.?!]$', text) or t - start >= 45:
        out.append(f'[{start//3600:02}:{start%3600//60:02}:{start%60:02}] ' + ' '.join(buf)); start, buf = None, []
if buf: out.append(f'[{start//3600:02}:{start%3600//60:02}:{start%60:02}] ' + ' '.join(buf))
open(dst, 'w', encoding='utf8').write('\n\n'.join(out) + '\n')
print(dst, len(out), 'paragraphs')
