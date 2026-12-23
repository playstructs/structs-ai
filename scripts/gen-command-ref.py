#!/usr/bin/env python3
"""Generate the command reference (reference/commands/*.md) and the message reference
(api/transactions/messages.md) from the pinned chain source.

Two steps, so CI needs neither the network nor a structsd binary:

  scripts/gen-command-ref.py --snapshot   read the pinned source (STRUCTSD_SRC, or GitHub at the
                                          tag in .structsd-version) into generated/command-source.json
  scripts/gen-command-ref.py              write the pages from that snapshot and the prose in
                                          scripts/command-notes.json
  scripts/gen-command-ref.py --check      fail if the pages are out of date (CI)

What comes from the chain: names, arguments, types, descriptions, flags, the permission each signing
key needs, whether a command spends charge, whether it is free, and what it is throttled by. What is
written by hand, in command-notes.json: argument meanings, examples, notes and how to confirm.
"""
import json
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SNAP = os.path.join(ROOT, "generated", "command-source.json")
# The release before the pinned one: what it lacks is marked "New in". A network that has not
# upgraded yet answers those with "Not Implemented".
PREVIOUS = "v0.23.0"
NOTES = os.path.join(ROOT, "scripts", "command-notes.json")
OUT = os.path.join(ROOT, "reference", "commands")
MESSAGES = os.path.join(ROOT, "api", "transactions", "messages.md")
RECORDS = os.path.join(ROOT, "schemas", "records.md")


def pinned():
    for line in open(os.path.join(ROOT, ".structsd-version")):
        if re.match(r"v\d", line.strip()):
            return line.strip()
    sys.exit("no version in .structsd-version")


# ---------------------------------------------------------------- snapshot
def source(path, tag=None):
    local = os.environ.get("STRUCTSD_SRC")
    if local and not tag:
        return open(os.path.join(local, path)).read()
    url = f"https://raw.githubusercontent.com/playstructs/structsd/{tag or pinned()}/{path}"
    with urllib.request.urlopen(url, timeout=30) as r:
        return r.read().decode()


def go_block(text, name):
    m = re.search(rf"^var {name} = .*?^\}}", text, re.S | re.M)
    if not m:
        sys.exit(f"{name} not found in app/ante/maps.go")
    return m.group(0)


def unquote(s):
    return json.loads(f'"{s}"') if '\\' in s else s


