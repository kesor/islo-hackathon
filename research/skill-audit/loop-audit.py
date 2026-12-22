"""Run every project skill's checkable rules over every node, link and prose
claim in the tree, and write the findings.

    node research/skill-audit/dump.mjs > /tmp/crt-dump.json
    python3 research/skill-audit/loop-audit.py            # report
    python3 research/skill-audit/loop-audit.py --json     # machine-readable

Each finding names the rule's skill, the item, and a suggested fix. The script
only reads; edits are made by separate asserting scripts, so nothing here can
change the tree by accident.
"""
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DUMP = Path('/tmp/crt-dump.json')

TENTATIVE = re.compile(r'\b(might|may|maybe|possibly|could|should|would|will|must)\b', re.I)
CAUSAL_INSIDE = re.compile(r'(\bso\b|\bbecause\b|\btherefore\b|\bwhich means\b|\bleading to\b|\bdrives\b)', re.I)
ABSENCE = re.compile(r"(\bthere (?:is|are) no\b|\b(?:has|have|had) no\b|\bno (?:owner|limit|one|practice|rotation|signal|measure|stated|longer|way|record)\b|n't\b|\bwithout\b|\blacks?\b|\bmissing\b)", re.I)
PERSON_SUBJECT = re.compile(r'^(engineers?|authors?|reviewers?|managers?|leads?|people|developers?|anyone)\b', re.I)
PERSON_VERB = re.compile(r'\b(are|do|prefer|avoid|choose|decide|want|tend|start|start|push|bundle|rush)\b', re.I)
MEASURE = re.compile(r'(\d|%|\bper\b|\bmedian\b|\bp\d\d\b|\bratio\b|\bshare\b|\bcount\b|\bhours?\b|\bdays?\b|\bminutes?\b|\bweek\b|\bquarter\b|\brate\b|\btime\b|\brounds?\b|\blines?\b|\blead time\b|\bthroughput\b)', re.I)
SOLUTION = re.compile(r'\b(add a|introduce|rotate|rotate|require that|implement|adopt|put a cap|introduce|automate|we should|must be changed|needs to be)\b', re.I)
COMPARE = re.compile(r'\b(more|less|fewer|higher|lower|longer|shorter|slower|faster|doubled|halved|rose|rise|rises|fall|falls|fell|grew|grow|shrank|increase|decrease|decline|disappear|same|equal|unchanged|flat|absent)\b', re.I)
SOURCE_HINT = re.compile(r'(\(|research/|line |\b(19|20)\d\d\b|\barXiv\b|\bCHI\b|\bFSE\b|\bMSR\b|\bGOTO\b|\bLeadDev\b|00:\d\d)', re.I)
VAGUE = re.compile(r'\b(studies show|research shows|experts|widely known|best practice|it stands to reason|everyone knows)\b', re.I)
DROP_RULE = re.compile(r'(drop|remove|reject|discard|falsif|disappear|no difference|the same|unchanged|equal|absent|not present|falls back|returns to|no longer|reverse|reverses|is not what|is elsewhere|holds only|does not hold|the link holds|kept rising|is absent)', re.I)
PLACEHOLDER = re.compile(r'^\s*(n/?a|none|n\.a\.|-|—|see above|same|tbd)\s*$', re.I)
STOP = set('''the a an and or of to in on at for with by from as is are was were be been being that this these those it its their there
which who whom whose what when where why how not no if then than so because but also more less most all any some each other such into
over under about across after before during while can could may might must shall should will would do does did done have has had having
we our you your they them he she his her one two three per'''.split())


def words(s):
    return [w for w in re.findall(r"[a-z0-9']+", s.lower()) if w not in STOP and len(w) > 2]


def overlap(a, b):
    wa, wb = set(words(a)), set(words(b))
    if not wa or not wb:
        return 0.0
    return len(wa & wb) / len(wa | wb)


def load():
    if not DUMP.exists():
        sys.exit('run: node research/skill-audit/dump.mjs > /tmp/crt-dump.json')
    d = json.loads(DUMP.read_text())
    by = {n['id']: {**n, 'inc': [], 'out': []} for n in d['NODES']}
    for e in d['EDGES']:
        by[e['from']]['out'].append(e)
        by[e['to']]['inc'].append(e)
    return d, by


def reach(by, ude_ids, skip_loops=True):
    def f(start):
        seen, stack = set(), [start]
        while stack:
            c = stack.pop()
            if c in seen:
                continue
            seen.add(c)
            for e in by[c]['out']:
                if skip_loops and e.get('loop'):
                    continue
                stack.append(e['to'])
        return seen
    return {n: f(n) for n in by}


