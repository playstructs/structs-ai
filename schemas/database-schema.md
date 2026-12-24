---
description: "The authoritative structural catalog of the Structs PostgreSQL database: schema overview, roles, and enums."
---

# Structs Database Schema

- **Source**: https://github.com/playstructs/structs-pg
- **Last Updated**: 2026-12-23
- **Description**: Tables, columns, enums and views of the Guild Stack database, as deployed by the [`structs-pg`](https://github.com/playstructs/structs-pg) migrations. Check the database you use for the changes it has installed.
{: .cx-spec}

This page says what exists. For queries you can copy and the traps that give wrong answers, see [Database schema](../knowledge/infrastructure/database-schema.md). For how the services fit together, see [Guild Stack](../knowledge/infrastructure/guild-stack.md).

---

## Schemas

PostgreSQL with TimescaleDB, managed by Sqitch. The `structs-sync-state` service indexes the chain. `structsd` never writes to the database.

| Schema | Purpose |
|--------|---------|
| `structs` | Game state, current economic ownership and API projections |
| `sync_state` | Indexer state: cursor, block log, handler errors, optional raw chain data |
| `cache` | Four read-only compatibility views over `sync_state.raw_*` |
| `view` | Computed views: entities with their numbers, permissions, work, inventories, leaderboards |
| `signer` | Signing queue for the Transaction Signing Agent (TSA) |
| `sqitch` | Migration registry. Do not edit it |

`cron` and `_timescaledb_*` belong to the extensions.

## Database Roles

| Role | Used by | Access |
|------|---------|--------|
| `structs` | Migrations | Database owner and operator tasks |
| `structs_indexer` | `structs-sync-state`, `structs-grass` | Ingestion, activity, statistics, API refresh, optional raw mirroring, staging and verification |
| `structs_webapp` | Webapp | Game reads, off-chain state and guarded queue functions |
| `structs_crawler` | Crawler | Guild metadata |
| `structs_tsa` | TSA | Selected reads and guarded signer functions. Must not be a superuser |

The stock image creates the first four roles as superusers and configures trusted TLS logins. **Grants do not remove superuser rights.** Inspect `pg_roles.rolsuper` on the installation. Keep port 5432 closed to other machines and [connect read-only](/skills/structs-guild-stack/SKILL.html#connecting-to-postgresql).

- A restricted indexer needs the plan through `v024-indexer-runtime`, including the activity sequence, health and status samples, and database temporary-table privileges. Ingest checks its schema without running DDL. Bootstrap and forced replacement of genesis ledger rows are operator tasks.
- The webapp needs the plan through `v024-webapp-planet-attributes`. Its grants include `view.grid`, `view.struct_attribute_effective`, `view.planet_attribute_effective` and only the `player_id`, `kind` and `struct_id` binding columns of `structs.production_slot`.

---

## Enums

### `structs.grass_category`

Labels `structs.planet_activity` rows and the entity messages on [GRASS](/skills/structs-streaming/SKILL.html). For the fields in each, see [event schemas](../api/streaming/event-schemas.md).

| Values | Where they appear |
|--------|-------------------|
| `raid_status`, `shield_change`, `block_raid_start`, `fleet_arrive`, `fleet_depart` | `planet_activity` |
| `struct_attack`, `struct_health`, `struct_status`, `struct_move`, `struct_defense_add`, `struct_defense_remove`, `struct_block_build_start`, `struct_block_ore_mine_start`, `struct_block_ore_refine_start` | `planet_activity` |
| `block`, `guild_consensus`, `guild_meta`, `guild_membership`, `player_consensus` | GRASS only |
| `fleet_advance`, `player_meta` | Never emitted |

Other GRASS messages use categories outside this enum: grid attribute names, ledger actions, `player_address`, `player_address_pending`, `provider`, `agreement` and `influence_part`.

### Other enums

| Enum (all in `structs`) | Values |
|------|--------|
| `object_type` | `guild`, `player`, `planet`, `reactor`, `substation`, `struct`, `allocation`, `infusion`, `address`, `fleet`, `provider`, `agreement`, and `fleetDepot` |
| `ledger_action` | `genesis`, `received`, `sent`, `migrated`, `infused`, `defusion_started`, `defusion_cancelled`, `defusion_completed`, `mined`, `refined`, `seized`, `forfeited`, `minted`, `burned`, `diversion_started`, `diversion_completed`, `purchase`, `sale`, `ibc_sent`, `ibc_received`, `ibc_refunded` |
| `signer_tx_status` | `pending`, `claimed`, `broadcast`, `error` |
| `signer_tx_module` | `structs`, `bank`, `staking`, `auth`, `authz` |
| `signer_tx_type` | More than 100, one per transaction type |

---

## `structs` Schema

### Table Index

Check the installed [Sqitch plan](../knowledge/infrastructure/guild-stack.md#migrations) and [API readiness](#api-projections) before relying on the projections.

| Group | Tables |
|-------|--------|
| **Entities** | `player`, `planet`, `fleet`, `struct`, `struct_type`, `struct_type_meta`, `struct_type_cs`, `struct_lifecycle`, `guild`, `guild_meta`, `reactor`, `substation`, `allocation`, `infusion`, `provider`, `agreement` |
| **Attributes** | `grid`, `struct_attribute`, `planet_attribute`, `struct_defender` |
| **Permissions** | `permission`, `permission_guild_rank` |
| **Planet activity** | `planet_activity`, `planet_activity_sequence`, `planet_activity_player`, `planet_activity_player_drift`, `planet_raid` |
| **Addresses** | `player_address`, `player_address_activity`, `player_address_meta`, `player_address_pending`, `player_address_activation_code`, `player_object` |
| **Signup and onboarding** | `player_pending`, `player_internal_pending`, `player_external_pending`, `guild_membership_application`, `onboarding_session`, `onboarding_step`, `onboarding_progress`, `onboarding_telemetry_exclusion`, `onboarding_telemetry_username_exclusion` |
| **Player state off chain** | `player_discord`, `player_objective_state`, `mini_game_progress` |
| **Economy** | `vault`, `asset_owner` (view), `owner_reactor_diversity`, `reactor_commission_revision`, `reactor_stake_cap`, `ledger`, `defusion`, `defusion_current` (view), `ibc_packet_event` |
| **Production and work** | `production_clock`, `production_slot`, `work_opening` |
| **Energy market** | `provider_offer` (view), `provider_recovery`, `sweep_incomplete` |
| **Fleet Depot** | `fleet_depot`, `fleet_depot_listing`, `fleet_depot_receipt`, `fleet_depot_skipped` |
| **API projections** | `api_refresh_state`, `api_inventory`, `api_inventory_drift`, `api_work`, `api_work_dirty`, `api_work_drift`, `api_guild_bank`, `api_leaderboard_guild`, `api_leaderboard_player`, `api_leaderboard_provider`, `api_leaderboard_reactor`, `api_leaderboard_substation` |
| **Statistics** | `stat_ore`, `stat_fuel`, `stat_capacity`, `stat_load`, `stat_power`, `stat_structs_load`, `stat_connection_count`, `stat_connection_capacity`, `stat_struct_health`, `stat_struct_status`, `stat_rollup`, `stat_rollup_metric`; continuous aggregates `planet_activity_hourly`, `planet_activity_daily`, `planet_activity_player_daily` |
| **Sector Blitz** | [`influence_*`](#consensus-fields-and-influence-projections) |
| **Sign-in provider** | `oidc_client`, `oidc_authorization_request`, `oidc_authorization_code`, `oidc_access_token` |
| **Settings** | `setting`, `banned_word`, `address_tag`, `current_block` |

Read player names and pictures on `player` and planet names on `planet`.

Most entity tables also have `created_at` and `updated_at` (timestamptz). The tables below leave them out.

### `structs.player`

| Column | Type | Notes |
|--------|------|-------|
| `id` | varchar PK | `1-{index}` |
| `index` | integer | Number part of the ID |
| `guild_id` | varchar | `0-{index}` |
| `guild_rank` | numeric (uint64) | 1 is highest, 101 is the default on joining, 0 is unset |
| `substation_id` | varchar | Where the player draws capacity, `4-{index}` |
| `planet_id` | varchar | Home planet, `2-{index}` |
| `fleet_id` | varchar | `9-{index}` |
| `primary_address` | varchar | Cosmos address |
| `creator` | varchar | Creating address |
| `username`, `pfp` | varchar | Name and picture from the chain. Untrusted text |
| `pfp_client_render_attributes` | varchar | JSON **string** that describes a drawn picture. Untrusted. `player_pending` has a column of the same name, stored as jsonb |

### `structs.planet`

| Column | Type | Notes |
|--------|------|-------|
| `id` | varchar PK | `2-{index}` |
| `owner` | varchar | Player ID |
| `creator` | varchar | Creating address |
| `name` | text | Name from the chain |
| `sector` | smallint | 0 (unassigned), 44, 127 or 999 |
| `status` | varchar | `active`, or `complete` once the ore is gone |
| `max_ore` | integer | Ore the planet started with |
| `space_slots`, `air_slots`, `land_slots`, `water_slots` | integer | Slots per ambit |
| `map` | jsonb | Generated map |
| `location_list_start`, `location_list_end` | varchar | First and last fleet in the visitor queue |
| `location_list_count`, `location_list_extra` | numeric | Queue size and extra capacity. NULL means unknown |

There is no `seized_ore` here. It lives on `planet_raid`, `planet_activity` and `ledger`.

### `structs.planet_raid`

One row per planet for the latest raid. Use `view.active_raid` for the fleet at the head of the queue and `structs.planet_activity` for results over time.

| Column | Type | Notes |
|--------|------|-------|
| `planet_id` | varchar PK | Target |
| `fleet_id` | varchar | Raiding fleet |
| `status` | varchar | `initiated`, `ongoing`, `shieldsVulnerable`, `raidSuccessful`, `attackerRetreated`, `attackerDefeated`, `demilitarized` |
| `seized_ore` | numeric | Ore taken |

### `structs.fleet`

| Column | Type | Notes |
|--------|------|-------|
| `id` | varchar PK | `9-{index}` |
| `owner` | varchar | Player ID |
| `status` | varchar | `onStation` or `away` |
| `location_type`, `location_id` | varchar | `planet` and its ID |
| `command_struct` | varchar | Command Ship ID |
| `space_slots`, `air_slots`, `land_slots`, `water_slots` | integer | Slots per ambit |
| `location_list_forward`, `location_list_backward` | varchar | Neighbours in the visitor queue |
| `map` | jsonb | Fleet map |

### `structs.struct`

| Column | Type | Notes |
|--------|------|-------|
| `id` | varchar PK | `5-{index}` |
| `index` | integer | Number part of the ID |
| `type` | integer | `struct_type.id`, 1 to 22 |
| `owner` | varchar | Player ID |
| `creator` | varchar | Creating address |
| `location_type`, `location_id` | varchar | `fleet` or `planet`, and its ID |
| `operating_ambit` | varchar | `space`, `air`, `land`, `water` |
| `slot` | integer | 0 to 3 within the ambit |
| `is_destroyed`, `destroyed_block` | boolean, bigint | Destruction and its height |

Read effective health and status from `view.struct_attribute_effective` or `view.struct`. A destroyed hull retains its row. A hull sold to a depot leaves the table.

### `structs.struct_lifecycle`

Read one `struct_id` in `block_height, phase, tx_index, event_index` order on the selected chain. Each receipt carries `block_time`, `msg_index` and JSON `detail`.

| Action | Meaning |
|---|---|
| `status` | Raw status value, including a clear to zero |
| `delete` | Object deletion receipt. Check the rest of the message for its meaning |
| `destroyed` | `cause` is `combat`, `trashed`, `buildCancelled` or `planetCompleted` |
| `shipIn` | A player receives a purchased ship with its initial status |
| `shipOut` | A player sells a ship with its terminal status. The receipt retains its attribution for activity history |

### `structs.struct_type`

Balance data for all 22 types, in about 100 columns.

- **Weapons**, each prefixed `primary_weapon_` or `secondary_weapon_`: `control` (`guided` or `unguided`), `charge`, `ambits` (bitmask), `ambits_array` (readable), `targets`, `shots`, `damage`, `blockable`, `counterable`, `armour_piercing` (ignores the target's `armour`), `recoil_damage`, `shot_success_rate_numerator`, `shot_success_rate_denominator`.
- **Defense**: `unit_defenses` (`signalJamming`, `armour`, `defensiveManeuver`, `stealthMode`, `indirectCombatModule`, `noUnitDefenses`), `guided_defensive_success_rate_*`, `unguided_defensive_success_rate_*`, `attack_reduction`, `counter_attack` (across ambits), `counter_attack_same_ambit`, `post_destruction_damage`, `can_defend`, `max_health`.
- **Planet**: `planetary_shield_contribution`, `planetary_defenses`, `planetary_mining`, `planetary_refinery`, `power_generation`, `generating_rate_p`.
- **Costs**: `activate_charge`, `build_charge`, `defend_change_charge`, `move_charge`, `stealth_activate_charge`, `build_draw_p`, `passive_draw_p`, `build_limit`, `build_difficulty`.
- `ore_mining_difficulty` and `ore_refining_difficulty` are catalog values. Read `view.production_window` for live work.

### `structs.struct_attribute`

One row per attribute.

| Column | Type | Notes |
|--------|------|-------|
| `id` | varchar PK | `{attrType}-{objectTypeId}-{objectIndex}`, plus `-{subIndex}` for `typeCount` |
| `object_id`, `object_type` | varchar | Struct, or player for `typeCount` |
| `sub_index` | integer | Struct type, for `typeCount` |
| `attribute_type` | varchar | See below |
| `val` | numeric | Value |

| `attribute_type` | Meaning |
|---|---|
| `health` | Current HP |
| `status` | [Status bitmask](../knowledge/mechanics/building.md#status-field-numeric). `view.struct_status` decodes it |
| `protectedStructIndex` | Index of the struct this one defends |
| `blockStartBuild` | Height the build work opened |
| `typeCount` | How many of one struct type a player has |

Use `view.production` for rig timing. In `view.struct_status_v024`, the flags `destroyed`, `shipped_in` and `shipped_out` use masks 32, 128 and 256 respectively. Test bits independently. A shipment flag alone does not indicate destruction.

### `structs.struct_defender`

`defending_struct_id` (PK), `protected_struct_id`, `is_planetary`. The key allows one target per defender. Destruction of either hull clears the assignment and its matching reverse attribute. Fleet movement changes range and can preserve the assignment.

### `structs.planet_attribute`

Same shape as `struct_attribute`, without `sub_index`. Use `view.planet_attribute_effective` for production heights and quantities in the current indexed window.

| `attribute_type` | Meaning |
|---|---|
| `planetaryShield` | Shield value |
| `blockStartRaid` | Raid work clock |
| `blockRaiderArrived` | Set while a visitor heads the queue |
| `blockStartOreMine`, `blockStartOreRefine` | Height the current mining or refining job started, 0 when idle |
| `oreMiningActiveQuantity`, `oreRefiningActiveQuantity` | Active jobs, 0 when idle |
| `defensiveCannonQuantity` | Defensive Cannons |
| `lowOrbitBallisticsInterceptorNetworkQuantity` | Interceptor networks |
| `lowOrbitBallisticsInterceptorNetworkSuccessRateNumerator`, `…Denominator` | Their interception rate |
| `repairNetworkQuantity`, `coordinatedGlobalShieldNetworkQuantity`, `advancedLowOrbitBallisticsInterceptorNetworkQuantity`, `orbitalJammingStationQuantity`, `advancedOrbitalJammingStationQuantity` | Counts of other planetary systems |

### `structs.grid`

One row per number per object. There is no `ore` column and no `alpha` attribute.

| Column | Type | Notes |
|--------|------|-------|
| `id` | varchar PK | `{attributeType}-{objectTypeId}-{objectIndex}` |
| `object_id`, `object_type`, `object_index` | varchar, varchar, integer | The object |
| `attribute_type` | varchar | See below |
| `val` | numeric | Raw value: grams of ore, milliwatts, `ualpha` |

| `attribute_type` | Found on | Meaning |
|---|---|---|
| `ore` | player, planet | Player: mined and stealable. Planet: still buried |
| `capacity` | player, reactor, struct, substation | Energy available |
| `load` | player, provider, reactor, struct, substation | Energy allocated away |
| `structsLoad` | player | Stored draw. Read `view.grid` for the effective value |
| `fuel` | reactor, struct | `ualpha` infused |
| `power` | allocation, struct | Energy an allocation carries, or a generator makes |
| `connectionCapacity` | substation | Share for **each** connected player. Do not divide it again. See [Energy](../knowledge/mechanics/energy.md#substations-connectioncapacity-dilutes) |
| `connectionCapacityMaximum` | substation | Cap per player in mW. No row or 0 means no cap |
| `connectionCount` | substation | Connections, including Fleet Depots |
| `ready` | struct | 1 while a generator is online |
| `lastAction` | player | Height of the last action. Charge counts from it |
| `nonce`, `proxyNonce` | player | Signing nonces |
| `checkpointBlock` | provider | Last height agreements were settled |
| `allocationPointerStart`, `allocationPointerEnd` | source object | Range of allocation numbers |

Power from one infusion is on `structs.infusion`, not here.

### `structs.planet_activity`

The event log, a hypertable.

| Column | Type | Notes |
|--------|------|-------|
| `time` | timestamptz | Block time |
| `planet_id` | varchar | Planet |
| `seq` | integer | Counter **per planet**, from 0 |
| `category` | `grass_category` | [Event](#structsgrass_category) |
| `detail` | jsonb | Fields for that event |
| `block_height` | bigint | Height |

`planet_activity_player` records which players each row involved, as they stood at that moment: `time`, `planet_id`, `seq`, `player_id`, `role`, `category`, `block_height`. Roles are `attacker`, `target`, `owner`, `planet_owner`, `defender`, `protected` and `fleet_owner`.

### `structs.guild`

| Column | Type | Notes |
|--------|------|-------|
| `id`, `index` | varchar PK, integer | `0-{index}` |
| `name`, `pfp` | varchar | From the chain |
| `owner` | varchar | **Player ID** |
| `creator` | varchar | Address |
| `endpoint` | varchar | URL of the guild's config file |
| `primary_reactor_id`, `entry_substation_id` | varchar | Reactor, and where new members connect |
| `entry_rank` | numeric (uint64) | Rank for new members |
| `join_infusion_minimum_p` | numeric | Raw joining minimum. `join_infusion_minimum` is for display |
| `join_infusion_minimum_bypass_by_request`, `…_by_invite` | varchar | Who can skip the minimum |
| `rank_purchase_base_price`, `rank_purchase_step_increase`, `rank_purchase_minimum_rank`, `join_by_rank_purchase_enabled` | numeric ×3, boolean | Rank purchase terms |
| `bank_convert_in_fee`, `bank_convert_out_fee` | numeric | Fees from 0 up to 1. NULL means unknown |
| `charter_solver_id` | varchar | Current charter solver |

### `structs.guild_meta`

What the guild publishes in its config file, not chain data: `id` (PK), `name`, `description`, `tag`, `logo`, `domain`, `website`, `webapp`, `language` (default `EN`), `status`, `base_energy`, `this_infrastructure` (this stack hosts the guild), and jsonb `socials`, `denom` (token names by exponent) and `services` (API and GRASS addresses). Use `structs.guild.name` for the name, and fall back to this one when it is empty.

### Other tables

| Table | Key columns | Purpose |
|-------|-------------|---------|
| `permission` | `object_id`, `player_id`, `val` | Permission bitmask per player and object |
| `permission_guild_rank` | PK `object_id`, `guild_id`, `permission` (one bit); `rank` | Worst rank that holds the bit. See [Permissions](../knowledge/mechanics/permissions.md) |
| `reactor` | `id`, `guild_id`, `validator`, `owner`, `default_commission` | `owner` is a player ID |
| `substation` | `id`, `owner`, `name`, `pfp`, `deletion_pending`, `deletion_migration_substation_id` | Power distribution, and members still being moved off |
| `allocation` | `id`, `allocation_type`, `source_id`, `destination_id`, `controller` | `controller` is a player or guild ID |
| `infusion` | PK `destination_id`, `address`; `owner_id`, `player_id`, `fuel_p`, `power_p`, `ratio_p`, `defusing_p`, `commission`, `generator_disabled` | The owner is `COALESCE(NULLIF(owner_id,''), player_id)`. Game output, not current native staking |
| `provider` | `id`, `substation_id`, `owner`, `rate_amount`, `rate_denom`, `rate_capacity`, `access_policy`, `closing` | Rate payment per `rate_capacity` mW per block. Reserve the ceiling of `collateral_reserve` plus `pending_earnings`. NULL means unknown |
| `provider_offer` | `provider` fields, `rate_per_mw` | Open and guild markets excluding closing providers and those with `reserve_set_aside`. Compare rates within a denomination |
| `provider_recovery` | `provider_id`, `owner_id`, `rate_denom`, `collateral_address`, `earnings_address`, `deleted_height` | Recovery evidence for a deleted provider |
| `sweep_incomplete` | `operation`, `source`, `destination`, `provider_id` | Partial address or provider sweeps |
| `agreement` | `id`, `provider_id`, `allocation_id`, `owner`, `capacity`, `start_block`, `end_block` | Energy contracts |
| `ledger` | `time`, `address`, `counterparty`, `amount_p`, `action`, `direction`, `denom`, `block_height` | One ledger leg per row. [Depot trades](../knowledge/infrastructure/database-schema.md#fleet-depot-trades) have payment and whole-ship legs |
| `fleet_depot`, `fleet_depot_listing` | `id`, `guild_id`, `denom`, `substation_id`; `depot_id`, `type_id`, `bid`, `ask`, `maximum`, `stock` | Depots and prices |
| `fleet_depot_receipt` | `depot_id`, `receiver_depot_id`, `struct_id`, `event_index`, `payment_event_index` | Snapshot, listing, connection, treasury, shipment, import and sabotage receipts. Only trades carry a payment ordinal |
| `fleet_depot_skipped` | `guild_id`, `chain_id`, `block_height`, `evidence` | Explicit evidence of a provisioning exception |
| `ibc_packet_event` | `source_channel`, `sequence`, `kind`, `ledger_event_index`, `local_denom` | Packet evidence, with or without a local movement |
| `defusion` | `validator_address`, `delegator_address`, `amount_p`, `completed_at` | Unstaking receipts. Not current balances |
| `player_address` | `address` PK, `player_id`, `guild_id`, `status` | Addresses that can sign for a player |
| `player_address_pending` | `player_id`, `guild_id`, `proof_chain_id`, `proof_protocol`, `proof_height`, `proof_nonce`, `proof_timeout_height` | Device linking. A v0.24.0 consent records an exact uint64 nonce and a zero timeout height |
| `player_pending` | `primary_address` PK, `guild_id`, `username`, `pfp`, `pfp_client_render_attributes` | Signup queue |
| `player_objective_state` | `player_id` PK, `state` jsonb, `revision` | [Performance Review and Journal](../api/webapp/player.md#performance-review-state) progress. The webapp never deletes a row |
| `current_block` | `chain` PK, `height`, `status`, `lag_blocks`, `tip_height` | One-row copy of the cursor. The cheapest height read |
| `setting` | `name` varchar PK, `value` text | Constants written at setup, such as `REACTOR_RATIO` and `PLANET_STARTING_ORE`. They can be out of date. Also at [the setting API](../api/webapp/system.md) |
| `banned_word` | `value` text PK | Words the webapp warns about. The chain does not check them |
| `address_tag` | PK `address`, `label` (varchar); `entry` | Labelled addresses. Index `address_tag_label_entry_idx` on `(label, entry)` |

The `stat_*` hypertables hold `time`, `object_index`, `value`, `block_height`, nullable `sample_order` and, for `stat_ore`, `stat_fuel`, `stat_capacity`, `stat_load` and `stat_power` only, `object_type`.

### Precision columns

Where a column has a `_p` twin, `_p` holds the exact integer and the bare name is generated for display. This covers `ledger.amount`, `infusion.fuel`, `power`, `ratio` and `defusing`, `guild.join_infusion_minimum`, and `struct_type.generating_rate`, `build_draw` and `passive_draw`. Use `_p` in arithmetic and comparisons. The `*_array` columns are generated too.

### ID prefixes

`0-` guild, `1-` player, `2-` planet, `3-` reactor, `4-` substation, `5-` struct, `6-` allocation, `7-` infusion, `8-` address, `9-` fleet, `10-` provider, `11-` agreement, `12-` Fleet Depot. See [Entity Relationships](../knowledge/entities/entity-relationships.md).

---

## Economic ownership and native evidence

| Relation | Contract |
|----------|----------|
| `structs.vault` | Owner ID (player, guild or Fleet Depot), unique address, account number, nullable `account_created` |
| `structs.asset_owner` | Current ownership of player and guild vaults and approved player addresses. Excludes restricted depot custody |
| `structs.owner_reactor_diversity` | Exact `power`, `squared_power` and `applied_bonus` per owner |
| `structs.reactor_commission_revision` | `slash_revision` and `reconciled_slash_revision` |
| `structs.reactor_stake_cap` | Whether the cap is active, its size, and the validator minimum. No row means unknown |
| `sync_state.native_staking_snapshot` | Native balances per address, with heights and completeness |
| `sync_state.native_staking_position` | Bonded and unbonding totals per address and validator |
| `sync_state.native_staking_exposure`, `native_staking_invalidation` | What makes a snapshot stale |
| `sync_state.native_staking_claim`, `native_staking_position_state` | Evidence qualified by readiness. A missing position is 0 only under a complete snapshot |
| `sync_state.economy_contract` | Unbroken block coverage: activation height, last height and hash, contract `events-v022-1` |

- Never add a vault to `player_address` to make a join work. That table also decides who can sign in.
- A guild vault belongs to the guild. A depot vault is separate. Read its balance by address or in `view.fleet_depot`.
- `account_created` true means the release created the account, false means it adopted one, NULL means unknown. Neither false nor NULL proves the money can be spent freely.
- Keep uint64 values as integers or decimal strings. Some totals are larger than uint64.

---

## `sync_state` Schema

| Table | Purpose | Key columns |
|-------|---------|-------------|
| `sync_cursor` | Where the indexer is | `chain_id` PK, `last_height`, `status`, `lag_blocks`, `tip_height`, `last_block_hash`, `last_block_time` |
| `block_log` | One row per block | `chain_id`, `height`, `block_hash`, `num_txs`, `num_events`, `num_handler_errors` |
| `handler_error_log` | Events that failed | `chain_id`, `height`, `composite_key`, `error`, `severity`, `resolved_at` |
| `unknown_event_log` | Attribute keys without a registered router handler. Check separate bank processing before inferring a missing payment | |
| `raw_blocks`, `raw_tx_results`, `raw_events`, `raw_attributes` | Optional raw chain data. Guild Compose defaults to `SYNC_STATE_MIRROR_RAW=false` | |
| `verification_report`, `genesis_log` | Verify runs and genesis import | |
| `v024_contract`, `v024_event` | Contiguous coverage and ordered typed receipts independent of raw mirroring | `activation_height` (4796000), `activation_hash`, `last_height`, `last_block_hash` on the contract |
| `report_progress` | Indexed reporting checkpoint | `next_hour`, `activity_since` |
| `economy_event_position`, `infusion_event_position` | Exact order of economic changes, including phase | |
| `staking_ledger_evidence`, `staking_ledger_gaps` | Views of recoverable raw staking evidence and missing native pool entries | `chain_id`, `block_height`, `tx_index`, `source_event_index` |

`status` is `catching_up` (more than 100 blocks behind), `syncing` (2 to 100), `current` (0 or 1), `stalled` or `replaying`. A stopped indexer can leave `current` behind.

## `cache` Schema

`cache.blocks`, `tx_results`, `events` and `attributes` are read-only views of `sync_state.raw_*`. `cache.tx_results.tx_result` is always NULL. Read the raw tables directly when mirroring is enabled.

---

## `view` Schema

| View | Contents |
|------|----------|
| `view.player`, `view.planet`, `view.guild`, `view.reactor` | The object with its numbers |
| `view.struct` | A struct with its full `struct_type` data |
| `view.substation` | A substation with its numbers. `name` and `pfp` are only on `structs.substation` |
| `view.struct_status`, `view.struct_status_v024` | Effective status flags. The latter includes shipment bits |
| `view.grid` | Same columns as `structs.grid`. Effective `structsLoad` excludes expired production draw |
| `view.struct_attribute_effective`, `view.planet_attribute_effective` | Rig online flags, production start heights and active counts evaluated against the indexed day |
| `view.player_power_v024` | `capacity_limit_p` is an upper bound. `online` is NULL when primary power needs chain confirmation |
| `view.struct_defender_v024` | Range, readiness, estimated readiness and whether power has been checked |
| `view.permission_player` | `player_id`, `object_id`, `object_type` and one boolean for each of bits 0 to 23 (`perm_play` to `perm_hash_raid`) |
| `view.permission_address` | `address` and the same booleans. No object columns |
| `view.player_inventory`, `view.guild_inventory`, `view.address_inventory`, `view.reactor_inventory` | Display units. `guild_inventory` sums members, `reactor_inventory` sums exact validator ledger units before formatting |
| `view.guild_bank` | `id`, `denom`, `minted_supply` (current supply), `collateral_balance`, `ratio`. Only guilds with a tagged collateral pool |
| `view.leaderboard_guild` | Members, Central Bank collateral and ratio |
| `view.leaderboard_player` | Alpha balance and total Alpha value |
| `view.leaderboard_provider`, `view.leaderboard_reactor`, `view.leaderboard_substation` | Provider rates, penalties and customers, reactor fuel and power, substation load and connections |
| `view.active_raid`, `view.planet_queue` | Current challenger and opening state, queue ends, visitor count and capacity |
| `view.fleet_depot`, `view.fleet_depot_listing` | Vault, balance, spendability, supply, draw and shortage. Listings cover types 2–13, stock, maximum, bid, ask and available quantities |
| `view.ibc_ledger` | Local IBC movements with packet coordinates, remote address, latest event, acknowledgement and refund state |
| `view.provider_revenue_shortfall` | Requested, paid and shortfall per settlement attempt. Retries can describe the same debt |
| `view.work`, `view.work_live` | Cached nine-column job list and the underlying query used to refresh it |

The permission views read `structs.permission` only. They leave out guild-rank grants and bit 24, `PermGuildUGCUpdate` (16777216). `PermAll` is 33554431, bits 0 to 24.

### Production and timed work

Use the indexed block time for daily work. A wall clock can cross midnight before the chain does.

| Object | Use |
|--------|-----|
| `structs.production_clock` | Height, block time, current window and rules |
| `structs.production_slot` | Keyed by player and kind (1 mining, 2 refining). Daily lock, progress, attempt and booking can outlive a rig |
| `structs.work_opening` | Target, start height and header for a build or raid |
| `view.production_window`, `view.production` | The window, and each rig's state, challenge and blockers |
| `view.timed_opening` | Build and raid starts, queue position, displayed shield and work range |
| `view.work_v024` | Build, raid and active production targets, challenge, first legal height, status and blockers |
| `view.work_history` | Ordered receipts. `credited_step` and `payout` distinguish progress from payment |

A booking can outlive its window, and an indexed row can be stale. Ask the chain with the [production queries](../api/queries/production.md) before you sign.

### API projections

| Table | Contents |
|---|---|
| `structs.api_inventory` | Exact balances per address, player and guild. `ualpha.infused` is current native stake plus generator fuel; `ualpha.defusing` is native unstaking. NULL means the evidence is incomplete |
| `structs.api_work` | The nine columns of `view.work`, plus `source_height` and `updated_at`, keyed by `category`, `object_id`, `target_id` |
| `structs.api_refresh_state` | Source height and time for each model |

`structs.api_readiness(text[])` checks the cursor, current block, economy and v0.24.0 coverage hashes, production clock and all eight projections (inventory, work, guild bank and five leaderboards). The expected API contract is `structs-api-v024-1`, cache epoch `structs-api-v024-1:v0.24.0` and inventory authority `current-claims-v1`. Require `data_ready` for reads and `transaction_ready` for preparing an action. Check the chain before signing. `api_work_reconcile(false)` and `api_inventory_reconcile(false)` report drift and repair nothing.

---

## Consensus fields and Influence projections

`structs.planet.sector` and the `connectionCapacityMaximum` grid row come straight from chain events. Recover missing source events by ordered replay from a verified checkpoint. Only the database owner should call the state-writing `cache.handle_event_grid(jsonb)` function.

Influence is the scoring behind Sector Blitz. It never changes combat.

| `structs.influence_*` | Contract |
|---|---|
| `rule_set`, `contest` | Weights, block range and scoring mode |
| `raid`, `membership_history`, `source_cursor` | Raids, guild membership at the time, and coverage |
| `projection_build`, `published_build` | Rebuilds, and the one now published |
| `member`, `contest_planet`, `player_planet_win`, `guild_planet_win`, `planet_claim` | Members, planets and who holds them |
| `player_sector`, `guild_sector` | Totals by sector |
| `score_change`, `player_score_change` | Score changes by height, for guilds and for players |
| `score_change_1000`, `rollup_coverage`, `checkpoint` | Summaries for history reads |
| `standings`, `ranked_standings` | Published scores, ranks, ties and winners |
| `grass_dirty`, `grass_frame`, `grass_delivery` | Outgoing GRASS frames and what was delivered |

Personal scores do not add up to a guild's score. If a raid cannot be tied to one ore theft, the indexer stops at that block rather than guess. A contest can only start inside recorded coverage. See the [Influence API](../api/webapp/influence.md).

---

## `signer` Schema

TSA reads this queue. For what it does with a request, see [Transaction Signing Agent](../knowledge/infrastructure/guild-stack.md#transaction-signing-agent).

| Table | Contents |
|-------|----------|
| `role`, `account` | Player roles and their signing keys |
| `tx`, `tx_authority` | A request, its arguments, and the authority it needs |
| `tx_submission` | The signed bytes and hash. State: `prepared`, `sending`, `unknown`, `accepted`, `rejected`, `committed`, `cancelled` |
| `local_key` | Keys on disk: `unverified`, `unregistered`, `held`, `waiting-index`, `waiting-registration`, `conflict`, `ready` |
| `account_request`, `account_registration`, `account_pool_source` | Requests for new keys |
| `role_key_request`, `role_operator_request`, `role_proxy_attempt` | Setting up a role |
| `tx_registration_proof`, `tx_proxy_proof`, `tx_unsent_abort` | Proofs and cancelled requests |
| `claim_cursor`, `worker_function_settings` | Bounded queue scans and worker settings |
| `v024_work_request` | Opening, challenge, target and applicable attempt, step and deadline bound to a request |
| `v024_retirement`, `v024_retirement_cursor` | Retired unsigned requests and maintenance scan position |
| `v024_proxy_replacement` | Links a cancelled, unsent proxy request to a single revalidated successor |
| `v024_submission_effect` (view) | Execution code, matching indexed receipts and IBC result when available |

The queue contract is `v022-1`. It is separate from the chain protocol. Authorized webapp functions cover depot listings, connections, buy, import, sell, sabotage, vault transfers, provider recovery and address operations. A function grant does not supply gameplay authority. The signer rechecks the key and request before sending.

### UGC signing wrappers

Fourteen `signer.tx_*` functions queue name and picture changes.

- **8 for your own objects** need `PermUpdate` (4) on the object. Their `signer_tx_type` values are `player-update-name`, `player-update-pfp`, `player-update-pfp-cr-attributes`, `guild-update-name`, `guild-update-pfp`, `planet-update-name`, `substation-update-name` and `substation-update-pfp`.
- **6 for guild moderators**, named `tx_guild_moderate_…`, need `PermGuildUGCUpdate` (16777216) on the owner's guild: `player_name`, `player_pfp`, `player_pfp_cr_attributes`, `planet_name`, `substation_name`, `substation_pfp`.

Both send the same chain messages. The chain adds a `ugc_moderated` event when the signer does not own the object. See [Names and moderation](../knowledge/mechanics/ugc-moderation.md).

### Signup trigger

A new `structs.player_pending` row fires `PLAYER_PENDING_JOIN_PROXY`. It calls `signer.ENQUEUE_GUILD_PROXY_V022`, which queues `guild-membership-join-proxy` with `player-name`, `player-pfp` and `player-pfp-client-render-attributes`. TSA signs it, the chain checks the name and creates the player, and the indexer writes the result to `structs.player`. The insert fails with `guild proxy signer is not ready` while no signing role is ready.
