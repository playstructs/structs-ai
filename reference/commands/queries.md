---
title: "Queries: read the live game with structsd"
description: "Every structsd query with its arguments and the public web address that returns the same answer. Reading is free and needs no key."
permalink: /reference/commands/queries
find: "address address-all address-all-by-player agreement agreement-all agreement-all-by-provider allocation allocation-all allocation-all-by-destination allocation-all-by-source block-height build-work fleet fleet-all fleet-by-index fleet-depot fleet-depot-all fleet-depot-quote fleet-depot-sell-work fleet-depots-by-substation grid grid-all guild guild-all guild-bank-collateral-address guild-bank-collateral-address-all guild-charter guild-membership-application guild-membership-application-all guild-rank-permission-by-object guild-rank-permission-by-object-and-guild infusion infusion-all infusion-all-by-destination owner-reactor-diversity params permission permission-all permission-by-object permission-by-player planet planet-all planet-all-by-player planet-attribute planet-attribute-all player player-all player-me production production-by-player production-window provider provider-all provider-collateral-address provider-collateral-address-all provider-earnings-address provider-earnings-address-all provider-recovery raid-work reactor reactor-all reactor-stake-share struct struct-all struct-attribute struct-attribute-all struct-type struct-type-all substation substation-all sweep-preview validate-signature vault"
generated_by: scripts/gen-command-ref.py
---

# Queries

Reading is free, needs no key and changes nothing. Each query has a web address that gives the same answer, so `curl` works too:

```bash
structsd query structs player 1-100
curl https://public.testnet.structs.network/structs/player/1-100
```

<div data-tool="lookup"><p><strong>Look up an ID</strong> In a browser, this reads any ID or address from the live chain.</p></div>

## You and your vault

| Query | Shows | Web address |
|---|---|---|
| `player [player-id]` | A player: guild, planet, fleet, substation, ore, power | `/structs/player/{id}` |
| `player-me [player-id]` | The same, for an address, an ID or your own key | No web address |
| `vault [owner-id]` | The address of a player's, guild's or depot's vault. Ask the bank module for its balance | `/structs/vault/{ownerId}` |
| `owner-reactor-diversity [owner-id]` | The bonus earned by spreading stake over several reactors | `/structs/owner/{ownerId}/reactor-diversity` |
| `address [address]` | Which player an address belongs to, and what it may do | `/structs/address/{address}` |
| `address-all-by-player [player-id]` | Every address registered to a player | `/structs/address_by_player/{playerId}` |

## Work and production

| Query | Shows | Web address |
|---|---|---|
| `production-window` | Today's window: its rules and when it closes *New in v0.24.0* | `/structs/production/window` |
| `production-by-player [player-id]` | Both of a player's streaks, and whether today is done *New in v0.24.0* | `/structs/production/player/{playerId}` |
| `production [struct-id]` | One rig's job: challenge, limit, deadline and what blocks it *New in v0.24.0* | `/structs/production/struct/{structId}` |
| `build-work [struct-id]` | One build's opening: status, challenge, work asked and first legal block *New in v0.24.0* | `/structs/work/build/{structId}` |
| `raid-work [fleet-id]` | The same for a raid, by the visiting fleet *New in v0.24.0* | `/structs/work/raid/{fleetId}` |

## Planets, fleets and structs

| Query | Shows | Web address |
|---|---|---|
| `planet [planet-id]` | A planet: ore left, slots, visiting fleets | `/structs/planet/{id}` |
| `planet-all-by-player [player-id]` | A player's planets | `/structs/planet_by_player/{playerId}` |
| `fleet [fleet-id]` | A fleet: where it is, its slots, its Command Ship | `/structs/fleet/{id}` |
| `fleet-by-index [index]` | The same, by the number after the dash | `/structs/fleet_by_index/{index}` |
| `struct [struct-id]` | A struct: health, owner, place, online or not | `/structs/struct/{id}` |
| `struct-type [struct-type-id]` | What a type costs, draws, hits and withstands | `/structs/struct_type/{id}` |

## Power

| Query | Shows | Web address |
|---|---|---|
| `reactor [reactor-id]` | A reactor: validator, guild, fuel and capacity | `/structs/reactor/{id}` |
| `reactor-stake-share [reactor-id]` | How close a reactor is to its stake cap | `/structs/reactor/{reactorId}/stake-share` |
| `substation [substation-id]` | A substation: power in, connections, and what each gets | `/structs/substation/{id}` |
| `allocation [allocation-id]` | An allocation: from where, to where, how much | `/structs/allocation/{id}` |
| `allocation-all-by-source [source-id]` | Everything a source sends out | `/structs/allocation_by_source/{sourceId}` |
| `allocation-all-by-destination [destination-id]` | Everything feeding a substation | `/structs/allocation_by_destination/{destinationId}` |
| `infusion [destination-id] [address]` | One stake or fuel load, by destination and address | `/structs/infusion/{destinationId}/{address}` |
| `infusion-all-by-destination [destination-id]` | Everyone who has infused a reactor or generator | `/structs/infusion_by_destination/{destinationId}` |
| `grid [grid-attribute-id]` | One power, ore or fuel number for one object | `/structs/grid/{attributeId}` |

An attribute query names the object and what to read from it. For `grid` a number picks the attribute: 0 ore, 1 fuel, 2 capacity, 3 load, 4 what its structs use, 5 power, 6 the share each connection gets, 7 how many are connected.

