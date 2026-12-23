#!/usr/bin/env python3
"""Render the fact and rule atoms into reference/facts.md, and write a Markdown
copy of every page, served at the page's repo path: /new/hour-1.md, /raid/index.md.

The atoms in _data/facts.json and _data/rules.json are the single stored copy
of every number and rule the docs depend on. Jekyll pages embed them with
{% include fact.html id="F.x" %}; agents read /facts.json and /rules.json.
This script writes the human-readable index page.

The copies live in md/ as .txt files with a permalink, because the site build would
turn a .md file into HTML. In them the atoms are filled in, front matter and page
widgets are gone, and links lead to other copies, so an agent never has to load HTML.

Usage: scripts/gen-atoms.py           write reference/facts.md and md/ copies
       scripts/gen-atoms.py --check   exit 1 if any generated file is stale
"""
import importlib.util
import collections
import json
import math
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "reference", "facts.md")


def load(name):
    with open(os.path.join(ROOT, "_data", name), encoding="utf-8") as f:
        return json.load(f)


def cell(text):
    return str(text).replace("|", "\\|").replace("\n", " ")


def fmt_value(f):
    v = f["value"]
    if isinstance(v, int) and not isinstance(v, bool) and abs(v) >= 10000:
        v = f"{v:,}"
    unit = f.get("unit")
    return f"`{v}`" + (f" {unit}" if unit else "")


def render():
    facts = load("facts.json")
    rules = load("rules.json")
    lines = [
        "---",
        'title: "Facts and rules: the single source"',
        'description: "Every number and rule the Structs docs depend on, stored once with its source in the pinned chain release. Generated from the atom files."',
        "kind: reference",
        "authority: source",
        f"verified_against: \"{facts['verified_against']}\"",
        f"verified_at: {facts['verified_at']}",
        "generated_by: scripts/gen-atoms.py",
        "---",
        "",
        "# Facts and rules: the single source",
        "",
        "> Generated from `_data/facts.json` and `_data/rules.json`. Do not hand-edit: change the atom, then run `scripts/gen-atoms.py`.",
        "> Agents: the same data is at [`/facts.json`](/facts.json) and [`/rules.json`](/rules.json).",
        "",
        f"Verified against **{facts['verified_against']}** on {facts['verified_at']}. "
        "Source paths are in the structsd repository unless they name another one. "
        "Times are for blocks of about 1.5 seconds.",
        "",
        "When two pages disagree, this page wins. If this page is wrong, fix the atom: every page that embeds it changes too, "
        "and the claim lint (`scripts/ci/check-claims.py`) stops the old wording from coming back.",
        "",
        f"**Which version is the network on?** {facts['network_note'].replace('`since`', '*From v0.24.0*').replace('An entry with *From v0.24.0* is', 'An entry marked *From v0.24.0* is').replace(', and `before` says what holds until then', '; it says what holds until then')}",
        "",
        "## Source repositories",
        "",
        "| Repository | Pinned commit |",
        "|---|---|",
    ]
    for name, repo in facts.get("repos", {}).items():
        tag = f" ({repo['tag']})" if repo.get("tag") else ""
        lines.append(f"| [{name}]({repo['url']}) | [`{repo['commit'][:12]}`]({repo['url']}/tree/{repo['commit']}){tag} |")
    lines += [
        "",
        "## Rules",
        "",
    ]
    for r in rules["rules"]:
        lines += [
            f"### {r['id']}",
            "",
            _resolve.rule_text(r),
            "",
            f"- Canonical page: [{r['home']}](../{r['home']})",
            f"- Source: `{r['source']}`",
            "",
        ]
    lines += ["## Facts", "", "| ID | Value | Meaning | Source |", "|---|---|---|---|"]
    for f in facts["facts"]:
        derived = " (derived)" if f.get("derived") else ""
        if f.get("since"):
            derived += f". From {f['since']}; before that: {f['before']}"
        lines.append(f"| `{f['id']}` | {cell(fmt_value(f))} | {cell(f['text'])}{derived} | `{cell(f['source'])}` |")
    lines.append("")
    return "\n".join(lines)


