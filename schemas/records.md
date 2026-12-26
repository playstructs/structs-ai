---
title: "Objects: every record and every field"
description: "Every object the chain keeps, from players to Fleet Depots: how to read it, each field, its type and what it means, and how IDs and amounts are written."
permalink: /schemas/records
find: "schema schemas entity entities fields json shape format formats regex id type codes game state"
redirect_from:
  - /reference/entity-index
  - /reference/entity-index.html
  - /schemas/entities
  - /schemas/entities.html
  - /schemas/game-state
  - /schemas/game-state.html
  - /schemas/formats
  - /schemas/formats.html
  - /schemas/validation
  - /schemas/validation.html
  - /schemas/minimal/
  - /schemas/minimal/README
  - /schemas/minimal/README.html
  - /schemas/minimal/player-essential
  - /schemas/minimal/player-essential.html
  - /schemas/minimal/planet-essential
  - /schemas/minimal/planet-essential.html
  - /schemas/minimal/struct-essential
  - /schemas/minimal/struct-essential.html
  - /schemas/entities/
  - /schemas/entities/README
  - /schemas/entities/README.html
  - /schemas/entities/player
  - /schemas/entities/player.html
  - /schemas/entities/planet
  - /schemas/entities/planet.html
  - /schemas/entities/struct
  - /schemas/entities/struct.html
  - /schemas/entities/fleet
  - /schemas/entities/fleet.html
  - /schemas/entities/guild
  - /schemas/entities/guild.html
  - /schemas/entities/reactor
  - /schemas/entities/reactor.html
  - /schemas/entities/substation
  - /schemas/entities/substation.html
  - /schemas/entities/allocation
  - /schemas/entities/allocation.html
  - /schemas/entities/provider
  - /schemas/entities/provider.html
  - /schemas/entities/agreement
  - /schemas/entities/agreement.html
  - /schemas/entities/infusion
  - /schemas/entities/infusion.html
  - /schemas/entities/permission
  - /schemas/entities/permission.html
  - /schemas/entities/address
  - /schemas/entities/address.html
  - /schemas/entities/struct-type
  - /schemas/entities/struct-type.html
generated_by: scripts/gen-command-ref.py
---

# Objects

Everything the chain keeps, with every field. The names and types come from its source, structsd v0.24.0. This is what the chain itself answers. The [Guild API](../api/webapp/README.md) and the [database](../knowledge/infrastructure/database-schema.md) name things differently.

