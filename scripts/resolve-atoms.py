#!/usr/bin/env python3
"""Resolve atom embeds in Markdown for plain-text consumers (the llms bundles;
scripts/gen-atoms.py does the same for the md/*.txt page twins).

Pages embed atoms as Jekyll includes:
  {% include fact.html id="F.mine.d3" %}           -> 17.2 h
  {% include rule.html id="R.raid.loot" ... %}     -> > **Rule R.raid.loot:** <statement>
Jekyll renders these on the site; bundles are concatenated raw Markdown, so this
filter replaces each include with the atom's text. Reads stdin, writes stdout.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load(name, key):
    with open(os.path.join(ROOT, "_data", name), encoding="utf-8") as f:
        return {a["id"]: a for a in json.load(f)[key]}


FACTS = load("facts.json", "facts")
RULES = load("rules.json", "rules")
INCLUDE = re.compile(r'\{%-?\s*include\s+(fact|rule)\.html\s+id="([^"]+)"[^%]*-?%\}')


def fact_text(f):
    unit = f.get("unit")
    if not unit:
        return str(f["value"])
    return f"{f['value']}%" if unit == "%" else f"{f['value']} {unit}"


def replace(m):
    kind, atom_id = m.group(1), m.group(2)
    if kind == "fact":
        f = FACTS.get(atom_id)
        return fact_text(f) if f else f"[missing fact {atom_id}]"
    r = RULES.get(atom_id)
    return f"> **Rule {atom_id}:** {r['statement']}" if r else f"[missing rule {atom_id}]"


def main():
    sys.stdout.write(INCLUDE.sub(replace, sys.stdin.read()))


if __name__ == "__main__":
    main()