def snapshot():
    protos = {f: source(f"proto/structs/structs/{f}.proto") for f in ("player", "planet", "fleet", "struct", "guild", "reactor", "infusion", "substation", "allocation", "provider", "agreement", "production", "work", "fleet_depot", "permission", "grid")}
    cli, maps, proto = source("x/structs/module/autocli.go"), source("app/ante/maps.go"), source("proto/structs/structs/tx.proto")
    query = source("proto/structs/structs/query.proto")
    perm = {m: [p.replace("types.", "").strip() for p in v.split("|")] for m, v in
            re.findall(r'"/structs\.structs\.(\w+)":\s*(types\.[\w. |]+),', go_block(maps, "PermissionMap"))}
    names = lambda block: set(re.findall(r'"/structs\.structs\.(\w+)":', go_block(maps, block)))
    charge, dynamic, priced, proof, throttle = (names(b) for b in ("ChargeMessages", "DynamicPermissionMessages", "PricedStructsMessages", "ProofMessages", "ThrottleKeyExtractors"))
    known = names("KnownStructsMessages")

    fields = {}
    for name, body in re.findall(r"^message (\w+)\s*\{(.*?)^\}", re.sub(r"^message \w+\s*\{.*\}[ \t]*$", "", "\n".join([proto, query, *protos.values()]), flags=re.M), re.S | re.M):
        rows = {}
        for typ, fname in re.findall(r"^\s*((?:repeated\s+)?[\w.]+)\s+(\w+)\s*=\s*\d+", body, re.M):
            if typ not in ("option",):
                rows[fname] = typ
        for fname, opts in re.findall(r"(\w+)\s*=\s*\d+\s*\[(.*?)\];", body, re.S):
            if "LegacyDec" in opts:
                rows[fname] = "decimal"
            if "deprecated = true" in opts:
                rows[fname] = "deprecated"
        fields[name] = rows
    routes = {}
    for name, body in re.findall(r"rpc (\w+)\s*\([^)]*\)\s*returns\s*\([^)]*\)\s*\{(.*?)\n\s*\}", query, re.S):
        m = re.search(r'\)\.get\s*=\s*"([^"]+)"', body)
        if m:
            routes[name] = m.group(1)

    split = cli.index("Tx: ")
    out = []
    for kind, part in (("query", cli[:split]), ("tx", cli[split:])):
        for chunk in re.split(r"RpcMethod:\s*", part)[1:]:
            rpc = re.match(r'"(\w+)"', chunk).group(1)
            use = re.search(r'\bUse:\s*"((?:[^"\\]|\\.)*)"', chunk)
            if not use or re.search(r"Skip:\s*true", chunk.split("PositionalArgs")[0]):
                continue
            get = lambda k: (lambda m: unquote(m.group(1)) if m else "")(re.search(rf'\b{k}:\s*"((?:[^"\\]|\\.)*)"', chunk))
            use = unquote(use.group(1))
            flags = [{"name": n, "usage": unquote(u)} for n, u in re.findall(r'\{Name:\s*"([^"]+)",\s*Usage:\s*"((?:[^"\\]|\\.)*)"', chunk)]
            args = re.findall(r"\[([^\]]+)\]", use)
            pos = re.findall(r'ProtoField:\s*"(\w+)"', chunk)
            may = re.findall(r'ProtoField:\s*"\w+"([^}]*)\}', chunk)
            row = {"kind": kind, "name": use.split()[0], "args": args, "short": get("Short"), "long": get("Long"), "flags": flags, "rpc": rpc}
            msg = ("Msg" + rpc) if kind == "tx" else ("Query" + rpc + "Request")
            f = fields.get(msg) or fields.get("QueryGet" + rpc + "Request") or {}
            row["types"] = [f.get(p, f.get(re.sub(r"[A-Z]", lambda m: "_" + m.group(0).lower(), p), "")) for p in pos]
            if any("Optional: true" in m for m in may):
                row["optional"] = ["Optional: true" in m for m in may]
            if kind == "tx":
                row.update(msg=msg, known=msg in known, permission=perm.get(msg, []), dynamic=msg in dynamic,
                           charge=msg in charge, paid=msg in priced, proof=msg in proof, throttle=msg in throttle)
            else:
                row["route"] = routes.get(rpc, "")
            out.append(row)
    sig = {}
    for line in open(os.path.join(ROOT, "generated", "structsd-signatures.txt")):
        if line.startswith(("tx", "query")):
            p = line.rstrip("\n").split("\t")
            sig[(p[0], p[1])] = re.findall(r"\[([^\]]+)\]", p[2] if len(p) > 2 else "")
    have = {(r["kind"], r["name"]) for r in out}
    desc = {}
    kind = "tx"
    for line in open(os.path.join(ROOT, "generated", "commands.md")):
        if "structsd query structs`" in line:
            kind = "query"
        m = re.match(r"\| `([\w-]+)` \| (.*) \|", line)
        if m:
            desc[(kind, m.group(1))] = m.group(2)
    for (kind, name), args in sig.items():           # written in Go by hand, so not in autocli.go
        if (kind, name) not in have:
            out.append({"kind": kind, "name": name, "args": args, "short": desc.get((kind, name), ""), "long": "", "flags": [], "rpc": "", "types": [], "handwritten": True})
    old = set(re.findall(r"rpc (\w+)", source("proto/structs/structs/tx.proto", PREVIOUS) + source("proto/structs/structs/query.proto", PREVIOUS)))
    for r in out:
        rpc = r["rpc"] or "".join(w.capitalize() for w in re.sub(r"-compute$", "", r["name"]).split("-"))
        r["new"] = rpc.lower() not in {o.lower() for o in old} and (bool(r["rpc"]) or r["name"].startswith("fleet-depot"))
    extra = sorted(have - set(sig))
    messages = {"Msg" + m: [[f, typ] for f, typ in fields["Msg" + m].items()] for m in re.findall(r"^\s*rpc (\w+)", proto, re.M)}
    wanted = [part[0] for r in json.load(open(NOTES))["records"] for part in r["parts"]]
    records = {m: [[f, typ] for f, typ in fields[m].items()] for m in wanted}
    json.dump({"source": f"playstructs/structsd {pinned()}", "messages": messages, "records": records, "commands": sorted(out, key=lambda r: (r["kind"], r["name"]))}, open(SNAP, "w"), indent=1)
    print(f"wrote generated/command-source.json: {len(out)} commands; in source but not in the binary's help: {extra or 'none'}")


