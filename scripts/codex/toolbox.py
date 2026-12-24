"""The Codex toolbox: read-only answers over the Structs docs.

Six tools, each a thin index over files already in this repository. They never
reach the network, never sign, and never invent: every answer is a stored fact,
rule, page, table row or signature, returned with where it came from. If a tool
cannot answer, it says so and points at the page to read.

  search(query)            find facts, rules, pages and error strings
  get(path, section)       one page as plain Markdown, atoms resolved
  verify(id_or_text)       one fact or rule, with its pinned source
  explain_error(text)      an error string or code -> meaning and fix
  power_budget(...)        headroom and whether given builds fit
  preview_move(command)    check a structsd tx command and draft its Approval Block

Used by scripts/codex.py (command line).
Python standard library only.
"""
import json
import os
import re
import shlex

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SITE = "https://structs.ai"
SKIP_PREFIX = ("vendor/", "_site/", ".references/", "skills/", "md/", "node_modules/", ".git/")
SKIP_FILES = {"CHANGELOG.md", "CHANGELOG-ARCHIVE.md"}
INCLUDE = re.compile(r'\{%-?\s*include\s+(fact|rule)\.html\s+id="([^"]+)"[^%]*-?%\}')
WORD = re.compile(r"[a-z0-9][a-z0-9_.-]*")

# Charge-consuming messages: app/ante/maps.go:300-315 (structsd v0.24.0).
CHARGE_COMMANDS = {
    "struct-activate", "struct-attack", "struct-build-initiate", "struct-defense-clear",
    "struct-defense-set", "struct-move", "struct-stealth-activate", "struct-stealth-deactivate",
    "struct-trash",
}
COMPUTE_COMMANDS = {"struct-build-compute", "struct-ore-mine-compute", "struct-ore-refine-compute", "planet-raid-compute", "fleet-depot-sell-compute"}
FLAGS_WITH_VALUE = {"--from", "--gas", "--gas-adjustment", "--fees", "--gas-prices", "--chain-id", "--node",
                    "--keyring-backend", "--output", "-o", "--broadcast-mode", "-b", "--home", "--sequence",
                    "--account-number", "--note", "--allocation-type", "--controller", "--fee-granter",
                    "--fee-payer", "-D", "--difficulty_target_start", "--priority-denoms", "--batch-size",
                    "--packet-timeout-height", "--packet-timeout-revision", "--packet-timeout-timestamp",
                    "--packet-memo", "--rate-capacity", "--recipient-depot-id", "--quantity", "--slot", "--operating-ambit",
                    "--guild-id", "--player-id", "--struct-id", "--owner-id", "--from-owner-id", "--delegator-address", "--substation-id"}

_cache = {}


def _read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def _json(name):
    if name not in _cache:
        _cache[name] = json.loads(_read(os.path.join("_data", name)))
    return _cache[name]


def _facts():
    return {f["id"]: f for f in _json("facts.json")["facts"]}


def _rules():
    return {r["id"]: r for r in _json("rules.json")["rules"]}


def _fact_text(f):
    unit = f.get("unit")
    if not unit:
        return str(f["value"])
    return f"{f['value']}%" if unit == "%" else f"{f['value']} {unit}"


def resolve_atoms(text):
    facts, rules = _facts(), _rules()

    def rep(m):
        kind, atom_id = m.group(1), m.group(2)
        if kind == "fact":
            return _fact_text(facts[atom_id]) if atom_id in facts else f"[unknown fact {atom_id}]"
        r = rules.get(atom_id)
        return f"> **Rule {atom_id}:** {r['statement']}" if r else f"[unknown rule {atom_id}]"

    return INCLUDE.sub(rep, text)


def _provenance():
    f = _json("facts.json")
    return {"verified_against": f["verified_against"], "verified_at": f["verified_at"]}


def _url(path):
    p = path[:-3] if path.endswith(".md") else path
    if p.endswith("/index") or p == "index":
        p = p[: -len("index")]
    return f"{SITE}/{p}"


# --------------------------------------------------------------------------- pages