def main():
    d, by = load()
    N, E, O = d['NODES'], d['EDGES'], d['OPEN']
    ude_ids = {n['id'] for n in N if n['type'] == 'ude'}
    F = []

    def add(skill, item, rule, detail, fix):
        F.append(dict(skill=skill, item=item, rule=rule, detail=detail, fix=fix))

    # ---------------- entity-formulation ----------------
    for n in N:
        t = n['text']
        mine = n['type'] == 'ude'
        if TENTATIVE.search(t):
            add('entity-formulation', n['id'], 'R3 present tense, no tentatives',
                TENTATIVE.search(t).group(0), 'rewrite as an existing state')
        if CAUSAL_INSIDE.search(t) and ':' != t.rstrip()[-1:]:
            w = CAUSAL_INSIDE.search(t).group(0)
            add('entity-formulation', n['id'], 'R1/R6 one state, no cause inside it',
                f'contains "{w}"', 'split into cause and effect, or move the clause to the link')
        if t.count(' and ') >= 3 or (len(t) > 300 and t.count(' and ') >= 2):
            add('entity-formulation', n['id'], 'R1 one state per entity',
                f"{t.count(' and ')} " and "s, {len(t)} chars", 'split into separate entities')
        if ABSENCE.search(t) and re.search(r'\b(no|not)\b', t):
            add('entity-formulation', n['id'], 'R4 no absence of a solution',
                ABSENCE.search(t).group(0), 'write the state that exists')
        if PERSON_SUBJECT.search(t.strip()) and PERSON_VERB.search(t):
            add('entity-formulation', n['id'], 'R5 no people as causes',
                t.split('.')[0][:70], 'name the policy, measure or gate instead')
        if not MEASURE.search(t) and n['type'] in ('ude', 'effect'):
            add('entity-formulation', n['id'], 'R2 measurable by two readers',
                'no number, unit or threshold', 'add a unit, a threshold and a data source')
        if len(t) > 320:
            add('entity-formulation', n['id'], 'R2 readable as one sentence',
                f'{len(t)} chars', 'split or shorten')
        if n['type'] == 'ude' and not MEASURE.search(t):
            add('entity-formulation', n['id'], 'so-what: symptom needs a measure',
                t[:60], 'give the UDE a number and a period')
        if re.search(r'\band\b', n['text']) and n.get('join') and n['join'] == 'joint':
            pass

    # duplicates across nodes
    ids = list(by)
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            o = overlap(by[a]['text'], by[b]['text'])
            if o >= 0.6 and not (a, b) == ('U1', 'U13'):  # the two halves of the wait are meant to mirror
                add('entity-formulation', f'{a}~{b}', 'R6 do not duplicate one fact',
                    f'text overlap {o:.0%}', 'keep one, or make each measure different')

    # ---------------- clr-audit (edges) ----------------
    KEYS = {'en', 'ca', 'cl', 'ad', 'su', 'pe', 'rv', 'ta'}
    for e in E:
        key = f"{e['from']}>{e['to']}"
        for f in ('ifText', 'because', *KEYS):
            if not str(e.get(f, '')).strip():
                add('clr-audit', key, f'field {f} empty', '', 'fill it or say why it does not apply')
        if PLACEHOLDER.match(str(e.get('cl', ''))):
            add('clr-audit', key, 'clarity is a definition', e['cl'][:40], 'give the unit and the source')
        o = O.get(key)
        if o and o['keys']:
            if not o.get('me'):
                add('settling-measurement', key, 'open reservation has a measurement', '', 'write the query')
            elif not DROP_RULE.search(o['me']):
                add('settling-measurement', key, 'measurement needs a drop rule',
                    o['me'][:80], 'add the result that removes this link')
            bad = [k for k in o['keys'] if k not in KEYS]
            if bad:
                add('clr-audit', key, 'open keys are CLR keys', ','.join(bad), 'use en/ca/cl/ad/su/pe/rv/ta')
        if VAGUE.search(e.get('en', '') + e.get('ca', '')):
            add('evidence-grading', key, 'no borrowed authority', VAGUE.search(e.get('en', '') + e.get('ca', '')).group(0), 'name the source or drop the claim')
        if e.get('pe') and overlap(e['pe'], by[e['to']]['text']) > 0.55:
            add('prediction-first', key, 'predicted effect is a second observable',
                e['pe'][:70], 'predict a different measurement, not the effect restated')
        if e.get('pe') and not COMPARE.search(e['pe']):
            add('prediction-first', key, 'prediction has a direction', e['pe'][:70], 'say higher/lower/equal, or drop the pe claim')
        OBS = re.compile(r'(share|count|number|rate|median|p\\d\\d|minutes|hours|days|ratio|size|age|cluster|distribution|rise|fall|fewer|more|larger|smaller|longer|shorter|bimodal|tail)', re.I)
        if e.get('pe') and not OBS.search(e['pe']):
            add('prediction-first', key, 'prediction names where to look', e['pe'][:70], 'name the report, log or query')
        if e.get('ta') and overlap(by[e['from']]['text'], by[e['to']]['text']) > 0.6:
            add('clr-audit', key, 'tautology risk', 'cause and effect share most of their wording',
                'check that the two measure different things')
        if e.get('rv') and re.match(r'^\s*(reverse: none|none plausible|no reverse)\b', e['rv'], re.I):
            add('clr-audit', key, 'house on fire was considered', e['rv'][:50],
                'say why the arrow cannot run the other way, with the time order')

        # crt-construction step 3: the if/then quotes both ends of the link
        if e.get('ifText'):
            ifs = e['ifText']
            oc = overlap(ifs, by[e['from']]['text'])
            oe = overlap(ifs, by[e['to']]['text'])
            if oc < 0.10 and oe < 0.10:
                add('crt-construction', key, 'if/then quotes both ends of the link',
                    f'overlap with cause {oc:.0%}, with effect {oe:.0%}: {ifs[:60]}',
                    'rewrite the sentence in the words the two entities now use')

    # ---------------- evidence in ev fields ----------------
    for n in N:
        ev = n.get('ev', '')
        if re.search(r'\b\d+(\.\d+)?%', ev) and not SOURCE_HINT.search(ev):
            add('evidence-grading', n['id'], 'number carries a source',
                re.findall(r'\b\d+(?:\.\d+)?%', ev)[:3], 'cite the source and its denominator')
        if VAGUE.search(ev):
            add('evidence-grading', n['id'], 'no borrowed authority', VAGUE.search(ev).group(0), 'name the source')
        if len(ev) < 80:
            add('entity-formulation', n['id'], 'evidence field is a query, not a label', ev[:60], 'say what to count and where')

    # ---------------- diagnosis-discipline ----------------
    for n in N:
        if SOLUTION.search(n['text']):
            add('diagnosis-discipline', n['id'], 'no solutions in the tree',
                SOLUTION.search(n['text']).group(0), 'move the fix out; keep the state')

    # ---------------- structure: crt-construction / narrowest-point ----------------
    R = reach(by, ude_ids)
    loopless = reach(by, ude_ids, skip_loops=True)
    for i, n in by.items():
        if not n['inc']:
            share = len(R[i] & ude_ids)
            share_ll = len(loopless[i] & ude_ids)
            add('narrowest-point', i, 'entry point reach',
                f'{share}/{len(ude_ids)} UDEs, {share_ll} without loop links',
                'context for the core-cause question, not a defect')
        if len(n['inc']) == 1 and len(n['out']) == 1 and n['type'] != 'ude':
            add('crt-construction', i, 'pass-through node (V or linear?)',
                f"only {n['inc'][0]['from']} > {i} > {n['out'][0]['to']}",
                'check whether it earns its place or is a shooter')
    loops = [e for e in E if e.get('loop')]
    if loops:
        add('crt-construction', 'loops', 'every loop is explained',
            f'{len(loops)} closures: ' + ', '.join(f"{e['from']}>{e['to']}" for e in loops),
            'each closure should name the cycle in its rv or ta field')
    for e in loops:
        key = f"{e['from']}>{e['to']}"
        need = re.compile(r'\bloop\b|\bcycle\b', re.I)
        if not need.search(' '.join(str(e.get(f, '')) for f in ('rv', 'ta', 'because'))):
            add('crt-construction', key, 'loop closure names the cycle', '', 'name the nodes the loop runs through')

    # ---------------- report ----------------
    by_skill = defaultdict(list)
    for f in F:
        by_skill[f['skill']].append(f)

    if '--json' in sys.argv:
        print(json.dumps(F, indent=1))
        return

    print(f'{len(N)} nodes, {len(E)} links, {len(F)} findings\n')
    for skill in sorted(by_skill, key=lambda s: -len(by_skill[s])):
        rows = by_skill[skill]
        print(f'## {skill} ({len(rows)})')
        counts = Counter(r['rule'] for r in rows)
        for rule, c in counts.most_common():
            print(f'  {c:3d}  {rule}')
        print()
    Path('/tmp/loop-audit.json').write_text(json.dumps(F, indent=1))
    print('detail written to /tmp/loop-audit.json')


if __name__ == '__main__':
    main()