# ---------------------------------------------------------------- pages
PERMS = {"PermPlay": 1, "PermAdmin": 2, "PermUpdate": 4, "PermDelete": 8, "PermTokenTransfer": 16, "PermTokenInfuse": 32,
         "PermTokenMigrate": 64, "PermTokenDefuse": 128, "PermSourceAllocation": 256, "PermGuildMembership": 512,
         "PermSubstationConnection": 1024, "PermAllocationConnection": 2048, "PermGuildTokenBurn": 4096, "PermGuildTokenMint": 8192,
         "PermGuildEndpointUpdate": 16384, "PermGuildJoinConstraintsUpdate": 32768, "PermGuildSubstationUpdate": 65536,
         "PermProviderWithdraw": 131072, "PermProviderOpen": 262144, "PermHashBuild": 1048576, "PermHashMine": 2097152,
         "PermHashRefine": 4194304, "PermHashRaid": 8388608, "PermGuildUGCUpdate": 16777216, "PermAll": 33554431}
FLAGS = "--from [key-name] --gas auto --gas-adjustment 1.5"
KINDS = {"uint64": "integer", "int64": "integer", "cosmos.base.v1beta1.Coin": "coin", "repeated cosmos.base.v1beta1.Coin": "coins",
         "repeated string": "list", "ambit": "word", "objectType": "word", "guildJoinBypassLevel": "word", "providerAccessPolicy": "word", "bool": "true or false"}


def norm(a):
    a = re.sub(r"([a-z])([A-Z])", r"\1 \2", a) if a != "new controller ownerId" else a
    return a.lower().replace("-", " ") if a not in ("fleet ID", "new controller ownerId") else a


def shown(cmd, a):
    """One word per argument, as every other page writes placeholders: [player-id]. Lists show `,...`."""
    if "coin" in a:
        return "[amount],..."
    one = re.sub(r"([a-z])([A-Z])", r"\1-\2", a.split(",")[0].strip()).lower().replace(" ", "-")
    return f"[{one}]" + (",..." if "," in a and cmd != "struct-attack" else "")


def kind_of(arg, typ):
    if typ in KINDS:
        return KINDS[typ]
    a = norm(arg).lower()
    if re.search(r"\bids?\b|ownerid", a):
        return "ID"
    return "address" if "address" in a or a == "receiver" else "text"


def example(r, n):
    return f"structsd tx structs {r['name']} {FLAGS} \\\n  {n['options_example'] + ' ' if n.get('options_example') else ''}-- {n['example']}"


