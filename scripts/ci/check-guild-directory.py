#!/usr/bin/env python3
"""Check the published guild directory against its cited public-field snapshot.

Run after jekyll build. No network or database access is needed in CI.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
errors = []
index = (ROOT / 'guilds/index.md').read_text()
match = re.search(r'\]\((snapshot-\d{4}-\d{2}-\d{2}\.json)\)', index)
if not match:
    sys.exit('FAIL: directory has no dated source snapshot')
snapshot = json.loads((ROOT / 'guilds' / match[1]).read_text())
guilds = {row['id']: row for row in snapshot['guilds']}
if len(guilds) != len(snapshot['guilds']):
    errors.append('snapshot contains duplicate guild IDs')
checks = {row['id']: row for row in snapshot['endpoint_review']['results']}
profiles = {}
for path in (ROOT / 'guilds').glob('*.md'):
    source = path.read_text()
    guild_match = re.search(r'^guild_id: "(0-\d+)"$', source, re.M)
    if not guild_match:
        continue
    gid = guild_match[1]
    if gid in profiles:
        errors.append(f'duplicate profile: {gid}')
    profiles[gid] = path
    if gid not in guilds:
        errors.append(f'{gid}: no snapshot row')
        continue
    row = guilds[gid]
    if f']({path.name})' not in index:
        errors.append(f'{gid}: no visible directory link')
    if match[1] not in source:
        errors.append(f'{gid}: profile cites a different snapshot')
    if f'| Registered members | {int(row["member_count"]):,} |' not in source:
        errors.append(f'{gid}: membership differs from cited snapshot')
    if row['language'] == 'EN' and not checks.get(gid, {}).get('language'):
        if 'default, not a verified community declaration' not in source:
            errors.append(f'{gid}: default English is not distinguished')
    if not row['language'] and '| Language | Not published |' not in source:
        errors.append(f'{gid}: missing language is not explicit')
    if f'  guilds/{path.name}\n' not in (ROOT / 'scripts/generate-llms-full.sh').read_text():
        errors.append(f'{gid}: missing from full bundle inputs')
if set(profiles) != set(guilds):
    errors.append(f'profile/snapshot coverage differs: {set(profiles) ^ set(guilds)}')

built = ROOT / '_site/guilds/index.html'
if not built.exists():
    errors.append('build the site before checking structured directory data')
else:
    html = built.read_text()
    blocks = [json.loads(s) for s in re.findall(
        r'<script type="application/ld\+json">(.*?)</script>', html, re.S)]
    lists = [b for b in blocks if b.get('@type') == 'ItemList']
    if len(lists) != 1:
        errors.append('expected one structured guild list')
    else:
        listing = lists[0]
        expected = [('https://structs.ai/guilds/' + profiles[g['id']].stem + '.html', g['display_name'])
                    for g in sorted(snapshot['guilds'], key=lambda g: g['guild_index'])
                    if g['id'] in profiles]
        actual = [(item['url'], item['name']) for item in listing['itemListElement']]
        if listing['numberOfItems'] != len(guilds) or actual != expected:
            errors.append('structured guild list differs from visible snapshot profiles')
        if [i['position'] for i in listing['itemListElement']] != list(range(1, len(expected) + 1)):
            errors.append('structured list positions are not contiguous')
        for url, _ in expected:
            if not (ROOT / '_site' / url.removeprefix('https://structs.ai/')).is_file():
                errors.append(f'missing rendered profile: {url}')
if errors:
    print('\n'.join('FAIL: ' + e for e in errors))
    sys.exit(1)
print(f'OK: {len(guilds)} guild profiles match the snapshot, visible directory and structured list')
