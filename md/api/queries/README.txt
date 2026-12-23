---
layout: null
sitemap: false
permalink: /api/queries/README.md
---
{% raw %}<!-- Chain queries, by kind of object | Markdown copy of https://structs.ai/api/queries/ | links start at https://structs.ai -->

# Chain queries

Reading the chain is free and needs no key. One page for each kind of object:

By hand: `curl https://public.testnet.structs.network/structs/player/1-1`; the number before the dash is the kind (0 guild, 1 player, 2 planet, 3 reactor, 4 substation, 5 struct, 9 fleet).

| Kind | Pages |
|---|---|
| Yours | [Player](/api/queries/player.md) · [planet](/api/queries/planet.md) · [struct](/api/queries/struct.md) · [fleet](/api/queries/fleet.md) · [address](/api/queries/address.md) |
| Power | [Reactor](/api/queries/reactor.md) · [substation](/api/queries/substation.md) · [allocation](/api/queries/allocation.md) · [infusion](/api/queries/infusion.md) · [grid values](/api/queries/grid.md) |
| Trade | [Provider](/api/queries/provider.md) · [agreement](/api/queries/agreement.md) |
| Guilds | [Guild](/api/queries/guild.md) · [requests and invitations](/api/queries/guild-membership-application.md) · [permission](/api/queries/permission.md) |
| Rules and values | [Struct types](/api/queries/struct-type.md) · [struct attributes](/api/queries/struct-attribute.md) · [planet attributes](/api/queries/planet-attribute.md) · [block height, parameters, vaults](/api/queries/system.md) |

**Before you parse anything:** numbers are strings, a missing object is HTTP 500, and lists come in pages of 100. [Reading from a program](/patterns/README.md) has all three, with code to copy.

## Jobs, trades and recovery

| CLI after `structsd query structs` | LCD GET | Decision |
|---|---|---|
| `production-window` | `/structs/production/window` | Rules, target and deadline |
| `production-by-player [player-id]` | `/structs/production/player/{playerId}` | Both operation slots and their blockers |
| `production [struct-id]` | `/structs/production/struct/{structId}` | Identify a rig and inspect its current job |
| `build-work [struct-id]` | `/structs/work/build/{structId}` | Read the construction challenge and first legal height |
| `raid-work [fleet-id]` | `/structs/work/raid/{fleetId}` | Check front fleet, shield, work range and eligibility |
| `fleet-depot [depot-id]` | `/structs/fleet-depot/{depotId}` | Depot custody, power and listings |
| `fleet-depot-all` | `/structs/fleet-depot` | Page through depots |
| `fleet-depots-by-substation [substation-id]` | `/structs/fleet-depot/by-substation/{substationId}` | Page through station links |
| `fleet-depot-quote [depot-id] [type-id]` | `/structs/fleet-depot/{depotId}/quote?typeId={typeId}` | Inspect the specific trade and price bounds |
| `fleet-depot-sell-work [struct-id]` | `/structs/fleet-depot/sell-work/{structId}` | Obtain sale reference and challenge |
| `sweep-preview [address]` | `/structs/sweep-preview/{address}` | Inspect spendable balances and possible remainder |
| `provider-recovery [provider-id]` | `/structs/provider-recovery/{providerId}` | Check recipient and remaining payout after closure |

These are new in [v0.24.0](/reference/commands/index.md#versions). A v0.23.0 network answers them with HTTP 501 `Not Implemented`. Page through the lists at one height, with `--height`, until the page key is empty.

See [production](/api/queries/production.md), [proof-of-work](/knowledge/mechanics/hashing.md) and [Fleet Depot trading](/knowledge/mechanics/fleet-depot.md).

## See also

- [Addresses, paging and the page for each object](/api/endpoints.md)
- [The same reads from a shell](/reference/commands/queries.md)
- [Guild API](/api/webapp/README.md): lists, history and charts the chain does not keep
{% endraw %}
