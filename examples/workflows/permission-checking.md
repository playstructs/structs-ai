---
title: "Can this key do that? Check a permission"
description: "A short program that says whether an address may act on an object, and why: the key's own mask, ownership, a direct grant, or guild rank."
find: check permission, has permission, can this address, no permission on object, permission denied, bitmask, HasAll, permission query
redirect_from:
  - /examples/auth/permission-examples
  - /examples/auth/permission-examples.html
---

# Can this key do that?

Ask before you sign, and you save a failed transaction.

The key's own mask must have every bit you need. After that, any **one** of these is enough:

1. The player owns the object. For an object that a guild owns, the guild's owner counts.
2. The player was granted every bit on the object.
3. The player's guild rank gives every bit on the object.

Two things surprise people:

- **Every bit must be there.** Test `(have & need) === need`. A test like `(have & need) > 0` says yes when only one bit of several matches.
- **Rank never gives `PermAdmin` (2).** Ranks, grants and ownership changes need the owner, or a direct grant.

Changing a player's name or picture follows another path: see [names and moderation](../../knowledge/mechanics/ugc-moderation.md).

## Numbers you will use most

| Number | Name | Allows |
|---:|---|---|
| 1 | `PermPlay` | Build, move, attack, activate |
| 16 | `PermTokenTransfer` | Send from the vault |
| 512 | `PermGuildMembership` | Add and remove guild members |
| 1024 | `PermSubstationConnection` | Connect players to a substation |
| 15728640 | `PermHashAll` | Submit build, mine, refine and raid proofs |
| 33554431 | `PermAll` | Everything |

Add numbers to combine them: 1 + 15728640 = 15728641 plays and submits proofs, and cannot spend. All 25 are in [Permissions](../../knowledge/mechanics/permissions.md#permission-flags).

## A program that answers it

This reads the chain and follows the same rule. It needs no private key and changes nothing. Save it as `can.mjs`. Then give it an address, an object and a permission number:

```bash
node can.mjs structs1... 0-1 512      # may this address manage guild 0-1's members?
```

```text
NO: 1-142 does not own 0-1, was granted 0, and gets 0 from rank
```

```javascript
// can.mjs: node can.mjs [address] [object-id] [permission]        needs Node 18 or newer, no packages
const API = process.env.STRUCTS_LCD ?? "https://public.testnet.structs.network";
const [address, objectId, permission] = process.argv.slice(2);
const need = Number(permission);

async function get(path) {
  const res = await fetch(API + path, { signal: AbortSignal.timeout(15000) });
  const body = await res.json().catch(() => null);
  if (res.ok) return body;
  if (body?.message?.includes("code 1050")) return null; // no such object
  throw new Error(body?.message ?? `HTTP ${res.status}`);
}
async function all(path, key) {
  const rows = [];
  for (let next = ""; next !== null; ) {
    const page = await get(`${path}?pagination.limit=1000${next && `&pagination.key=${encodeURIComponent(next)}`}`);
    rows.push(...page[key]);
    next = page.pagination.next_key;
  }
  return rows;
}
const hasAll = (have) => (Number(have) & need) === need; // every bit, not just one
const verdict = (yes, why) => { console.log(`${yes ? "YES" : "NO"}: ${why}`); process.exit(yes ? 0 : 1); };

// 1. The key itself. This must pass, even for an owner.
const key = await get(`/structs/address/${address}`);
if (!key?.playerId || key.playerId === "1-0") verdict(false, "this address belongs to no player");
if (!hasAll(key.permissions)) verdict(false, `the key's own mask is ${key.permissions}, which lacks ${need}`);
const { Player: player } = await get(`/structs/player/${key.playerId}`);

// Then any one of these is enough.
// 2. Ownership. A guild can own things too, and then its owner counts.
const kinds = { 0: "guild", 1: "player", 2: "planet", 3: "reactor", 4: "substation", 5: "struct", 6: "allocation", 9: "fleet", 10: "provider", 11: "agreement", 12: "guild" };
const [type, index] = objectId.split("-");
const kind = kinds[type];
if (!kind) verdict(false, `${objectId} is not something a permission can cover`);
const found = await get(`/structs/${kind}/${type === "12" ? `0-${index}` : objectId}`); // depot 12-7 belongs to guild 0-7
if (!found) verdict(false, `there is no ${kind} for the ID ${objectId}`);
const object = Object.values(found)[0];
let owner = type === "1" ? objectId : type === "12" ? object.id : object.controller ?? object.owner; // an allocation's owner is its controller
if (owner?.startsWith("0-")) owner = (await get(`/structs/guild/${owner}`)).Guild.owner;
if (owner === player.id) verdict(true, `${player.id} owns ${objectId}`);

// 3. A direct grant.
const grants = await all(`/structs/permission/object/${objectId}`, "permissionRecords");
const mine = grants.find((g) => g.permissionId === `${objectId}@${player.id}`)?.value ?? 0;
if (hasAll(mine)) verdict(true, `${player.id} was granted ${mine} on ${objectId}`);

// 4. Guild rank. Each bit has its own worst rank, and 1 is the best rank. PermAdmin (2) never comes from rank.
const ranks = (await all(`/structs/guild_rank_permission/object/${objectId}`, "guild_rank_permission_records"))
  .filter((r) => r.guildId === player.guildId && Number(player.guildRank) <= Number(r.rank));
const byRank = ranks.reduce((bits, r) => bits | Number(r.permissions), 0) & ~2;
if (hasAll(byRank)) verdict(true, `rank ${player.guildRank} in ${player.guildId} gives ${byRank} on ${objectId}`);

verdict(false, `${player.id} does not own ${objectId}, was granted ${mine}, and gets ${byRank} from rank`);
```

It exits with 0 for yes and 1 for no, so a script can use it directly. To ask another network, set `STRUCTS_LCD`.

## Give or take a permission

`grant` adds bits and keeps the rest. `revoke` removes only the bits you name. `set` replaces everything, so read the old value first.

```bash
structsd tx structs permission-grant-on-object --from [key] --gas auto --gas-adjustment 1.5 -- [object-id] [player-id] [permission]
structsd tx structs permission-revoke-on-object --from [key] --gas auto --gas-adjustment 1.5 -- [object-id] [player-id] [permission]

# every member of the guild at this rank or better (1 is the best)
structsd tx structs permission-guild-rank-set --from [key] --gas auto --gas-adjustment 1.5 -- [object-id] [guild-id] [permission] [rank]
structsd tx structs permission-guild-rank-revoke --from [key] --gas auto --gas-adjustment 1.5 -- [object-id] [guild-id] [permission]
```

Each bit keeps its own rank, so setting a rank for several bits at once replaces what each of them had.

Each needs `PermAdmin` on the object, or its owner. To limit a second key, use [`scripts/delegate-key.sh`](/skills/structs-permissions/SKILL.html).

## With a Guild Stack

`view.permission_player` has one true or false column for each bit, except `PermGuildUGCUpdate`. The number is in `structs.permission.val`:

```sql
SELECT player_id, val FROM structs.permission WHERE object_id = '0-1' AND (val & 512) = 512;
```

Grants by rank are in `structs.permission_guild_rank`. More: [queries that work](../database/query-examples.md).
