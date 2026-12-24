---
title: "Integration Notes: Live Data Shapes"
description: "Hard-won notes for building against the live chain and Guild API: numeric fields arrive as JSON strings, event detail has two shapes, and more."
---

# Integration notes

Hard-won, verified notes for anyone building against the live Structs chain and Guild API (bots, MCP servers, dashboards). These are the data-shape and endpoint details that cause silent integration bugs. Each note is tagged with where it was verified.

> Scope: this page is about the **game API / proto / data shapes**. For the proof-of-work mechanism see [Proof-of-work](../knowledge/mechanics/hashing.md); for combat math see [Combat](../knowledge/mechanics/combat.md).

---

## Live Endpoints (public testnet)

The public testnet exposes the standard Cosmos surfaces over TLS. There is **no port `1317`** on the public host — that port is local-devnet only.

| Surface | URL | Notes |
|---------|-----|-------|
| REST (LCD) | `https://public.testnet.structs.network` | Standard HTTPS, **no port**. `http://...:1317` is dead (connection refused). |
| Tendermint RPC | `https://public.testnet.structs.network:26657` | Block, tx, status |
| gRPC | `public.testnet.structs.network:9090` | If exposed for your tooling |
| Local devnet LCD | `http://localhost:1317` | Only when you run your own node (see [Local devnet](../reference/local-devnet.md)) |

**Caveat — a 501 is often a wrong URL, not an unimplemented query.** The gRPC-gateway returns gRPC `code 12` ("Not Implemented") for routes that do not match a registered annotation. Verified on both local LCD (`http://localhost:1317`) and public testnet:

| Wrong (501) | Correct (200) |
|-------------|---------------|
| `/structs/params` | `/structs/structs/params` (this and `/structs/structs/guild_charter` are the two routes that keep the doubled `structs`) |
| `/structs/structs/struct_type/{id}` | `/structs/struct_type/{id}` |
| `/structs/guild_rank_permission_by_object/{objectId}` | `/structs/guild_rank_permission/object/{object_id}` |
| `/structs/guild_rank_permission_by_object_and_guild/{objectId}/{guildId}` | `/structs/guild_rank_permission/object/{object_id}/guild/{guild_id}` |
| `/structs/player_halted` | *(no such query — removed from the module)* |

Authoritative path list: `option (google.api.http).get` annotations in `.references/structsd/proto/structs/structs/query.proto`. When an LCD route 501s, check that file before assuming the feature is missing. Fall back to the CLI (`structsd query structs ...`) or the Guild Stack PostgreSQL mirror if the annotation really is absent.

The query docs under [api/queries/](queries/) use `http://localhost:1317` as a generic base — substitute the live HTTPS base above for testnet.

---

## Guild API: numeric fields are JSON strings

The Guild API serializes SQL `numeric` and `bigint` columns **as JSON strings**, not numbers. Small `integer` columns such as `max_health` and `slot` arrive as numbers. Naive numeric use (`a + b`, comparisons) silently misbehaves.

```json
{ "last_action_block_height": "1337217", "ore": "5", "load": "25000", "capacity": "1000000" }
```

Accept a string or a number for every Guild API numeric, and convert it yourself. Use `BigInt` for energy and Alpha.

Note this also applies to chain LCD responses: protobuf JSON serializes `uint64` fields as strings (e.g. address `permissions` below comes back as `"1"`).

---

## Event `detail` has two representations

The same activity event reaches you in two different encodings depending on the transport:

| Source | `detail` encoding | How to read |
|--------|-------------------|-------------|
| Guild API `planet-activity` catalog (`/all`, `/planet/`, `/category/`) | **JSON-encoded string** | `JSON.parse(row.detail)` before use |
| Guild API `GET /api/planet-activity/player/{id}/page/{n}` | string **and** object | `row.detail` is still the string; `row.detail_json` is the parsed object (or `null`) |
| NATS / GRASS realtime stream | **already-parsed object** | use `message.detail.*` directly |