def _pages():
    if "pages" in _cache:
        return _cache["pages"]
    pages = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        rel_dir = os.path.relpath(dirpath, ROOT)
        rel_dir = "" if rel_dir == "." else rel_dir + "/"
        if rel_dir.startswith(SKIP_PREFIX) or "/node_modules/" in rel_dir or rel_dir.startswith("."):
            if rel_dir != ".cursor/" and not rel_dir.startswith(".cursor/"):
                dirnames[:] = []
                continue
        for name in filenames:
            if not name.endswith(".md"):
                continue
            rel = rel_dir + name
            if rel in SKIP_FILES:
                continue
            text = _read(rel)
            title, desc = "", ""
            if text.startswith("---"):
                end = text.find("\n---", 3)
                for line in text[3:end].splitlines():
                    if line.startswith("title:"):
                        title = line.split(":", 1)[1].strip().strip('"')
                    elif line.startswith("description:") or line.startswith("meta_description:"):
                        desc = desc or line.split(":", 1)[1].strip().strip('"')
            if not title:
                m = re.search(r"^# (.+)$", text, re.M)
                title = m.group(1).strip() if m else rel
            headings = re.findall(r"^#{2,3} (.+)$", text, re.M)
            pages.append({"path": rel, "title": title, "description": desc, "headings": headings})
    _cache["pages"] = pages
    return pages


def get(path, section=None, max_words=2500):
    """One page as plain Markdown: front matter removed, atoms resolved.

    path: repository path ("new/hour-1.md"), site path ("/new/hour-1"), or URL.
    section: optional heading text; returns only that section.
    """
    p = re.sub(r"^https?://structs\.ai", "", path.strip()).lstrip("/").split("#")[0]
    candidates = [p, p + ".md", p.rstrip("/") + "/index.md", p.replace(".html", ".md")]
    if p.startswith("skills/"):
        candidates += [".cursor/" + c for c in candidates]
    rel = next((c for c in candidates if c and os.path.isfile(os.path.join(ROOT, c))), None)
    if not rel:
        hits = search(path, limit=3)["results"]
        return {"found": False, "error": f"no page at {path}", "suggestions": hits}
    text = _read(rel)
    if text.startswith("---"):
        text = text[text.find("\n---", 3) + 4:].lstrip("\n")
    text = resolve_atoms(text)
    if section:
        heads = list(re.finditer(r"^(#{1,6}) (.+)$", text, re.M))
        want = section.strip().lower()
        start = next((h for h in heads if want in h.group(2).lower()), None)
        if not start:
            lines, header, keep = text.splitlines(), [], []
            for i, line in enumerate(lines):
                if line.startswith("|") and i + 1 < len(lines) and re.match(r"^\|[-| :]+\|$", lines[i + 1].strip()):
                    header = [line, lines[i + 1]]
                if want in line.lower():
                    keep += ([*header] if line.startswith("|") and header and header[0] not in keep else []) + [line]
            if not keep:
                return {"found": False, "path": rel, "error": f"no section or line matching '{section}'",
                        "sections": [h.group(2) for h in heads]}
            return {"found": True, "path": rel, "url": _url(rel), "truncated": False,
                    "markdown": f"Lines of {rel} matching '{section}':\n\n" + "\n".join(keep)}
        level = len(start.group(1))
        nxt = next((h for h in heads if h.start() > start.start() and len(h.group(1)) <= level), None)
        text = f"[section matched: {start.group(2)}]\n\n" + text[start.start(): nxt.start() if nxt else len(text)]
    words = text.split()
    truncated = len(words) > max_words
    if truncated:
        heads = [h for h in re.findall(r"^#{2,3} (.+)$", text, re.M)]
        cut = len(" ".join(words[:max_words]))
        text = text[:cut] + f"\n\n[truncated at {max_words} words. Sections: " + " | ".join(heads) + "]"
    return {"found": True, "path": rel, "url": _url(rel), "truncated": truncated, "markdown": text}


# --------------------------------------------------------------------------- errors

