#!/usr/bin/env python3
"""CI: the Codex toolbox gives the known-right answers.

Golden checks for scripts/codex/toolbox.py. Each one is a question an exam
examinee got wrong or found hard, with the answer the source supports.
"""
import os
import runpy
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "codex"))
import toolbox as t  # noqa: E402

FAIL = []


def check(name, cond):
    if not cond:
        FAIL.append(name)


v = t.verify("F.mine.steps")
check("verify fact by id", v["found"] and v["atom"]["value"] == 3)
check("verify rule by words", t.verify("can a raid take refined alpha")["atom"]["id"] == "R.raid.loot")
check("verify unknown says so", not t.verify("zzzz qqqq")["found"])

e = t.explain_error("account sequence mismatch")
check("explain sequence mismatch", e["found"] and ("one key" in e["matches"][0]["fix"].lower() or "per key" in e["matches"][0]["fix"].lower()))
check("explain 2021", t.explain_error("code 2021")["found"])
check("explain 1613 by code", any(m.get("code") == "1613" for m in t.explain_error("1613")["matches"]))

pb = t.power_budget(capacity=0, capacity_secondary=500000, load=25000, structs_load=50000, build=[14, 15])
check("budget headroom", pb["headroom_w"] == 425.0)
check("budget extractor does not fit", pb["builds"][0]["fits"] is False)
connected = {"Player": {"substationId": "4-1"}, "gridAttributes": {"load": "25000"}}
check("missing substation read is unknown", not t.power_budget(player_json=connected)["ok"])
check("secondary supply from substation", t.power_budget(player_json=connected, capacity_secondary=500000)["headroom_w"] == 475.0)
pb2 = t.power_budget(player_json='{"player":{"capacity":"0","capacitySecondary":"1200000","load":"25000","structsLoad":"50000"}}', build=["extractor", "refinery"])
check("budget from player json", pb2["headroom_w"] == 1125.0 and all(b["fits"] for b in pb2["builds"]))

ok = t.preview_move("structsd tx structs struct-build-initiate --from me --gas auto --gas-adjustment 1.5 -- 1-42 14 land 0")
check("preview good build", ok["ok"] and "2021" in ok["charge"])
bad = t.preview_move("structsd tx structs reactor-infuse --from me -y 3-1 100ualpha")
check("preview catches missing gas", not bad["ok"] and len(bad["problems"]) == 1)
check("preview flags -y outside computes", any("-y" in n for n in bad["notes"]))
check("preview rejects wrong command name", not t.preview_move("structsd tx structs struct-ore-refinery-compute --from me --gas auto -- 5-9")["ok"])
check("preview compute is tier 1", "Tier 1" in t.preview_move("structsd tx structs struct-ore-refine-compute --from me --gas auto -y -- 5-9")["tier"])
check("preview never signs", ok["signs_nothing"] is True)
check("command ship numeric build range", t.verify("F.build.command.range")["atom"]["value"] == 160)
check("command ship catalog", "| 1 | Command Ship | fleet | true | 1 | 160 |" in t._read("generated/struct-types.md"))
tx = "structsd tx structs "
sign = " --from me --gas auto -- "
check("local production", t.preview_move(tx + "struct-ore-mine-compute --proof-only 5-9")["ok"])
check("reject production -D", not t.preview_move(tx + "struct-ore-refine-compute -D 3" + sign + "5-9")["ok"])
check("timed delay", t.preview_move(tx + "struct-build-compute -D 3 --proof-only -- 5-9")["ok"])
sale = tx + "fleet-depot-sell-compute"
args = "5-9 12-42 uguild.0-42 10"
check("local sale only", t.preview_move(sale + " --proof-only 5-9")["ok"])
check("local sale arity", not t.preview_move(sale + " --proof-only " + args)["ok"])
check("missing sale terms", not t.preview_move(sale + sign + "5-9")["ok"])
check("sale authority", t.preview_move(sale + sign + args)["tier"] == "Tier 2")
ibc = tx + "vault-ibc-transfer"
transfer = sign + "1-1 channel-0 remote 100ualpha"
check("packet deadline", not t.preview_move(ibc + transfer)["ok"])
check("paid transfer", t.preview_move(ibc + " --packet-timeout-height 123" + transfer)["ok"])
check("sale proof lookup", any(m.get("code") == "1854" for m in t.explain_error("1854")["matches"]))

g = t.get("/new/hour-1", section="Check your power")
check("get resolves atoms", g["found"] and "1075 W" in g["markdown"] and "include fact" not in g["markdown"])
check("get unknown suggests", not t.get("no/such/page")["found"])

top = lambda q: [r["id"] for r in t.search(q, limit=3)["results"]]  # noqa: E731
check("search reactor page", "reactor/index.md" in top("what is a reactor"))
check("search mining time", "F.mine.steps" in top("how long does mining take"))
check("search back", "back/index.md" in top("back after a week away"))
sr = t.search("refine during a raid")
check("search refine during raid", "R.refine.under-raid" in [r["id"] for r in sr["results"][:5]] + [x["id"] for x in sr.get("related_rules", [])])
check("raid answer travels with its constraints", "R.refine.under-raid" in [x["id"] for x in t.verify("R.raid.loot")["related_rules"]])
check("crisis queries point at the crisis card", "under-attack" in t.search("what to do during a raid").get("if_this_is_happening_now", ""))

check("explain by shared words", t.explain_error("reactor-infuse insufficient funds")["found"])
check("get falls back to matching lines", "2021" in t.get("/play/errors", section="2021")["markdown"])
check("budget reports planned draw", t.power_budget(capacity=0, build=[14, 15])["planned_build_draw_w"] == 1000.0)
check("search snippets have no markdown links", all("](" not in (r.get("snippet") or "") for r in t.search("vault", limit=8)["results"]))

