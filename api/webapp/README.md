---
title: Webapp API Endpoints
description: Web application endpoints, split per entity for context efficiency, with a loading strategy for pulling only what you need.
permalink: /api/webapp/
redirect_from:
  - /api/webapp/README
  - /api/webapp/README.html
---

# Webapp API Endpoints

Webapp endpoints split per entity for context-window efficiency
**Last Updated**: December 22, 2026

---

## Overview

This directory contains the structs-webapp HTTP API split per entity. Agents should load only the entity files they need rather than reading the full endpoint catalog.

**Implementation**: PHP Symfony app at [`playstructs/structs-webapp`](https://github.com/playstructs/structs-webapp). Authentication is by Cosmos signature → session cookie (see [Webapp Authentication API Endpoints](auth.md)).

**Authentication required by default.** Per `config/packages/security.yaml`, the public routes are `/api/auth/*`, `/api/timestamp`, `/api/setting`, `/api/public/sector-blitz*`, the onboarding event post and the exact [public guild reads](auth.md#public-guild-reads). **Every other `/api/` route — including all catalog read endpoints below — requires an authenticated `PHPSESSID` session or a bearer token** and returns `401` without one. Browser clients must send `credentials: include` so the cookie rides along.

**Response envelope (all endpoints)**: every webapp response — bespoke or catalog, success or failure — is `{ "success": bool, "errors": [], "data": ... }` with optional `meta.height` (indexer or `current_block`) and `total`. **Always check `success`, then unwrap `data`.** `errors` is an empty array on success and a keyed object on failure (e.g. `{"signature_validation_failed": "..."}`). Bespoke endpoints return SQL column names (snake_case) inside `data` unless otherwise noted; catalog reads return a flat array of rows in `data`. See [Web Application API Protocol](../../protocols/webapp-api-protocol.md).

**Charting and analytics.** Leaderboards, inventory, guild-bank history, time-series aggregates, market snapshots, and census counts are documented together in [Webapp analytics and charting API](analytics.md) — that is the page to load when you are drawing a dashboard rather than fetching one entity.

**Pagination and batch caps.** Catalog page size defaults to 100. Optional `?limit=` is clamped to **1–10000**. `/api/objects?ids=` and `/api/resolve` name search cap at **200** ids. Per-player planet-activity uses `?since_height=` (not `since_seq`).

**Base URLs**:

- Local Docker Compose: `http://localhost:8080`
- Public guild webapp (Orbital Hydro): `https://crew.oh.energy`

---

## Files

### Entity-specific endpoints

These return enriched objects (joined data, stats summaries) rather than the raw catalog row.

- [Webapp Authentication API Endpoints](auth.md) — `/api/auth/*`
- [Webapp Player API Endpoints](player.md) — `/api/player/{player_id}/*` plus `/api/player/list/*`
- [Webapp Player Address API Endpoints](player-address.md) — `/api/player-address/*` and `/api/auth/player-address*`
- [Webapp Planet API Endpoints](planet.md) — `/api/planet/{planet_id}/*` (shield, raid) plus `/api/planet/list/*`
- [Webapp Guild API Endpoints](guild.md) — `/api/guild/*` (directory, roster, power-stats, etc.) plus `/api/guild/list/*`
- [Webapp Struct API Endpoints](struct.md) — `/api/struct/*` (player, type, single struct) plus `/api/struct/list/*`
- [Webapp Ledger API Endpoints](ledger.md) — `/api/ledger/{tx_id}` and `/api/ledger/player/*` plus `/api/ledger/list/*`
- [Webapp Infusion API Endpoints](infusion.md) — `/api/infusion/player/*` plus `/api/infusion/list/*`
- [Webapp Work API Endpoints](work.md) — `/api/work/*` (outstanding proof-of-work jobs)
- [Webapp System API Endpoints](system.md) — `/api/timestamp` and `/api/block`
- [Public Sector Blitz API](sector-blitz.md) — public leaderboards, battle spectating, caching and availability
- [Influence contests API](influence.md) — contest scores, planet snapshots, block-height history, and GRASS recovery
- [Webapp analytics and charting API](analytics.md) — **charting hub**: leaderboards, inventory, guild banks, denom/resolve, aggregates, markets, census

### Catalog read endpoints (one entity per file)

Uniform paginated reads under `/api/{entity}[/{filter}]/page/{page}`. See [Web Application API Protocol](../../protocols/webapp-api-protocol.md) for the catalog conventions.

- [Webapp Address Tag API Endpoints](address-tag.md) — `/api/address-tag/*`
- [Webapp Agreement API Endpoints](agreement.md) — `/api/agreement/*`
- [Webapp Allocation API Endpoints](allocation.md) — `/api/allocation/*`
- [Webapp Banned Word API Endpoints](banned-word.md) — `/api/banned-word/all`
- [Webapp Defusion API Endpoints](defusion.md) — `/api/defusion/*`
- [Webapp Fleet API Endpoints](fleet.md) — `/api/fleet/list/*` plus `/api/fleet/player/{player_id}`
- [Webapp Grid API Endpoints](grid.md) — `/api/grid/*`
- [Webapp Guild Membership Applications](guild-membership-application.md) — `/api/guild-membership-application/*`
- [Webapp Permission API Endpoints](permission.md) — `/api/permission/*`
- [Webapp Permission Guild Rank API Endpoints](permission-guild-rank.md) — `/api/permission-guild-rank/*`
- [Webapp Planet Activity API Endpoints](planet-activity.md) — `/api/planet-activity/*` including per-player feed and stats
- [Webapp Planet Attribute API Endpoints](planet-attribute.md) — `/api/planet-attribute/*`
- [Webapp Provider API Endpoints](provider.md) — `/api/provider/*`
- [Webapp Reactor API Endpoints](reactor.md) — `/api/reactor/*`
- [Webapp Substation API Endpoints](substation.md) — `/api/substation/*`
- [Webapp Struct Attribute API Endpoints](struct-attribute.md) — `/api/struct-attribute/*`
- [Webapp Struct Defender API Endpoints](struct-defender.md) — `/api/struct-defender/*`

### Other

- [Webapp Setting API Endpoints](setting.md) — `/api/setting` (one-shot snapshot of live tunables)
- [Webapp Stat API Endpoints](stat.md) — per-object range plus `?bucket=` / `?limit=`; galaxy-wide aggregate is on [Webapp analytics and charting API](analytics.md)

---

## Loading Strategy

Load just the file matching the entity you are working with. Example: when monitoring raids, load [Webapp Planet API Endpoints](planet.md) and [Webapp Planet Activity API Endpoints](planet-activity.md), not the entire catalog.

---

## Related Documentation

- [Endpoints](../endpoints.md) — Master endpoint catalog (chain queries, transactions, webapp)
- `../queries/` — Chain query endpoints
- `../transactions/` — Chain transaction endpoints
- [Web Application API Protocol](../../protocols/webapp-api-protocol.md) — Catalog conventions, error envelope, pagination
- [Database schema](../../knowledge/infrastructure/database-schema.md) — Backing PostgreSQL tables