def _error_rows():
    if "errors" in _cache:
        return _cache["errors"]
    rows = []
    for line in _read("play/errors.md").splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) >= 3 and cells[0] and not cells[0].startswith("-") and cells[0] != "Error substring":
            rows.append({"source": "play/errors.md", "match": cells[0], "meaning": cells[1], "fix": cells[2]})
    space = None
    for line in _read("api/error-codes.md").splitlines():
        if line.startswith("## "):  # each codespace has its own section
            head = re.match(r"## `([\w-]+)`", line)
            space = head and head.group(1)
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if not space or len(cells) < 3 or not re.fullmatch(r"\d{4}( / \d{4})*", cells[0]):
            continue
        names = [n.strip().strip("`") for n in cells[2].split(" / ")]
        for code, name in zip(cells[0].split(" / "), names, strict=True):  # "2020 / 2021" is two codes
            rows.append({"source": "api/error-codes.md", "codespace": space, "code": code,
                         "match": f"`{name}`", "meaning": name, "fix": cells[1]})
    _cache["errors"] = rows
    return rows


def explain_error(text):
    """Map an error string or numeric code to its meaning and fix."""
    q = text.strip()
    ql = q.lower()
    codes = set(re.findall(r"\b(\d{4})\b", q))
    hits = []
    for row in _error_rows():
        m = row["match"].strip("`").lower()
        score = 0
        if row.get("code") and row["code"] in codes:
            score = 3
        elif m and len(m) > 3 and (m in ql or ql in m):
            score = 2
        elif any(code in row["match"] or code in row["meaning"] for code in codes):
            score = 2
        if score:
            hits.append((score, row))
    if not hits:
        want = set(_tokens(q))
        for row in _error_rows():
            overlap = len(want & set(_tokens(row["match"] + " " + row["meaning"])))
            if overlap >= 2 or (overlap == 1 and len(want) == 1):
                hits.append((overlap / 10, row))
    hits.sort(key=lambda h: -h[0])
    if not hits:
        return {"found": False, "error": text,
                "next": "Search the full lookup: get('play/errors.md'), or search(text)."}
    return {"found": True, "error": text, "matches": [h[1] for h in hits[:4]], "provenance": _provenance()}


# --------------------------------------------------------------------------- verify / search

def verify(query):
    """Return one fact or rule with its source, by id ("F.mine.steps") or by words."""
    facts, rules = _facts(), _rules()
    q = query.strip()
    if q in facts or q in rules:
        atom = facts.get(q) or rules.get(q)
        kind = "fact" if q in facts else "rule"
    else:
        found = [r for r in search(q, limit=10)["results"] if r["kind"] in ("fact", "rule")]
        if not found:
            return {"found": False, "query": query, "next": "No stored fact or rule matches; read the page instead."}
        kind, atom = found[0]["kind"], (facts.get(found[0]["id"]) or rules.get(found[0]["id"]))
    out = {"found": True, "kind": kind, "atom": atom, "provenance": _provenance(),
           "related_rules": related_rules([atom["id"]]),
           "repos": _json("facts.json").get("repos", {})}
    if kind == "fact":
        out["answer"] = f"{atom['text']}: {_fact_text(atom)}"
    else:
        out["answer"] = atom["statement"]
        out["canonical_page"] = _url(atom["home"])
    return out


STOP = set("a an and are as at be by can do does for from how i in is it my of on or should that the this to "
           "what when where which who why will with you your me we".split())


def _stem(t):
    for suf in ("ing", "ed", "es", "s"):
        if t.endswith(suf) and len(t) - len(suf) >= 3:
            t = t[: -len(suf)]
            break
    return t[:-1] if t.endswith("e") and len(t) > 3 else t


def _snip(text, n=220):
    text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text or "")
    return text if len(text) <= n else text[:n].rsplit(" ", 1)[0] + " …"


CRISIS = ("raid", "attack", "offline", "stall", "fail", "compromis", "deplet", "hack", "stolen", "lost")


def related_rules(ids, exclude=None):
    """The rules an answer must travel with: each rule's curated `related` list in _data/rules.json."""
    rules, seen, out = _rules(), set(), []
    for rid in ids:
        for rel in rules.get(rid, {}).get("related", []):
            if rel != exclude and rel not in seen and rel not in ids:
                seen.add(rel)
                out.append({"id": rel, "statement": rules[rel]["statement"]})
    return out


