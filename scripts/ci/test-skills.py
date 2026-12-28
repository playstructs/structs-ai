#!/usr/bin/env python3
"""Check the shipped skill catalog, portable packages and worked decisions offline."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / ".cursor/skills"


def read(relative):
    return (ROOT / relative).read_text(encoding="utf-8")


def skill(topic):
    return read(f"skills/structs-{topic}/SKILL.md")


class Skills(unittest.TestCase):
    def test_routes(self):
        names = {p.parent.name for p in SOURCE.glob("*/SKILL.md")}
        self.assertTrue({"structs-collaboration", "structs-replicants"} <= names)
        for name in names:
            with self.subTest(name=name):
                for path in ("skills/index.md", "AGENTS.md", "SITEMAP.md", "llms.txt",
                             "scripts/generate-llms-full.sh"):
                    self.assertIn(f"skills/{name}/SKILL.", read(path))
                reader = read(f"md/skills/{name}/SKILL.txt")
                self.assertIn(f"permalink: /skills/{name}/SKILL.md", reader)
                self.assertNotIn(f"\nname: {name}\n", reader)
        for topic in ("replicants", "collaboration"):
            self.assertIn(f"/skills/structs-{topic}/SKILL.html", read("_data/nav.yml"))

    def test_portable_export(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "portable"
            cmd = [sys.executable, str(ROOT / "scripts/export-skills.py"), str(out)]
            subprocess.run(cmd, cwd=tmp, capture_output=True, check=True)
            sources = {p.parent.name: p for p in SOURCE.glob("*/SKILL.md")}
            self.assertEqual({p.name for p in out.iterdir()}, sources.keys())
            for name, path in sources.items():
                with self.subTest(name=name):
                    text = (out / name / "SKILL.md").read_text(encoding="utf-8")
                    start, header, body = text.split("---\n", 2)
                    self.assertEqual(start, "")
                    name_line, description_line = header.splitlines()
                    self.assertEqual(name_line, f"name: {name}")
                    self.assertRegex(name, r"^[a-z0-9]+(-[a-z0-9]+)*$")
                    self.assertLessEqual(len(name), 64)
                    self.assertTrue(description_line.startswith("description: "))
                    desc = json.loads(description_line[len("description: "):])
                    self.assertTrue(0 < len(desc.strip()) <= 1024)
                    self.assertNotRegex(desc, r"[<>]")
                    self.assertIn("https://structs.ai/SAFETY", body)
                    self.assertNotIn("](/", body)
                    original = path.read_text(encoding="utf-8").split("---\n", 2)[2]
                    self.assertTrue(body.endswith(original.replace("](/", "](https://structs.ai/")))
            files = {p.relative_to(out).as_posix() for p in out.rglob("*") if p.is_file()}
            resources = {"structs-onboarding/scripts/" + f for f in
                         ("package.json", "package-lock.json", "create-player.mjs", "delegate-key.mjs")}
            self.assertEqual(files, {f"{name}/SKILL.md" for name in sources} | resources)
            for rel in resources:
                self.assertEqual((SOURCE / rel).read_bytes(), (out / rel).read_bytes())
            existing = out / "play-structs/SKILL.md"
            existing.write_text("personal notes", encoding="utf-8")
            self.assertNotEqual(subprocess.run(cmd, cwd=tmp, capture_output=True).returncode, 0)
            self.assertEqual(existing.read_text(encoding="utf-8"), "personal notes")

    def test_roles_and_signing(self):
        together = skill("collaboration")
        for term in ("Teacher", "Co-pilot", "Quartermaster", "Commander", "ask_first",
                     "proof-only", "pending receipts", "who moves next", "No worker is running"):
            self.assertIn(term, together)
        operator = read("config/operator.example.md")
        for term in ("enjoys:", "reserved:", "stop_at:", "every write", "exact denomination",
                     "gross spend", "guild-bank-redeem", "minimum receipt", "Tier 2 list"):
            self.assertIn(term, operator)
        self.assertNotIn("may always explore", operator)
        self.assertNotIn("first builds need no approval", read("SAFETY.md"))
        self.assertIn("ask_first", read("skills/play-structs/SKILL.md"))

    def test_replicants_and_minimum_permissions(self):
        team = skill("replicants")
        for term in ("no new accounts or Orders", "without a player, key or grant",
                     "PermAll", "account-wide", "stand_down", 'action:"halt"',
                     "independent signers", "raid abort", "cannot undo broadcasts"):
            self.assertIn(term, team)
        for order in ("harvest", "build", "sweep", "defend", "response", "raid", "patrol", "rebuild_losses"):
            self.assertIn(f"`{order}`", team)
        grants = skill("permissions")
        proofs = (1 << 21) | (1 << 22)
        self.assertIn(f"--permissions {proofs} ", grants)
        self.assertNotIn(f"--permissions {proofs | 1} ", grants)
        for phrase in ("--delegator-address", "including the primary", "separate ownership",
                       "irreversibly", "no chain grant", "Tier 2 approval"):
            self.assertIn(phrase, grants)

    def test_standalone_signing_and_desktop_handoff(self):
        for topic in ("building", "combat", "commerce", "energy", "guild", "onboarding",
                      "permissions", "planets-fleet", "production", "replicants"):
            with self.subTest(topic=topic):
                self.assertIn("ask_first", skill(topic))
        desktop = read("knowledge/infrastructure/structs-desktop.md")
        for term in ("structs_replicants", "Pause signer", "auto_refine", "players",
                     "rate_capacity", "Depot `list` changes a listing", "`--proof-only`"):
            self.assertIn(term, desktop)
        for page in (skill("production"), skill("replicants"), read("SAFETY.md")):
            self.assertIn("auto_refine", page)
        self.assertNotIn("cannot prepare a current chain proof", desktop)

    def test_full_stake_at_risk(self):
        for term in ("100 Alpha", "PermTokenMigrate", "Tier 2", "bondedRedelegationHeadroom",
                     "externalDepositHeadroom", "pending redelegations", "diversity"):
            self.assertIn(term, skill("guild"))
        self.assertIn("entire eligible stake", read("reference/commands/membership.md"))
        self.assertIn("direct, proxy, invite, request and paid", skill("energy"))

    def test_market_and_routing_examples_match_lab(self):
        # Run the same integer math as the site's instruments, without a browser or RPC.
        result = subprocess.run(["node", "--input-type=module", "-e", """
            import { rent, stationPower } from './scripts/lab/src/docs/plan.js';
            import { redeemQuote } from './scripts/lab/src/chain/bank.js';
            const shares = [24,25,26].map(kw => stationPower({
              capacity: kw * 1000000, connectionCount: 20, connectionCapacity: kw * 45000,
              connectionCapacityMaximum: 0, load: 0
            }, false).joining);
            const { cost } = rent({ power: 2000000, bundle: 1000000, price: 1, blocks: 50000 });
            const payments = [100,95].map(collateral =>
              redeemQuote({ amount: 15, collateral, supply: 110, outFee: '0.15' }));
            console.log(JSON.stringify({ shares, cost, payments },
              (_, value) => typeof value === 'bigint' ? Number(value) : value));
        """], text=True, capture_output=True, cwd=ROOT, check=True)
        values = json.loads(result.stdout)
        power = read("run/guild-power.md")
        for share in values["shares"]:
            self.assertIn(f"{share / 1000:,.3f} W", power)
        self.assertLess(values["shares"][1], 1_075_000)
        self.assertGreaterEqual(values["shares"][2], 1_075_000)
        self.assertIn(f"{values['cost']:,} ualpha", power)
        trade = skill("commerce")
        quote, changed = values["payments"]
        self.assertIn(f"= {quote['gross']} ualpha", trade)
        self.assertIn(f"= {quote['fee']}.", trade)
        self.assertIn(f"{quote['net']} ualpha net ties", trade)
        self.assertIn(f"net to {changed['net']}.", trade)
        self.assertIn("min-amount-alpha", trade)
        self.assertIn("no network fee", trade)
        self.assertNotIn("about 11%", trade + read("reference/commands/energy-market.md"))


if __name__ == "__main__":
    unittest.main()
