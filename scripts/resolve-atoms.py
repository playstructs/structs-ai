#!/usr/bin/env python3
"""Resolve atom embeds in Markdown for plain-text consumers (the llms bundles;
scripts/gen-atoms.py does the same for the md/*.txt page twins).

Pages embed atoms as Jekyll includes:
  {% include fact.html id="F.mine.d3" %}           -> 17.2 h
  {% include rule.html id="R.raid.loot" ... %}     -> > **Rule R.raid.loot:** <statement>
Jekyll renders these on the site; bundles are concatenated raw Markdown, so this
filter replaces each include with the atom's text. Reads stdin, writes stdout.

With the source path as an argument it also points relative links at the site
(join.md -> /join), because the website serves pages without the .md ending, and
drops the front matter lines only the site build uses.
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


LINK = re.compile(r"\]\((?!https?:|mailto:|#|/)([^)#\s]+)(#[^)\s]*)?\)")


def permalink(path):
    """The address a page sets for itself, if it does."""
    try:
        with open(os.path.join(ROOT, path), encoding="utf-8") as f:
            m = re.match(r"---\n(?:(?!---).*\n)*?permalink:\s*(\S+)", f.read()) if path.endswith(".md") else None
    except OSError:
        m = None
    return m.group(1) if m else None


def site_path(src, target):
    """Where the site serves a file that src links to."""
    if "/" not in target and "." not in target and not os.path.exists(os.path.join(ROOT, os.path.dirname(src), target + ".md")):
        return target  # code such as handlers[name](options), not a link
    path = os.path.normpath(os.path.join(os.path.dirname(src), target)).replace(os.sep, "/")
    own = permalink(path)
    if own:
        return own
    path = re.sub(r"^\.cursor/", "", path)  # skills are published under /skills
    if target.endswith("/"):
        path += "/"
    return "/" + re.sub(r"(^|/)index$", r"\1", re.sub(r"\.md$", "", path))


def main():
    text = INCLUDE.sub(replace, sys.stdin.read())
    if len(sys.argv) > 1:
        src = sys.argv[1]
        text = LINK.sub(lambda m: f"]({site_path(src, m.group(1))}{m.group(2) or ''})", text)
        if text.startswith("---\n"):
            end = text.index("\n---", 3)
            text = re.sub(r"\n(permalink|find):[^\n]*", "", text[:end]) + text[end:]
    sys.stdout.write(text)


if __name__ == "__main__":
    main()
