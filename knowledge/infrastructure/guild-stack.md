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

> **Check the whole stack.** On `structstestnet-111`, the node runs v0.24.0 and the indexer's API contract is `structs-api-v024-1`. A healthy node alone cannot tell you whether the database, signer or browser is ready. See [Upgrades](#upgrades).
{: .cx-note }

---

## Why PostgreSQL Matters

Read the board in one database snapshot. For example, [raid target scouting](database-schema.md#raid-target-scouting) joins every player's stored ore to their home planet, fleet and Command Ship in a single query. While a 3-charge weapon reloads, you can watch for a change in shields or a new defender. The player gains one charge per block, so a pause in block production also pauses the refill.

Use PostgreSQL to read. Confirm the current target and submit through the chain. Use [GRASS](/skills/structs-streaming/SKILL.html) to learn when to read again.

---

## Service Catalog

| Service | Ports | Purpose |
|---------|-------|---------|
| `structsd` | 26656, 26657, 1317 | Chain node. It does not write to the database |
| `structs-pg-init` | | Creates the database, runs migrations, then exits |
| `structs-pg` | 5432 | PostgreSQL with TimescaleDB |
| `structs-pg-auto-migrate` | | Checks for migrations at startup and every 120 seconds by default |
| `structs-sync-state` | | Indexer. Reads the chain and writes `structs.*` and `sync_state.*`. Run only one |
| `structs-nats` | 4222, 1443, 8222 | Message broker: NATS, WebSocket, monitoring |
| `structs-grass` | | Sends database notifications to NATS |
| `structs-webapp` | 8080, 443 | Guild webapp, with the Guild API at `/api/` |
| `structs-control` | 8081 | Struct Control, an operator console. Starts only with `--profile control` |
| `structs-tsa` | | Transaction Signing Agent |
| `structs-crawler` | | Collects guild config files |

`docker compose up -d` starts everything except Struct Control.

**Two services need source code beside the stack.** `structs-webapp` needs `WEBAPP_SOURCE` (default `../structs-webapp/src`) and `structs-control` needs `CONTROL_SOURCE` (default `../structs-control`). Without that folder, Compose reports a missing bind source and does not create the container. Queries need neither. The webapp mounts the entire source directory over the image. Build its JavaScript and manifest in that same directory with `(cd "$WEBAPP_SOURCE" && npm ci && npm run build)` when the variable is exported. Refresh the browser to load the bundle.

**What waits for what.** `structs-pg` waits for `structs-pg-init`. The indexer, GRASS, TSA and the crawler wait for a healthy database. The webapp waits for nothing, so it can log connection errors at first. GRASS does not start NATS, so name both.

**Other Compose files.** `compose-reactor.yaml` runs a validator, without the indexer or webapp. `compose-discord.yaml` runs a Discord bot without `structs-sync-state`.

The stack has no MCP server. That is in [Structs Desktop](structs-desktop.md).

---

## Data Flow

```
Blockchain network
    |
structsd  ---> REST :1317, RPC :26657
    |
structs-sync-state   (NewBlock WebSocket, RPC and REST)
    |
structs-pg :5432  <--- queries: you, webapp, TSA, crawler
    |
    |  NOTIFY 'grass'
    v
structs-grass ---> structs-nats :4222, :1443 ---> listeners
```

- **Transactions** go to `structsd` directly or through authorized queue functions for TSA.
- **The indexer** reads RPC blocks and results in order, with height-specific REST snapshots from the Cosmos LCD. At the tip, a WebSocket notification wakes the writer. A three-second poll backs it up. A failed required event rolls back the transaction, including the cursor.
- **During catch-up** the writer can commit windows of up to 500 blocks by default. It defers bulk API refreshes and suppresses most notifications. It rebuilds deferred models when it returns to streaming or idle. Read the current board after a gap in the feed.
- **Raw mirroring** is off by default in Guild Compose. `SYNC_STATE_MIRROR_RAW=false` leaves the optional raw tables and their `cache.*` views without new data. The writer still records typed receipts in `sync_state.v024_event`, lifecycle events, payments and coverage hashes.
- **Progress** is in `sync_state.sync_cursor`. See [before you trust a row](database-schema.md#before-you-trust-a-row). A current cursor can coexist with delayed hourly statistics or unknown staking claims.

For subjects and listeners, see [Watch events live](/skills/structs-streaming/SKILL.html).

---

## Startup Timing

Allow hours for a full chain sync and index. The `structsd` Docker check gives startup a 48-hour grace period. It requires a successful status query with `catching_up=false`. This does not prove that the network is producing blocks.

The indexer can reach the tip through the seed RPC while the local node is catching up. Its REST endpoint comes from `STRUCTS_API_URL`, defaulting to `STRUCTS_NODE_API_SEED` in the example configuration. The LCD must serve the same chain at the exact height requested. Use an archive endpoint for replay. The node image targets `linux/amd64`. On Apple Silicon, allow for emulation.

---

## Migrations

The schema comes from [`structs-pg`](https://github.com/playstructs/structs-pg), applied with Sqitch.

Both `structs-pg-init` and `structs-pg-auto-migrate` use the same migration settings. Init runs when it can lock the stopped database's data directory. The running migrator follows `main` through `latest` by default, checking at startup and then at `AUTO_MIGRATE_SLEEP` intervals. Publishing to that branch can change a running database.

For a reproducible installation, pin `STRUCTS_PG_IMAGE` by digest, set `STRUCTS_PG_MIGRATION_MODE=pinned` and `STRUCTS_PG_BRANCH=origin`. This selects the schema commit in the image. Check that it includes every change below. If it does not, select a suitable image or supply the reviewed full `STRUCTS_PG_REF` commit to **both** migration services in a Compose override. `STRUCTS_PG_MIGRATION_TARGET` selects a Sqitch change within the selected revision. A target cannot supply a missing change or roll back applied migrations.

Check the installed plan as a database operator. The full webapp stack needs all three rows.

```sql
SELECT change, committed_at
FROM sqitch.changes
WHERE project = 'structs-pg'
  AND change IN ('v024-signer-recovery','v024-indexer-runtime','v024-webapp-planet-attributes')
ORDER BY committed_at;
```

The matching indexer checks schema and grants at startup without creating objects. The [database roles](../../schemas/database-schema.md#database-roles) page describes the runtime permissions.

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
| `docker compose ps -a` | Enabled services running, `structs-pg-init` exited with code 0 |
| Node | `catching_up=false`, application version `0.24.0`, height tracking the network |
| [Database readiness](database-schema.md#before-you-trust-a-row) | Current cursor, matching height and hash, fresh heartbeat, both readiness flags true |
| `docker compose exec structs-tsa python -m tsa health` | `healthy` with a usable local key and a selected endpoint pair |
| `connectionCapacity` of your entry substation | Above the 1,075 W a new member needs |

## Upgrades

### The node

Cosmovisor selects the packaged binary using committed chain state. The governed plan is `v0.24.0` at height **4,796,000** on `structstestnet-111`. The container checks the plan before switching and reconciles the current binary on restart. `NETWORK_VERSION` alone does not identify the running application.

Check the node through its local RPC and REST ports. The applied plan reports height `4796000`.

```bash
curl -fsS http://localhost:26657/abci_info | jq '.result.response | {version,last_block_height}'
curl -fsS http://localhost:26657/status | jq '.result.sync_info | {latest_block_height,latest_block_hash,catching_up}'
curl -fsS http://localhost:1317/cosmos/upgrade/v1beta1/applied_plan/v0.24.0
```

If the node refuses a plan or cannot read committed height, preserve its volume and check the [node image and logs](https://github.com/playstructs/docker-structsd). Never force the binary link. If local and independent nodes agree on a stationary tip, check consensus before restarting local services.

### v0.24.0

<a id="indexer-deployment-contract"></a>
Use this order for an existing database. See the [schema guide](https://github.com/playstructs/structs-pg/blob/main/docs/v0.24.0.md) and [indexer guide](https://github.com/playstructs/docker-structs-pg/blob/main/sync-state/docs/v0.24.0.md) for the exact migration and replay requirements.

1. **Coordinate both migration paths.** Pause new requests, stop auto-migration and keep init stopped while staging a writer handoff. Preserve the signer journal and reconcile uncertain sends by hash. Stop the writer and TSA and [take a restorable backup](#back-up-watch-and-recover).
2. **Verify the images and schema.** Check the configured image digests, including local overrides. Use the same PG image for init, database, migrator and indexer. Apply the [complete plan](#migrations) through `v024-webapp-planet-attributes`. Keep the writer stopped during `v024-staking-ledger`.
3. **Check financial coverage.** Run `SELECT count(*) FROM sync_state.staking_ledger_gaps;`. If nonzero, an operator can restore the matching raw evidence and run `SELECT * FROM sync_state.repair_staking_ledger();` with the writer stopped. Require zero pending gaps. Enabling mirroring cannot supply missing receipts. Reconcile the staking pools with the node at the same height.
4. **Start one writer.** For a replay, the LCD must serve block 4,796,000, including the planet queues and reverse defense index. Temporary gateway failures are retried. A wrong chain, wrong height or malformed snapshot needs investigation. The writer applies this block alone, checks the production clock and rebuilds the work list. The timeout applies per SQL statement, normally the longer of `SYNC_STATE_STATEMENT_TIMEOUT` (60 seconds) and `SYNC_STATE_BULK_STATEMENT_TIMEOUT` (5 minutes).
5. **Check readiness**, then start TSA with its existing volume. Verify [the node](#the-node), [coverage and projections](database-schema.md#before-you-trust-a-row) and [signer health](#endpoint-selection-and-signing-progress). Confirm the served webapp bundle accepts `structs-api-v024-1` before reopening signups.

For a deeper check, run the verifier against an RPC and LCD that can serve the indexed height. This includes the production window, depot listings, custody and power. It leaves the report table untouched.

```bash
docker compose exec -T structs-sync-state /usr/local/bin/sync-state verify -v024-snapshot -write-report=false
```

A rolled-back block leaves the cursor at the last complete commit. Fix the cause and resume there. If the cursor advanced without matching coverage, restore a verified checkpoint and replay in order. Preserve and reconcile any off-chain state since the checkpoint. Never edit the cursor, invent a coverage row or try to reconstruct missing receipts from a current snapshot.

---

## Transaction Signing Agent

TSA signs authorized requests in `signer.tx`. It has no public HTTP endpoint. Its queue contract is `v022-1` and the signing executable for this protocol is `structsd-v024`. It logs in as `structs_tsa`, which cannot change game tables.

**A key can spend its player's vault.** What it can spend depends on its permissions, not on its own small balance. Give each key only the permissions its work needs.

**It rechecks each request.** Claims, saved signatures and send permits depend on the current key, permissions and terms. An unsigned depot trade can wait for stock, funds or power while releasing its key. A prepared trade retains its identity and key. Work requests bind a supplied proof to the opening and challenge. TSA does not compute a replacement proof.

**It sends once.** TSA saves the signed transaction to the database and to its volume before it sends. After a timeout it watches that transaction by hash without a second broadcast. `accepted` means a node took it. For a `committed` result, check the execution code.

**It finds its own keys.** At startup, and regularly after, TSA checks every key on its volume against the chain. It uses a key only when the chain and the index agree. A pending role request starts key creation. If your guild lacks an authorized proxy, [approve the signing agent](../../run/found-a-guild.md#8-approve-the-signing-agent) once. Until then, signups can fail with `guild proxy signer is not ready`.

**It can add keys.** When the queue is busy, TSA can ask for another key for an existing role. The new key copies one key's exact permissions. Automatic growth allows up to 40 keys per permission set per role. A busy queue cannot merge permissions or create a role. Additional roles need an explicit request. A manual key request must name its permissions. More keys do not get past a player's charge.

**Keep its volume.** `/var/structs/accounts` holds the keys and the record of what was sent. The database cannot rebuild it. TSA refuses a volume with key records both at its root and in `keyring-test/`. Compose gives it 180 seconds to stop.

### Endpoint selection and signing progress

- `TSA_RPC_URL` and `TSA_LCD_URL` are one pair. By default they point at your own node.
- `TSA_RPC_FALLBACK_URL` and `TSA_LCD_FALLBACK_URL` are the backup pair. Compose sets them to the public testnet. Set both, or set both empty.
- TSA checks each pair for the right chain, a supported version, and a height between the index and 5 blocks past it. It returns to the first pair after three good checks, at least 10 seconds apart. Switching never sends a transaction again.
- If neither pair passes, signing waits. An observed transaction remains tied to its original hash.
- `python -m tsa health`, inside the container, shows which pair is in use. The command reports a reason if unhealthy. `/run/tsa/health.json` holds the underlying readiness signals.
- Without `TSA_GAS_PRICE`, paid operations such as vault IBC transfers stay in the queue.

TSA requires `transaction_ready=true`, the matching protocol and API contract, and a fresh observation of the key on this volume. When the node and index disagree, new signing waits. The health check needs recent inventory reconciliation and at least one usable key. Zero active workers can simply mean there is nothing to sign. A healthy signer does not by itself prove your guild has granted proxy membership authority.

For every setting, see the [worker guide](https://github.com/playstructs/structs-tsa/blob/main/README.md).

---

## See Also

- [Structs Database Schema](../../schemas/database-schema.md): every table and view
- [Structs Desktop](structs-desktop.md): the app with the MCP server
- [Tools and MCP](../../TOOLS.md): set up your environment
