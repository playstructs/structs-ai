#!/usr/bin/env python3
"""Regression checks for client decisions made from the published guides."""
from pathlib import Path
import json
import re
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[2]


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def command(page, verb):
    text = read(f"reference/commands/{page}.md")
    return text.split(f"\n## {verb}\n", 1)[1].split("\n## ", 1)[0]


class Guidance(unittest.TestCase):
    def test_guild_bank_receipts(self):
        # Inspect the generated instructions a reader gets, including both legs of a swap.
        common = ("guildId", "playerId", "amountToken", "amountAlpha")
        checks = {
            "mint": ("Mint", *common, "guild vault"),
            "convert": ("Convert", *common, "fee", "gross", "minimum"),
            "redeem": ("Redeem", *common, "fee", "net", "minimum"),
            "convert-token": ("ConvertToken", "sourceGuildId", "targetGuildId", "amountTokenIn",
                              "amountTokenOut", "bridgeAlpha", "playerId", "minimum", "once"),
            "confiscate-and-burn": ("ConfiscateAndBurn", "guildId", "address", "amountToken"),
        }
        for verb, (event, *fields) in checks.items():
            with self.subTest(verb=verb):
                receipt = command("bank", "guild-bank-" + verb).split("**Check that it worked**")[1]
                for term in ("code 0", f"`EventGuildBank{event}`", "supply", "collateral", "bank balances", *fields):
                    self.assertIn(term.lower(), receipt.lower())

    def test_payer_and_key_scope(self):
        vaults = read("tokenomics/vaults.md")
        for term in ("PermTokenTransfer", "player-send", "primary address", "PermPlay", "ordinary bank sends"):
            self.assertIn(term, vaults)
        founding = command("guild", "guild-create")
        for term in ("2,000,000", "player vault", "guild vault", "network fee", "execution fails"):
            self.assertIn(term, founding)
        fees = read("tokenomics/alpha.md").split("## Fees")[1]
        for term in ("native staking", "Mixing", "fee granter"):
            self.assertIn(term, fees)

    def test_collateral_edge_cases(self):
        bank = read("tokenomics/guild-tokens.md")
        self.assertRegex(bank, r"zero.*ratio is undefined")
        self.assertIn("positive supply and collateral", bank)
        self.assertNotIn("slightly up", bank)
        self.assertIn("50% exit fee", bank)
        self.assertIn("5.5 Alpha each", bank)
        self.assertIn("both fees", read("knowledge/economy/guild-banking.md"))

    def test_stake_admission_and_unbonding(self):
        for path in ("tokenomics/network.md", "api/queries/reactor.md", "examples/workflows/stake-alpha.md",
                     "knowledge/mechanics/energy.md"):
            doc = read(path)
            for term in ("externalDepositHeadroom", "bondedRedelegationHeadroom", "capActive"):
                self.assertIn(term, doc, path)
        cancel = command("reactor", "reactor-cancel-defusion")
        for term in ("unexpired", "jailed", "externalDepositHeadroom", "code 0", "cancel_unbonding_delegation"):
            self.assertIn(term, cancel)
        network = read("tokenomics/network.md")
        for term in ("consensus power at the infraction", "4 days", "10 Alpha", "2-day", "expedited", "50 Alpha", "1-day"):
            self.assertIn(term, network)

    def test_generator_crossover(self):
        energy = read("tokenomics/energy.md")
        # Check the first whole milligram that beats staking the same amount after draw.
        for name, multiplier, draw in (("Field Generator", 2, 500), ("Continental Power Plant", 5, 10000),
                                       ("World Engine", 10, 100000)):
            row = next(line for line in energy.splitlines() if line.startswith(f"| {name} |"))
            first_mg = draw * 1000 // (multiplier * 1000 - 960) + 1
            self.assertEqual(row.split("|")[-2].strip(), f"{first_mg / 1000:.3f} g")
        self.assertIn("someone else", energy)
        fuel = command("build", "struct-generator-infuse")
        for term in ("player vault", "another player", "passive draw", "suspends output"):
            self.assertIn(term, fuel)

    def test_power_cost_and_settlement(self):
        market = read("knowledge/economy/energy-market.md")
        for term in ("900 W", "whole bundles", "players and depots", "rate.denom", "unknown"):
            self.assertIn(term, market)
        offer = read("tokenomics/providers.md")
        for term in ("1.8 kW", "1.875 Alpha", "rounds up", "rounds down", "closing"):
            self.assertIn(term, offer)
        self.assertIn("seller penalty on served blocks", read("tokenomics/alpha.md"))

    def test_supply_and_raid_paths(self):
        supply = read("tokenomics/alpha.md")
        self.assertIn('data-tool="supply"', supply)
        self.assertNotRegex(supply, r"data-history|\b20\d\d\b")
        self.assertIn("final refining credit", supply)
        ore = read("tokenomics/ore.md")
        for term in ("day 6", "day 8", "without an Extractor", "3.6 billion", "5.4 billion"):
            self.assertIn(term, ore)
        self.assertIn("while your fleet is home", read("tokenomics/power-costs.md"))
        self.assertIn("Types 2–13", read("tokenomics/index.md"))

    def test_payment_confirmation(self):
        for verb in ("player-send", "vault-send"):
            page = command("player-and-vault", verb)
            evidence = page.split("**Check that it worked**")[1]
            for field in ("code 0", "bank transfer", "denomination", "amount", "bank balances"):
                self.assertIn(field, evidence)
        self.assertIn("--from-owner-id", command("player-and-vault", "player-send"))
        self.assertIn("12-N", command("player-and-vault", "vault-send"))
        for verb in ("fleet-depot-sell", "fleet-depot-sell-compute"):
            evidence = command("fleet-depot", verb).split("**Check that it worked**")[1]
            self.assertIn("EventFleetDepotShipOut", evidence)
            self.assertIn("payment", evidence)
            self.assertNotIn("sell-work", evidence)

    def test_ibc_outcome_and_deadline(self):
        page = command("player-and-vault", "vault-ibc-transfer")
        amount = next(line for line in page.splitlines() if line.startswith("| `amount`"))
        self.assertIn("ibc/<hash>", amount)
        self.assertNotIn("ualpha", amount)
        for term in ("Returning", "Forwarding", "no approved route"):
            self.assertIn(term, page)
        self.assertIn("local payments still work", read("tokenomics/ibc.md"))
        for item in ("--packet-memo", "send_packet", "sequence", "acknowledgement", "refund"):
            self.assertIn(item, page)
        example = page.split("**Example**")[1].split("**Check")[0]
        self.assertIn("date +%s", example)
        self.assertNotRegex(example, r"--packet-timeout-timestamp\s+\d+")

    def test_work_errors(self):
        for path in ("api/error-codes.md", "playbooks/situations/failed-compute.md"):
            doc = read(path)
            for reason in ("not_open", "no_open_job", "proof_rejected"):
                self.assertIn(reason, doc)
        for skill in ("building", "production", "combat"):
            doc = read(f".cursor/skills/structs-{skill}/SKILL.md")
            self.assertNotRegex(doc, r"(?i)proof_rejected.*(?:one block early|send the same proof)")
        steps = read(".cursor/skills/structs-production/SKILL.md")
        for field in ("activationBlocker", "submissionBlocker", "attempt", "firstLegalHeight"):
            self.assertIn(field, steps)

    def test_work_windows(self):
        build = read("knowledge/mechanics/building.md")
        self.assertRegex(build, r"waiting.*best candidate.*challenge")
        self.assertNotIn("starting early gains nothing", build)
        raid = read("raid/index.md")
        self.assertRegex(raid, r"front of the queue.*shields are down")
        self.assertRegex(raid, r"18 blocks after .startHeight.*96 blocks.*promoted fleet.*inherit")
        self.assertIn("firstLegalHeight", raid)
        for path in ("awareness/threat-detection.md", "api/streaming/event-schemas.md",
                     ".cursor/skills/structs-streaming/SKILL.md"):
            row = next(line for line in read(path).splitlines() if "shieldsVulnerable" in line)
            self.assertIn("inherit", row, path)
            self.assertIn("raid-work", row, path)
        danger = next(line for line in read("awareness/game-loop.md").splitlines()
                      if "A raider is at your planet" in line)
        self.assertRegex(danger, r"immediately.*raid-work.*each block")
        records = json.loads(read("scripts/command-notes.json"))["records"]
        clock = next(fields["blockStartRaid"] for record in records
                     for name, _, fields in record["parts"] if name == "PlanetAttributes")
        self.assertIn("no active raid clock", clock)
        self.assertNotIn("shields are up", clock)

    def test_open_planets_reports_exposure(self):
        # The richer planet already has a visitor. Neither listing tells a newcomer when a proof can land.
        mock = """
const rows = {
  "/structs/fleet": {Fleet:[1,2].map(i => ({owner:"1-"+i, status:"away"})), pagination:{}},
  "/structs/grid": {gridRecords:[], pagination:{}}
};
for (const i of [1,2]) {
  rows["/structs/player/1-"+i] = {Player:{planetId:"2-"+i}, gridAttributes:{ore:String(i)}};
  rows["/structs/planet/2-"+i] = {Planet:{locationListStart:i === 2 ? "9-7" : ""},
    planetAttributes:{planetaryShield:"25"}};
}
globalThis.fetch = async url => {
  const {pathname, searchParams} = new URL(url);
  if (pathname === "/structs/grid" && atob(searchParams.get("pagination.key")) === "0-1-")
    return Response.json({gridRecords:[1,2].map(i => ({attributeId:"0-1-"+i, value:String(i)})), pagination:{}});
  return Response.json(rows[pathname]);
};
process.argv = ["node", "scripts/open-planets.mjs"];
await import("./scripts/open-planets.mjs");
process.argv.push("--json");
await import("./scripts/open-planets.mjs?json");
"""
        result = subprocess.run(["node", "--input-type=module", "-e", mock],
                                cwd=ROOT, capture_output=True, text=True, timeout=10)
        self.assertEqual(result.returncode, 0, result.stderr)
        message, payload = result.stdout.split("{", 1)
        self.assertIn("2 exposed planets", message)
        self.assertIn("raid-work", message)
        planets = json.loads("{" + payload)["open"]
        self.assertEqual([(p["planet"], p["visitor"]) for p in planets], [("2-1", None), ("2-2", "9-7")])

    def test_signing_authority(self):
        for verb in ("invite", "invite-revoke", "request-approve", "request-deny"):
            page = command("membership", "guild-membership-" + verb)
            for term in ("signing key", "512", "member", "owner", "permissioned"):
                self.assertIn(term, page)
        self.assertIn("PermGuildMembership", command("membership", "guild-membership-request"))
        self.assertRegex(read("api/webapp/player.md"), r"signing key.*PermTokenTransfer")

    def test_transfer_source(self):
        doc = read("api/webapp/ledger.md")
        for term in ("999,999", "amount_p", "ledger/list/player", "Bech32", "msg_index=-1",
                     "event_index=24", "debit leg 0", "credit leg 1"):
            self.assertIn(term, doc)
        self.assertNotIn("nothing else is accepted", doc)

    def test_complete_block_cursor(self):
        api = read("api/webapp/planet-activity.md")
        self.assertIn("block_height > since_height", api)
        self.assertIn("order=asc", api)
        sql = read("knowledge/infrastructure/database-schema.md")
        self.assertRegex(sql, r"SELECT block_height, time, planet_id, seq, [^\n]*\nFROM structs.planet_activity\nWHERE block_height >")
        for doc in (sql, api):
            self.assertIn("(block_height, time, planet_id, seq)", doc)

    def test_stream_gaps_and_subjects(self):
        for path in ("api/streaming/README.md", "api/streaming/event-types.md"):
            line = next(row for row in read(path).splitlines() if "`consensus`" in row)
            self.assertRegex(line.lower(), "catch-up.*final")
        doc = read("protocols/streaming.md")
        for term in ("noGuild.noPlayer.{address}", "noAddress", "is_vault", "false", "uguild.0-"):
            self.assertIn(term, doc)

    def test_depot_delivery_modes(self):
        doc = read("api/transactions/messages.md")
        self.assertRegex(doc, r'"fleet".*quantity.*"1".*recipientDepotId.*empty')
        self.assertRegex(doc, r'"depot".*positive .*quantity.*different .*recipientDepotId.*"none".*slot.*"0"')
        guide = read("knowledge/mechanics/fleet-depot.md")
        self.assertIn("zero quantity quotes one ship", guide)
        self.assertNotIn("you asked for none", guide)

    def test_cancellation_and_market_units(self):
        cancel = command("build", "struct-build-cancel")
        self.assertRegex(cancel, r"No undo.*draw is released immediately.*sweep.*five blocks")
        self.assertNotIn("reversible `struct-build-cancel`", read("SAFETY.md"))
        markets = read("api/webapp/analytics.md")
        self.assertIn("floor(capacity / rate_capacity) × rate_amount × blocks_remaining", markets)
        self.assertIn("floor(rate_amount × collateral / supply)", markets)
        self.assertIn("reserves set aside are excluded", markets)

    def next_steps(self, **options):
        # Load the shipped CLI, with all LCD calls answered at one pinned height.
        mock = """
const {wreck, swept, output = "600000", owner = "1-1", partial = false,
       refinery, visitor, defending, shortfall = 75000} = OPTIONS;
const header = {height:"4800000", chain_id:"structstestnet-111", time:"2026-12-25T13:00:00Z"};
const struct = (id, type, isDestroyed = false) => ({
  Struct: {id, owner:"1-1", type}, structAttributes: {isDestroyed, isOnline:!isDestroyed, isBuilt:true}
});
const draw = refinery ? 650000 : 675000;
const capacity = wreck || swept ? "2000000" : String(draw - shortfall);
const rows = {
  "/cosmos/base/tendermint/v1beta1/blocks/latest": {block:{header}},
  "/cosmos/base/tendermint/v1beta1/node_info": {application_version:{version:"0.24.0"}},
  "/structs/player/1-1": {Player:{id:"1-1", fleetId:"9-1", planetId:"2-1"},
    gridAttributes:{capacity, load:"0", structsLoad:String(draw), ore:"1", lastAction:"4799990"}},
  "/structs/planet/2-1": {Planet:{id:"2-1", land:["5-2",""]}, gridAttributes:{ore:"3"}},
  "/structs/fleet/9-1": {Fleet:{id:"9-1", locationId:"2-1", status:"onStation",
    commandStruct:swept ? "" : "5-1", space:["5-3"]}},
  "/structs/struct_type": {StructType:[
    {id:"1", buildDraw:"50000", buildCharge:"1", passiveDraw:"50000"},
    {id:"20", passiveDraw:"500000", generatingRate:"2"},
    {id:"3", passiveDraw:"100000"}, {id:"9", class:"Tank", passiveDraw:"75000"},
    {id:"15", class:"Refinery", passiveDraw:"500000"}]},
  "/structs/owner/1-1/reactor-diversity": {stored:{ownerId:"1-1"}, storedCapacity:capacity,
    usablePrimaryCapacity:capacity, infusionInventoryComplete:true},
  "/structs/production/player/1-1": {window:{height:header.height, chainId:header.chain_id,
    version:1, deadline:Date.parse(header.time)/1000+3600}, mine:{playerId:"1-1"}, refine:{playerId:"1-1"}},
  "/structs/struct/5-1": struct("5-1", "1", wreck),
  "/structs/struct/5-2": struct("5-2", "20"),
  "/structs/struct/5-3": struct("5-3", "3"),
  "/structs/infusion_by_destination/5-2": {Infusion:[{destinationId:"5-2", ownerId:owner, power:output}],
    pagination:{next_key:partial ? "a" : null}}
};
if (refinery) {
  rows["/structs/struct/5-2"] = struct("5-2", "15");
  rows["/structs/struct/5-3"] = struct("5-3", "9");
  const player = rows["/structs/production/player/1-1"];
  player.window.deadline = Date.parse(header.time)/1000 + 125;
  player.refine = {playerId:"1-1", structId:"5-2", kind:2, online:true, progress:5, required:6, attempt:"3"};
  rows["/structs/production/struct/5-2"] = {window:player.window, production:player.refine};
}
if (visitor) rows["/structs/planet/2-1"].Planet.locationListStart = "9-9";
if (defending) rows["/structs/struct/5-3"].structAttributes.protectedStructIndex = "1";
globalThis.fetch = async (url, options) => {
  const path = new URL(url).pathname;
  if (!(path in rows) || (path.startsWith("/structs/") && options.headers["x-cosmos-block-height"] !== header.height))
    return Response.json({}, {status:400});
  return Response.json(rows[path], {headers:{"x-cosmos-block-height":header.height}});
};
process.argv = ["node", "scripts/next-step.mjs", "1-1", "--json"];
await import("./scripts/next-step.mjs");
"""
        result = subprocess.run(["node", "--input-type=module", "-e", mock.replace("OPTIONS", json.dumps(options))],
                                cwd=ROOT, capture_output=True, text=True, timeout=10)
        self.assertEqual(result.returncode, 0, result.stderr)
        return json.loads(result.stdout)["steps"]

    def test_shutdown_net_effect(self):
        for options, best in [({}, "5-3"), (dict(output="100000"), "5-3"),
                              (dict(output="100000", shortfall=150000), "5-2"),
                              (dict(output="100000", owner="1-2", shortfall=150000), None),
                              (dict(output="100000", partial=True, shortfall=150000), None)]:
            with self.subTest(options=options):
                step = self.next_steps(**options)[0]
                if best is None:
                    self.assertNotIn("run", step)
                    continue
                self.assertIn("struct-deactivate", step["run"])
                self.assertTrue(step["run"].endswith("-- " + best), step)
                if best == "5-2":
                    self.assertIn("frees 400 W after losing 100 W", step["why"])

    def test_offline_recovery_protects_attempt_and_defense(self):
        step = self.next_steps(refinery=True, shortfall=25000)[0]
        self.assertTrue(step["run"].endswith("-- 5-3"), step)
        self.assertIn("50 W free", step["why"])
        self.assertIn("5/6 credits", step["why"])
        self.assertIn("125 seconds", step["why"])
        self.assertIn("cancels the attempt", step["why"])
        self.assertIn("missing the window breaks the streak", step["why"])
        for options in [dict(visitor=True), dict(defending=True), dict(shortfall=75001)]:
            with self.subTest(options=options):
                step = self.next_steps(refinery=True, **options)[0]
                self.assertNotIn("run", step)
                self.assertIn("Command Ship", step["why"])
                if options.get("visitor"):
                    self.assertIn("Ask which defenses", step["why"])
                if options.get("shortfall"):
                    self.assertIn("75.001 W", step["what"])

    def test_command_ship_replacement(self):
        pending = self.next_steps(wreck=True)
        self.assertIn("destruction sweep", pending[0]["why"])
        self.assertFalse(any("struct-build-initiate" in s.get("run", "") for s in pending))
        self.assertIn("-- 1-1 1 space 0", self.next_steps(swept=True)[0]["run"])

    def test_player_example_at_a_single_height(self):
        # Run the actual example against LCD fixtures. A stale bonus turns a
        # nominal 50 W surplus into a one-milliwatt shortfall.
        example = re.search(r"```javascript\n(.*?)\n```", read("examples/working-api-examples.md"), re.S)[1]
        fixture = """
const data = {
  "/cosmos/base/tendermint/v1beta1/blocks/latest": {block:{header:{height:"4800000"}}},
  "/structs/player/1-1000": {Player:{id:"1-1000", substationId:"4-1"},
    gridAttributes:{capacity:"100000", load:"0", structsLoad:"60000"}, playerInventory:{rocks:{amount:"0"}}},
  "/structs/substation/4-1": {Substation:{id:"4-1"},gridAttributes:{connectionCapacity:"10000"}},
  "/structs/owner/1-1000/reactor-diversity": {stored:{ownerId:"1-1000"}, storedCapacity:"100000",
    usablePrimaryCapacity:"49999", infusionInventoryComplete:true},
  "/structs/struct_type": {StructType:[]}
};
globalThis.fetch = async (url, options) => {
  const path = new URL(url).pathname;
  if (!(path in data) || (path.startsWith("/structs/") && options.headers["x-cosmos-block-height"] !== "4800000"))
    return Response.json({}, {status:400});
  return Response.json(data[path], {headers:{"x-cosmos-block-height":"4800000"}});
};
"""
        for valid in (True, False):
            before = fixture if valid else fixture.replace("infusionInventoryComplete:true", "infusionInventoryComplete:false")
            result = subprocess.run(["node", "--input-type=module", "-e", before + example],
                                    capture_output=True, text=True, timeout=10)
            if valid:
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertIn("OFFLINE", result.stdout)
            else:
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("Incomplete power snapshot", result.stderr)


if __name__ == "__main__":
    unittest.main()