TWINS = os.path.join(ROOT, "md")
_spec = importlib.util.spec_from_file_location("resolve_atoms", os.path.join(ROOT, "scripts", "resolve-atoms.py"))
_resolve = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_resolve)
SITE = "https://structs.ai"


CODE = re.compile(r"(^```.*?^```[^\n]*$|^~~~.*?^~~~[^\n]*$|`[^`\n]+`)", re.M | re.S)
LAYOUT = r"div|nav|p|ul|ol|section|article|aside|span|small|figure|noscript|b|strong|em|i|br|code|img|svg|path"


def untag(text):
    """Turn the few pages laid out in HTML into plain Markdown; code samples are left alone."""
    parts = CODE.split(text)
    for i in range(0, len(parts), 2):
        t = parts[i]
        t = re.sub(r"(</\w+>)(?=<\w)", r"\1 ", t)  # neighbours that only CSS kept apart
        t = re.sub(r'<div class="cx-scene".*?\n</div>\n', "", t, flags=re.S)  # pictures
        t = re.sub(r"<svg.*?</svg>", "", t, flags=re.S)
        t = re.sub(r'<a [^>]*?href="([^"]+)"[^>]*>(.*?)</a>', r"[\2](\1)", t, flags=re.S)
        t = re.sub(r"<h([1-6])[^>]*>(.*?)</h\1>", lambda m: "#" * int(m.group(1)) + " " + re.sub(r"\s*<br>\s*", " ", m.group(2)), t, flags=re.S)
        t = re.sub(r"<li[^>]*>\s*", "- ", t).replace("</li>", "")
        t = re.sub(rf"</?(?:{LAYOUT})(?: [^<>]*)?/?>", "", t)
        parts[i] = re.sub(r"\n{3,}", "\n\n", t)
    return "".join(parts)


def twin(src_path):
    """A page as plain Markdown: no front matter, atoms filled in, links to other copies."""
    raw = open(os.path.join(ROOT, src_path), encoding="utf-8").read()
    title = ""
    if raw.startswith("---"):
        end = raw.index("\n---", 3)
        front, raw = raw[3:end], raw[end + 4:].lstrip("\n")
        for line in front.splitlines():
            if line.startswith("title:"):
                title = line.split(":", 1)[1].strip().strip('"')
    raw = re.sub(r"<!-- In a clone.*?-->\n+", "", raw)
    body = resolve_atoms(raw)
    body = re.sub(r"\{%-?\s*(end)?raw\s*-?%\}\n?", "", body)
    body = _resolve.WIDGET.sub(_resolve.widget_text, body)
    body = re.sub(r"^\{:[^}]*\}\n", "", body, flags=re.M)  # kramdown classes
    body = _resolve.link_copies(src_path, untag(body))
    return f"<!-- {title or src_path} | Markdown copy of {SITE}{_resolve.site_path('', src_path)} | links start at {SITE} -->\n\n" + body


def resolve_atoms(text):
    facts = {f["id"]: f for f in load("facts.json")["facts"]}
    rules = {r["id"]: r for r in load("rules.json")["rules"]}
    inc = re.compile(r'\{%-?\s*include\s+(fact|rule)\.html\s+id="([^"]+)"[^%]*-?%\}')

    def rep(m):
        if m.group(1) == "fact":
            f = facts[m.group(2)]
            unit = f.get("unit")
            return str(f["value"]) if not unit else (f"{f['value']}%" if unit == "%" else f"{f['value']} {unit}")
        return f"> **Rule {m.group(2)}:** {_resolve.rule_text(rules[m.group(2)])}"

    return inc.sub(rep, text)


def page_copy(src_path):
    return f"---\nlayout: null\nsitemap: false\npermalink: /{_resolve.address(src_path)}\n---\n{{% raw %}}{twin(src_path)}{{% endraw %}}\n"


