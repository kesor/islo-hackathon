"""Exact minimum total link length (in rows) for a layered drawing.

Input: JSON {"nodes": [ids], "edges": [[from, to, is_loop], ...]}.
Forward links must go up at least one row, loop links down at least one row.

    nix-shell -p 'python3.withPackages(ps: [ps.scipy ps.numpy])' \
      --run 'python3 rank_lp.py graph.json'

Produce graph.json in the page with:
    JSON.stringify({nodes: NODES.map(n => n.id), edges: EDGES.map(e => [e.from, e.to, !!e.loop])})
"""
import json
import sys

import numpy as np
from scipy.optimize import linprog

g = json.load(open(sys.argv[1]))
if isinstance(g, str):
    g = json.loads(g)
ids = g['nodes']
ix = {k: i for i, k in enumerate(ids)}
n = len(ids)
A, b, c = [], [], np.zeros(n)
for f, t, loop in g['edges']:
    hi, lo = (t, f) if loop else (f, t)  # hi sits in the higher-numbered row
    row = np.zeros(n)
    row[ix[hi]] -= 1
    row[ix[lo]] += 1
    A.append(row)
    b.append(-1)
    c[ix[hi]] += 1
    c[ix[lo]] -= 1
res = linprog(c, A_ub=np.array(A), b_ub=np.array(b), bounds=[(0, None)] * n, method='highs')
r = np.round(res.x).astype(int)
r -= r.min()
print('optimal total span', int(round(res.fun)), 'rows', int(r.max()) + 1)
print(json.dumps({k: int(r[ix[k]]) for k in ids}))
