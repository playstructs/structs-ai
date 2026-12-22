---
description: "The StructType entity schema: the definition behind every buildable struct, its properties and relationships."
---

# StructType Entity Schema

- **Entity**: StructType
- **Endpoint**: `/structs/struct_type/{id}`
- **Last Updated**: 2026-09-24
{: .cx-spec}

---

## Properties

### Identity

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string (struct-type-id) | Yes | Struct type identifier (integer as string, e.g., `1`, `2`, `3`). Note: StructType IDs use regular integers, not `type-index` format. |
| type | string | Yes | Struct type name (e.g., `Command Ship`, `Ore Extractor`, `Tank`) |
| class | string | Yes | Struct class identifier (e.g., `Command Ship`, `Ore Extractor`, `Tank`). |
| classAbbreviation | string | No | Abbreviated class name (e.g., `CMD Ship`) |
| category | string | Yes | Struct category. One of: `fleet` or `planet` |

### Cosmetics

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| defaultCosmeticModelNumber | string | No | Default cosmetic model number (e.g., `ST-21`) |
| defaultCosmeticName | string | No | Default cosmetic name (e.g., `Spearpoint`) |

### Build Properties

| Field | Type | Unit | Description |
|-------|------|------|-------------|
| buildLimit | string | | Maximum number of this struct type that can be built |
| buildDifficulty | string | | Timed build range in blocks. Query `build-work` for the current target |
| buildDraw | string | milliwatts | Power draw during building |
| buildCharge | string | | Charge cost to build struct |

### Combat Properties

| Field | Type | Description |
|-------|------|-------------|
| maxHealth | string | Maximum health points |
| attackCounterable | boolean | Hull-level permission for counters against attacks made by this struct. Evaluated with the selected weapon's `*WeaponCounterable`; either can veto the counter. |
| counterAttack | string | Counter damage when the counter-attacker is in a different ambit from the original attacker |
| counterAttackSameAmbit | string | Counter damage when the counter-attacker shares the original attacker's ambit |

`attackCounterable` and `primaryWeaponCounterable` / `secondaryWeaponCounterable` are not duplicates. The weapon field says whether that weapon permits a counter; the hull field says whether attacks by that struct permit one. Mobile Artillery demonstrates the distinction: its primary weapon is counterable, but its hull sets `attackCounterable: false`, so its volley cannot trigger counter-damage against the firing MA. This protection does not extend to fleetmates.

### Power Properties

| Field | Type | Unit | Description |
|-------|------|------|-------------|
| passiveDraw | string | milliwatts | Power draw when active |
| generatingRate | string | mW per ualpha (kW per gram) | `2`, `5` or `10` for generators, `0` for the rest |

### Placement Properties

| Field | Type | Description |
|-------|------|-------------|
| possibleAmbit | string | Possible operating ambit (space/air/land/water) -- bitmask |
| movable | boolean | Whether struct can be moved |
| slotBound | boolean | Whether struct is bound to a slot (planet/fleet) |

### Primary Weapon

| Field | Type | Description |
|-------|------|-------------|
| primaryWeapon | string | Primary weapon type (e.g., `guidedWeaponry`, `noActiveWeaponry`) |
| primaryWeaponControl | string | Primary weapon control type (e.g., `guided`) |
| primaryWeaponCharge | string | Charge cost for primary weapon |
| primaryWeaponAmbits | string | Primary weapon operating ambits -- bitmask |
| primaryWeaponTargets | string | Number of targets primary weapon can hit |
| primaryWeaponShots | string | Number of shots primary weapon can fire |
| primaryWeaponShotSuccessRateNumerator | string | Numerator of the per-shot success rate |
| primaryWeaponShotSuccessRateDenominator | string | Denominator of the per-shot success rate |
| primaryWeaponGuaranteedShots | string | Minimum shots that hit before the success rate roll applies. Defaults to `0` (no guarantee). |
| primaryWeaponDamage | string | Primary weapon damage |
| primaryWeaponRecoilDamage | string | Damage applied to attacker per attack |
| primaryWeaponBlockable | boolean | Whether primary weapon damage can be blocked |
| primaryWeaponCounterable | boolean | Whether primary weapon can be countered |

