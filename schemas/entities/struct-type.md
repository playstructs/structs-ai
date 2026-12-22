---
description: "The StructType entity schema: the definition behind every buildable struct, its properties and relationships."
---

# StructType Entity Schema

**Version**: 1.1.1
**Category**: core
**Entity**: StructType
**Endpoint**: `/structs/struct_type/{id}`
**Last Updated**: 2026-09-24

---

## Properties

### Identity

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string (struct-type-id) | Yes | Struct type identifier (integer as string, e.g., `1`, `2`, `3`). Note: StructType IDs use regular integers, not `type-index` format. |
| type | string | Yes | Struct type name (e.g., `Command Ship`, `Miner`, `Reactor`) |
| class | string | Yes | Struct class identifier (e.g., `Command Ship`, `Miner`, `Reactor`). |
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
| generatingRate | string | | Energy generation rate for generators (if applicable) |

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
| hasStealthSystem | boolean | Whether struct has stealth system capability |
| stealthActivateCharge | string | Charge cost to activate stealth (if applicable) |

## Relationships

| Relation | Entity | Schema |
|----------|--------|--------|
| instances | Struct | [struct.md](struct.md) |

## Verification

| Property | Value |
|----------|-------|
| Verified | Check live response fields against the pinned protobuf definitions |
| Verified By | GameCodeAnalyst |
| Verified Date | 2025-01-01 (stale: prefer [generated/](https://github.com/playstructs/structs-ai/tree/main/generated) and [api/queries/](/api/queries/) for current shapes) |
| Method | code-analysis |
| Confidence | low until re-verified |
| Code Reference | `proto/structs/structs/struct.proto:26`, `x/structs/types/struct.pb.go` |
| Database Reference | `structs.struct_type` table (80+ columns covering all struct properties: build, weapons, defenses, economics, charges, etc.) |

### Database Notes

- Columns include `cheatsheet_details` and `cheatsheet_extended_details` for UI display