Branch on the source. Keys are snake_case, except in `struct_attack`, which uses camelCase. Subjects: [Subject patterns](/skills/structs-streaming/SKILL.html#subject-patterns).

---

## `struct_attack` event detail schema

Attacker context is flat at the top of `detail`; per-projectile outcomes are in
`eventAttackShotDetail[]`. This excerpt is from the pinned release keeper's
single-shot survivor capture (unrelated fields omitted):

```json
{
  "attackerStructId": "5-1",
  "attackerStructType": "Health event attacker",
  "attackerStructTypeId": "800",
  "attackerStructOperatingAmbit": "land",
  "weaponSystem": "primaryWeapon",
  "attackerPlayerId": "1-1",
  "attackerHealthBefore": "6",
  "attackerHealthAfter": "6",
  "attackerHealthMax": "6",
  "eventAttackShotDetail": [
    {
      "targetPlayerId": "1-2",
      "targetStructId": "5-2",
      "targetStructType": "Health event target",
      "targetStructTypeId": "801",
      "evaded": false,
      "evadedCause": "noUnitDefenses",
      "blocked": false,
      "blockedByStructId": "",
      "damageDealt": "2",
      "damage": "2",
      "targetHealthBefore": "5",
      "targetHealthAfter": "3",
      "targetHealthMax": "6",
      "targetDestroyed": false,
      "targetCountered": false,
      "targetCounteredDamage": "0"
    }
  ]
}
```

Names and ambits are words here, not enum numbers. Type IDs are numbers sent as strings. [Every field](streaming/event-schemas.md#structattackevent).

- **Do not add up damage.** `damageDealt` is one shot's roll. `damage` is the whole volley, on the last row only.
- **Use the health fields.** Health never goes below 0, and a target can also lose some when an attacker it killed explodes.
- **Check both evasion fields.** `evaded` covers unit defenses. `evadedByPlanetaryDefenses` records an interception by the planet’s network. A planetary evade can leave `evaded` false.
- **Show cannon fire separately.** `planetaryDefenseCannonDamage` and `planetaryDefenseCannonDamageDestroyedAttacker` belong to the attack detail. A cannon can fire even after an evade or block.
- **Show a target's counter even if it died.** If the volley was blocked or evaded, its health does not change before the counter.
- **A big attack has `stub: "true"` and no `detail`.** [Fetch the exact event](webapp/planet-activity.md#fetch-one-exact-event).

See [Combat](../knowledge/mechanics/combat.md#attack-resolution-sequence) for the resolution order, [Chain events (Cosmos / Tendermint)](chain-events.md) for the Tendermint event, and [GRASS Event Schemas](streaming/event-schemas.md) for the GRASS catalog.

---

## Where struct HP and status live

Struct **health** and the numeric **status bitmask** are NOT on the base struct row. They live in `struct_attribute` rows and are only joined by some endpoints.

| Source | Returns `health`? | Returns numeric `status`? |
|--------|-------------------|---------------------------|
| Guild API catalog `GET /api/struct/list/{all\|owner\|location}/...` | No | No |
| Guild API bespoke `GET /api/struct/player/{id}`, `GET /api/struct/{id}` | **Yes** (joined, default 0) | **Yes** (joined; missing attribute is **32** if `is_destroyed`, else 0) |
| Chain LCD struct entity (`GET /structs/struct/{id}`) | Yes (`structAttributes.health`) | Yes (`structAttributes.status`) |

For health, built state or the build clock, read one struct or the chain entity, not a list. `status` is a set of [bit flags](../knowledge/mechanics/building.md#status-field-numeric), not an enum: `status & 4` is online, `status & 32` is destroyed. In a list, check `is_destroyed`. A purchased ship keeps bit 128, so equality with a single destroyed status misses casualties. A sale uses bit 256, then removes that ID. See [destruction and defense](streaming/event-schemas.md#destruction-and-defense).

See [Webapp Struct API Endpoints](webapp/struct.md) for full response shapes.

---

## `/structs/address/{addr}` response shape

The chain LCD address query returns a flat object with **`playerId` top-level (camelCase)** — not nested under an `Address` wrapper:

```json
{ "address": "structs1...", "playerId": "1-11", "permissions": "1", "proofNonce": "0" }
```

Verified in `proto/structs/structs/query.proto` (`QueryAddressResponse { string address; string playerId; uint64 permissions; uint64 proofNonce; }`, route `/structs/address/{address}`). `permissions` and `proofNonce` are `uint64` → serialized as strings. A common polling bug is looking for the player id under a nested key; it is top-level. `proofNonce` is the **next** nonce the chain expects in an `address-register` proof for that address; it is burned on each successful registration and survives revoke, so never hard-code `0`.

## `address-register` proof string is chain-bound

The message a new key signs for `address-register` is:

```
CHAIN<chain-id>|REGISTERADDRESSPLAYER<player-id>ADDRESS<address>NONCE<proofNonce>
```

For example `CHAINstructstestnet-111|REGISTERADDRESSPLAYER1-11ADDRESSstructs1abc…NONCE0`. Read `<proofNonce>` from `/structs/address/{addr}` just before you sign. `scripts/delegate-key.sh` does both. A wrong chain, player or nonce fails, and so does a second try for the same address in one block (`2033`). The guild signup proof is a [different string](#proxy-signup-is-idempotent).

---

## List queries omit grid attributes (single-entity queries do not)

Every live number about an object, such as capacity, load, ore, power and `lastAction`, is a **grid attribute**, stored apart from the object. A query for one object includes them. The `*-all` list queries leave them out. This holds for player, struct, substation, planet, reactor, provider and allocation.

- **`allocation-all` never shows `power`.** A row looks like zero power. Fetch the one allocation.
- **`player-all` cannot give you charge.** It comes from `lastAction`.
- **Use lists to find IDs,** then read each object before you decide. For numbers across the galaxy, use the [Guild Stack](../knowledge/infrastructure/database-schema.md).

The LCD writes zeros out (`"load": "0"`). The CLI **leaves zero and empty values out**. Treat a missing key as `0`.

---

## Field-name traps

- **Mind the `Rate`.** The fields are `primaryWeaponShotSuccessRate{Numerator,Denominator}` and the same for `secondary`. Without `Rate` you read `undefined`, and your combat math becomes zero with no error.
- **Casing follows the source.** The chain uses camelCase. PostgreSQL and the Guild API use snake_case.
- **A missing `GuaranteedShots` means 0.** Only the Starfighter's second weapon has one. The CLI leaves zeros out.

---

## Ambit: enum vs reach bitmask

There are two numberings, and mixing them up gives `invalid int32`. **Messages use the enum** (water 1, land 2, air 3, space 4). **`possibleAmbit` and weapon reach use a bitmask** (water 2, land 4, air 8, space 16). Replies name a struct's `operatingAmbit` in words, such as `"land"`. [Full table](../knowledge/mechanics/building.md#ambit-encoding).

---

## Alpha balances live in vaults, not on the signing key

`playerInventory.rocks` is the `ualpha` a player's **vault** can spend, and the only key `playerInventory` has. A key can hold zero while its player is rich, so read the balance of the vault address from `GET /structs/vault/{ownerId}`. Insufficient-funds errors name that address. Stored ore is the grid attribute `ore`. See [Vaults](../knowledge/mechanics/energy.md#vaults-where-game-alpha-lives).

---

## Charge is not a pool

Charge counts blocks since the player’s last charge-consuming action. That action resets the clock to zero. A player can land one such action per block. See [Charge](../knowledge/mechanics/building.md#charge-accumulation).

---

## `capacity_exceeded` covers two different build checks

`cannot handle new load requirements (required: X, available: Y)` has two causes. **Tiny numbers, such as `1 / 1`, are the build limit:** `required` is the limit and `available` is how many you own. **Large ones are power, in milliwatts.** See [the order of checks](../knowledge/mechanics/building.md#build-validation-order).

---

## Proxy signup is idempotent

A new address signs `GUILD{id}ADDRESS{addr}NONCE0` and posts it to `/api/auth/signup`. The guild sends `MsgGuildMembershipJoinProxy` and pays. Then poll `/structs/address/{addr}` for the player ID. An address that already has a player signs with that player's `proxyNonce` instead of `0`; it goes up with every use.

Running it again for an address that already joined returns `resource_already_exists`. **That is success:** use the player it has. See [structs-onboarding](/skills/structs-onboarding/SKILL.html).

---

## Guild API auth scope (public vs authenticated)

Guild profiles, names, rosters, member counts and power stats are [public](webapp/auth.md#public-guild-reads). Struct, player, reactor, ledger and planet-activity reads need a session cookie or a bearer token. Device routes work only for the player who owns them. A bad bearer token fails even if the cookie is good. Check the guild's own deployment before you rely on this.

---

## Energy and grid data shapes

Power/grid integrations trip on where the numbers live and how the messages are shaped.

- **Power numbers are under `gridAttributes`,** not on the entity: `capacity`, `load`, `structsLoad`, `connectionCapacity`, `connectionCount`. Only non-grid fields, such as a reactor's `defaultCommission` and `validator`, are at the top.
- **There is no `capacitySecondary` key.** It is the `connectionCapacity` of the player's substation.
- **LCD numbers are strings,** in [milliwatts](../knowledge/mechanics/energy.md#units). Parse them first.
- **`connectionCapacityMaximum` of 0 means no limit.** In PostgreSQL it is `grid.val` under attribute 15.
- **Start from the guild** to find its power: `primaryReactorId` and `entrySubstationId`.
- **Build state is only on the chain.** The Guild API list has no `isBuilt` or `blockStartBuild`.

Message field shapes (verified in `proto/structs/structs/tx.proto`):

| Message | Fields | Gotcha |
|---------|--------|--------|
| `MsgReactorInfuse` | `creator`, `delegatorAddress`, `validatorAddress`, `amount`, `ownerId` | `amount` is a **single** `Coin` (not a list); infusing is a delegation to the reactor's **validator** address. `ownerId` picks the player or guild vault. |
| `MsgAllocationCreate` | `creator`, `controller`, `sourceObjectId`, `allocationType`, `power` | **No** `destinationId` — the destination is set later via connect. |
| `MsgAllocationUpdate` | `creator`, `allocationId`, `power` | Only `dynamic` allocations are updatable. `SetDynamicPower` releases the allocation’s current power before checking whether the requested total fits. |
| `MsgSubstationAllocationConnect` | `creator`, `allocationId`, `destinationId` | The substation id goes in **`destinationId`** — there is no `substationId` field. |

See [Energy and load](../knowledge/mechanics/energy.md) for the grid mechanics behind these shapes.

---

## `struct_type` DB field shapes

- **`generating_rate_p` is the chain's rate** (2, 5 or 10). `generating_rate` is that times 1,000.
- **Read `primary_weapon_armour_piercing` and `secondary_weapon_armour_piercing`.** Do not guess from the class.

## Guild Stack display units

Do the maths on the raw columns (`amount_p`, `fuel_p`, `power_p`). The formatted ones, such as `0.1Tg`, are only for people to read. [How units are picked](../knowledge/infrastructure/database-schema.md#display-formatting).

## Player UGC: PFP is a first-class attribute

Signup passes three keys in the `ugc` argument: `player-name` (from `username`), `player-pfp` (from `pfp`) and `player-pfp-client-render-attributes` (from `pfp_client_render_attributes`). All three can be [moderated](../knowledge/mechanics/ugc-moderation.md).

---

## Diagnosing permission denials

Check the codespace, code and action. The keeper’s `permissionCheck` uses `PermissionName` for the requested bit. Resolve the affected object, target player and signing address at one height. Check both the player’s authority and the signing key’s grant against the [handler requirements](../reference/permissions-by-message.md). A token or station operation may require a narrower grant than administrator access.

## See Also

- [Proof-of-work](../knowledge/mechanics/hashing.md) — Proof-of-work input format and which block to anchor on
- [Combat](../knowledge/mechanics/combat.md) — Combat math, ambit reach, guaranteed shots
- [Webapp Struct API Endpoints](webapp/struct.md) — Struct endpoint response shapes
- [GRASS Event Schemas](streaming/event-schemas.md) — Event catalog
- [API Quick Reference](../reference/api-quick-reference.md) — Endpoint quick lookup
- [Web Application API Protocol](webapp/README.md) — Envelope and pagination conventions
