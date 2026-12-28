#!/usr/bin/env python3
"""Exercise scouting queries and decision boundaries without a signer or network."""
from pathlib import Path
import re
import sqlite3
import unittest


ROOT = Path(__file__).resolve().parents[2]


def skill(name):
    return (ROOT / f".cursor/skills/structs-{name}/SKILL.md").read_text(encoding="utf-8")


# Subset of structs-pg's base tables. Deliberately no player.ore or cached status.
TABLES = """
ATTACH DATABASE ':memory:' AS structs;
CREATE TABLE structs.struct(id TEXT, owner TEXT, type INTEGER, operating_ambit TEXT,
                            location_type TEXT, location_id TEXT, is_destroyed BOOLEAN);
CREATE TABLE structs.fleet(id TEXT, location_id TEXT);
CREATE TABLE structs.player(id TEXT, guild_id TEXT, guild_rank NUMERIC);
CREATE TABLE structs.grid(object_id TEXT, attribute_type TEXT, val NUMERIC);
"""

ROWS = """
INSERT INTO structs.fleet(id, location_id) VALUES
  ('9-1','2-105'), ('9-2','2-105'), ('9-3','2-111');
INSERT INTO structs.struct(id, owner, type, operating_ambit, location_type, location_id, is_destroyed) VALUES
  ('5-1','1-1',19,'land','planet','2-105',false),
  ('5-2','1-1',1,'space','fleet','9-1',false),
  ('5-3','1-2',9,'land','fleet','9-2',false),
  ('5-4','1-3',9,'land','fleet','9-3',false),
  ('5-5','1-1',14,'land','planet','2-105',true),
  ('5-6','1-2',8,'land','fleet','9-2',true);
INSERT INTO structs.player(id, guild_id, guild_rank) VALUES
  ('1-1','0-7',1), ('1-2','0-7',101), ('1-3','0-8',1);
INSERT INTO structs.grid(object_id, attribute_type, val) VALUES
  ('1-1','ore',4), ('1-1','capacity',50000), ('2-105','ore',5), ('1-3','ore',2);
"""


class GameDecisions(unittest.TestCase):
    def test_read_only_intel_examples(self):
        hulls, roster = re.findall(r"```sql\n(.*?)\n```", skill("intel"), re.S)
        db = sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        db.executescript(TABLES + ROWS)
        db.execute("PRAGMA query_only = ON")
        self.assertEqual(db.execute(hulls).fetchall(), [
            ("5-1", "1-1", 19, "land", "2-105"),
            ("5-2", "1-1", 1, "space", "9-1"),
            ("5-3", "1-2", 9, "land", "9-2"),
        ])
        self.assertEqual(db.execute(roster).fetchall(), [("1-1", 1, 4), ("1-2", 101, 0)])

    def test_home_recall_and_hostile_entry(self):
        fleet = skill("planets-fleet")
        for term in ("locationListCount < 1 + locationListExtra", "queue_full",
                     "Home recall is exempt", "abandons your own raid", "front hostile fleet",
                     "stored ore", "Returning home leaves visitors in place"):
            self.assertIn(term, fleet)
        intel = skill("intel")
        for term in ("shed load", "Only the front visitor", "Recheck on promotion",
                     "mirror is behind", "access is denied"):
            self.assertIn(term, intel)

    def test_tactical_handoff(self):
        combat = skill("combat")
        for term in ("Tank can die before firing", "Mobile Artillery to suppress counters",
                     "guard can still absorb", "Leave the shot to the player", "committed attack record",
                     "assignments, charge and authority"):
            self.assertIn(term, combat)

    def test_charge_boundary_and_distinct_clocks(self):
        ui = " ".join(skill("ui").split())
        self.assertNotIn("lastActionBlock + 1", ui)
        for term in ("max(0, height - gridAttributes.lastAction)", "1 at 101 and 2 at 102",
                     "reserves an extra block", "work is fixed within the window", "firstLegalHeight", "UTC deadline",
                     "stop control", "transactions still in flight"):
            self.assertIn(term, ui)


if __name__ == "__main__":
    unittest.main()
