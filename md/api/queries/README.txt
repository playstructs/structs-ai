---
layout: null
sitemap: false
permalink: /api/queries/README.md
---
{% raw %}<!-- Query endpoints by entity | Markdown copy of https://structs.ai/api/queries/ | links start at https://structs.ai -->

# Chain queries

Query endpoints split from `endpoints.md` for context window efficiency

---

By hand: `curl https://public.testnet.structs.network/structs/player/1-1`; the number before the dash is the kind (0 guild, 1 player, 2 planet, 3 reactor, 4 substation, 5 struct, 9 fleet).

## Work, markets and custody

Query a committed height. Pass its `--height` on every page and continue with `--page-key` until the key is empty. A zero total alone gives no count. Preserve uint64 fields as decimal strings or exact integers.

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

These queries are new in [v0.24.0](/reference/commands/index.md#versions). A v0.23.0 network answers them with HTTP 501 `Not Implemented`.

See [production](/api/queries/production.md), [work](/knowledge/mechanics/hashing.md) and [Fleet Depot trading](/knowledge/mechanics/fleet-depot.md).

## Overview

This directory contains query endpoints organized by entity type. This allows AI agents to load only the endpoints they need, reducing context window usage.

**Use Case**: Load specific entity query endpoints when working with that entity, instead of loading the entire `endpoints.md` file.

Queries are reads. They do not spend charge the way transactions do, but they still hit the node and they still return string numerics — see [integration notes](/api/integration-notes.md) before you parse amounts as JSON numbers. If you need a live, sub-second view of the same entities, that is Guild Stack / PostgreSQL, not these REST routes.

---

## Available Query Files

### Core Entity Queries

- **[Player Query Endpoints](/api/queries/player.md)** - Player query endpoints
- **[Planet Query Endpoints](/api/queries/planet.md)** - Planet query endpoints
- **[Struct Query Endpoints](/api/queries/struct.md)** - Struct query endpoints
- **[Fleet Query Endpoints](/api/queries/fleet.md)** - Fleet query endpoints
- **[Guild Query Endpoints](/api/queries/guild.md)** - Guild query endpoints

### Resource Entity Queries

- **[Reactor Query Endpoints](/api/queries/reactor.md)** - Reactor query endpoints
- **[Substation Query Endpoints](/api/queries/substation.md)** - Substation query endpoints

### Economic Entity Queries

- **[Provider Query Endpoints](/api/queries/provider.md)** - Provider query endpoints
- **[Agreement Query Endpoints](/api/queries/agreement.md)** - Agreement query endpoints
- **[Allocation Query Endpoints](/api/queries/allocation.md)** - Allocation query endpoints
- **[Infusion Query Endpoints](/api/queries/infusion.md)** - Infusion query endpoints (reactor/generator)

### Attributes and grid

- **[Grid Query Endpoints](/api/queries/grid.md)** - Grid attribute queries (capacity, load, ore)
- **[Struct Type Query Endpoints](/api/queries/struct-type.md)** - Struct type catalog
- **[Struct Attribute Query Endpoints](/api/queries/struct-attribute.md)** - Per-struct health/status/ambit
- **[Planet Attribute Query Endpoints](/api/queries/planet-attribute.md)** - Per-planet clocks, shields, slots
- **[Guild Membership Application Query Endpoints](/api/queries/guild-membership-application.md)** - Invite/request rows

### Pagination

Every list endpoint uses Cosmos key pagination: `pagination.limit` defaults to **100** and is silently clamped to **1000**; `pagination.count_total` is silently forced off (`total` is always `0`); `pagination.offset` above 1000 is refused (`pagination offset exceeds maximum; use pagination key`). Walk with `next_key`. See [Lists and pages](/patterns/README.md#lists).

### System Queries

- **[System Query Endpoints](/api/queries/system.md)** - Block height, params, vault address lookup, validate-signature

### Other Queries

- **[Address Query Endpoints](/api/queries/address.md)** - Address query endpoints
- **[Permission Query Endpoints](/api/queries/permission.md)** - Permission query endpoints

---

## Context Window Savings

### Before (Loading endpoints.md)

**To get Player endpoints**:
- Load: [Endpoints](/api/endpoints.md) file
- Contains: All query, transaction, and webapp endpoints
- **Waste**: everything but the Player section

### After (Loading entity query file)

**To get Player endpoints**:
- Load: [Player Query Endpoints](/api/queries/player.md)
- Contains: Only Player query endpoints
- **Savings**: every other entity stays out of your context

---

## Usage

### Loading Entity Queries

```json
{
  "load": "api/queries/player.md"
}
```

### Loading Multiple Entities

```json
{
  "load": [
    "api/queries/player.md",
    "api/queries/planet.md"
  ]
}
```

---

## Related Documentation

- **Main Endpoints**: [Endpoints](/api/endpoints.md) - Endpoint index
- **Transactions**: [Messages and commands](/api/transactions/messages.md) — live Msg list
- **Webapp**: [webapp/](/api/webapp/README.md) - Webapp API endpoints
- **CLI catalog**: [generated/commands.md](https://github.com/playstructs/structs-ai/blob/main/generated/commands.md)

---

*Last Updated: December 22, 2026*
{% endraw %}
