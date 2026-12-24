---
description: "GRASS connection recovery, committed-state invalidation, exact combat hydration, listener scope, and notification limits."
---

# Real-time events with GRASS

GRASS transports committed database notifications through NATS. Use them to request
current state and drive captured activity; they are not a durable transaction receipt
or a complete balance history. The reference browser reconciles funds, work and signing authority
through separate refresh managers.

## Connection

`GrassManager` uses `@nats-io/nats-core` `wsconnect`. The stock browser constructs two
managers for signed-in play at `ws://{hostname}:1443`, without NATS credentials.

| Manager | Subscription | Purpose |
|---|---|---|
| `grassManager` | `structs.>` | Game and device notifications |
| `blockGrassManager` | `consensus` | Observed block clock |

A spectator subscribes to `structs.planet.{planet_id}.>` and
`structs.grid.player.{player_id}.>` for each side of the raid over one game
connection. The block stream stays separate. The spectator does not sign or
start the watched players' tasks.

Other clients discover the advertised guild service and its auth/TLS requirements;
do not infer a public host's current availability or rewrite its URL scheme.

NATS retries transient disconnections indefinitely with a two-second reconnect wait.
The outer supervisor handles closed/failed streams with backoff from one to thirty
seconds. Listener registrations survive reconnect. Resume/watchdog checks use the
shared consensus clock to detect a stale connection and avoid duplicate reconnects.
A quiet game subject alone does not mean the connection is dead.

Initial connection and NATS reconnect status dispatch `GRASS_CONNECTED`. Funds,
work and authority refresh managers use that signal for fresh reads. Core NATS does not backfill the gap merely because a socket
reconnected.

## One subscription, client-side filtering

Each ordinary `GrassManager` has one NATS subscription. `GrassManager` decodes JSON, requires envelope
`subject` and `category`, then fans out to registered listeners. Listeners filter
scope/category themselves. Use narrower subjects for a custom client that does not
need the reference browser's broad subscription.

Representative reviewed paths:

| Subject | Meaning |
|---|---|
| `consensus` | Block notifications, independent of activity hydration |
| `structs.player.{guild_id}.{player_id}` | Player and indexed address updates |
| `structs.planet.{planet_id}.{player_id}` | Struct/combat/fleet/raid activity |
| `structs.grid.{object_type}.{object_id}.{player_id}` | Grid attribute notification |
| `structs.inventory.{denom}.{guild_id}.{player_id}.{address}` | Ledger invalidation with canonical owner metadata |
| `structs.grid.player.{owner_id}` | Player infusion invalidation |
| `structs.grid.guild.{owner_id}` | Guild infusion invalidation |
| `structs.address.register.{code}` | Pending consent for an existing player's new device |
| `structs.guild.{guild_id}` | Guild consensus/meta/membership-application notification |

Unresolved ownership can use `noPlayer`/`noGuild`. A guild vault's owner remains the
guild, not its leader. Dotted synthetic denominations create extra NATS tokens, so
do not parse inventory ownership by a fixed token offset. `*` matches one token;
`>` matches trailing tokens. Planet observers use `structs.planet.{planet_id}.*`.

Struct activity lives on the planet path; the reviewed triggers do not provide
separate struct or fleet subjects (there are no `structs.struct.*` or `structs.fleet.*` subjects).
`consensus` is the block subscription, not `structs.global`.

## The listener contract

A listener supplies a unique `name`, synchronous `handler(messageData)` and optional
`shouldUnregister()`. Names are Map keys; re-registering a name replaces that listener.
Unregistration is checked immediately after the handler returns. Async work inside
a listener still needs its own stale-context/cancellation checks; a flag set later
is noticed on a later dispatch.

Current listener groups include:

| Group | Behavior |
|---|---|
| Block and last action | Update observed height and confirmed charge base |
| Player load/capacity/ore/shields | Update established display/state paths |
| `PlayerAlphaListener`, `AlphaChangeListener` | Request authoritative funds refresh; never apply balance deltas |
| `StructListener` | Refresh structs, reconcile build work, and render ordered combat effects |
| Mine/refine status listeners | On a planet clock event with `detail.planet_id`, request the current work and production lists |
| Raid/planet raid listeners | Maintain offensive/defensive raid state and relevant local work |
| Player created/new planet | Continue scoped onboarding/entity loading |
| Address revoked | Request a native ownership check for the active key, or refresh another device's list |
| `ObjectiveFactListener` | Record the player's first mine, refine, raid seizure and Guild Reactor infusion for the Performance Review |