# Approval must identify the exact transaction, even for commands whose
# positional arguments are identical.
for cmd, option, args in [
        ("reactor-infuse", "--owner-id 0-2", "structs1reactor 1ualpha"),
        ("reactor-defuse", "--delegator-address structs1key", "structs1reactor 1ualpha"),
        ("player-send", "--from-owner-id 1-2", "structs1a structs1b 1ualpha"),
        ("address-revoke", "--priority-denoms foo --priority-denoms bar", "structs1key"),
        ("provider-delete", "--batch-size 3", "10-1"),
        ("vault-ibc-transfer", "--packet-timeout-height 999 --packet-memo 'my order'", "1-1 channel-0 remote 1ibc/hash"),
        ("provider-create", "--rate-capacity 1", "4-1 1ualpha open 0 0 1 1000000 1 2"),
        ("provider-create", "--rate-capacity 1000000", "4-1 1ualpha open 0 0 1 1000000 1 2")]:
    command = tx + cmd + " " + option + sign + args
    result = t.preview_move(command)
    check("complete approval " + option, result["ok"] and command in result["approval_block"])
check("missing flag value", not t.preview_move(tx + "provider-delete --batch-size" + sign + "10-1")["ok"])
check("guild ownership needs approval", t.preview_move(tx + "guild-update-owner-id" + sign + "0-1 1-2")["tier"] == "Tier 2")
for kind, cmd in t._signatures():
    if kind == "tx" and cmd.startswith("permission-"):
        check("permission escalation " + cmd, [v["tier"] for v in t._tiers().get(cmd, [])] == [2])
for cmd, args, tier in [
        ("permission-set-on-object", "0-1 1-100 33554431", 2),
        ("permission-grant-on-address", "structs1key 16", 2),
        ("agreement-duration-increase", "11-1 100", 1),
        ("agreement-capacity-increase", "11-1 1000", 1),
        ("struct-build-cancel", "5-1", 2)]:
    result = t.preview_move(tx + cmd + sign + args)
    check("approval " + cmd, result["ok"] and result["tier"] == f"Tier {tier}")
# An unclassified signing action must never inherit routine authority.
unlisted = t.preview_move(tx + "player-update-name" + sign + "1-1 test")
check("unlisted asks", "ask" in unlisted["tier"].lower() and "Tier 0" not in unlisted["tier"])

# A working example must parse in both the approval tool and the docs lint.
lint = runpy.run_path(os.path.join(os.path.dirname(__file__), "check-invocations.py"))
proof = " --proof-only --reference-height 4800123 --nonce-start 3 --nonce-stride=4 -- 5-33"
for cmd, rest, valid in [
        ("fleet-depot-sell-compute", proof, True),
        ("struct-ore-mine-compute", proof, False),
        ("fleet-depot-sell-compute", proof.replace("=4", "=0"), False),
        ("fleet-depot-sell-compute", proof.replace("4800123", ""), False),
        ("fleet-depot-sell-compute", proof + " --nonce-start 4", False),
        ("guild-membership-join-by-rank-purchase", " --expected-guild-id 0-2" + sign + "0-7 5 1000", True),
        ("guild-membership-join-by-rank-purchase", " --expected-guild-id ''" + sign + "0-7 5 1000", True),
        ("planet-explore", sign + "1-1", True),
        ("provider-withdraw-balance", sign + "10-1", True),
        ("provider-withdraw-balance", sign + "10-1 structs1dest", True),
        ("substation-delete", sign + "4-1", True),
        ("struct-build-initiate", sign + "1-1 14 land", True),
        ("struct-move", sign + "5-2 fleet air", True),
        ("struct-move", sign + "5-2 fleet", False),
        ("struct-move", sign + "5-2 fleet air 1 2", False)]:
    line = tx + cmd + rest
    result = t.preview_move(line)
    check("preview " + line, result["ok"] == valid)
    check("lint " + line, (not lint["check"](t._signatures(), "tx", cmd, rest, "test", 1, line)) == valid)
local_sale = t.preview_move(sale + proof)
check("proof terms", local_sale["tier"] == "Tier 0" and local_sale["arguments"] == {"struct-id": "5-33"}
      and sale + proof in local_sale["approval_block"])

p = {"Player": {"id": "1-2"}, "gridAttributes": {"capacity": "500000", "load": "450001"}}
d = {"stored": {"ownerId": "1-2"}, "storedCapacity": "500000", "infusionInventoryComplete": True,
     "usablePrimaryCapacity": "450000"}
check("usable power, with no extra bonus", t.power_budget(player_json=p, diversity_json=d)["online"] is False)
for bad in [None, {}, dict(d, infusionInventoryComplete=False), dict(d, storedCapacity="1"), dict(d, stored={"ownerId": "1-3"})]:
    check("missing or inconsistent power", not t.power_budget(player_json=p, diversity_json=bad)["ok"])

for invalid in ["-1", 1 << 64, None, "10mW", True]:
    bad_player = {"Player": {"id": "1-2"}, "gridAttributes": {"load": invalid}}
    check("invalid draw cannot imply spare power", not t.power_budget(player_json=bad_player)["ok"])
check("precision at uint64 boundary", t.power_budget(capacity=(1 << 64) - 1,
      capacity_secondary=1, load=(1 << 64) - 1, structs_load=2)["online"] is False)

for f in FAIL:
    print(f"FAIL {f}", file=sys.stderr)
if FAIL:
    sys.exit(1)
print("OK: Codex toolbox golden checks passed")
