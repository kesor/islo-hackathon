"""Count crossings between drawn links.

    python3 crossings.py page paths.json   # paths exported from the page
    python3 crossings.py dot layout.json   # output of `dot -Tjson`

Page export (run in the browser):
    const out = {};
    document.querySelectorAll('#edges g.edge').forEach(g => {
      const p = g.querySelector('path.vis'), L = p.getTotalLength(), pts = [];
      for (let i = 0; i <= L; i += 5){ const q = p.getPointAtLength(i); pts.push([q.x, q.y]); }
      out[g.dataset.e] = {from: g.dataset.from, to: g.dataset.to, pts};
    });
    JSON.stringify(out)

Pairs of links that share an end are skipped: near a shared box they fan
out rather than cross.
"""
import json
import sys


def cubic(p0, p1, p2, p3, n=16):
    return [tuple((1 - s) ** 3 * a + 3 * (1 - s) ** 2 * s * b + 3 * (1 - s) * s ** 2 * c + s ** 3 * d
                  for a, b, c, d in zip(p0, p1, p2, p3)) for s in (i / n for i in range(n + 1))]


def load_dot(path):
    g = json.load(open(path))
    objs, out = g['objects'], {}
    for e in g['edges']:
        pts = [tuple(map(float, t.split(','))) for t in e['pos'].split() if not t.startswith(('e,', 's,'))]
        poly = []
        for i in range(0, len(pts) - 1, 3):
            poly += cubic(*pts[i:i + 4])
        out[e.get('id', str(e['_gvid']))] = {'from': objs[e['tail']]['name'], 'to': objs[e['head']]['name'], 'pts': poly}
    return out


def load_page(path):
    d = json.load(open(path))
    if isinstance(d, str):
        d = json.loads(d)
    return {k: {**v, 'pts': [tuple(p) for p in v['pts']]} for k, v in d.items()}


def cross(a, b, c, d):
    def side(o, p, q):
        return (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0])
    return side(c, d, a) * side(c, d, b) < 0 and side(a, b, c) * side(a, b, d) < 0


def count(links):
    keys, total = list(links), 0
    for i in range(len(keys)):
        for j in range(i + 1, len(keys)):
            A, B = links[keys[i]], links[keys[j]]
            if {A['from'], A['to']} & {B['from'], B['to']}:
                continue
            P, Q = A['pts'], B['pts']
            total += sum(cross(P[s], P[s + 1], Q[t], Q[t + 1]) for s in range(len(P) - 1) for t in range(len(Q) - 1))
    return total


mode, path = sys.argv[1], sys.argv[2]
print(mode, 'crossings', count(load_dot(path) if mode == 'dot' else load_page(path)))