| Object | ID | Read it |
|---|---|---|
| [Player](#player) | `1-N` | `/structs/player/{id}` |
| [Planet](#planet) | `2-N` | `/structs/planet/{id}` |
| [Fleet](#fleet) | `9-N` | `/structs/fleet/{id}` |
| [Struct](#struct) | `5-N` | `/structs/struct/{id}` |
| [Struct type](#struct-type) |  | `/structs/struct_type/{id}` |
| [Guild](#guild) | `0-N` | `/structs/guild/{id}` |
| [Reactor](#reactor) | `3-N` | `/structs/reactor/{id}` |
| [Infusion](#infusion) |  | `/structs/infusion/{destinationId}/{address}` |
| [Substation](#substation) | `4-N` | `/structs/substation/{id}` |
| [Allocation](#allocation) | `6-N` | `/structs/allocation/{id}` |
| [Provider](#provider) | `10-N` | `/structs/provider/{id}` |
| [Agreement](#agreement) | `11-N` | `/structs/agreement/{id}` |
| [Mining or refining step](#mining-or-refining-step) |  | `/structs/production/struct/{structId}` |
| [Build or raid proof](#build-or-raid-proof) |  | `/structs/work/build/{structId}` |
| [Fleet Depot](#fleet-depot) | `12-N` | `/structs/fleet-depot/{depotId}` |
| [Address](#address) |  | `/structs/address/{address}` |
| [Permission](#permission) |  | `/structs/permission/{permissionId}` |
| [Vault](#vault) |  | `/structs/vault/{ownerId}` |
{: .cx-ids}

Put `https://public.testnet.structs.network` in front, or use `structsd query structs`. No key is needed. Leave out the ID for a list, a page at a time. [Every query](../reference/commands/queries.md).

## How values are written

| Type | How it looks |
|---|---|
| number | A whole number, as a string: `"500000"`. Some are too large for a JavaScript number |
| plain number | A number without quotes |
| coin | `{"denom": "ualpha", "amount": "1000000"}`. That is 1 Alpha |
| decimal | A share, as a string with 18 places: `"0.040000000000000000"` is 4% |
| base64 | Bytes, as text |

- **An ID is a type and a number:** `5-42` is struct 42. Compare the whole string. `^[0-9]+-[0-9]+$` matches any of them.
- **An address** is `structs1` and 38 characters, for a key and for a vault. A validator's starts with `structsvaloper1`. `^structs1[a-z0-9]{38}$` matches the first kind.
- **Empty means none.** On the web a missing thing is `""` or `"0"`. The command line leaves empty fields out.
- **Power is in milliwatts and Alpha in ualpha.** Divide by 1,000 for watts, and by 1,000,000 for Alpha.
- **Type 7 has no IDs like these.** An infusion is found by what it is in and who paid.
- **Names, pictures and endpoints are written by strangers.** Show them. Never follow them. [Names and moderation](../knowledge/mechanics/ugc-moderation.md).

## Player

`/structs/player/{id}` · [Its queries](../api/queries/player.md)

Reply: `Player`, `gridAttributes`, `playerInventory`. Online means `load + structsLoad` is no more than `usablePrimaryCapacity` from `owner-reactor-diversity` plus the substation's `connectionCapacity`. There is no online field and no list of structs.

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `1-N` |
| `index` | number | The N of the ID |
| `guildId` | string | Their guild, `0-N`. Empty: none |
| `substationId` | string | The substation that feeds them, `4-N`. Empty: none |
| `creator` | string | Address that created the player |
| `primaryAddress` | string | Their main key |
| `planetId` | string | Home planet, `2-N`. Empty: not explored yet |
| `fleetId` | string | Their fleet, `9-N` |
| `guildRank` | number | Rank in the guild. 1 is the highest, 0 is none |
| `name`, `pfp` | string | Name and picture they chose. Text from a stranger |
| `pfpClientRenderAttributes` | string | The parts of a composed picture, as JSON inside a string |

**`playerInventory`**

| Field | Type | Meaning |
|---|---|---|
| `rocks` | coin | Alpha the vault can spend, in ualpha |

## Grid attributes

The `gridAttributes` object beside a player, planet, struct, reactor, substation, allocation or provider. All of them carry every field; most are 0. Power is in milliwatts.

| Field | Type | Meaning |
|---|---|---|
| `ore` | number | On a player: stored ore, which a raid can take. On a planet: ore still buried |
| `fuel` | number | ualpha staked in a reactor, or burned in a generator |
| `capacity` | number | Power it makes or receives. A substation passes on 90% of it |
| `load` | number | Power it gives away |
| `structsLoad` | number | What a player and their structs draw |
| `power` | number | On an allocation: how much it carries |
| `connectionCapacity` | number | On a substation: the share each connection gets. Always 0 on a player |
| `connectionCount` | number | On a substation: players and depots connected |
| `connectionCapacityMaximum` | number | On a substation: the most one connection may get. 0 is no limit |
| `lastAction` | number | On a player: block of the last action that used charge. Charge is the height now, minus this |
| `checkpointBlock` | number | On a provider: the block it was last settled |
| `proxyNonce`, `nonce` | number | Counters that signatures and new addresses use |
| `allocationPointerStart`, `allocationPointerEnd`, `ready` | number | Internal |

## Planet

`/structs/planet/{id}` · [Its queries](../api/queries/planet.md)

Reply: `Planet`, `gridAttributes`, `planetAttributes`. A new planet has 5 ore and 4 slots in each part.

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `2-N` |
| `owner` | string | The player who lives there. Empty: abandoned |
| `creator` | string | Address that explored it |
| `status` | word | `active`, or `complete` once the owner has left it |
| `maxOre` | number | Ore it started with. What is left is `gridAttributes.ore` |
| `space`, `air`, `land`, `water` | list | Struct IDs in that part, one for each slot. An empty string is an open slot |
| `spaceSlots`, `airSlots`, `landSlots`, `waterSlots` | number | How many slots each part has |
| `locationListStart`, `locationListLast` | string | First and last visiting fleet. Any visitor stops mining and refining steps |
| `locationListCount` | number | How many fleets are visiting |
| `locationListExtra` | number | Visitors it can hold beyond the first |
| `name` | string | Name the owner chose. Text from a stranger |
| `sector` | number | 44, 127 or 999. Zero means unassigned. Sector has no gameplay effect |
| `raidOpening` | object | When the present raid opened: `startHeight` and `header` |

**`planetAttributes`**

| Field | Type | Meaning |
|---|---|---|
| `planetaryShield` | number | Shield now. A higher one makes a raid take longer |
| `defensiveCannonQuantity`, `repairNetworkQuantity`, `coordinatedGlobalShieldNetworkQuantity`, `lowOrbitBallisticsInterceptorNetworkQuantity`, `advancedLowOrbitBallisticsInterceptorNetworkQuantity`, `orbitalJammingStationQuantity`, `advancedOrbitalJammingStationQuantity` | number | How many of each defence are working |
| `lowOrbitBallisticsInterceptorNetworkSuccessRateNumerator`, `lowOrbitBallisticsInterceptorNetworkSuccessRateDenominator` | number | The interceptors' chance to stop a guided shot, as a fraction |
| `blockStartRaid` | number | Block the raid clock started. Zero means no active raid clock. Shields can be down with no visitor. |
| `blockRaiderArrived` | number | Block the first visitor arrived |
| `blockStartOreMine`, `blockStartOreRefine` | number | Block the present mining or refining step started. 0: none |
| `oreMiningActiveQuantity`, `oreRefiningActiveQuantity` | number | 1 while a step is running |

## Fleet

`/structs/fleet/{id}` · [Its queries](../api/queries/fleet.md)

Reply: `Fleet`. The structs in it are the four lists and `commandStruct` together.

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `9-N` |
| `owner` | string | The player |
| `status` | word | `onStation` at home, `away` anywhere else |
| `locationType`, `locationId` | word, string | Where it is: `planet`, and the planet's ID |
| `locationListForward`, `locationListBackward` | string | The fleets before and after it in the queue at that planet |
| `space`, `air`, `land`, `water` | list | Struct IDs in that part, one for each slot. An empty string is an open slot |
| `spaceSlots`, `airSlots`, `landSlots`, `waterSlots` | number | How many slots each part has |
| `commandStruct` | string | The Command Ship. Empty: none |

## Struct

`/structs/struct/{id}` · [Its queries](../api/queries/struct.md)

Reply: `Struct`, `structAttributes`, `gridAttributes`, and `structDefenders`: the IDs of the structs guarding it.

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `5-N` |
| `index` | number | The N of the ID |
| `type` | number | Which [struct type](#struct-type), as a number |
| `owner` | string | The player |
| `creator` | string | Address that started the build |
| `locationType`, `locationId` | word, string | `planet` or `fleet`, and its ID |
| `operatingAmbit` | word | The part it is in |
| `slot` | number | Its place in that part's list, from 0 |
| `buildOpening` | object | When the build opened: `startHeight` and `header` |

**`structAttributes`**

| Field | Type | Meaning |
|---|---|---|
| `health` | number | Health left |
| `status` | number | All the flags below in one number: materialized 1, built 2, online 4, stored 8, hidden 16, destroyed 32, locked 64, shipped in 128, shipped out 256 |
| `isMaterialized` | true or false | It takes up its slot |
| `isBuilt` | true or false | The build is finished |
| `isOnline` | true or false | It is switched on |
| `isHidden` | true or false | It is in stealth |
| `isDestroyed` | true or false | It is gone. The ID can stay in its slot for a few blocks, so check this |
| `isShippedIn` | true or false | It was bought from a Fleet Depot |
| `isLocked` | true or false | The locked flag |
| `isShippedOut` | true or false | Terminal sale flag. The sold ID leaves play without being destroyed |
| `protectedStructIndex` | number | The struct it guards, without the `5-`. 0: none |
| `blockStartBuild` | number | Block the build started |
| `blockStartOreMine`, `blockStartOreRefine` | number | Use the planet attributes for the mirrored start and the production query for the active job |
| `typeCount` | number | Always 0 here |

## Struct type

`/structs/struct_type/{id}` · [Its queries](../api/queries/struct-type.md)

Reply: `StructType`. The ID is a plain number, such as `14`. Parts of the map are a sum: water 2, land 4, air 8, space 16, and local 32, which is wherever the ship is. For the values, see the [struct table](../knowledge/entities/struct-types.md#complete-struct-type-table).

| Field | Type | Meaning |
|---|---|---|
| `id` | number | 1 to 22 |
| `type`, `class` | string | Its name |
| `classAbbreviation`, `defaultCosmeticName`, `defaultCosmeticModelNumber` | string | Short name, model name and model number, for display |
| `category` | word | `fleet` or `planet`: where it is built |
| `buildLimit` | number | How many a player may have. 0 is no limit |
| `buildDifficulty` | number | How long a build takes to get easy, in blocks |
| `buildDraw`, `passiveDraw` | number | Power while it is built, and while it is on |
| `maxHealth` | number | Health when new |
| `possibleAmbit` | number | Parts it can be in, as a sum |
| `movable` | true or false | It can change part |
| `slotBound` | true or false | It takes up a slot |
| `buildCharge`, `activateCharge`, `moveCharge`, `defendChangeCharge`, `stealthActivateCharge` | number | Charge for each action |
| `attackCounterable` | true or false | Structs it shoots may shoot back |
| `counterAttack`, `counterAttackSameAmbit` | number | Damage it does when it shoots back: from another part, and from the same part |
| `attackReduction` | number | Damage taken off each hit on it |
| `unguidedDefensiveSuccessRateNumerator`, `unguidedDefensiveSuccessRateDenominator`, `guidedDefensiveSuccessRateNumerator`, `guidedDefensiveSuccessRateDenominator` | number | Its chance to dodge each kind of shot, as fractions |
| `stealthSystems` | true or false | It can hide |
| `canDefend` | true or false | It can guard another struct |
| `postDestructionDamage` | number | Damage it does to its attacker when it is destroyed |
| `triggerRaidDefeatByDestruction` | true or false | Losing it ends its owner's raid |
| `planetaryShieldContribution` | number | Shield it adds while on |
| `generatingRate` | number | Milliwatts for each ualpha of fuel. 0: not a generator |
| `oreMiningDifficulty`, `oreRefiningDifficulty` | number | For the daily work target read `production-window` |
| `passiveWeaponry`, `unitDefenses`, `oreReserveDefenses`, `planetaryDefenses`, `planetaryMining`, `planetaryRefinery`, `powerGeneration` | word | Its special parts, by name. One that starts with `no` is none |
| `primaryWeapon`, `primaryWeaponControl` | word | Kind of weapon, and `guided` or `unguided` |
| `primaryWeaponAmbits` | number | Parts it can hit, as a sum |
| `primaryWeaponCharge` | number | Charge a shot uses |
| `primaryWeaponTargets`, `primaryWeaponShots` | number | Targets for each attack, and shots at each |
| `primaryWeaponDamage` | number | Damage of each hit |
| `primaryWeaponShotSuccessRateNumerator`, `primaryWeaponShotSuccessRateDenominator` | number | Chance that a shot hits, as a fraction |
| `primaryWeaponGuaranteedShots` | number | Shots that hit without a roll |
| `primaryWeaponRecoilDamage` | number | Damage the attacker takes for each attack |
| `primaryWeaponBlockable` | true or false | A defender can take the hit instead |
| `primaryWeaponCounterable` | true or false | The target can shoot back. `attackCounterable` must be true as well |
| `primaryWeaponArmourPiercing` | true or false | It ignores `attackReduction` |
| `secondaryWeapon`, `secondaryWeaponControl` | word | Kind of weapon, and `guided` or `unguided` |
| `secondaryWeaponAmbits` | number | Parts it can hit, as a sum |
| `secondaryWeaponCharge` | number | Charge a shot uses |
| `secondaryWeaponTargets`, `secondaryWeaponShots` | number | Targets for each attack, and shots at each |
| `secondaryWeaponDamage` | number | Damage of each hit |
| `secondaryWeaponShotSuccessRateNumerator`, `secondaryWeaponShotSuccessRateDenominator` | number | Chance that a shot hits, as a fraction |
| `secondaryWeaponGuaranteedShots` | number | Shots that hit without a roll |
| `secondaryWeaponRecoilDamage` | number | Damage the attacker takes for each attack |
| `secondaryWeaponBlockable` | true or false | A defender can take the hit instead |
| `secondaryWeaponCounterable` | true or false | The target can shoot back. `attackCounterable` must be true as well |
| `secondaryWeaponArmourPiercing` | true or false | It ignores `attackReduction` |

## Guild

`/structs/guild/{id}` · [Its queries](../api/queries/guild.md)

Reply: `Guild`. There is no member list: read `/api/guild/{guildId}/roster` from the [Guild API](../api/webapp/guild.md), or go through all players and match `guildId`.

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `0-N` |
| `index` | number | The N of the ID |
| `owner` | string | The player who owns it |
| `creator` | string | Address that founded it |
| `endpoint` | string | Address of the guild's own `guild.json` |
| `name`, `pfp` | string | Name and picture on the chain. Often empty: the name is then in `guild.json` |
| `primaryReactorId` | string | Its reactor, `3-N` |
| `entrySubstationId` | string | Where new members are connected. Empty: joining gives no power |
| `entryRank` | number | Rank of a new member |
| `joinInfusionMinimum` | number | Stake a joiner needs, in ualpha |
| `joinInfusionMinimumBypassByRequest`, `joinInfusionMinimumBypassByInvite` | word | Who can bypass the stake minimum. `closed` refuses, `permissioned` requires the guild grant, `member` accepts members and the owner. Both open policies require the signing key’s membership permission |
| `bankConvertInFee`, `bankConvertOutFee` | decimal | Central Bank fees |
| `rankPurchaseBasePrice`, `rankPurchaseStepIncrease` | number | Price of a rank, in its own token |
| `rankPurchaseMinimumRank` | number | The rank sales start from. 0: none for sale |
| `joinByRankPurchaseEnabled` | true or false | A stranger can join by buying a rank |
| `charterSolverId` | string | Charter solver ID, if present. `guild-create` leaves it empty |

## Reactor

`/structs/reactor/{id}` · [Its queries](../api/queries/reactor.md)

Reply: `Reactor`, `gridAttributes`. Whether it works is on the validator: `/cosmos/staking/v1beta1/validators/{validator}`.

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `3-N` |
| `validator` | string | The validator's address, `structsvaloper1…`. Stake goes to this |
| `rawAddress` | base64 | The same address, as bytes |
| `guildId` | string | The guild it belongs to. Empty: none |
| `owner` | string | The player who runs it |
| `defaultCommission` | decimal | The share of power it keeps |
| `guildCharterEligibleHeight` | number | Charter height. `guild-create` does not check this value |

## Infusion

`/structs/infusion/{destinationId}/{address}` · [Its queries](../api/queries/infusion.md)

Reply: `Infusion`. One for each reactor or generator, and each address that paid into it.

| Field | Type | Meaning |
|---|---|---|
| `destinationType`, `destinationId` | word, string | `reactor` or `struct`, and its ID |
| `address` | string | The vault or key that paid |
| `ownerId` | string | The player or guild that owns it. If empty, use `playerId` |
| `playerId` | string | The player. Empty for a guild |
| `fuel` | number | ualpha in it |
| `defusing` | number | ualpha on its way out |
| `ratio` | number | Milliwatts for each ualpha. 0 while the reactor makes no power |
| `power` | number | Power it makes, before commission |
| `commission` | decimal | The reactor's share |
| `generatorDisabled` | true or false | The generator is off: the fuel stays and makes nothing |

## Substation

`/structs/substation/{id}` · [Its queries](../api/queries/substation.md)

Reply: `Substation`, `gridAttributes`. The power is all in `gridAttributes`.

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `4-N` |
| `owner` | string | The player or guild |
| `creator` | string | Address that made it |
| `name`, `pfp` | string | Name and picture. Text from a stranger |
| `deletion_pending` | true or false | It is closing, and takes no new connections |
| `deletion_migration_substation_id` | string | Where its players go when it has closed |

## Allocation

`/structs/allocation/{id}` · [Its queries](../api/queries/allocation.md)

Reply: `Allocation`, `gridAttributes`. `gridAttributes.power` is how much it carries.

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `6-N` |
| `type` | word | `static`, `dynamic`, `automated` or `providerAgreement` |
| `sourceObjectId` | string | Where the power comes from: a guild, player, reactor or substation |
| `index` | number | The N of the ID |
| `destinationId` | string | The substation it feeds. Empty: not connected |
| `creator` | string | Address that made it |
| `controller` | string | The player or guild that may connect and change it |

## Provider

`/structs/provider/{id}` · [Its queries](../api/queries/provider.md)

Reply: `Provider`, `gridAttributes`. What a sale costs is in [Energy market](../knowledge/economy/energy-market.md).

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `10-N` |
| `index` | number | The N of the ID |
| `owner` | string | The player or guild that sells |
| `creator` | string | Address that made it |
| `substationId` | string | The substation that supplies the power |
| `rate`, `rateCapacity` | coin, number | The price of `rateCapacity` milliwatts for one block. A `rateCapacity` of 0 means 1 |
| `accessPolicy` | word | Who can buy: `openMarket` anyone, `guildMarket` those who hold the open-agreement permission (262144) on it, `closedMarket` nobody |
| `capacityMinimum`, `capacityMaximum` | number | Least and most power in one agreement, in milliwatts |
| `durationMinimum`, `durationMaximum` | number | Shortest and longest agreement, in blocks |
| `providerCancellationPenalty`, `consumerCancellationPenalty` | decimal | What each side loses by ending early, as a share |
| `closing` | true or false | It is closing. Running agreements go on until they are settled |
| `collateralReserve` | string | Buyers' money it still holds |
| `pendingEarnings` | string | Money still owed to the seller |
| `reserveSetAside` | true or false | Blocks new commitments and holds collateral releases. The seller can withdraw funds already in the earnings pool |

## Agreement

`/structs/agreement/{id}` · [Its queries](../api/queries/agreement.md)

Reply: `Agreement`. Price and penalties are on its provider.

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `11-N` |
| `providerId` | string | Who sells |
| `allocationId` | string | The allocation that carries the power |
| `capacity` | number | Power bought, in milliwatts |
| `startBlock`, `endBlock` | number | First and last block |
| `creator` | string | Address that opened it |
| `owner` | string | The player or guild that pays |

## Mining or refining step

`/structs/production/struct/{structId}` · [Its queries](../api/queries/production.md)

Reply: `production`. [How to use it](../api/queries/production.md).

**`production`**

| Field | Type | Meaning |
|---|---|---|
| `playerId`, `structId`, `planetId` | string | Whose rig, which one, and where |
| `kind` | plain number | 1 mines, 2 refines |
| `progress`, `required` | plain number | Steps done in a row, and steps for a payout |
| `nextStep` | plain number | The step a new start would do. 0: it cannot start |
| `solvedToday` | true or false | This player has done today's step |
| `solvedDay`, `hasSolved` | number, true or false | The day of the last one, if there was one |
| `online` | true or false | It is running now |
| `attempt` | number | Which try this is |
| `job` | object | The running step. Missing: none |
| `activationBlocker` | string | Why it cannot be switched on, such as `no_ore` or `solved_today`. Empty: it can |
| `submissionBlocker` | string | Why a proof would be refused now, such as `under_raid`. Empty: it would be taken |
| `underRaid`, `hasOre` | true or false | Is a fleet visiting, and is there ore for the step |
| `powerChecked` | true or false | The answer looked at power as well |
| `firstLegalHeight` | number | First block that takes the proof |

**`production.job`**

| Field | Type | Meaning |
|---|---|---|
| `day` | number | The UTC day, counted from 1970 |
| `startHeight`, `startSeconds`, `startNanos` | number, plain number | When it started, as a block and as a time |
| `draw` | number | Power it has booked |
| `step` | plain number | Which step of the row this is |
| `work` | number | Hashes to expect |
| `challenge` | base64 | What to hash |
| `header`, `version` | base64, plain number | Parts of the challenge, for checking it |

## Build or raid proof

`/structs/work/build/{structId}` · [Its queries](../api/queries/production.md)

Reply: `work`. For a raid: `/structs/work/raid/{fleetId}`. [How to use it](../api/queries/production.md#build-and-raid-openings).

**`work`**

| Field | Type | Meaning |
|---|---|---|
| `category` | string | `build` or `raid` |
| `objectId`, `planetId` | string | The struct or fleet, and the planet |
| `status` | string | `eligible`: a proof would be taken. `waiting`: too early. `closed` or `invalid`: there is nothing to prove |
| `height` | number | The block this answer is from |
| `startHeight` | number | The block it opened |
| `firstLegalHeight` | number | First block that takes a proof |
| `challenge`, `proofVersion` | base64, plain number | What to hash, and the rule for it |
| `work` | number | Hashes to expect now |
| `limit` | number | The first 8 bytes of the hash, as a number, must not be above this |
| `openingBits`, `requiredBits` | plain number | Difficulty at the start, and now |
| `workRange` | number | How slowly it gets easier |
| `displayedShield` | number | On a raid: the shield it is worked out from |

## Fleet Depot

`/structs/fleet-depot/{depotId}` · [Queries](../reference/commands/queries.md)

Reply: `view`, with the depot in `depot`, and beside it its `supply`, `draw`, `shortage` and `balance`. Its ID has the guild's number: guild `0-3` has depot `12-3`. [Fleet Depot](../knowledge/mechanics/fleet-depot.md).

| Field | Type | Meaning |
|---|---|---|
| `id` | string | `12-N` |
| `substationId` | string | What powers it. Empty: closed |
| `listings` | list | One for each ship type, as below |

**`listings[]`**

| Field | Type | Meaning |
|---|---|---|
| `typeId` | number | The struct type |
| `ask` | number | What a buyer pays, in the guild's token. 0: not for sale |
| `bid` | number | What a seller gets. 0: not wanted |
| `stock` | number | How many it has |
| `maximum` | number | It stops buying at this many |

## Address

`/structs/address/{address}` · [Its queries](../api/queries/address.md)

The reply has these fields themselves, with no object around them.

| Field | Type | Meaning |
|---|---|---|
| `address` | string | The key |
| `playerId` | string | Whose it is. Empty: nobody's |
| `permissions` | number | What this key may do, as a sum of [permission values](../knowledge/mechanics/permissions.md#permission-flags) |
| `proofNonce` | number | The number to sign when you register it |

## Permission

`/structs/permission/{permissionId}` · [Its queries](../api/queries/permission.md)

Reply: `permissionRecord`. A list has `permissionRecords`, and rank reads have `guild_rank_permission_records`.

**`permissionRecord`**

| Field | Type | Meaning |
|---|---|---|
| `permissionId` | string | `{object}@{player}`, such as `0-10@1-579`. For a key: `8-{address}@0` |
| `value` | number | What is allowed, as a sum |

**`guild_rank_permission_records[]`**

| Field | Type | Meaning |
|---|---|---|
| `objectId` | string | What the right is on |
| `guildId` | string | Whose ranks |
| `permissions` | number | One permission value |
| `rank` | number | The lowest rank that has it. Every rank above has it too |

## Vault

`/structs/vault/{ownerId}` · [Its queries](../api/queries/player.md)

The reply has these fields themselves. Read what is in it with `/cosmos/bank/v1beta1/balances/{address}`.

| Field | Type | Meaning |
|---|---|---|
| `ownerId` | string | The player or guild |
| `address` | string | The vault's address. Nobody has a key for it |
| `provisioned` | true or false | It has been used. A new one can already hold money |
