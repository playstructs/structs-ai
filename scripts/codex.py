#!/usr/bin/env python3
"""The Codex toolbox from the command line. Read-only; never signs anything.

  scripts/codex.py search "refine while raided"
  scripts/codex.py get new/hour-1 --section "Check your power"
  scripts/codex.py verify F.mine.steps
  scripts/codex.py explain-error "account sequence mismatch"
  scripts/codex.py power-budget --capacity 0 --capacity-secondary 1200000 --load 25000 --structs-load 50000 --build 14 15
  scripts/codex.py preview-move "structsd tx structs struct-build-initiate --from me --gas auto -- 1-42 14 land 0"

Output is JSON. Never signs or acts on the game.
"""
import argparse
import json
import os
from pathlib import Path
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "codex"))
import toolbox  # noqa: E402


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="tool", required=True)
    s = sub.add_parser("search"); s.add_argument("query"); s.add_argument("--limit", type=int, default=8)
    g = sub.add_parser("get"); g.add_argument("path"); g.add_argument("--section"); g.add_argument("--max-words", type=int, default=2500)
    v = sub.add_parser("verify"); v.add_argument("query")
    e = sub.add_parser("explain-error"); e.add_argument("text")
    p = sub.add_parser("power-budget")
    p.add_argument("--capacity", type=int, help="usablePrimaryCapacity in mW"); p.add_argument("--capacity-secondary", type=int, help="substation connectionCapacity, mW")
    p.add_argument("--load", type=int, default=0); p.add_argument("--structs-load", type=int, default=0)
    p.add_argument("--build", nargs="*"); p.add_argument("--player-json", help="file with `structsd query structs player -o json` output, or - for stdin")
    p.add_argument("--diversity-json", help="same-height owner-reactor-diversity CLI JSON file")
    m = sub.add_parser("preview-move"); m.add_argument("command")
    a = ap.parse_args()

    if a.tool == "search":
        out = toolbox.search(a.query, a.limit)
    elif a.tool == "get":
        out = toolbox.get(a.path, a.section, a.max_words)
    elif a.tool == "verify":
        out = toolbox.verify(a.query)
    elif a.tool == "explain-error":
        out = toolbox.explain_error(a.text)
    elif a.tool == "power-budget":
        pj = None
        if a.player_json:
            pj = sys.stdin.read() if a.player_json == "-" else Path(a.player_json).read_text()
        diversity = Path(a.diversity_json).read_text() if a.diversity_json else None
        out = toolbox.power_budget(a.capacity, a.capacity_secondary, a.load, a.structs_load, a.build, pj, diversity)
    else:
        out = toolbox.preview_move(a.command)
    if a.tool == "get" and out.get("found"):
        print(out["markdown"])
        return
    print(json.dumps(out, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
