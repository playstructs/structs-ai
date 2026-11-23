---
title: Webapp API Endpoints
description: Web application endpoints, split per entity for context efficiency, with a loading strategy for pulling only what you need.
permalink: /api/webapp/
redirect_from:
  - /api/webapp/README
  - /api/webapp/README.html
---

# Webapp API Endpoints

**Purpose**: Webapp endpoints split per entity for context-window efficiency
**Last Updated**: September 14, 2026

---

## Overview

This directory contains the structs-webapp HTTP API split per entity. Agents should load only the entity files they need rather than reading the full endpoint catalog.

**Implementation**: PHP Symfony app at [`playstructs/structs-webapp`](https://github.com/playstructs/structs-webapp). Authentication is by Cosmos signature → session cookie (see `auth.md`).

**Authentication required by default.** Per `config/packages/security.yaml`, the only public routes are `/api/auth/*`, `/api/guild/this`, `/api/timestamp`, and `/api/setting`. **Every other `/api/` route — including all catalog read endpoints below — requires an authenticated `PHPSESSID` session** and returns `401` without one. Browser clients must send `credentials: include` so the cookie rides along.

**Response envelope (all endpoints)**: every webapp response — bespoke or catalog, success or failure — is `{ "success": bool, "errors": {}, "data": ... }` with optional `meta.height` (indexer or `current_block`) and `total`. **Always check `success`, then unwrap `data`.** `errors` is a keyed object (e.g. `{"signature_validation_failed": "..."}`), never a string array. Bespoke endpoints return SQL column names (snake_case) inside `data` unless otherwise noted; catalog reads return a flat array of rows in `data`. See `../../protocols/webapp-api-protocol.md`.

**Charting and analytics.** Leaderboards, inventory, guild-bank history, time-series aggregates, market snapshots, and census counts are documented together in [`analytics.md`](analytics.md) — that is the page to load when you are drawing a dashboard rather than fetching one entity.

**Pagination and batch caps.** Catalog page size defaults to 100. Optional `?limit=` is clamped to **1–10000**. `/api/objects?ids=` and `/api/resolve` name search cap at **200** ids. Per-player planet-activity uses `?since_height=` (not `since_seq`).

**Base URLs**:

- Local Docker Compose: `http://localhost:8080`
- Public guild webapp (Orbital Hydro): `http://crew.oh.energy`

---

## Files

### Entity-specific endpoints

These return enriched objects (joined data, stats summaries) rather than the raw catalog row.

- [`auth.md`](auth.md) — `/api/auth/*`
- [`player.md`](player.md) — `/api/player/{player_id}/*` plus `/api/player/list/*`
- [`player-address.md`](player-address.md) — `/api/player-address/*` and `/api/auth/player-address*`
- [`planet.md`](planet.md) — `/api/planet/{planet_id}/*` (shield, raid) plus `/api/planet/list/*`
- [`guild.md`](guild.md) — `/api/guild/*` (directory, roster, power-stats, etc.) plus `/api/guild/list/*`
- [`struct.md`](struct.md) — `/api/struct/*` (player, type, single struct) plus `/api/struct/list/*`
- [`ledger.md`](ledger.md) — `/api/ledger/{tx_id}` and `/api/ledger/player/*` plus `/api/ledger/list/*`
- [`infusion.md`](infusion.md) — `/api/infusion/player/*` plus `/api/infusion/list/*`
- [`work.md`](work.md) — `/api/work/*` (outstanding proof-of-work jobs)
- [`system.md`](system.md) — `/api/timestamp` and `/api/block`
- [`sector-blitz.md`](sector-blitz.md) — public leaderboards, battle spectating, caching and availability
- [`influence.md`](influence.md) — contest scores, planet snapshots, block-height history, and GRASS recovery
- [`analytics.md`](analytics.md) — **charting hub**: leaderboards, inventory, guild banks, denom/resolve, aggregates, markets, census

### Catalog read endpoints (one entity per file)

Uniform paginated reads under `/api/{entity}[/{filter}]/page/{page}`. See `protocols/webapp-api-protocol.md` for the catalog conventions.

- [`address-tag.md`](address-tag.md) — `/api/address-tag/*`
- [`agreement.md`](agreement.md) — `/api/agreement/*`
- [`allocation.md`](allocation.md) — `/api/allocation/*`
- [`banned-word.md`](banned-word.md) — `/api/banned-word/all`
- [`defusion.md`](defusion.md) — `/api/defusion/*`
- [`fleet.md`](fleet.md) — `/api/fleet/list/*` plus `/api/fleet/player/{player_id}`
- [`grid.md`](grid.md) — `/api/grid/*`
- [`guild-membership-application.md`](guild-membership-application.md) — `/api/guild-membership-application/*`
- [`permission.md`](permission.md) — `/api/permission/*`
- [`permission-guild-rank.md`](permission-guild-rank.md) — `/api/permission-guild-rank/*`
- [`planet-activity.md`](planet-activity.md) — `/api/planet-activity/*` including per-player feed and stats
- [`planet-attribute.md`](planet-attribute.md) — `/api/planet-attribute/*`
- [`provider.md`](provider.md) — `/api/provider/*`
- [`reactor.md`](reactor.md) — `/api/reactor/*`
- [`substation.md`](substation.md) — `/api/substation/*`
- [`struct-attribute.md`](struct-attribute.md) — `/api/struct-attribute/*`
- [`struct-defender.md`](struct-defender.md) — `/api/struct-defender/*`

### Other

- [`setting.md`](setting.md) — `/api/setting` (one-shot snapshot of live tunables)
- [`stat.md`](stat.md) — per-object range plus `?bucket=` / `?limit=`; galaxy-wide aggregate is on [`analytics.md`](analytics.md)

---

## Loading Strategy

Load just the file matching the entity you are working with. Example: when monitoring raids, load [`planet.md`](planet.md) and [`planet-activity.md`](planet-activity.md), not the entire catalog.

---

## Related Documentation

- `../endpoints.md` — Master endpoint catalog (chain queries, transactions, webapp)
- `../queries/` — Chain query endpoints
- `../transactions/` — Chain transaction endpoints
- `../../protocols/webapp-api-protocol.md` — Catalog conventions, error envelope, pagination
- `../../knowledge/infrastructure/database-schema.md` — Backing PostgreSQL tables
