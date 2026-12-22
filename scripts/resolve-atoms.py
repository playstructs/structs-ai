#!/usr/bin/env python3
"""Resolve atom embeds in Markdown for plain-text consumers (the llms bundles;
scripts/gen-atoms.py does the same for the md/*.txt page copies).

Pages embed atoms as Jekyll includes:
  {% include fact.html id="F.mine.d3" %}           -> 17.2 h
  {% include rule.html id="R.raid.loot" ... %}     -> > **Rule R.raid.loot:** <statement>
Jekyll renders these on the site; bundles are concatenated raw Markdown, so this
filter replaces each include with the atom's text. Reads stdin, writes stdout.

With the source path as an argument it also points links at each page's Markdown
copy on the site (join.md -> /join.md, raid/ -> /raid/index.md), and drops the live
widgets and the front matter lines only the site build uses.
"""
import json
import os
import re
import subprocess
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


def rule_text(r):
    """The statement, and what holds on a network older than the release it came in."""
    return r["statement"] + (f" (From {r['since']}. On an older network: {r['before']})" if r.get("since") else "")


def replace(m):
    kind, atom_id = m.group(1), m.group(2)
    if kind == "fact":
        f = FACTS.get(atom_id)
        return fact_text(f) if f else f"[missing fact {atom_id}]"
    r = RULES.get(atom_id)
    return f"> **Rule {atom_id}:** {rule_text(r)}" if r else f"[missing rule {atom_id}]"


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


ROOTED = re.compile(r"\]\((?:https://structs\.ai)?(/(?!/)[^)#\s]*)(#[^)\s]*)?\)")
WIDGET = re.compile(r"^<div data-tool=[^>]*>(.*?)</div>\n", re.M | re.S)
HREF = re.compile(r'href="(/(?!/)[^"#]*)(#[^"]*)?"')
# Not pages: tooling, dependencies, files kept out of the site build, and the skills mirror
# (the skills are published from .cursor/skills under /skills). The Lab is an app, not reading.
SKIP = ("md/", "vendor/", "_site/", "skills/", ".references/", "scripts/", "generated/", "memory/", "config/", "assets/", ".github/", ".claude/")
SKIP_FILES = {"README.md", "404.md", "lab/index.md"}


def address(src_path):
    """Where the Markdown copy of a page is served, without the leading slash."""
    return re.sub(r"^\.cursor/", "", src_path)


def pages():
    """Every Markdown file the site publishes as a page."""
    out = subprocess.run(["git", "ls-files", "-co", "--exclude-standard", "*.md"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    return [p for p in sorted(set(out.split("\n"))) if p and not p.startswith(SKIP) and p not in SKIP_FILES
            and os.path.exists(os.path.join(ROOT, p))]


PAGES = pages()
COPIES = {address(p) for p in PAGES}
# Site address (no .html, no trailing slash) -> the copy of that page.
BY_URL = {site_path("", p).rstrip("/") or "/": "/" + address(p) for p in PAGES}


def copy_link(site_url):
    """The Markdown copy of a page on this site, or the address unchanged."""
    return BY_URL.get(re.sub(r"\.html$", "", site_url).rstrip("/") or "/", site_url)


def widget_text(m):
    """A live tool, for someone who cannot run it: only its "By hand" part."""
    hand = re.search(r"((?:By hand|In a terminal): .*?)</p>", m.group(1), re.S)
    if not hand:
        return ""
    text = re.sub(r"</?code>", "`", hand.group(1))
    return re.sub(r'<a href="([^"]+)">(.*?)</a>', r"[\2](\1)", text) + "\n"


def link_copies(src, text):
    """Point every link to a page on this site at its Markdown copy."""
    text = LINK.sub(lambda m: f"]({copy_link(site_path(src, m.group(1)))}{m.group(2) or ''})", text)
    text = ROOTED.sub(lambda m: f"]({copy_link(m.group(1))}{m.group(2) or ''})", text)
    return HREF.sub(lambda m: f'href="{copy_link(m.group(1))}{m.group(2) or ""}"', text)


def main():
    text = INCLUDE.sub(replace, sys.stdin.read())
    if len(sys.argv) > 1:
        src = sys.argv[1]
        text = link_copies(src, WIDGET.sub(widget_text, text))
        if text.startswith("---\n"):
            end = text.index("\n---", 3)
            text = re.sub(r"\n(permalink|find):[^\n]*", "", text[:end]) + text[end:]
    sys.stdout.write(text)


if __name__ == "__main__":
    main()