### Secondary Weapon

| Field | Type | Description |
|-------|------|-------------|
| secondaryWeapon | string | Secondary weapon type (e.g., `noActiveWeaponry`) |
| secondaryWeaponControl | string | Secondary weapon control type |
| secondaryWeaponCharge | string | Charge cost for secondary weapon |
| secondaryWeaponAmbits | string | Secondary weapon operating ambits -- bitmask |
| secondaryWeaponTargets | string | Number of targets secondary weapon can hit |
| secondaryWeaponShots | string | Number of shots secondary weapon can fire |
| secondaryWeaponShotSuccessRateNumerator | string | Numerator of the per-shot success rate |
| secondaryWeaponShotSuccessRateDenominator | string | Denominator of the per-shot success rate |
| secondaryWeaponGuaranteedShots | string | Minimum shots that hit before the success rate roll applies. Set to `1` for the Starfighter Attack Run; defaults to `0` everywhere else. |
| secondaryWeaponDamage | string | Secondary weapon damage |
| secondaryWeaponRecoilDamage | string | Damage applied to attacker per attack |
| secondaryWeaponBlockable | boolean | Whether secondary weapon damage can be blocked |
| secondaryWeaponCounterable | boolean | Whether secondary weapon can be countered |

### Production

The `planetaryMining` and `planetaryRefinery` capabilities identify producers. Type 14 is the Ore Extractor and type 15 is the Ore Refinery. Both finish construction offline. Use [production queries](../../api/queries/production.md) for work, attempt, step, current blockers and the exclusive deadline.

### Charge and catalog fields

| Field | Type | Description |
|-------|------|-------------|
| activateCharge | string | Charge cost to activate struct. Genesis sets activateCharge = 2 for all struct types. |
| oreMiningDifficulty | string | Catalog metadata. Use `production-window` for live work |
| oreRefiningDifficulty | string | Catalog metadata. Use `production-window` for live work |

### Stealth

| Field | Type | Description |
|-------|------|-------------|
| stealthSystems | boolean | Whether struct has stealth system capability |
| stealthActivateCharge | string | Charge cost to activate stealth (if applicable) |

### Defense and other fields

| Field | Type | Description |
|-------|------|-------------|
| passiveWeaponry, unitDefenses, oreReserveDefenses, planetaryDefenses | string | Capability names, such as `strongCounterAttack` |
| planetaryMining, planetaryRefinery, powerGeneration | string | Capability names. `noPlanetaryMining` and the like mean none |
| attackReduction | string | Damage taken off each hit |
| postDestructionDamage | string | Damage dealt when destroyed |
| planetaryShieldContribution | string | Shield added to the planet while online |
| unguidedDefensiveSuccessRateNumerator, unguidedDefensiveSuccessRateDenominator | string | Chance to evade unguided shots |
| guidedDefensiveSuccessRateNumerator, guidedDefensiveSuccessRateDenominator | string | Chance to evade guided shots |
| defendChangeCharge, moveCharge | string | Charge cost to change a defence assignment or to move |
| canDefend | boolean | Whether it can be assigned to defend |
| primaryWeaponArmourPiercing, secondaryWeaponArmourPiercing | boolean | Whether the weapon ignores `attackReduction` |
| triggerRaidDefeatByDestruction | boolean | Losing it ends the raid. True for the Command Ship |

## Relationships

| Relation | Entity | Schema |
|----------|--------|--------|
| instances | Struct | [Struct Entity Schema](struct.md) |

## Verification

| Property | Value |
|----------|-------|
| Verified | Yes |
| Verified By | GameCodeAnalyst |
| Verified Date | 2026-12-22, live v0.23.0 replies and the v0.24.0 proto files |
| Method | code-analysis |
| Confidence | high |
| Code Reference | `proto/structs/structs/struct.proto:26`, `x/structs/types/struct.pb.go` |
| Database Reference | `structs.struct_type` table (80+ columns covering all struct properties: build, weapons, defenses, economics, charges, etc.) |

### Database Notes

- Columns include `cheatsheet_details` and `cheatsheet_extended_details` for UI display