def _tokens(s):
    return [_stem(t) for t in WORD.findall(s.lower()) if len(t) > 1 and t not in STOP]


def search(query, limit=8):
    """Find facts, rules, error strings and pages matching the query."""
    q = _tokens(query)
    if not q:
        return {"query": query, "results": []}
    results = []

    def score(text, weight=1.0):
        toks = set(_tokens(text))
        return weight * sum(1 for t in q if t in toks or any(x.startswith(t) for x in toks if len(t) > 3))

    asks_time = any(w in query.lower() for w in ("how long", "duration", "time", "hours", "minutes"))

    for f in _facts().values():
        s = score(f["id"].replace(".", " ") + " " + f["text"] + " " + str(f["value"]), 1.6) + (5 if query.strip() == f["id"] else 0)
        if s and asks_time and f.get("unit") in ("h", "min", "s"):
            s += 1.5
        if s:
            results.append({"kind": "fact", "id": f["id"], "title": f["text"], "snippet": _fact_text(f), "score": s})
    for r in _rules().values():
        s = score(r["id"].replace(".", " ") + " " + r["statement"], 1.6) + (5 if query.strip() == r["id"] else 0)
        s += score(r["id"].replace(".", " ").replace("-", " "), 1.2) if s else 0
        if s:
            results.append({"kind": "rule", "id": r["id"], "title": r["id"], "snippet": _snip(r["statement"]),
                            "url": _url(r["home"]), "score": s})
    for e in _error_rows():
        s = score(e["match"] + " " + e["meaning"], 1.2) + (6 if e.get("code") and e["code"] in query else 0)
        if not e.get("code") and re.search(r"\b\d{4}\b", query) and re.search(r"\b\d{4}\b", query).group(0) in e["match"]:
            s += 5
        if s:
            results.append({"kind": "error", "id": e.get("code") or e["match"].strip("`"), "title": e["match"],
                            "snippet": _snip(e["fix"]), "url": _url(e["source"]), "score": s})
    for p in _pages():
        s = score(p["title"], 1.4) + score(p["description"], 0.6) + score(" ".join(p["headings"]), 0.3)
        if p["path"].startswith((".cursor/skills/", "new/", "back/", "run/", "reactor/", "raid/", "world/", "play/", "help/")):
            s *= 1.2
        if p["path"].startswith("playbooks/situations/") and any(c in query.lower() for c in CRISIS):
            s += 3
        topic = p["path"].split("/")[0] if p["path"].endswith("/index.md") else None
        if topic and _stem(topic) in q:
            s += 4
        if s:
            results.append({"kind": "page", "id": p["path"], "title": p["title"], "snippet": _snip(p["description"]),
                            "url": _url(p["path"].replace(".cursor/", "")), "score": round(s, 2)})
    results.sort(key=lambda r: -r["score"])
    out = {"query": query, "results": results[:limit]}
    if any(c in query.lower() for c in CRISIS):
        out["if_this_is_happening_now"] = "Read the crisis card first: " + _url("help/index.md") + \
            " (under attack: " + _url("playbooks/situations/under-attack.md") + ")"
    rr = related_rules([r["id"] for r in out["results"] if r["kind"] == "rule"])
    if rr:
        out["related_rules"] = rr
    return out


# --------------------------------------------------------------------------- power

def _struct_types():
    if "types" in _cache:
        return _cache["types"]
    types = {}
    for line in _read("generated/struct-types.md").splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) > 7 and cells[0].isdigit():
            types[int(cells[0])] = {"id": int(cells[0]), "name": cells[1], "build_draw_mw": int(cells[6]),
                                    "passive_draw_mw": int(cells[7]), "build_difficulty": int(cells[5])}
    _cache["types"] = types
    return types


def _power_number(value):
    # Preserve individual uint64 values and reject malformed numeric inputs.
    if not re.fullmatch(r"0|[1-9][0-9]{0,19}", str(value)) or int(value) >= 1 << 64:
        raise ValueError("power fields must be unsigned 64-bit integers in mW")
    return int(value)