def command(r, N, by_name):
    n = N["commands"][r["name"]]
    own = {norm(k): v for k, v in n.get("args", {}).items()}
    own.update({k: v for k, v in n.get("args", {}).items()})
    out = [f"## {r['name']}", "", f"{n.get('short') or r['short'].strip().rstrip('.')}.", ""]
    args = " ".join(shown(r["name"], a) for a in r["args"])
    out += ["```", f"structsd tx structs {r['name']} TX_FLAGS {n['options'] + ' ' if n.get('options') else ''}-- {args}", "```", ""]
    out += ["| Argument | Type | Meaning |", "|---|---|---|"]
    types = r.get("types") or [""] * len(r["args"])
    for a, t, opt in zip(r["args"], types, r.get("optional") or [False] * len(types)):
        meaning = own.get(a) or own.get(norm(a)) or N["args"][norm(a).lower() if norm(a) == "fleet ID" else norm(a)]
        # "Optional" is the chain's own word (autocli.go), so it cannot drift from the notes.
        out.append(f"| `{shown('', a).split(']')[0][1:]}` | {kind_of(a, t)}{', optional' if opt else ''} | {meaning} |")
    for f in r["flags"]:
        out.append(f"| `--{f['name']}` | flag | {f['usage'].rstrip('.')} |")
    out.append("")
    worker = n.get("worker")
    of = by_name.get(worker, r)
    perm = n.get("permission")
    if not perm:
        names = of.get("permission") or []
        perm = " and ".join(f"`{p}` ({PERMS[p]})" for p in names) or ("Any registered player" if of.get("open") else "")
        if not perm:
            raise SystemExit(f"{r['name']}: the source gives no permission. Read its handler, then set `permission` in {NOTES}")
    facts = [("Signing key needs", perm)]
    if r.get("new"):
        facts.insert(0, ("New in", f"{pinned()}. [Has the network upgraded?](/reference/commands/#versions)"))
    elif n.get("changed"):
        facts.insert(0, ("Changed in", f"{pinned()}. {n['changed']} [Which does the network run?](/reference/commands/#versions)"))
    if r.get("charge"):
        facts.append(("Charge", f"{n.get('charge', '1')}, then your bar starts again from 0"))
    facts.append(("Network fee", "Paid" if of.get("paid") else "Free"))
    if of.get("proof") or of.get("throttle"):
        facts.append(("Limit", "One a block for each struct or fleet" if of.get("proof") else ("One a block for each player" if r["name"] == "address-register" else "One a block for each object")))
    facts.append(("Sends", f"`{of['msg']}`" + (f" through [{worker}](#{worker})" if worker else "") if of.get("msg") else "`MsgFleetDepotBuy`"))
    out += [f"- **{k}**: {v}" for k, v in facts] + ["{: .cx-spec}", ""]
    if n.get("notes"):
        out += [f"- {x}" for x in n["notes"]] + [""]
    out += ["**Example**", "", "```bash", example(r, n), "```", "", "**Check that it worked**", "", "```bash", f"structsd query structs {n['confirm']}", "```", ""]
    see = [f"[{N['see'][k][0]}]({N['see'][k][1]})" for k in n.get("see", [])]
    if see:
        out += ["See also: " + " · ".join(see), "{: .cx-seealso}", ""]
    return out


def front(title, desc, slug, find="", cls=False):
    return ["---", f"title: {json.dumps(title)}", f"description: {json.dumps(desc)}", f"permalink: /reference/commands/{slug}", *( [f"find: {json.dumps(find)}"] if find else []), *(["layout_class: is-commands"] if cls else []), "generated_by: scripts/gen-command-ref.py", "---", ""]


