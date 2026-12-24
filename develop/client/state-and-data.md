---
title: Client state, data, and precision
description: "Exact values, coherent API snapshots, vault spendability, scoped refresh, catalogs, and session state in the reference client."
---

# Client state, data, and precision

The reference client keeps exact values and source metadata alongside its
display models. Check readiness on the response each action uses. A fresh
`/api/block` response cannot certify a separate balance or work list.

## Numbers arrive as strings

Keep uint64/int64 values, coin amounts, masks, nonces and work inputs as canonical
decimal strings at JSON boundaries. Use BigInt or exact decimal arithmetic internally,
then stringify before queue/localStorage JSON. Reject an already-rounded Number;
converting it to a string cannot recover the original integer.

| Value | Representation/use |
|---|---|
| Chain uint64/int64 and generated Structs protobuf fields | Exact decimal strings with signed/unsigned range validation |
| Bank coins | Exact SDK integer strings; do not limit every coin to uint64 |
| Generator funding/work/catalog uint64 inputs | Enforce the specific uint64 domain |
| Permission masks | Exact strings; preserve bits outside the existing controls |
| LegacyDec | Decimal text in LCD JSON; scaled 18-place integer text in protobuf wire fields |
| Energy | Raw milliwatts; divide by 1000 only for a watts display |
| Alpha | Raw `ualpha`; 1 Alpha = 1,000,000 ualpha |
| Installed CosmJS query/account inputs | Safe integers only where the library requires Number; refuse unsupported larger values |

`PlayerFactory` retains `load_p`, `structs_load_p`, `capacity_p`,
`connection_capacity_p` and `ore_p` before display conversions. It also keeps
`snapshot_meta`. Its display fields still divide/truncate into Number and are not
suitable signing or accounting inputs. `InfusionFactory` preserves exact fields and
metadata. `WorkFactory` validates the object and category, challenge, proof
version, start and eligibility heights, and the range or fixed score limit. Generated request-schema validation rejects unknown fields
that `fromPartial` alone would silently discard.

### Display units

`NumberFormatter` takes watts for power, grams for whole mass and **ualpha**
as a BigInt for exact Alpha amounts. One gram of Alpha is 1,000,000 ualpha.
Preserve the raw values for signing. The displayed unit follows the number
in `<small class="sui-unit">` and keeps its case even in uppercase headers.

| Formatter | Example output |
|---|---|
| `formatPower(7630)` | Signed HUD net power `+7.63kw` when rendered |
| `formatPowerHTML(7509)` | `7.5kw` with trailing zeros removed |
| `formatPowerExactHTML(7509)` | `7,509w` in the Energy Supply tip |
| `formatGramsHTML(1500)` | `1.50kg` for whole grams of Ore or Alpha |
| `formatAlphaHTML(1500000n)` | `1.5g` with all significant digits below 1 kg |
| `formatAlphaExactHTML(1234500000n)` | `1,234.5g` even above 1 kg, so each step of a reactor adjustment stays visible |

The scaled formats truncate to hundredths in powers of 1,000. The power labels
are `w`, `kw`, `Mw`, `Gw`, `Tw`, `Pw`. The mass labels are `g`, `kg`, `Mg`, `Gg`,
`Tg`, `Pg`. `formatAlphaHTML` switches to the scaled whole-gram format at 1 kg.

## The REST client

`GuildAPI` wraps the guild's PHP/PostgreSQL API. The stock browser uses its same-origin
session cookie; the API also offers [bearer login](../../api/webapp/auth.md) for other
clients. Public guild discovery/statistics require no credentials. Private entity
and device reads retain authentication and owner checks.

The application envelope is:

```json
{"success":true,"errors":[],"data":null}
```

`GuildAPIResponseFactory` validates the required fields and retains optional `meta`
and `total`, including false/null/zero values. Errors are usually keyed maps; do not
require them always to be objects. `JsonAjaxer` defaults to a 15-second abortable
request, treats 5xx/non-JSON as transport errors, and handles 401/403 through a shared
wallet-backed reauthentication attempt before retrying once. Login itself disables
that recursive recovery. An aborted observer must not keep waiting on shared login.

A read retry does not authorize replaying a chain transaction. Confirm the specific
write's identity/idempotency contract before reissuing an HTTP operation.

## Snapshot metadata and readiness

A stamped response reads its data and `meta` in one SQL snapshot. The
reference client checks the following fields before trusting it.

| Metadata | Required by the browser |
|---|---|
| `chain_id` | `structstestnet-111`, matching the observed chain |
| `protocol` and `observed_protocol` | Both `v0.24.0` |
| `activation_height` | `"4796000"` |
| `api_contract` | `structs-api-v024-1` |
| `cache_epoch` | `structs-api-v024-1:v0.24.0` |
| `inventory_authority` | `current-claims-v1` |
| `height`, `indexed_height`, `observed_tip` | Exact positive heights. The first two must agree and cannot exceed the tip or the caller's observed height. |
| `required_models`, `models` | Every model the caller needs must be named, ready and at the response height. |
| `data_ready`, `transaction_ready` | `validateReadSnapshot` requires data readiness. `validateSigningSnapshot` requires both flags. |