def _power_object(value):
    obj = json.loads(value) if isinstance(value, str) else value
    if not isinstance(obj, dict):
        raise ValueError("expected a JSON object for the power read")
    return obj


def power_budget(capacity=None, capacity_secondary=None, load=0, structs_load=0, build=None, player_json=None, diversity_json=None):
    """Headroom in watts, and whether each planned build fits.

    Give usable primary capacity, substation share and both loads in mW, or
    supply same-height player and owner-reactor-diversity CLI JSON and
    the connected substation's connectionCapacity in mW.
    build: struct type ids or names to build, in order (e.g. [14, 15]).
    """
    try:
        if player_json is not None:
            data = _power_object(player_json)
            player = _power_object(data.get("Player", data.get("player", data)))
            grid = _power_object(data.get("gridAttributes", player))
            if "gridAttributes" not in data and "capacity" not in grid:
                raise ValueError("missing player grid attributes")
            capacity = _power_number(grid.get("capacity", 0))
            if capacity_secondary is None:
                if player.get("substationId"):
                    raise ValueError("supply the connected substation's connectionCapacity in mW as capacity_secondary at the same height")
                capacity_secondary = grid.get("capacitySecondary", 0)
            if capacity or diversity_json is not None:
                d = _power_object(diversity_json or {})
                # The CLI omits zero protobuf scalars in a valid response.
                if (d.get("infusionInventoryComplete") is not True or not player.get("id")
                        or _power_object(d.get("stored")).get("ownerId") != player["id"]
                        or _power_number(d.get("storedCapacity", 0)) != capacity):
                    raise ValueError("supply complete owner-reactor-diversity JSON for this player at the same height")
                usable = _power_number(d.get("usablePrimaryCapacity", 0))
                if usable > capacity:
                    raise ValueError("usable primary capacity exceeds stored capacity")
                capacity = usable
            load = grid.get("load", 0)
            structs_load = grid.get("structsLoad", 0)
        elif diversity_json is not None or capacity is None:
            raise ValueError("give usable primary capacity (mW) or player_json with diversity_json")
        supply = _power_number(capacity) + _power_number(0 if capacity_secondary is None else capacity_secondary)
        demand = _power_number(load) + _power_number(structs_load)
    except ValueError as exc:
        return {"ok": False, "error": str(exc)}
    headroom = supply - demand
    types = _struct_types()
    plan, running = [], headroom
    for item in build or []:
        t = None
        if str(item).isdigit():
            t = types.get(int(item))
        else:
            t = next((x for x in types.values() if str(item).lower() in x["name"].lower()), None)
        if not t:
            plan.append({"struct": item, "error": "unknown struct type"})
            continue
        fits = running >= t["build_draw_mw"]
        plan.append({"struct": f"{t['name']} (type {t['id']})", "build_draw_w": t["build_draw_mw"] / 1000,
                     "fits": fits, "headroom_before_w": running / 1000})
        if fits:
            running -= t["build_draw_mw"]
    total = sum(b.get("build_draw_w", 0) for b in plan)
    return {"ok": True, "online": headroom >= 0, "planned_build_draw_w": total,
            "short_by_w": max(0.0, total - headroom / 1000) if plan else 0.0, "supply_w": supply / 1000, "demand_w": demand / 1000,
            "headroom_w": headroom / 1000, "builds": plan,
            "formula": "headroom = (usablePrimaryCapacity + connectionCapacity) - (load + structsLoad)",
            "first_hour_need": "Player 25 W + Command Ship 50 W + Extractor 500 W + Refinery 500 W = 1,075 W (F.power.onboarding)",
            "if_short": "Build one struct at a time, choose a better-powered guild, deactivate structs you don't "
                        "need, or open an energy agreement once you have Alpha in your vault.",
            "source": "generated/struct-types.md (draws, structsd v0.24.0)"}


# --------------------------------------------------------------------------- moves

