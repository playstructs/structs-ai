#!/usr/bin/env python3
"""Every published page has one home in _data/nav.yml, and every row there names a real page.

Run after jekyll build:  python3 scripts/ci/check-nav.py [site dir]   (default _site)
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SITE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "_site")
ALONE = {"/", "/lab/", "/404"}  # not part of a tab


def clean(url: str) -> str:
    return re.sub(r"index$", "", url.replace(".html", ""))


def main() -> int:
    text = (ROOT / "_data/nav.yml").read_text()
    urls = re.findall(r"\{ title: .*?, url: ([^ ,}]+)", text)
    rows = [clean(u) for u in urls]
    prefixes = [p.strip() for m in re.findall(r"match: \[([^\]]*)\]", text) for p in m.split(",")]
    real = {clean(u): u for u in re.findall(r"<loc>https?://[^/]+(/[^<]*)</loc>", (SITE / "sitemap.xml").read_text()) if not u.endswith(".txt")}
    locs = set(real)
    # The exact address, as a server would find it. A noindex page can be a row without being in the sitemap.
    exists = lambda u: (SITE / (u.lstrip("/") + ("index.html" if u.endswith("/") else "" if u.endswith(".html") else ".html"))).is_file()
    bad = [f"{u}: listed twice" for u in sorted({u for u in rows if rows.count(u) > 1})]
    bad += [f"{u}: listed, but no such page" for u in urls if not exists(u)]
    bad += [f"{u}: the page's address is {real[clean(u)]}" for u in urls if clean(u) in real and real[clean(u)] != u]
    bad += [f"{p}: matches no page" for p in prefixes if p not in ("/config/", "/.cursor/") and not any(u.startswith(p) for u in locs | set(rows))]
    bad += [f"{p}: two groups claim this prefix" for p in sorted({p for p in prefixes if prefixes.count(p) > 1})]
    bad += [f"{u}: no home; add a row or a match prefix" for u in sorted(locs - set(rows) - ALONE) if not any(u.startswith(p) for p in prefixes)]
    for b in bad:
        print(f"FAIL {b}")
    if not bad:
        print(f"OK: {len(locs)} pages, {len(rows)} listed, every page has one home")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