def pages():
    D, N = json.load(open(SNAP)), json.load(open(NOTES))
    by = {r["name"]: r for r in D["commands"] if r["kind"] == "tx"}
    qs = {r["name"]: r for r in D["commands"] if r["kind"] == "query"}
    ver = D["source"].split()[-1]
    out = {}
    for f in N["families"]:
        L = front(f"{f['title']}: structsd commands", f"{f['about']} Arguments, permissions, examples and checks.", f["slug"], " ".join(f["commands"]), cls=True)
        L += [f"# {f['title']}", "", f"{f['about']} Checked against structsd {ver}. [How to read these pages](/reference/commands/#how-to-read-a-command).", ""]
        L += ["| Command | What it does |", "|---|---|"] + [f"| [`{c}`](#{c}) | {(N['commands'][c].get('short') or by[c]['short'].strip().rstrip('.'))} |" for c in f["commands"]] + [""]
        for c in f["commands"]:
            L += command(by[c], N, by)
        out[f["slug"] + ".md"] = "\n".join(L).rstrip() + "\n"

    L = front("Queries: read the live game with structsd", "Every structsd query with its arguments and the public web address that returns the same answer. Reading is free and needs no key.", "queries", " ".join(qs))
    L += ["# Queries", "", "Reading is free, needs no key and changes nothing. Each query has a web address that gives the same answer, so `curl` works too:", "",
          "```bash", "structsd query structs player 1-100", "curl https://public.testnet.structs.network/structs/player/1-100", "```", "",
          '<div data-tool="lookup"><p><strong>Look up an ID</strong> In a browser, this reads any ID or address from the live chain.</p></div>', ""]
    route = lambda r: f"`{r['route']}`" if r.get("route") else "No web address"
    new = lambda r: f" *New in {ver}*" if r.get("new") else ""
    for g in N["queries"]:
        L += [f"## {g['title']}", "", "| Query | Shows | Web address |", "|---|---|---|"]
        for c in g["commands"]:
            r = qs[c]
            args = " ".join(shown(c, a) for a in r["args"])
            short = N["queryDescriptions"].get(c) or re.sub(r"^(Shows?|Lists?|Get|Returns?|Lookup) ", "", r["short"].strip().rstrip("."))
            short = re.sub(r"^(the )?details of a specific ", "One ", short, flags=re.I)
            L.append(f"| `{(c + ' ' + args).strip()}` | {short[0].upper() + short[1:]}{new(r)} | {route(r)} |")
        L.append("")
        if "grid" in g["commands"]:
            L += ["An attribute query names the object and what to read from it. For `grid` a number picks the attribute: 0 ore, 1 fuel, 2 capacity, 3 load, 4 what its structs use, 5 power, 6 the share each connection gets, 7 how many are connected.", "",
                  "```bash", "structsd query structs grid 2-1-1                           # the capacity of player 1-1", "structsd query structs planet-attribute 2-1 planetaryShield   # the shield of planet 2-1", "```", ""]
    alls = sorted(c for c in qs if c.endswith("-all"))
    L += ["## Lists", "", "Each returns everything of its kind, a page at a time. Ask for the next page with `--page-key`, or `pagination.key` on the web.", "", "| Query | Web address |", "|---|---|"]
    L += [f"| `{c}`{new(qs[c])} | {route(qs[c])} |" for c in alls]
    out["queries.md"] = "\n".join(L).rstrip() + "\n"

    n_tx = len(by)
    L = front("Command reference: every structsd command", f"All {n_tx} structsd game commands and {len(qs)} queries, by what you want to do, with arguments, permissions, examples and checks.", "", "cli commands list manual synopsis")
    L += ["# Command reference", "", f"All {n_tx} game commands and {len(qs)} queries in structsd {ver}. Names, arguments, permissions and charge come from the chain's own source. **The network may still run an older release:** [check, and see what differs](#versions).", ""]
    L += ["| To… | Commands |", "|---|---|"]
    L += [f"| [{f['title']}](/reference/commands/{f['slug']}) | " + " ".join(f"[`{c}`](/reference/commands/{f['slug']}#{c})" for c in f["commands"]) + " |" for f in N["families"]]
    L += [f"| [Read the live game](/reference/commands/queries) | {len(qs)} queries. Free, and no key needed |", "{: .cx-cmdlist}", ""]
    L += ["## How to read a command", "", "Every command has the same parts, in the same order.", "",
          "| Part | What it tells you |", "|---|---|",
          "| **First line** | The whole command. Replace what is in `[brackets]`. Flags go before `--`, arguments after it. `TX_FLAGS` stands for `--from [key-name] --gas auto --gas-adjustment 1.5` |",
          "| **Arguments** | What each one is. An *ID* is a number, a dash and a number: `1-100` is a player. A *coin* is an amount with its denomination: `1000000ualpha` is one gram |",
          "| **Signing key needs** | The [permission](/knowledge/mechanics/permissions.html) your key must hold. The player's first key holds them all |",
          "| **Charge** | Blocks you must have waited since your last action that uses charge. No line means none |",
          "| **Network fee** | Almost everything is free. [What free means](/knowledge/mechanics/transactions.html) |",
          "| **Limit** | How often the chain accepts it |",
          "| **Example** | A command with made-up IDs |",
          "| **Check that it worked** | The query that shows it. The reply to a broadcast does not |", "",
          "## Versions", "", f"These pages describe structsd {ver}. The network upgrades on its own day, so ask it what it runs:", "",
          "```bash", "curl -s https://public.testnet.structs.network/cosmos/base/tendermint/v1beta1/node_info | jq -r .application_version.version", "```", "",
          f"If it answers with an older version, four things differ until it upgrades:", "",
          f"- Commands and queries marked *New in {ver}* do not exist there. The web address answers `Not Implemented`.",
          "- There are no daily windows and no streaks. One accepted mining proof moves one ore, and one accepted refining proof makes one gram. The proofs get easier with age, as builds and raids do. `struct-ore-mine-compute` and `struct-ore-refine-compute` do the whole job.",
          "- Build and raid proofs use the older rule, without `build-work` or `raid-work`. There `-D` does not delay the start: the worker hashes at once, so wait first ([`scripts/wait-blocks.sh`](https://github.com/playstructs/structs-ai/blob/main/scripts/wait-blocks.sh)).",
          f"- Sign and hash with the structsd release the network runs. The {ver} workers ask it for queries it does not have.", "",
          "[Hour 1 has the steps for v0.23.0](/new/hour-1#on-v0230-steps-5-and-6).", "",
          "**Before you sign anything**, read [Safety and approval](/SAFETY). The commands marked **No undo** mean it. If one is refused, [look up the error](/play/errors).", "",
          "For the message types behind the commands, see [Message types](/api/transactions/messages)."]
    k = L.index("find: " + json.dumps("cli commands list manual synopsis"))
    L[k + 1:k + 1] = ["redirect_from:"] + [f"  - /reference/{x}{e}" for x in ("action-index", "action-quick-reference") for e in ("", ".html")]
    out["index.md"] = "\n".join(L).rstrip() + "\n"
    return out