def _signatures():
    if "sigs" in _cache:
        return _cache["sigs"]
    sigs = {}
    for line in _read("generated/structsd-signatures.txt").splitlines():
        if line.startswith("#") or not line.strip():
            continue
        parts = line.split("\t")
        if len(parts) >= 2:
            sigs[(parts[0], parts[1])] = re.findall(r"\[([^\]]+)\]", parts[2] if len(parts) > 2 else "")
    _cache["sigs"] = sigs
    return sigs


def _tiers():
    """Commands named in SAFETY.md's tier lists, with the bullet text as the condition."""
    if "tiers" in _cache:
        return _cache["tiers"]
    tiers, current = {}, None
    for line in _read("SAFETY.md").splitlines():
        m = re.match(r"^### Tier (\d)", line)
        if m:
            current = int(m.group(1))
            continue
        if line.startswith("## "):
            current = None
        if current is None or not line.startswith("- "):
            continue
        for cmd in re.findall(r"`([a-z][a-z0-9-]+)`", line):
            tiers.setdefault(cmd, []).append({"tier": current, "when": line[2:].strip()})
    # SAFETY describes these in prose without naming the command.
    tiers.setdefault("struct-build-initiate", []).extend([
        {"tier": 0, "when": "Building structs below your standing-order build-cost cap"},
        {"tier": 1, "when": "Long builds (Ore Bunker, PDC, World Engine), and building a generator"},
    ])
    _cache["tiers"] = tiers
    return tiers


