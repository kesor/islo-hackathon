#!/usr/bin/env python3
"""Export GitHub PR metadata using authenticated gh; outputs only classifications."""
import datetime
import json
import subprocess
import sys

if len(sys.argv) != 2 or '/' not in sys.argv[1]:
    sys.exit('Usage: python3 export-gh.py OWNER/REPO > export.json')
repo = sys.argv[1]
snapshot = datetime.datetime.now(datetime.timezone.utc).isoformat().replace('+00:00', 'Z')

def get(path):
    raw = subprocess.check_output(['gh', 'api', '--paginate', '--slurp', path], text=True)
    return [item for page in json.loads(raw) for item in page]

def classification(user, author):
    user = user or {}
    return {'kind': 'bot' if user.get('type') == 'Bot' or (user.get('login') or '').endswith('[bot]') else 'human',
            'is_author': user.get('id') is not None and user.get('id') == (author or {}).get('id')}

records = []
for pr in get(f'repos/{repo}/pulls?state=all&per_page=100'):
    number = pr['number']
    author = pr.get('user')
    timeline = get(f'repos/{repo}/issues/{number}/timeline?per_page=100')
    reviews = get(f'repos/{repo}/pulls/{number}/reviews?per_page=100')
    comments = get(f'repos/{repo}/issues/{number}/comments?per_page=100')
    comments += get(f'repos/{repo}/pulls/{number}/comments?per_page=100')
    requests = [{'at': e['created_at'], 'mode': 'pool' if e.get('requested_team') else 'single'}
                for e in timeline if e.get('event') == 'review_requested' and e.get('created_at')]
    touches = [{'at': r['submitted_at'], **classification(r.get('user'), author)}
               for r in reviews if r.get('submitted_at') and r.get('state') != 'PENDING']
    touches += [{'at': c['created_at'], **classification(c.get('user'), author)} for c in comments]
    approvals = sorted(r['submitted_at'] for r in reviews if r.get('state') == 'APPROVED' and r.get('submitted_at') and classification(r.get('user'), author) == {'kind': 'human', 'is_author': False})
    # List endpoint omits additions/deletions: retrieve the PR details.
    details = json.loads(subprocess.check_output(['gh', 'api', f'repos/{repo}/pulls/{number}'], text=True))
    records.append({'created_at': pr['created_at'], 'merged_at': pr.get('merged_at'),
                    'approved_at': approvals[0] if approvals else None,
                    'author_kind': 'bot' if (author or {}).get('type') == 'Bot' else 'human',
                    'size_lines': details['additions'] + details['deletions'],
                    'requested_events': requests, 'touch_events': touches})
json.dump({'snapshot': snapshot, 'records': records}, sys.stdout, indent=2)
sys.stdout.write('\n')