Economic/device completion is owned by its transaction observer and current evidence,
so a similar-looking notification cannot establish success.

`ObjectiveFactListener` (`js/grass_listeners/ObjectiveFactListener.js`) reads
ledger rows on `structs.inventory.>` whose `player_id` is the current player; the
row's category is its ledger action. The listener accepts `mined` and `seized` credits and
requires `ualpha` for a `refined` credit. A reactor infusion is category `infused`, a
`ualpha` debit whose counterparty starts with `structsvaloper` (Field Generator
infusions name the struct instead). Every open device sees these, whichever
device, agent or CLI did the work. While facts are outstanding the objectives
engine registers the listener and re-reads `GET /api/player/objective-facts?player_id={id}` on `GRASS_CONNECTED`,
`online` and a visible page, because core NATS does not replay missed rows.

`RegistrationRefreshListener` gives pending-consent and registration-status observers a prompt read wakeup. It matches the current activation/device context, coalesces bursts and in-flight reads, and spaces notification-driven reads by at least one second. Polling still backs off from two to thirty seconds if notifications are lost. A wakeup never establishes successful approval or substitutes for the exact native nonce/owner and indexed association checks. Aborted observers unregister and cancel their timers.

### Window events

Listeners announce changes on `window`. The event names are in
`js/constants/Events.js`.

| Event | Dispatched when |
|---|---|
| `BLOCK_HEIGHT_CHANGED` | `BlockListener` receives a `block` on `consensus` and records its height and `updated_at` time |
| `DAILY_RESET` | The block clock advances to a later UTC day. Refresh rig state and load even without an offline event. |
| `PRODUCTION_CHANGED` | `ProductionManager` accepts a scoped progress snapshot. Read `gameState.production` for the current rig. |
| `STRUCT_BUILT` | `StructListener` sees a struct finish building; carries the refreshed `struct`. Sent for the player's fleet on a raided planet too, so check `struct.owner` |
| `STRUCT_DESTROYED` | A built struct is destroyed (not a cancelled build); carries `structId`, `owner`, `wasCommandShip` |
| `STRUCT_MOVED` | A moved struct has been read back; carries `struct` and `previousAmbit` |
| `STRUCT_DEFENSE_CHANGED` | A defender was assigned or removed and both structs refreshed; carries both ids and `added` |
| `STRUCT_ATTACK_RESOLVED` | An attack's structs have all been refreshed; `detail` is the `struct_attack` detail |
| `PLAYER_PLANET_CHANGED` | `NewPlanetListener` has loaded the player's new planet, fleet and structs; carries `planetId`. Signup never sends `LOGIN_COMPLETE`, so this is how a new player's first planet is seen |
| `OBJECTIVE_STATE_CHANGED` | Performance Review state changed, including from another tab or device |
| `MAP_COVERAGE_CHANGED` | `Ticker.refresh()` ran: the menu opened or closed, the loading screen or HUD was hidden or shown, or a map dialogue line changed |
| `NOTIFICATION_DIALOGUE_SHOWN` | A notification dialogue opened; objective dialogue on the map steps aside |

## Refresh committed funds and work

`AlphaChangeListener` matches the current owner on inventory subjects and on explicit
infusion invalidations. It requests `AlphaRefreshManager` through
`block_height_exact` (or a supported integer height). `PlayerAlphaListener` also
invalidates rather than assigning an unqualified grid balance.

The ledger trigger carries `amount_p_exact`, `id_exact`, `block_height_exact`,
canonical `owner_type`/`owner_id`/`is_vault` and counterparty ownership. Those fields
preserve precision; they do not establish that a client has every preceding event.
Infusion changes notify old/new/live owners with `invalidates: "infusion"`, including
reassignment and deletion. Refetch exact available-funds evidence and complete positions; a retained native refund is an invalidation, not permission to run a background sweep.

`AlphaRefreshManager` coalesces notifications, checks monotonic source heights, and
refreshes on resume/reconnect and visible polling. Work/catalog refresh similarly
uses coherent snapshots rather than notification anchors. `SessionAuthorityManager`
checks native ownership before treating a key as revoked. See
[Client state, data, and precision](state-and-data.md) for each manager's scope and cadence.