def preview_move(command):
    """Check a structsd tx command against the docs and draft its Approval Block. Never runs it."""
    raw = command.strip()
    m = re.match(r"^structsd\s+tx\s+structs\s+([a-z][a-z0-9-]*)(.*)$", raw)
    if not m:
        return {"ok": False, "error": "expected `structsd tx structs <command> ...`"}
    cmd, rest = m.group(1), m.group(2)
    sigs = _signatures()
    problems, notes = [], []
    if ("tx", cmd) not in sigs:
        return {"ok": False, "command": cmd, "error": f"`{cmd}` is not a structsd v0.24.0 tx command",
                "suggestions": [r for r in search(cmd, limit=3)["results"]]}
    try:
        toks = shlex.split(rest)
    except ValueError as exc:
        return {"ok": False, "command": cmd, "error": str(exc)}
    positional, flags, i, seen_dashdash = [], {}, 0, False
    while i < len(toks):
        t = toks[i]
        if t == "--":
            seen_dashdash = True
            positional.extend(toks[i + 1:])
            break
        if t.startswith("-"):
            name, sep, val = t.partition("=")
            if name in FLAGS_WITH_VALUE:
                if not sep and i + 1 < len(toks) and not toks[i + 1].startswith("-"):
                    val = toks[i + 1]
                    i += 1
                if not val:
                    problems.append(f"missing value for {name}")
            flags[name] = val or True
        else:
            positional.append(t)
        i += 1
    expected = sigs[("tx", cmd)]
    is_compute = cmd in COMPUTE_COMMANDS
    local = flags.get("--proof-only") in (True, "true", "1")
    if "--proof-only" in flags and not is_compute:
        problems.append("this command has no --proof-only mode")
    delayed = any(t.startswith("-D") or t == "--difficulty_target_start" for t in flags)
    if "--difficulty" in flags or (delayed and cmd not in {"struct-build-compute", "planet-raid-compute"}):
        problems.append("only build and raid workers accept -D / --difficulty_target_start")
    if cmd == "fleet-depot-sell-compute" and local:
        expected = expected[:1]
    optional = 1 if cmd == "planet-explore" else 0
    if not (len(expected) - optional <= len(positional) <= len(expected)):
        problems.append(f"takes {len(expected)} argument(s) [{', '.join(expected)}], got {len(positional)}")
    if not local:
        if flags.get("--gas") != "auto":
            problems.append("use `--gas auto` for a signed submission")
        if "--from" not in flags:
            problems.append("missing `--from [key]`")
    if seen_dashdash and any(p.startswith("-") for p in positional):
        problems.append("flags must precede `--`")
    if cmd == "vault-ibc-transfer":
        height = flags.get("--packet-timeout-height")
        timestamp = flags.get("--packet-timeout-timestamp")
        if not any(v and v != "0" for v in (height, timestamp)):
            problems.append("supply an absolute packet timestamp or counterparty height")
        if "--packet-timeout-revision" in flags and (not height or height == "0"):
            problems.append("a timeout revision needs a packet height")
        notes.append("Paid transfer. Check fees and follow the channel and sequence through acknowledgement or refund.")
    has_y = "-y" in flags or "--yes" in flags
    if has_y and not is_compute:
        notes.append("use -y only after approval for this exact command")
    tier_info = _tiers().get(cmd, [])
    if local and is_compute:
        notes.append("Local proof only. No broadcast, credit, reservation or payout.")
        tier_info = [{"tier": 0, "when": "Local proof preparation"}]
    elif is_compute:
        notes.append("This worker can sign and submit. Obtain approval before launch.")
        if cmd != "fleet-depot-sell-compute":
            tier_info = [{"tier": 1, "when": "Signed work submission"}]
    if cmd in {"fleet-depot-sell", "fleet-depot-sell-compute"} and not local:
        notes.append("Retires the selected hull. Check its reference window, depot, denomination and minimum payout.")

    tiers = sorted({t["tier"] for t in tier_info})
    tier_text = (" or ".join(f"Tier {t}" for t in tiers) + " depending on conditions") if len(tiers) > 1 else (
        f"Tier {tiers[0]}" if tiers else "not listed in SAFETY's tiers: treat as Tier 0 only if it is routine "
                                        "for you, otherwise ask")
    charge = "uses charge: one charge action per player per block (2021)" if cmd in CHARGE_COMMANDS else "no charge"
    errors = [r for r in _error_rows() if cmd in r["meaning"] or cmd in r["fix"] or cmd in r["match"]][:4]
    argv = ["structsd", "tx", "structs", cmd, *toks]
    # Present every token, including repeated flags, in the order supplied.
    action = shlex.join(argv)
    if any(not c.isprintable() for c in action):
        return {"ok": False, "error": "command contains non-printable characters"}
    block = "\n".join([
        "=== Approval Block ===",
        f"Action:        {action}",
        f"Tier:          {tier_text}",
        f"Signer:        {'none (local proof)' if local else flags.get('--from', '[key]')}",
        f"Charge:        {charge}",
        "Reversibility: [state it: see SAFETY for this command]",
        "Blast radius:  [what changes for you and for others]",
        "Pre-flight:    [ ] power headroom  [ ] Command Ship online  [ ] no raid in progress",
        "Proceed?",
    ])
    return {"ok": not problems, "command": cmd, "arguments": dict(zip(expected, positional)), "argv": argv, "problems": problems,
            "notes": notes, "tier": tier_text, "tier_conditions": tier_info, "charge": charge,
            "related_errors": errors, "approval_block": block, "signs_nothing": True,
            "provenance": {"signatures": "generated/structsd-signatures.txt (structsd v0.24.0)",
                           "tiers": "SAFETY.md", "charge": "app/ante/maps.go:300-315"}}


TOOLS = {
    "search": (search, "Find stored facts, rules, error strings and pages that match a question or term.",
               {"query": "string", "limit": "integer?"}),
    "get": (get, "Return one docs page as plain Markdown with facts and rules filled in; optionally one section.",
            {"path": "string", "section": "string?", "max_words": "integer?"}),
    "verify": (verify, "Return one stored fact or rule (by id like F.mine.steps, or by words) with its pinned source.",
               {"query": "string"}),
    "explain_error": (explain_error, "Explain an error string or numeric code: meaning and fix.",
                      {"text": "string"}),
    "power_budget": (power_budget, "Compute power headroom (from usable mW or same-height player and diversity JSON) and whether planned "
                                   "builds fit.",
                     {"capacity": "integer?", "capacity_secondary": "integer?", "load": "integer?",
                      "structs_load": "integer?", "build": "array?", "player_json": "string?", "diversity_json": "string?"}),
    "preview_move": (preview_move, "Check a `structsd tx structs` command (arguments, flags, tier, charge) and draft "
                                   "its Approval Block. Read-only: it never runs or signs anything.",
                     {"command": "string"}),
}
