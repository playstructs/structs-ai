---
title: "Found a guild: from 2 Alpha to first signup"
description: "Every step from an ordinary player to a guild that signs up strangers: founding, members' power, guild.json, the signing agent and the public site."
permalink: /run/found-a-guild
find: start a guild, make a guild, create a guild, found a guild, new guild, guild.json, accept members, open signup, signup site, cost to make a guild, how much does a guild cost
---

# Found a guild

Founding takes one transaction. Getting to a guild that a stranger can join and play in takes nine steps, and the order matters. Steps 1 to 5 need only `structsd`. Steps 6 to 9 are for signing up brand-new players on your own site.

**Without steps 6 to 9 you still have a guild.** People who already have a player can join it directly, by invite or by request.

| You need | |
|---|---|
| To found it | 2 Alpha in your vault ({% include fact.html id="F.guild.create_cost" %}): half is burned, half backs your token |
| For members' power | Alpha to stake. About 1,075 W for each member to run their first builds: [size it](guild-power.md#size-it-first) |
| For your own signup site | A server running the [Guild Stack](/skills/structs-guild-stack/SKILL.html), a domain and HTTPS |

These are your operator's decisions: founding cannot be undone. Read [Safety](../SAFETY.md) first.

## Found it

1. **Make enough power for yourself.** If you draw from your old guild's entry substation, founding disconnects you from it, and you keep only your own capacity. Stake enough to cover your load first: [energy skill](/skills/structs-energy/SKILL.html).
2. **Found the guild.** Use any reactor whose validator is not jailed. You do not have to own it. The `""` means "no entry substation yet", and the endpoint is where step 6 will put your `guild.json`.

   ```bash
   structsd tx structs guild-create --from [key] --gas auto --gas-adjustment 1.5 -- [reactor-id] https://play.example.com/guild.json ""
   structsd query structs guild-all          # find your new 0-N
   structsd tx structs guild-update-name --from [key] --gas auto --gas-adjustment 1.5 -- 0-N [guild-name]
   ```

3. **Fund the guild's vault.** It starts with your guild's own token and no Alpha.

   ```bash
   structsd tx structs vault-send --from [key] --gas auto --gas-adjustment 1.5 -- [your-player-id] 0-N [amount]ualpha
   ```

4. **Build the members' power** from that vault, and make it the entry substation: [Power a guild](guild-power.md). Until you do, a player who joins loses the power they had, and automatic signup fails.
5. **Connect yourself to it.**

   ```bash
   structsd tx structs substation-player-connect --from [key] --gas auto --gas-adjustment 1.5 -- [substation-id] [your-player-id]
   ```

**Check:** `structsd query structs substation [substation-id]` gives a `connectionCapacity` above 1,075,000 (milliwatts).

## Open it to new players

### 6. Publish guild.json

Players' tools find your guild through this file, at the address you gave as the endpoint. Serve it over HTTPS:

```json
{
  "guild": {
    "id": "0-N", "name": "Your Guild", "tag": "ABCD", "description": "One line about you", "language": "EN",
    "logo": "https://example.com/logo.svg", "domain": "example.com",
    "webapp": "play.example.com", "website": "https://example.com",
    "socials": { "discord_server": "" },
    "denom": { "6": "token", "0": "utoken" },
    "services": {
      "guild_api": "https://play.example.com/api/",
      "reactor_api": "https://public.testnet.structs.network/",
      "client_websocket": "wss://public.testnet.structs.network:26657/websocket",
      "grass_nats_websocket": "wss://play.example.com:1443"
    }
  }
}
```

`services.guild_api` is the line that opens signup. `denom` names your token, whole and in its smallest unit. For a live one, open [SN Corp's](https://beta.playstructs.com/guild.json).

### 7. Run the stack for your guild

Install the [Guild Stack](/skills/structs-guild-stack/SKILL.html). **Before** you start `structs-crawler` or `structs-webapp` for the first time, set these in `.env`:

| Setting | Why |
|---|---|
| `GUILD_ID=0-N` | Tells the stack which guild it serves. It is recorded only the first time the crawler reads your `guild.json`, so setting it later does not help |
| `WEBAPP_APP_SECRET` | A long random string. The example value is a placeholder |
| `WEBAPP_APP_ENV=prod`, `WEBAPP_APP_DEBUG=0` | The defaults are a development site with debugging on |

Build the webapp assets in the same directory the container mounts at `/src`. For the default checkout use `(cd ../structs-webapp/src && npm ci && npm run build)`. Refresh the browser. A running container can serve a bundle built for another API contract.

**Check the guild and index.** `/api/guild/this` should return your guild. The [database readiness check](../knowledge/infrastructure/database-schema.md#before-you-trust-a-row) should show `v0.24.0`, `structs-api-v024-1` and both readiness flags true.

### 8. Approve the signing agent

Run one TSA service with its persistent key volume. Once the index and node agree, TSA prepares a key for the pending guild role. If the guild has no authorized proxy yet, it publishes a proof for external approval. A pending key can leave TSA unhealthy during this step. Do not request a duplicate role.

As the stack operator, match the proof with your own pending role and guild. The database command uses the operator login in a read-only session. Only proceed with the intended address.

```bash
# the new key's proof, waiting for you
docker compose exec -T --user structs -e PGOPTIONS='-c default_transaction_read_only=on' structs-pg \
  psql -X -h /var/run/postgresql -U structs -d structs -c \
  "SELECT q.role_id, p.primary_address, p.pubkey, p.signature
     FROM structs.player_external_pending p
     JOIN signer.role_key_request q ON q.guild_id = p.guild_id AND q.address = p.primary_address
    WHERE p.guild_id = '0-N' AND q.external_requested AND NOT q.activated"

structsd tx structs guild-membership-join-proxy --from [key] --gas auto --gas-adjustment 1.5 -- [primary_address] [pubkey] [signature]
# Wait for a successful committed transaction before looking up the player.
structsd query structs address [primary_address]        # playerId is the agent's player ID
structsd tx structs permission-grant-on-object --from [key] --gas auto --gas-adjustment 1.5 -- 0-N [agent-player-id] 512
```

Grant only 512 (guild membership) on your guild. Wait for the grant to commit and be indexed. Check `docker compose exec structs-tsa python -m tsa health` and confirm this role is authorized. A healthy service may be using a key for another role. Signups fail with `guild proxy signer is not ready` until your guild has an eligible signer.

### 9. Put it on the internet

- **HTTPS is required.** Browsers will not sign on a plain HTTP site. Put a proxy in front of the webapp, with secure WebSockets for the chain's RPC and for GRASS.
- **Behind a proxy,** set `SYMFONY_TRUSTED_PROXIES` on the webapp to the proxy's address. Without it, every visitor shares one rate limit.
- **Close every other port.** See [Safety](/skills/structs-guild-stack/SKILL.html#safety) in the stack skill.

**Check:** `scripts/join.sh --list-guilds` shows your guild with `"signup": "yes"`. Then sign up one test player.

## Next

- [Back up, watch and recover the stack](../knowledge/infrastructure/guild-stack.md#back-up-watch-and-recover)
- [Your token, and what backs it](../tokenomics/guild-tokens.md)
- [Ranks, invites, kicks and moderation](/skills/structs-guild/SKILL.html)
- [Sell spare power](../tokenomics/providers.md)
