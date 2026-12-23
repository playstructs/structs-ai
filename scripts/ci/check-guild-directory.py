#!/usr/bin/env python3
"""Check that the guild directory covers every guild in guilds/snapshot.json.

Run after jekyll build: check-guild-directory.py [site folder, default _site]. Needs no network. scripts/gen-guilds.py writes the pages; this checks that
they are current, that readers can reach them, and that the structured list agrees.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
errors = []
guilds = json.loads((ROOT / 'guilds/snapshot.json').read_text())['guilds']
if len({g['id'] for g in guilds}) != len(guilds):
    errors.append('snapshot contains duplicate guild IDs')
gen = subprocess.run([sys.executable, ROOT / 'scripts/gen-guilds.py', '--check'], capture_output=True, text=True)
if gen.returncode:
    errors.append(gen.stderr.strip())
index = (ROOT / 'guilds/index.md').read_text()
bundle = (ROOT / 'scripts/generate-llms-full.sh').read_text()
profiles = {}
for path in (ROOT / 'guilds').glob('*.md'):
    source = path.read_text()
    found = re.search(r'^guild_id: "(0-\d+)"$', source, re.M)
    if not found:
        continue
    gid = found[1]
    if gid in profiles:
        errors.append(f'duplicate profile: {gid}')
    profiles[gid] = (path, json.loads(re.search(r'^guild_name: (.*)$', source, re.M)[1]))
    if f']({path.name})' not in index:
        errors.append(f'{gid}: no visible directory link')
    if f'  guilds/{path.name}\n' not in bundle:
        errors.append(f'{gid}: missing from full bundle inputs')
if set(profiles) != {g['id'] for g in guilds}:
    errors.append(f"profile/snapshot coverage differs: {set(profiles) ^ {g['id'] for g in guilds}}")

SITE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / '_site'
built = SITE / 'guilds/index.html'
if not built.exists():
    errors.append('build the site before checking structured directory data')
else:
    blocks = [json.loads(s) for s in re.findall(r'<script type="application/ld\+json">(.*?)</script>', built.read_text(), re.S)]
    lists = [b for b in blocks if b.get('@type') == 'ItemList']
    if len(lists) != 1:
        errors.append('expected one structured guild list')
    else:
        expected = [('https://structs.ai/guilds/' + p.stem + '.html', name) for p, name in
                    (profiles[g['id']] for g in guilds if g['id'] in profiles)]
        actual = [(item['url'], item['name']) for item in lists[0]['itemListElement']]
        if lists[0]['numberOfItems'] != len(guilds) or actual != expected:
            errors.append('structured guild list differs from the profiles')
        if [i['position'] for i in lists[0]['itemListElement']] != list(range(1, len(expected) + 1)):
            errors.append('structured list positions are not contiguous')
        for url, _ in expected:
            if not (SITE / url.removeprefix('https://structs.ai/')).is_file():
                errors.append(f'missing rendered profile: {url}')
if errors:
    print('\n'.join('FAIL: ' + e for e in errors))
    sys.exit(1)
print(f'OK: {len(guilds)} guild profiles match the snapshot, the visible directory and the structured list')
