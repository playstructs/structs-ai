#!/usr/bin/env python3
"""CI: claim lint. Keeps fixed contradictions from coming back.

Reads the rule atoms in _data/rules.json. For every rule:
  - each `forbid` regex (case-insensitive) must not match any agent-facing
    Markdown line, unless the same line also matches the rule's `allow` regex
    (a line that explains the old claim is wrong);
  - rules with `check: "y-flag"` run the -y policy: a single-line
    `structsd tx` example that is not a compute must not carry -y.

Also validates the atom files (unique ids, required fields), fails on any
{% include fact.html / rule.html %} naming an unknown atom, and checks that
reference/facts.md and the md/*.txt twins are in sync (run scripts/gen-atoms.py).

Skips generated bundles (llms-*.txt are built from these pages), the skills/
mirror (checked by check-skills-mirror.sh), CHANGELOG.md and BASELINE.md
(history), and vendored or reference trees.
"""
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SKIP_PREFIX = ("vendor/", "_site/", ".references/", "skills/", "node_modules/", "md/")
SKIP_FILES = {"CHANGELOG.md", "CHANGELOG-ARCHIVE.md", "scripts/BASELINE.md", "reference/facts.md"}


def load(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as f:
        return json.load(f)


def markdown_files():
    # Tracked and untracked (not ignored) files, so new pages are linted before their first commit.
    out = subprocess.run(["git", "ls-files", "-co", "--exclude-standard", "*.md"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    for path in sorted(set(out.split())):
        if path.startswith(SKIP_PREFIX) or path in SKIP_FILES:
            continue
        yield path


def validate(facts, rules):
    errors = []
    seen = set()
    for f in facts["facts"]:
        for key in ("id", "value", "text", "source"):
            if key not in f:
                errors.append(f"fact {f.get('id', '?')}: missing {key}")
        if f.get("id") in seen:
            errors.append(f"duplicate id {f['id']}")
        seen.add(f.get("id"))
    for r in rules["rules"]:
        for key in ("id", "statement", "home", "source"):
            if key not in r:
                errors.append(f"rule {r.get('id', '?')}: missing {key}")
        if r.get("id") in seen:
            errors.append(f"duplicate id {r['id']}")
        seen.add(r.get("id"))
        if r.get("home") and not os.path.exists(os.path.join(ROOT, r["home"])):
            errors.append(f"rule {r['id']}: home page {r['home']} does not exist")
        for pat in r.get("forbid", []):
            try:
                re.compile(pat)
            except re.error as e:
                errors.append(f"rule {r['id']}: bad forbid regex {pat!r}: {e}")
    return errors


Y_FLAG = re.compile(r"\s-y(?=[\s`\\]|$)")
INCLUDE = re.compile(r'\{%-?\s*include\s+(fact|rule)\.html\s+id="([^"]+)"')


def main():
    facts = load("_data/facts.json")
    rules = load("_data/rules.json")
    errors = validate(facts, rules)

    compiled = []
    for r in rules["rules"]:
        allow = re.compile(r["allow"], re.I) if r.get("allow") else None
        for pat in r.get("forbid", []):
            compiled.append((r["id"], re.compile(pat, re.I), allow))
    y_rule = any(r.get("check") == "y-flag" for r in rules["rules"])

    known = {f["id"] for f in facts["facts"]} | {r["id"] for r in rules["rules"]}
    hits = []
    for path in markdown_files():
        if not os.path.exists(os.path.join(ROOT, path)):
            continue  # deleted, but not staged yet
        with open(os.path.join(ROOT, path), encoding="utf-8") as fh:
            for n, line in enumerate(fh, 1):
                for kind, atom_id in INCLUDE.findall(line):
                    if atom_id not in known:
                        hits.append(f"{path}:{n}: [unknown {kind} atom] {atom_id}")
                for rid, rx, allow in compiled:
                    if rx.search(line) and not (allow and allow.search(line)):
                        hits.append(f"{path}:{n}: [{rid}] {line.strip()[:140]}")
                if y_rule and "structsd tx" in line and "compute" not in line and "TX_FLAGS_APPROVED" not in line and Y_FLAG.search(line):
                    hits.append(f"{path}:{n}: [R.tx.y-flag] {line.strip()[:140]}")

    gen = os.path.join(ROOT, "scripts", "gen-atoms.py")
    stale = subprocess.run([sys.executable, gen, "--check"], cwd=ROOT, capture_output=True, text=True)
    if stale.returncode != 0:
        errors.append(stale.stdout.strip() or stale.stderr.strip())

    for e in errors:
        print(f"FAIL {e}", file=sys.stderr)
    for h in hits:
        print(f"FAIL {h}", file=sys.stderr)
    if errors or hits:
        print(f"claim lint FAILED: {len(hits)} contradicting line(s), {len(errors)} atom error(s). "
              "Fix the page, or if the rule changed, update _data/rules.json.", file=sys.stderr)
        return 1
    print(f"OK: claim lint passed ({len(facts['facts'])} facts, {len(rules['rules'])} rules, {len(compiled)} guarded phrasings)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
