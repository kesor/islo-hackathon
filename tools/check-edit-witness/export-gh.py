#!/usr/bin/env python3
"""Export merged GitHub pull requests using the authenticated gh CLI."""
import json
import subprocess
import sys

if len(sys.argv) != 2 or '/' not in sys.argv[1]:
    sys.exit('Usage: python3 export-gh.py OWNER/REPO > export.json')
repo = sys.argv[1]
def api(path):
    data = subprocess.check_output(['gh', 'api', '--paginate', '--slurp', '-H', 'Accept: application/vnd.github+json', path], text=True)
    return json.loads(data)
def pages(path):
    result = api(path)
    return [item for page in result for item in page]
def checks(sha):
    result = api(f'repos/{repo}/commits/{sha}/check-runs?per_page=100')
    return [dict(name=x['name'], conclusion=x['conclusion']) for page in result for x in page['check_runs'] if x.get('conclusion')]
releases = sorted(((r['published_at'], r['tag_name']) for r in pages(f'repos/{repo}/releases?per_page=100') if r.get('published_at')), reverse=True)
changes = []
for pr in pages(f'repos/{repo}/pulls?state=closed&per_page=100'):
    if not pr.get('merged_at'):
        continue
    number = pr['number']
    files = pages(f'repos/{repo}/pulls/{number}/files?per_page=100')
    changes.append(dict(id=number, merged_at=pr['merged_at'], base_sha=pr['base']['sha'], head_sha=pr['head']['sha'],
        files=[dict(path=f['filename'], additions=f['additions'], deletions=f['deletions'], patch_excerpt=f.get('patch', '')) for f in files],
        checks_before=checks(pr['base']['sha']), checks_after=checks(pr['head']['sha']), labels=[x['name'] for x in pr['labels']],
        release_tag=next((tag for date, tag in reversed(releases) if date >= pr['merged_at']), 'unreleased')))
print(json.dumps(dict(changes=changes), indent=2))