def errors_json():
    """Error strings and codes from play/errors.md and api/error-codes.md, as data for clients."""
    sys.path.insert(0, os.path.join(ROOT, "scripts", "codex"))
    import toolbox
    rows, by_code, site = [], {}, lambda src, text: _resolve.link_copies(src, text).replace("](/", f"]({SITE}/")
    for row in toolbox._error_rows():
        row = {**row, "meaning": site(row["source"], row["meaning"]), "fix": site(row["source"], row["fix"])}
        code = row.get("code") or next(iter(re.findall(r"\((\d{4})\)", row["match"])), None)
        seen = by_code.get(code) if code else None
        if not seen:
            rows.append(row)
            if code:
                row["code"] = code
                by_code[code] = row
        elif row.get("codespace") and not seen.get("codespace"):  # the same error in both pages: keep the fuller advice, add the constant
            seen.update(codespace=row["codespace"], constant=row["meaning"])
        else:
            rows.append(row)
    return json.dumps({"_about": "Generated by scripts/gen-atoms.py from play/errors.md and api/error-codes.md. "
                       "Match `match` (substring) or `code` against a failed transaction's log or code.",
                       "errors": rows}, indent=1, ensure_ascii=False) + "\n"


def search_words(keep=45):
    """The words that set each page apart, best first, for the site's search. It reads titles and headings elsewhere; this is the body."""
    def plain(w):  # one entry for a word and its plural or tense, as search.js folds them
        if len(w) > 5 and re.search(r"(ed|ing)$", w) and not re.search(r"(eed|thing)$", w):
            return re.sub(r"(ed|ing)$", "", w)
        return w[:-1] if len(w) > 3 and re.search(r"[^s]s$", w) else w
    pages, seen_in = {}, collections.Counter()
    for path in _resolve.PAGES:
        text = re.sub(r"\]\([^)]*\)", "] ", twin(path).split("-->", 1)[1]).lower()
        words = collections.Counter(plain(w) for w in re.findall(r"[a-z][a-z'-]{2,}[a-z]", text))
        pages[_resolve.site_path("", path)] = words
        seen_in.update(words.keys())
    out = {}
    for url, words in pages.items():
        score = {w: n ** 0.6 * math.log(len(pages) / seen_in[w]) for w, n in words.items() if seen_in[w] < len(pages) * 0.6}
        out[url] = " ".join(sorted(score, key=lambda w: (-score[w], w))[:keep])
    return json.dumps(out, indent=0, ensure_ascii=False) + "\n"


def outputs():
    files = {OUT: render(), os.path.join(ROOT, "errors.json"): errors_json(), os.path.join(ROOT, "search-words.json"): search_words()}
    for path in _resolve.PAGES:
        files[os.path.join(TWINS, _resolve.address(path)[:-3] + ".txt")] = page_copy(path)
    return files


def main():
    files = outputs()
    if "--check" in sys.argv:
        stale = [os.path.relpath(p, ROOT) for p, text in files.items()
                 if not os.path.exists(p) or open(p, encoding="utf-8").read() != text]
        existing = set()
        for d, _, names in os.walk(TWINS):
            existing.update(os.path.join(d, n) for n in names)
        stale += [os.path.relpath(p, ROOT) for p in existing - set(files)]
        if stale:
            print("stale generated atom files (run scripts/gen-atoms.py): " + ", ".join(sorted(stale)))
            return 1
        return 0
    if os.path.isdir(TWINS):
        for d, _, names in os.walk(TWINS):
            for n in names:
                p = os.path.join(d, n)
                if p not in files:
                    os.remove(p)
    for p, text in files.items():
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8") as f:
            f.write(text)
    print(f"wrote reference/facts.md, errors.json, search-words.json and {len(files) - 3} Markdown copies under md/")
    return 0


if __name__ == "__main__":
    sys.exit(main())