## Hydrate large planet activity before dispatch

PostgreSQL NOTIFY payloads are limited to 8 KB. A large attack can be a keyed stub
with `stub: true` or `stub: "true"`, carrying `planet_id`, `player_id`, `seq`, `time`, category
and subject without `detail`. The release's multi-target/projectile fixture exercises
this path through the actual writer, database, bridge and browser.

Fetch the exact row using the authenticated endpoint:

```text
GET /api/planet-activity/planet/{planet_id}/event/{seq}?time={URL-encoded-original-time}
```

Preserve the original timestamp string, microseconds and timezone. JavaScript Date
round-trips lose needed precision. The endpoint returns an object-valued `detail`
or null for a missing exact row. Match the full key and category; never substitute
the latest activity row.

`resolvePlanetActivityNotification` fetches only for a currently observed player and
planet, and discards late replies after session/account/planet changes.
`GrassManager` awaits hydration before dispatching the next message on that stream,
then also checks the connection identity. The independent consensus subscription
continues. Missing/malformed detail is skipped as unavailable, not converted into
an empty successful attack. General async listener work still is not globally ordered.

## Destruction, cancellation and sale

On a `struct_status` notification, compare bits in `detail.status_old` and
`detail.status`. Keep the struct's ID, owner and type before refreshing. The
row can disappear while the browser is reading it.

| Status evidence | What the browser does |
|---|---|
| `DESTROYED` (32) becomes set without `BUILT` (2) | Finalize a build cancellation, stop work and clear the pending build. The slot stays occupied until the sweep. |
| `SHIPPED_OUT` (256) | A Fleet Depot sale retires the hull. Refresh it and clear its tile on confirmed absence. There is no wreck or `STRUCT_DESTROYED` event. |
| `DESTROYED` becomes set on a built struct | Mark it unusable immediately. Cancel target selection if it was the source. Refresh it and dispatch `STRUCT_DESTROYED` with the ID, owner and Command Ship flag. |
| `BUILT` becomes set | Refresh and report the built struct. A ship can also carry `SHIPPED_IN` (128). Test the bit even when other flags are present. |

Destruction takes precedence over losing `HIDDEN`. A cloaked ship killed by
a counter gets the destruction sequence without a decloak animation.
A wreck stays in its slot through the [sweep delay](map.md#the-struct-layer).
When an owned rig changes online state or is destroyed, request a work
refresh even if the planet's production clock did not change.

`struct_defense_add` and `struct_defense_remove` identify both
`defender_struct_id` and `protected_struct_id`. Refresh both ends before drawing
the relationship. A destroyed ship cannot serve as a guard or a protected
target. After a gap, read the live assignments again.

## Combat playback

Typed attack detail supplies rolled projectile damage, final net volley damage and
observed health; they are not interchangeable. A target can counter and then die from
the attacker's explosion. Render the counter at its intermediate health before the
later destruction, including blocked/evaded cases. Do not apply effect damage again
to indexed models; refresh involved structs.

A zero-health activity row is not guaranteed, so combine status/current-state reads
with attack detail. The [captured event reference](../../api/streaming/event-schemas.md)
and [exact event endpoint](../../api/webapp/planet-activity.md#fetch-one-exact-event)
define those payloads. The renderer fixture verifies actual animation completion,
queue drainage and final health for counter/rebound and large-event cases.

## What the stream will not do for you

- It has no durable replay or global client deduplication/gap recovery.
- Notification order is not a replacement for coherent SQL/native source heights.
- A balance, attack or address event does not prove an unrelated signed transaction
  committed. Match its durable hash/bytes and native execution result first.
- A connection event does not certify all displayed data as current. Reconcile the
  required scoped models, honoring incomplete/unavailable responses.
- Stale notifications or failed reads do not authorize a new send, reset a proof's
  original anchor, or erase a local key.

*Connection, dispatch and map behavior reviewed against structs-webapp
`b7ef5c5d` in index.js, GrassManager, SpectatorController, BlockListener,
PlanetActivityNotification, StructListener, StructManager, DestroyedStructManager,
ProductionManager and ObjectiveFactListener.*
