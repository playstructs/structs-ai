---
kind: mechanics
authority: source
verified_against: structsd v0.24.0
verified_at: 2026-12-23
volatility: medium
generated_by: scripts/gen-catalogs.py
source: [x/structs/types/genesis_struct_type.go, x/structs/types/timed_work.go]
---

# Struct type catalog

> Generated from the pinned chain source (`v0.24.0`). Draw values are energy units; ambit is a bitmask. Do not hand-edit — run `scripts/gen-catalogs.py`.

| ID | Type | Category | Can defend | Build limit | Build range | Build draw | Passive draw | Max HP | Movable | Primary dmg (charge) |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Command Ship | fleet | true | 1 | 160 | 50000 | 50000 | 6 | true | 2 (3) |
| 2 | Battleship | fleet | true | 0 | 765 | 135000 | 135000 | 3 | false | 2 (5) |
| 3 | Starfighter | fleet | true | 0 | 250 | 100000 | 100000 | 3 | false | 2 (3) |
| 4 | Frigate | fleet | true | 0 | 450 | 75000 | 75000 | 3 | false | 2 (5) |
| 5 | Pursuit Fighter | fleet | true | 0 | 215 | 60000 | 60000 | 3 | false | 2 (3) |
| 6 | Stealth Bomber | fleet | true | 0 | 455 | 125000 | 125000 | 3 | false | 2 (5) |
| 7 | High Altitude Interceptor | fleet | true | 0 | 460 | 125000 | 125000 | 3 | false | 2 (5) |
| 8 | Mobile Artillery | fleet | true | 0 | 305 | 75000 | 75000 | 3 | false | 2 (5) |
| 9 | Tank | fleet | true | 0 | 220 | 75000 | 75000 | 3 | false | 2 (3) |
| 10 | SAM Launcher | fleet | true | 0 | 450 | 75000 | 75000 | 3 | false | 2 (5) |
| 11 | Cruiser | fleet | true | 0 | 515 | 110000 | 110000 | 3 | false | 2 (5) |
| 12 | Destroyer | fleet | true | 0 | 600 | 100000 | 100000 | 3 | false | 2 (5) |
| 13 | Submersible | fleet | true | 0 | 455 | 125000 | 125000 | 3 | false | 2 (5) |
| 14 | Ore Extractor | planet | false | 1 | 10 | 500000 | 500000 | 6 | false | 0 (0) |
| 15 | Ore Refinery | planet | false | 1 | 700 | 500000 | 500000 | 6 | false | 0 (0) |
| 16 | Orbital Shield Generator | planet | false | 0 | 720 | 200000 | 200000 | 6 | false | 0 (0) |
| 17 | Jamming Satellite | planet | false | 1 | 2880 | 600000 | 600000 | 6 | false | 0 (0) |
| 18 | Ore Bunker | planet | false | 0 | 3600 | 750000 | 750000 | 6 | false | 0 (0) |
| 19 | Planetary Defense Cannon | planet | false | 1 | 2880 | 600000 | 600000 | 6 | false | 0 (0) |
| 20 | Field Generator | planet | false | 1 | 700 | 500000 | 500000 | 8 | false | 0 (0) |
| 21 | Continental Power Plant | planet | false | 1 | 1440 | 10000000 | 10000000 | 10 | false | 0 (0) |
| 22 | World Engine | planet | false | 1 | 5000 | 100000000 | 100000000 | 10 | false | 0 (0) |