```bash
structsd query structs grid 2-1-1                           # the capacity of player 1-1
structsd query structs planet-attribute 2-1 planetaryShield   # the shield of planet 2-1
```

## Energy market

| Query | Shows | Web address |
|---|---|---|
| `provider [provider-id]` | An offer: price, limits and who may buy | `/structs/provider/{id}` |
| `agreement [agreement-id]` | A purchase: how much, until when, paid by whom | `/structs/agreement/{id}` |
| `agreement-all-by-provider [provider-id]` | Everything a provider has sold | `/structs/agreement_by_provider/{providerId}` |
| `provider-recovery [provider-id]` | What a deleted provider still owes its owner *New in v0.24.0* | `/structs/provider-recovery/{providerId}` |
| `provider-earnings-address [provider-id]` | Where a provider's earnings are held | `/structs/provider_earnings_address/{providerId}` |
| `provider-collateral-address [provider-id]` | Where its buyers' prepayments are held | `/structs/provider_collateral_address/{providerId}` |

## Guilds

| Query | Shows | Web address |
|---|---|---|
| `guild [guild-id]` | A guild: owner, entry rules, ranks, fees | `/structs/guild/{id}` |
| `guild-membership-application [guild-id] [player-id]` | One invite or request, by guild and player | `/structs/guild_membership_application/{guildId}/{playerId}` |
| `guild-bank-collateral-address [guild-id]` | Where the Alpha behind a guild's token is held | `/structs/guild_bank_collateral_address/{guildId}` |
| `guild-charter` | The guild founding rules in force | `/structs/structs/guild_charter` |

## Fleet Depot

| Query | Shows | Web address |
|---|---|---|
| `fleet-depot [depot-id]` | A depot: stock, prices and power *New in v0.24.0* | `/structs/fleet-depot/{depotId}` |
| `fleet-depot-quote [depot-id] [type-id]` | What a trade would cost right now. Holds nothing for you *New in v0.24.0* | `/structs/fleet-depot/{depotId}/quote` |
| `fleet-depot-sell-work [struct-id]` | The proof a sale needs *New in v0.24.0* | `/structs/fleet-depot/sell-work/{structId}` |
| `fleet-depots-by-substation [substation-id]` | The depots on a substation *New in v0.24.0* | `/structs/fleet-depot/by-substation/{substationId}` |

## Permissions

| Query | Shows | Web address |
|---|---|---|
| `permission [permission-id]` | What one player may do with one object | `/structs/permission/{permissionId}` |
| `permission-by-object [object-id]` | Everyone with a permission on an object | `/structs/permission/object/{objectId}` |
| `permission-by-player [player-id]` | Everything a player has a permission on | `/structs/permission/player/{playerId}` |
| `guild-rank-permission-by-object [object-id]` | Permissions given by rank on an object | `/structs/guild_rank_permission/object/{object_id}` |
| `guild-rank-permission-by-object-and-guild [object-id] [guild-id]` | The same, for one guild | `/structs/guild_rank_permission/object/{object_id}/guild/{guild_id}` |

## The chain

| Query | Shows | Web address |
|---|---|---|
| `block-height` | The latest block | `/blockheight` |
| `params` | The chain's own settings | `/structs/structs/params` |
| `planet-attribute [planet-id] [attribute-type]` | One number stored for a planet, such as its shield | `/structs/planet_attribute/{planetId}/{attributeType}` |
| `struct-attribute [struct-id] [attribute-type]` | One number stored for a struct, such as its health | `/structs/struct_attribute/{structId}/{attributeType}` |
| `sweep-preview [address]` | What would move if you revoked an address *New in v0.24.0* | `/structs/sweep-preview/{address}` |
| `validate-signature` | Whether a signature is good for a join or a new key | `/structs/validate_signature/{address}/{proofPubKey}/{proofSignature}/{message}` |

## Lists

Each returns everything of its kind, a page at a time. Ask for the next page with `--page-key`, or `pagination.key` on the web.

| Query | Web address |
|---|---|
| `address-all` | `/structs/address` |
| `agreement-all` | `/structs/agreement` |
| `allocation-all` | `/structs/allocation` |
| `fleet-all` | `/structs/fleet` |
| `fleet-depot-all` *New in v0.24.0* | `/structs/fleet-depot` |
| `grid-all` | `/structs/grid` |
| `guild-all` | `/structs/guild` |
| `guild-bank-collateral-address-all` | `/structs/guild_bank_collateral_address` |
| `guild-membership-application-all` | `/structs/guild_membership_application` |
| `infusion-all` | `/structs/infusion` |
| `permission-all` | `/structs/permission` |
| `planet-all` | `/structs/planet` |
| `planet-attribute-all` | `/structs/planet_attribute` |
| `player-all` | `/structs/player` |
| `provider-all` | `/structs/provider` |
| `provider-collateral-address-all` | `/structs/provider_collateral_address` |
| `provider-earnings-address-all` | `/structs/provider_earnings_address` |
| `reactor-all` | `/structs/reactor` |
| `struct-all` | `/structs/struct` |
| `struct-attribute-all` | `/structs/struct_attribute` |
| `struct-type-all` | `/structs/struct_type` |
| `substation-all` | `/structs/substation` |