# How each type is written in the JSON of a transaction. No word: a plain string.
WIRE = {"uint64": "number", "int64": "number", "uint32": "number", "bool": "true or false", "repeated string": "list", "decimal": "decimal", "cosmos.base.v1beta1.Coin": "coin",
        "repeated cosmos.base.v1beta1.Coin": "coins", "google.protobuf.Timestamp": "time"}


def messages():
    """Every message, its fields in order, and the command that sends it."""
    D, N = json.load(open(SNAP)), json.load(open(NOTES))
    ver = D["source"].split()[-1]
    by = {r["name"]: r for r in D["commands"] if r["kind"] == "tx"}
    left = dict(D["messages"])

    def fields(m):
        out = []
        for f, typ in left.pop(m):
            if f == "creator" or typ == "deprecated":
                continue
            word = WIRE.get(typ) or (f"[{typ}](#fixed-words)" if typ != "string" else "")
            out.append(f"`{f}`" + (f" {word}" if word else ""))
        return " · ".join(out) or "None"
    new = lambda r: f" *New in {ver}*" if r.get("new") else ""
    dead = [(m, [f for f, typ in v if typ == "deprecated"]) for m, v in D["messages"].items()]
    L = ["---", 'title: "Message types: every field of every message"', f'description: "All {len(D["messages"])} messages structsd accepts: the @type, each field and how to write it in JSON, and the command that sends it."',
         "permalink: /api/transactions/messages", 'find: "msg @type protobuf tx.proto json body sign message fields schema"', "redirect_from:", "  - /schemas/actions", "  - /schemas/actions.html", "generated_by: scripts/gen-command-ref.py", "---", "",
         "# Message types", "", f"Every message the chain accepts, for a program that builds its own transactions. From `tx.proto` in structsd {ver}. In a shell, use the [commands](../../reference/commands/index.md): they fill in the message for you.", "",
         "## How to write one", "", "```json", "{", '  "@type": "/structs.structs.MsgStructBuildInitiate",', '  "creator": "structs1...",', '  "playerId": "1-100",', '  "structTypeId": "14",', '  "operatingAmbit": "land",', '  "slot": "0"', "}", "```", "",
         "- **`@type`** is `/structs.structs.` and the name in the tables below. Each name links to its command: what it needs, costs and changes.",
         "- **`creator`** is the address that signs. Every message has it, so the tables leave it out.",
         "- **Write field names exactly as here.** A few have underscores, such as `validator_address`.", "",
         "| In the tables | Write |", "|---|---|", '| No word | A string: `"1-100"` |', '| number | A whole number, as a string: `"14"` |', '| list | A list of strings: `["5-2", "5-3"]` |',
         '| coin | `{"denom": "ualpha", "amount": "1000000"}` |', "| coins | A list of those |", '| decimal | A share, as a string: `"0.1"` is 10% |', '| true or false | `true` or `false`, without quotes |', '| time | `"2026-12-24T00:00:00Z"` |', "",
         "To see any message filled in, add `--generate-only` to its command. It prints the message and sends nothing.", "",
         "Next: [put it in a transaction and send it](submit-transaction.md).", ""]
    for f in N["families"]:
        L += [f"## {f['title']}", "", "| Message | Fields |", "|---|---|"]
        for c in f["commands"]:
            r = by[c]
            m = r.get("msg") or "Msg" + "".join(w.capitalize() for w in c.split("-"))  # some are written in Go by hand
            if m in left:
                L.append(f"| [`{m}`](../../reference/commands/{f['slug']}.md#{c}){new(r)} | {fields(m)} |")
        L.append("")
    L += ["## Fixed words", "", "| Type | Words |", "|---|---|"] + [f"| {k} | " + " · ".join(f"`{w}`" for w in v) + " |" for k, v in N["words"].items()] + [""]
    if set(left) != {"MsgUpdateParams"}:
        raise SystemExit(f"messages with no command: {sorted(left)}")
    L += ["## Without a command, and out of use", "", *[f"- **Leave these empty in `{m}`:** " + ", ".join(f"`{f}`" for f in v) + ". The chain refuses the message otherwise." for m, v in dead if v], "- **`MsgUpdateParams`** is for governance, and the chain accepts no proposal that uses it. [What a vote can change](../../tokenomics/network.md#who-decides).",
          "- **The `-compute` commands are not messages.** They work out a proof and then send the `Complete` message, or a Fleet Depot sale. With `--proof-only` they send nothing.",
          "- **There is no `MsgStructBuild`.** A build is `MsgStructBuildInitiate`, then `MsgStructBuildComplete`."]
    return "\n".join(L).rstrip() + "\n"