A complete read can be useful while the writer catches up. Spendable-funds
display uses the stricter signing-ready inventory check. Native preflight
still reads the chain.

Keep metadata attached through factories, empty lists and caches. Never assign a
fresh native height to an older SQL row. Native device/position reads deliberately
carry their independent source identity.

## Vault funds and reactor positions

`GET /api/player/{id}` adds `vault_address`, exact `spendable_alpha_p` in ualpha,
and `funds_meta` (`height`, `ready`, `source`, `provisioned`, `reason`). Unavailable
funds are null; proved zero is `"0"`. `spendable_alpha_p` remains vault-only. The whole-gram `alpha` field floors `available_alpha_p`, which adds verified liquid retained funds from a bounded funding window. This is not total wealth or bonded stake. An unprovisioned
vault can already hold transferred coins; provisioning alone does not determine zero.

`retained_sources` and `retained_alpha_p` describe currently owned native spendable coins. `retained_funds_meta` distinguishes ready/unknown evidence and complete/partial candidate coverage. Up to 16 positive indexed candidates are verified at the same height; additional candidates are reported, not silently claimed as inspected. A retained read failure leaves known vault funds usable. See the [player API](../../api/webapp/player.md#exact-funds-and-raw-values) for exact fields. Transfers, reactor infusions and generator funding collect only their shortfall in the same transaction. Player reads have a 16-second client timeout covering the shared 15-second native verification budget. Exact-height retained evidence is shared across PHP workers; native-read budgets bound cache misses across target players. Unavailable retained evidence does not erase independently verified vault funds.

`GET /api/infusion/player/{id}` retains its aggregate display and supplies exact
positions plus completeness metadata. Positions distinguish the vault from retained
addresses and require current owner attribution. Withdrawal preparation consumes
vault stake first, then eligible retained positions in deterministic order, in one
atomic transaction. The snapshot and native query must agree at the selected height;
an incomplete native page or unknown position cannot be treated as absent.

The Manage Alpha control steps in whole grams **from the exact bonded amount**.
For a 2.5 g position, two steps down give 1.5 g and 0.5 g. The final step takes
the remaining 0.5 g to reach zero. The client requires whole Alpha for an
infusion and allows a fractional withdrawal. A preview recalculates only changed
positions at the current ratio and commission. It preserves stored owner
power for untouched positions. Native share rounding, unbonding limits
and simulation determine what can actually be withdrawn.

The generator snapshot endpoint reads stored fuel/applied power plus the selected
source position. Preview changes only that selected position at the current rate;
untouched historical or disabled positions keep their stored output. The address
selector is a read filter, not permission to spend.

### Refresh from committed state

`AlphaRefreshManager` owns one cancellable stream per player/signing account. Inventory,
infusion and related notifications invalidate it; notification values are never
added to or subtracted from the balance. It coalesces bursts, fetches through the
requested event/inclusion height, and rejects stale or conflicting snapshots.

Successful committed transactions request refresh through their inclusion height.
Focus, online, pageshow, GRASS reconnect and a 30-second visible-page poll cover lost
notifications. Failed reads back off while preserving uncertainty. Account changes,
logout or replaced sessions cancel the old stream. Funds-change notifications ignore read-height-only changes while still reporting
value/readiness changes. Generator previews remain usable during routine refresh;
submit re-reads, and protocol/session changes invalidate the preview. Funds
metadata remains separate from the rest of a player row so a newer balance cannot certify stale unrelated data.

## Catalogs and work

`getStructTypes()` performs a fresh, consistent catalog read and shares only concurrent
requests. `GameState` validates
complete unique IDs and exact difficulty inputs, refuses older or conflicting
same-height catalogs, and keeps existing type-object references when updating data.

`getWorkByPlayerId()` requires a ready `work` projection, validates owner/object
identity, and retains metadata on every item and on the list, including an empty
list. Only a complete accepted snapshot may stop work that is no longer present.

`WorkRefreshManager` checks the catalog and the player's work every 60 seconds,
including in a background tab. Reconnect, focus, pageshow, online and returning
to a visible page prompt another read. `ProductionManager` separately refreshes
daily progress from `getProductionByPlayerId()`. A rig can be offline with
credited progress and no outstanding job. See [the two lists](work-and-pow.md#reading-work-in-the-browser).

## Performance Review state

The Performance Review (objectives) and the Journal share one small document per
player, kept by `ObjectiveStateStore` (`js/objectives/ObjectiveStateStore.js`).
`ObjectiveStateMerge.js` and the server's `ObjectiveStateMerger.php` apply the same
rules and run the same fixtures, so a document merges the same way in the browser
and on the server.

| Key | Holds |
|---|---|
| `v` | Schema version; the merge keeps the higher |
| `e` | Reset epoch; the document with the higher epoch replaces the other whole |
| `o` | Objective id → `{a, c, d}` timestamps (acquired, completed, dismissed) and `x`, context kept whole |
| `j` | Journal entry id → `{u, r}` timestamps (unlocked, read) |
| `f` | Feature id → timestamp, e.g. `deploy.field-generator` |
| `s` | Sequence, trigger, fact and dialogue id → timestamp |

Timestamps are epoch ms. At equal epochs every timestamp keeps its earliest
value (min-merge), so writes from any device in any order give the same result.
Every change is a partial document merged in, never an edit. Malformed fields are
dropped rather than rejected; timestamps before 2023-11-14 are dropped and those
more than a day ahead are clamped to now. Unknown keys survive for newer clients.

The store merges the local copy from localStorage key `objectiveState:<playerId>`
(`{state, dirty}`), then pulls `GET /api/player/objective-state?player_id={id}` and retries
until the server copy is merged in; nothing acts on the state before then.
Changes are saved locally at once and coalesced into one
`PUT` to the same player-scoped URL two seconds after a burst. The server
checks the player against the session. A late reply from a different player
cannot enter the current store. Failed reads and
writes retry after 5, 15, 60, then 300 seconds. Other tabs merge through the
`storage` event; a tab that becomes visible pulls again if its last pull is over
a minute old. On `pagehide` the store sends unsent changes as a `keepalive` PUT
without waiting; if that is lost, the next session pushes from the local copy.
The server routes are in [the player API](../../api/webapp/player.md#performance-review-state).

`ObjectiveServices` starts the store once the player has a planet: after login,
or on `PLAYER_PLANET_CHANGED` for a brand-new player. It is not used in the
tutorial or for spectators. `FEATURE_FLAGS.OBJECTIVES`
(`js/constants/FeatureFlags.js`) turns the objectives on or off. Off means no
objective engine or history reads, no objective dialogue, no Objectives button or
panel, no Performance Review row in the Journal, no "Objectives Updated" ticker
lines and no Field Generator deploy gate; entries only an objective unlocks are
open from the start. With it off, only the Journal's state sync runs: the store,
which still records Journal unlocks and reads, and the rule that a struct's first
build unlocks its Codex entry.

With objectives enabled, the arrival briefing precedes the introduction for
a new player. The engine records individual mining and refining steps from
daily progress. A missed run triggers the corresponding reset guidance.
The [ledger listener](realtime-grass.md#the-listener-contract) records payouts.

The Field Generator gate (`FeatureGates`) is client-only: the Deploy menu hides
the Field Generator until `f['deploy.field-generator']` is set. It applies only
after the one-time history catch-up, and players who have built anything beyond
the Command Ship or mined before keep it. The chain does not enforce it.

## GameState

A mutable `GameState` remains shared by managers, listeners and view models.
Observation uses window CustomEvents. Exact snapshots coexist with the established
UI events and display models; no global state-management rewrite is required.

### What persists

`gameState` localStorage keeps wallet material, player ID, saved/last-action heights,
charge display, transfer amount and active map. Performance Review state has its
own `objectiveState:<playerId>` key. Player/fleet/struct/planet/catalog
objects are refetched. Router position, some bounded display caches and scoped
pending device keys are separate. Transaction snapshots/journals preserve public
signed evidence independently of private session state.

`TransactionJournal.clearSession()` publishes a cross-tab boundary before clearing
private state. Late wallet derivation, GameState saves and device-key writes honor
that boundary. Tutorial sessions disable persistence, background authority/refresh
work and native signing; returning restores the saved real account. Tutorial construction
uses `SimulatedTaskManager`, whose relaxed simulated work rules must not be used
for live tasks.

### Session authority

`SessionAuthorityManager` checks current native address ownership at login/resume,
reconnect and on a visible-page poll. A revocation notification prompts that read;
it does not itself erase the key. Stale/malformed/unavailable responses cannot prove
revocation. A newer confirmed change of owner ends the session and stops workers.

## Bootstrap order

```text
restore local wallet/session and initial settings/guild identity
  → signed API login, guarded against account/navigation changes
  → register current-player GRASS listeners
  → restore signing evidence and connect the bounded RPC client
  → read player, confirmed action height, catalog, fleet and structs
  → install validated state and start funds/authority refresh
  → restore outstanding work and start catalog, work and production refresh
  → restore the existing route
```

The action lane remains gated until confirmed last-action state is loaded. API/RPC
outages follow bounded recovery; a rejected login is distinct from an outage, and
closing the session prevents late startup work from restoring it. The original
[signing journal](actions-and-signing.md#persistence) remains authoritative across
reload and account handoff.

*Snapshot checks, display units, work and player state reviewed against
structs-webapp `b7ef5c5d` in ChainProtocol, GuildAPI, NumberFormatter,
PlayerFunds, ReactorState, WorkRefreshManager, ProductionManager,
ObjectiveStateStore and ObjectiveEngine.*
