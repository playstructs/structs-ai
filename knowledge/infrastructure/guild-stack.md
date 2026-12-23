---
title: "Guild Stack architecture and services"
description: "The Guild Stack architecture: a Docker Compose app giving local PostgreSQL access to indexed game state, GRASS events, and a webapp."
---

# Guild Stack

The Guild Stack runs a guild's own node, database, event stream and web app on your machine with Docker Compose. It is optional. Use it when you need answers in under a second.

- **Install and run it:** [Use a Guild Stack](/skills/structs-guild-stack/SKILL.html)
- **Run it for your own guild:** [Found a guild](../../run/found-a-guild.md)
- **Query it:** [Database schema](database-schema.md)
- **Repository:** `https://github.com/playstructs/docker-structs-guild`

> **Upgrade before block 4,796,000.** Structs v0.24.0 activates there if proposal 10 passes, about 22:35 UTC on 23 December 2026. The node, the database schema, the indexer and TSA must all support v0.24.0 before that block. See [Upgrades](#upgrades).
{: .cx-note }

---

## Why PostgreSQL Matters

A block took about 1.5 seconds in December 2026. Reading a battle through the CLI takes 5 to 10 seconds, so your picture is several blocks old when you act. The same read from PostgreSQL takes under a second.

Charge refills 1 per block and is shared by all your structs. A 3-charge weapon can fire every 3 blocks, about 4.5 seconds. With the CLI, reading the board is slower than reloading. With PostgreSQL, charge is the only limit.

| Job | CLI | PostgreSQL |
|------------|-----|-----|
| Threat detection | Slower than a block | Poll every block |
| Targets with their defenses | Minutes | Under 1 second |
| Raid targets across the galaxy | 2 to 5 minutes | Under 1 second |
| All players | 30 to 60 seconds, and can time out | Under 1 second |

Use PostgreSQL to read. Send transactions through the CLI.

---

## Service Catalog

| Service | Ports | Purpose |
|---------|-------|---------|
| `structsd` | 26656, 26657, 1317 | Chain node. It does not write to the database |
| `structs-pg-init` | | Creates the database, runs migrations, then exits |
| `structs-pg` | 5432 | PostgreSQL with TimescaleDB |
| `structs-pg-auto-migrate` | | Runs new migrations every 120 seconds |
| `structs-sync-state` | | Indexer. Reads the chain and writes `structs.*` and `sync_state.*`. Run only one |
| `structs-nats` | 4222, 1443, 8222 | Message broker: NATS, WebSocket, monitoring |
| `structs-grass` | | Sends database notifications to NATS |
| `structs-webapp` | 8080, 443 | Guild webapp, with the Guild API at `/api/` |
| `structs-control` | 8081 | Struct Control, an operator console. Starts only with `--profile control` |
| `structs-tsa` | | Transaction Signing Agent |
| `structs-crawler` | | Collects guild config files |

`docker compose up -d` starts everything except Struct Control.

**Two services need source code beside the stack.** `structs-webapp` needs `WEBAPP_SOURCE` (default `../structs-webapp/src`) and `structs-control` needs `CONTROL_SOURCE` (default `../structs-control`). Without that folder, Compose reports a missing bind source and does not create the container. Queries need neither.

**What waits for what.** `structs-pg` waits for `structs-pg-init`. The indexer, GRASS, TSA and the crawler wait for a healthy database. The webapp waits for nothing, so it can log connection errors at first. GRASS does not start NATS, so name both.

**Other Compose files.** `compose-reactor.yaml` runs a validator, without the indexer or webapp. `compose-discord.yaml` runs a Discord bot on an older layout, without `structs-sync-state`. Both are legacy.

The stack has no MCP server. That is in [Structs Desktop](structs-desktop.md).

---

## Data Flow

```
Blockchain network
    |
structsd  ---> REST :1317, RPC :26657
    |
structs-sync-state   (polls RPC every 3 seconds)
    |
structs-pg :5432  <--- queries: you, webapp, TSA, crawler
    |
    |  NOTIFY 'grass'
    v
structs-grass ---> structs-nats :4222, :1443 ---> listeners
```

- **Transactions** go to `structsd`, or into `signer.tx` for TSA to sign.
- **The indexer** commits each block, its scores and its cursor together. If a required event fails, the block rolls back.
- **Raw chain data** is not kept. `SYNC_STATE_MIRROR_RAW` is `false`, so `sync_state.raw_*` and `cache.*` stay empty.
- **Progress** is in `sync_state.sync_cursor`. See [before you trust a row](database-schema.md#before-you-trust-a-row).
- **During catch-up** the indexer holds back most notifications, so listeners hear little until it reaches the tip.

For subjects and listeners, see [Watch events live](/skills/structs-streaming/SKILL.html).

### Gaps in old data

A fix to the indexer changes new rows only.

| Rows | Missing from older data |
|---|---|
| `raid_status` | The `seized_ore` key |
| `struct_defense_remove` | All of them, though `struct_defense_add` is there |
| `shield_change`, `block_raid_start` | Anything before v0.18.0 |

The [indexer source](https://github.com/playstructs/docker-structs-pg/tree/main/sync-state/sql) has repair scripts for `seized_ore` and for doubled ledger rows. They write to the database, so they are for the operator, not for an agent.

---

## Startup Timing

The first chain sync and the first indexing each take hours. Later starts catch up in minutes. The `structsd` health check allows 48 hours before it reports a failure.

The indexer can reach the tip before your own node does, because it can read through a public node.

All images are `linux/amd64`. On Apple Silicon they run under emulation.

---

## Migrations

The schema comes from [`structs-pg`](https://github.com/playstructs/structs-pg), applied with Sqitch.

- **It follows `main` by default.** The database image contains one fixed commit, but `STRUCTS_PG_MIGRATION_MODE` defaults to `main`, which fetches the newest migrations. The image tag alone does not tell you the schema version. Check `sqitch.changes`.
- **To hold it still,** set `STRUCTS_PG_MIGRATION_MODE=pinned` and `STRUCTS_PG_BRANCH=origin` in `.env`, and pin the image digest with `STRUCTS_PG_IMAGE`. The schema then stays at the commit inside the image. Check that your copy of `compose.yaml` uses the setting: `docker compose config | grep STRUCTS_PG_MIGRATION_MODE`. If nothing prints, it is ignored, so use `STRUCTS_PG_MIGRATION_TARGET` instead. To use another commit, pass `STRUCTS_PG_REF`, a full SHA, to the database services in a Compose override file.
- **When they run.** Compose sets `RUN_MIGRATIONS=1` on `structs-pg-init`, so each time init runs while the database is stopped, it applies what is pending. While the database runs, only `structs-pg-auto-migrate` does.
- **Never stop at** `table-signer-tx-20261030-authority-contract`. The indexer, TSA and webapp need later changes.

Webapp queries stop after 60 seconds, and idle transactions after 5 minutes. The database logs statements slower than 1 second. The webapp also signs players in to Matrix. Its `structs.oidc_*` tables hold sign-in data, never wallet keys.

## Back up, watch and recover

Stop the stack first, so that the files agree with each other:

```bash
docker compose --profile control stop
docker volume ls                                  # your volume names; TSA's starts with the folder's name
mkdir -p backup && chmod 700 backup
for v in structs-pg-data structs-pg-etc docker-structs-guild_tsa-keyring; do
  docker run --rm -v "$v":/from:ro -v "$PWD/backup":/to alpine tar czf "/to/$v.tgz" -C /from .
done
cp .env backup/
```

- **The two PostgreSQL volumes belong together.** Never restore one alone.
- **The TSA volume holds signing keys that are not encrypted.** Store it like a password.
- **The chain's own data can be synced again,** but it takes hours.
- **Try a restore before you need one.**

| Watch | Healthy |
|---|---|
| `docker compose ps` | Every service `running` or `healthy` |
| `catching_up` in `structsd status` | `false` |
| [`sync_cursor`](database-schema.md#before-you-trust-a-row) | `current`, updated within the last minute |
| `docker compose exec structs-tsa python -m tsa health` | `healthy`. On the fallback endpoints, your own node is behind |
| `connectionCapacity` of your entry substation | Above the 1,075 W a new member needs |

## Upgrades

### The node

The node image contains each upgrade's binary and switches at its block. `NETWORK_VERSION=116b` is only the starting setting. It does not choose the version that runs. Pull an image that has the new binary **before** the upgrade block, and check that it does. This must list `v0.24.0`:

```bash
docker compose pull structsd
docker run --rm --entrypoint ls structs/structsd:latest /opt/structs/cosmovisor/upgrades
```

If it does not, the node stops at block 4,796,000 and repeats `UPGRADE "v0.24.0" NEEDED`. Nothing is lost: keep its volume, and pull again when a new image is out. New node and TSA images that contain v0.24.0 came out on 23 December 2026, so an older copy must be pulled again. At 06:20 UTC that day the database image, which the indexer also runs from, was still the one from 14 November. Its indexer does not know v0.24.0. Check for a newer one before the block. More: [`docker-structsd`](https://github.com/playstructs/docker-structsd).

### v0.24.0

1. **Hold the schema now.** In `.env`, set `STRUCTS_PG_MIGRATION_TARGET=role-structs-webapp-20261201-player-objective-state`, then run `docker compose up -d --no-deps structs-pg-auto-migrate`. Without it, new migrations apply themselves under your old indexer within two minutes of being published. The v0.24.0 ones were published on 22 December, so a running stack left on the default already has them. If `sqitch.changes` lists `v024-` rows, skip to step 3, then do steps 4, 6 and 7.
2. **[Take a backup](#back-up-watch-and-recover)** you can restore.
3. **Pull images that support v0.24.0**, and [check the node's](#the-node).
4. **Stop the old indexer and TSA:** `docker compose stop structs-sync-state structs-tsa`. The indexer must not be writing when the `v024-staking-ledger` migration runs.
5. **Migrate.** Set the target to `v024-reactor-readiness`, or to the last `v024-` change in the version you pulled, and start `structs-pg-auto-migrate` again. Wait until `sqitch.changes` lists it.
6. **Start the new indexer, then the new TSA,** before block 4,796,000. TSA supports both protocols and switches by itself.
7. **After the block,** `SELECT * FROM structs.api_readiness(ARRAY[]::text[]);` names the contract `structs-api-v024-1`.

An indexer that misses the upgrade block cannot be fixed by moving its cursor. Restore a backup from before the block and index again.

### From before v0.22

Two changes need every writer stopped, including TSA. Follow the [stack README](https://github.com/playstructs/docker-structs-guild#upgrade-an-existing-database-to-v022) and the [recovery guide](https://github.com/playstructs/docker-structs-pg/blob/main/docs/v022-migrations.md). Never lower the cursor or insert coverage by hand. That can corrupt the ledger.

<a id="indexer-deployment-contract"></a>
An indexer that lacks part of its schema refuses to start. For Sector Blitz tables, see [Influence projections](../../schemas/database-schema.md#consensus-fields-and-influence-projections).

---

## Transaction Signing Agent

TSA signs what the webapp and other services put in `signer.tx`. It has no public address. It logs in as `structs_tsa`, which cannot change game tables.

**A key can spend its player's vault.** What it can spend depends on its permissions, not on its own small balance. Give each key only the permissions its work needs.

**It sends once.** TSA saves the signed transaction to the database and to its volume before it sends. After a timeout it looks for that transaction by hash. It never sends a second one. `accepted` means a node took it; `committed` means it is in a block, and it can still have failed there.

**It finds its own keys.** At startup, and regularly after, TSA checks every key on its volume against the chain. It uses a key only when the chain and the index agree. A new install makes its first key without a command, but **you must approve that key once**. Until then every signup fails with `guild proxy signer is not ready`: [Approve the signing agent](../../run/found-a-guild.md#8-approve-the-signing-agent).

**It can add keys.** When the queue is busy, TSA can ask for another key for an existing role. The new key copies one key's exact permissions. The limit is 40 keys per permission set per role. TSA never merges permissions and never creates a role. You do those by hand, and a manual key request must name its permissions. More keys do not get past a player's charge.

**Keep its volume.** `/var/structs/accounts` holds the keys and the record of what was sent. The database cannot rebuild it. If the volume has keys in both the old and new layouts, TSA refuses to start. Compose gives it 180 seconds to stop.

### Endpoint selection and signing progress

- `TSA_RPC_URL` and `TSA_LCD_URL` are one pair. By default they point at your own node.
- `TSA_RPC_FALLBACK_URL` and `TSA_LCD_FALLBACK_URL` are the backup pair. Compose sets them to the public testnet. Set both, or set both empty.
- TSA checks each pair for the right chain, a supported version, and a height between the index and 5 blocks past it. It returns to the first pair after three good checks, at least 10 seconds apart. Switching never sends a transaction again.
- If neither pair passes, signing waits.
- `python -m tsa health`, inside the container, shows which pair is in use. `/run/tsa/health.json` gives the reason for a failure.
- Without `TSA_GAS_PRICE`, paid operations stay in the queue.

From v0.24.0, TSA needs endpoints and an index on that version. If the chain crosses first, signing pauses until both catch up.

For every setting, see the [worker guide](https://github.com/playstructs/structs-tsa/blob/main/README.md).

---

## See Also

- [Structs Database Schema](../../schemas/database-schema.md): every table and view
- [Structs Desktop](structs-desktop.md): the app with the MCP server
- [Tools and MCP](../../TOOLS.md): set up your environment