WIRED = {"uint64": "number", "int64": "number", "uint32": "plain number", "int32": "plain number", "bool": "true or false", "bytes": "base64", "decimal": "decimal", "string": "string",
         "cosmos.base.v1beta1.Coin": "coin", "repeated string": "list"}


def records():
    """Every object the chain keeps, with every field. The names and types are the chain's, the meanings are in command-notes.json."""
    D, N = json.load(open(SNAP)), json.load(open(NOTES))
    ver = D["source"].split()[-1]
    routes = {r["name"]: r.get("route") for r in D["commands"] if r["kind"] == "query"}
    slug = lambda t: t.lower().replace(" ", "-")
    old = ["entities", "game-state", "formats", "validation"] + ["minimal/" + x for x in ("", "README", "player-essential", "planet-essential", "struct-essential")] + ["entities/" + x for x in ("", "README", "player", "planet", "struct", "fleet", "guild", "reactor", "substation", "allocation", "provider", "agreement", "infusion", "permission", "address", "struct-type")]
    L = ["---", 'title: "Objects: every record and every field"', 'description: "Every object the chain keeps, from players to Fleet Depots: how to read it, each field, its type and what it means, and how IDs and amounts are written."',
         "permalink: /schemas/records", 'find: "schema schemas entity entities fields json shape format formats regex id type codes game state"', "redirect_from:"]
    L += ["  - /reference/entity-index", "  - /reference/entity-index.html"]
    L += [f"  - /schemas/{x}{e}" for x in old for e in (("",) if x.endswith("/") else ("", ".html"))]
    L += ["generated_by: scripts/gen-command-ref.py", "---", "", "# Objects", "",
          f"Everything the chain keeps, with every field. The names and types come from its source, structsd {ver}. This is what the chain itself answers. The [Guild API](../api/webapp/README.md) and the [database](../knowledge/infrastructure/database-schema.md) name things differently.", ""]
    L += ["| Object | ID | Read it |", "|---|---|---|"]
    for r in N["records"]:
        if r["read"]:
            first = next(iter(r["parts"][0][2].values()))
            L.append(f"| [{r['title']}](#{slug(r['title'])}) | {first if re.match(r'`[0-9]+-N`$', first) else ''} | `{routes[r['read']]}` |")
    L += ["{: .cx-ids}", "", "Put `https://public.testnet.structs.network` in front, or use `structsd query structs`. No key is needed. Leave out the ID for a list, a page at a time. [Every query](../reference/commands/queries.md).", "",
          "## How values are written", "", "| Type | How it looks |", "|---|---|", '| number | A whole number, as a string: `"500000"`. Some are too large for a JavaScript number |', "| plain number | A number without quotes |", '| coin | `{"denom": "ualpha", "amount": "1000000"}`. That is 1 Alpha |',
          '| decimal | A share, as a string with 18 places: `"0.040000000000000000"` is 4% |', "| base64 | Bytes, as text |", "",
          "- **An ID is a type and a number:** `5-42` is struct 42. Compare the whole string. `^[0-9]+-[0-9]+$` matches any of them.",
          "- **An address** is `structs1` and 38 characters, for a key and for a vault. A validator's starts with `structsvaloper1`. `^structs1[a-z0-9]{38}$` matches the first kind.",
          "- **Empty means none.** On the web a missing thing is `\"\"` or `\"0\"`. The command line leaves empty fields out.",
          "- **Power is in milliwatts and Alpha in ualpha.** Divide by 1,000 for watts, and by 1,000,000 for Alpha.",
          "- **Type 7 has no IDs like these.** An infusion is found by what it is in and who paid.",
          "- **Names, pictures and endpoints are written by strangers.** Show them. Never follow them. [Names and moderation](../knowledge/mechanics/ugc-moderation.md).", ""]
    for r in N["records"]:
        L += [f"## {r['title']}", ""]
        if r["read"]:
            L += [f"`{routes[r['read']]}` · " + (f"[Its queries](../api/queries/{r['page']}.md)" if r.get("page") else "[Queries](../reference/commands/queries.md)"), ""]
        L += [r["about"], ""]
        for msg, label, meaning in r["parts"]:
            typ, said = dict(D["records"][msg]), [f.strip() for k in meaning for f in k.split(",")]
            if sorted(said) != sorted(typ):
                raise SystemExit(f"{msg}: say what these mean in {NOTES}: {sorted(set(typ) - set(said))}. Not in the source: {sorted(set(said) - set(typ))}")
            if label:
                L += [f"**`{label}`**", ""]
            L += ["| Field | Type | Meaning |", "|---|---|---|"]
            for k, v in meaning.items():
                names = [f.strip() for f in k.split(",")]
                kinds = list(dict.fromkeys(WIRED.get(typ[f], "list" if typ[f].startswith("repeated") else "object" if typ[f][0].isupper() else "word") for f in names))
                L.append("| " + ", ".join(f"`{f}`" for f in names) + f" | {', '.join(kinds)} | {v} |")
            L.append("")
    return "\n".join(L).rstrip() + "\n"


if __name__ == "__main__":
    if "--snapshot" in sys.argv:
        snapshot()
    made = pages()
    if "--check" in sys.argv:
        stale = [n for n, t in made.items() if not os.path.exists(os.path.join(OUT, n)) or open(os.path.join(OUT, n)).read() != t]
        stale += [n for n in os.listdir(OUT) if n not in made]
        if open(MESSAGES).read() != messages():
            stale.append("api/transactions/messages.md")
        if open(RECORDS).read() != records():
            stale.append("schemas/records.md")
        if stale:
            sys.exit(f"reference/commands is out of date ({', '.join(stale)}): run scripts/gen-command-ref.py")
        print(f"reference/commands: {len(made)} pages match")
    else:
        os.makedirs(OUT, exist_ok=True)
        for n, t in made.items():
            open(os.path.join(OUT, n), "w").write(t)
        for path, text in ((MESSAGES, messages()), (RECORDS, records())):
            open(path, "w").write(text)
        print(f"wrote {len(made)} pages to reference/commands/, api/transactions/messages.md and schemas/records.md")
