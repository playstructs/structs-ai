---
title: "Energy: infusion and the offline cascade"
description: "Energy mechanics: vaults, usable power, infusion, diversity bonuses, reactor stake caps, substation dilution, allocations and the offline cascade."
---

# Energy and load

Canonical reference for the Structs energy/power system — units, the online equation, where the Alpha that fuels it lives (vaults), how capacity is created (infusion, with the diversity bonus and the stake cap) and shared (substations, allocations), and the offline cascade. This is the deep reference; [Power card](power.md) is a quick formula card and the [structs-energy skill](/skills/structs-energy/SKILL.html) is the action playbook.

---

## Units

The chain stores power as integers in **milliwatts (mW)**. Convert to the units people speak in:

| Spoken unit | Milliwatts (chain integer) |
|-------------|----------------------------|
| 1 watt (W) | 1,000 |
| 1 kilowatt (kW) | 1,000,000 |

Two anchors fix the scale:

- **Player base draw** is `PlayerPassiveDraw = 25000` (chain) = **25 W**.
- **Base reactor conversion** is 1 mW per ualpha. At a ratio of 1, one gram of Alpha (1,000,000 ualpha) supplies 1 kW before commission and the diversity bonus.

When a doc shows a struct drawing "50 W", the chain value is `50000`. All power values below are stated in W/kW; multiply by 1,000 for the raw chain integer.

> **Energy is per-block and ephemeral.** Power is generated each block and consumed in that same block — there is no stored "energy balance," only instantaneous capacity vs. load. Idle capacity is waste, not savings.

---

## The online equation

A player's online check requires load to fit the chain's usable capacity. The stored
grid accounting provides a useful diagnostic:

```
storedMargin = (capacity + capacitySecondary) - (load + structsLoad)
```

Four quantities drive everything:

| Quantity | Meaning |
|----------|---------|
| `capacity` | Your **own** generation, from your infusions. The **only** capacity you can allocate **out** to others. |
| `capacitySecondary` | Power received **from a substation you're connected to** — exactly that substation's `connectionCapacity`. **Cannot** be re-allocated out. |
| `load` | Power you've allocated **out** (as an allocation source). |
| `structsLoad` | Player base draw (25 W), each unfinished build’s `buildDraw` and online structs’ `passiveDraw`, including active production jobs. |

Read `capacity`, `load` and `structsLoad` from the player's `gridAttributes`. Derive `capacitySecondary` by following `Player.substationId` to that station’s `gridAttributes.connectionCapacity` at the same height. An unconnected player receives zero.

Completion replaces the build reservation with passive draw except for Extractors and Refineries. Both finish offline. Each activation books 500 W through credit, cancellation, destruction or expiry. The public player and grid queries exclude expired bookings at rollover, even before the player's next action. Never subtract the same draw twice. A blockade leaves the booking and deadline intact. See the [worked budget](power.md#new-player-power-budget).

Keep the signed stored margin distinct from available power, which the native API
clamps at zero. Player readiness uses usable primary capacity and checks the
connected substation. A repair backlog or invalid source can make stored accounting
insufficient evidence of live eligibility. Allocatable stored power is
`max(0, capacity − load)`; creating an allocation also validates its supply.

The read-only assessment helpers pin related CLI queries to one node and height,
preserve exact uint64 fields and wider sums, and refuse missing or failed evidence.
They report stored margins rather than a guarantee that a build or activation will
succeed. Native preflight and the committed transaction remain necessary.

> **Going offline is not a transaction freeze.** Online status is checked **per message** — an offline player's build/attack/mine messages reject — but **recovery actions are not gated**. You can always `struct-deactivate` a struct or infuse more capacity to climb back out. (Verified: `IsOnline()` in `x/structs/keeper/player_cache.go`.)

---

## Vaults: where game Alpha lives

Every asset owner — each player (`1-N`) and each guild (`0-N`) — has a **vault**: a protocol-controlled bank account whose address is derived deterministically from the owner id. It is not a keyring key and can never sign. The rule: **game income lands in the vault, game spends are paid from the vault, and your signing key pays only native fees.**

| Flow | Account |
|------|---------|
| Refined Alpha | The final refinement step consumes one stored ore and deposits 1,000,000 ualpha into the player vault. Check committed `EventProduction` for the credit and payout. |
| `playerInventory.rocks` on `query structs player` | the vault's **spendable** ualpha |
| `reactor-infuse` / `-defuse` / `-cancel-defusion` / `-begin-migration` | act on the **player vault** unless `--delegator-address` names one of your registered keys, or `--owner-id` names a guild vault you hold `PermTokenInfuse` on |
| `struct-generator-infuse` | burned from the **player vault**; no fallback to the key |
| `agreement-open` collateral, `guild-bank-redeem`/`-convert`, rank purchases | **player vault** (or the guild vault with `--owner-id` where supported) |
| `guild-create` (2,000,000 ualpha), `guild-bank-mint` collateral | **founder's / guild's vault** |
| Mint output, founding tokens, rank-sale revenue | **guild vault** |

Query `structsd query structs vault [owner-id]` and check the address and spendable balance. Use `vault-send` for a transfer between player or guild vaults. Use `player-send` with a registered source or authorized vault and an allowed bank recipient. For a vault funded before first use, include `--from-owner-id [owner-id]` matching the source. Vault transfers require `PermTokenTransfer` on the signing key and authority over the source.

A Fleet Depot has a separate restricted vault. Only its parent guild can fund or withdraw through the treasury path. Funding accepts guild tokens, and the depot cannot supply reactor stake or ordinary player payments.

---

## Creating capacity: infusion splits 96/4

Infusing Alpha into a reactor converts fuel to capacity **1:1** (one ualpha of stake is one mW of power before commission), then splits it by the reactor's **commission** (default **4%**):

```
infusionPower    = ratio(1) × fuel          # fuel = the ualpha you stake
commissionPower  = commission × infusionPower   → the REACTOR's capacity
playerPower       = infusionPower − commissionPower  → YOUR personal capacity
```

So at the default 4% commission, **you keep 96%** of what you infuse (added directly to your own `capacity`), and the reactor keeps 4%. Example: infuse 3,000,000 ualpha at 4% → 3,000,000 mW (3 kW) total; the reactor gains 120,000 mW (0.12 kW), you gain **2,880,000 mW (2.88 kW)** plus any diversity bonus (below). Your capacity rises automatically — no substation or allocation setup needed for your own use, which makes reactor infusion the simplest path to more power. The stake comes from your **vault** by default (see above). (Reversible: `reactor-defuse` returns the Alpha to the same account after a cooldown.) A native `structsd tx staking delegate` from a registered key produces the same infusion — and from a *fresh, funded, unregistered* key it is what creates a player in the first place, since `reactor-infuse` itself is rejected before registration.

### The owner diversity bonus

On top of the post-commission power, the chain pays an **owner diversity bonus** that rewards spreading stake across *eligible* (bonded, unjailed) reactors. With `p_i` your post-commission power in reactor `i`:

```
effective = (Σ p_i)² / Σ p_i²                   # 1 for one reactor, N for N equal reactors
bonus     = (Σ p_i) × 50% × min(1, (effective − 1) / 9)
```

| Equal split across | Bonus |
|---|---|
| 1 reactor | 0% |
| 2 | ≈ 5.56% |
| 3 | ≈ 11.11% |
| 5 | ≈ 22.22% |
| 10 or more | 50% (cap) |

Unequal holdings earn less than the table; dust spread across many reactors earns almost nothing. Generator power and received allocations are excluded; a guild's portfolio is separate from its members'. The bonus is recomputed whenever a reactor position changes and the delta is applied to your `capacity`, so stake added to your largest reactor earns less than the same stake spread out. With about 15 or more reactors, adding to the largest can even lower your total, because the effective count shrinks faster than base power grows, and a capacity drop triggers the ordinary offline cascade. Read your portfolio with `structsd query structs owner-reactor-diversity [owner-id]` (`usableBonus`, `storedCapacity`, `liveBonus`) rather than computing it yourself; the chain floors once in integer arithmetic. Params: `diversityMaxBonusBps` 5000, `diversityTargetExtraReactors` 9. (Verified: `x/structs/types/reactor_diversity.go`, `keeper/reactor_diversity_*.go`.)

### The reactor stake cap

Once **10 validators are bonded** the stake cap activates and stays active (`reactorStakeCapMinValidators`, sticky). Any inflow that would leave a validator above **30%** (`reactorStakeCapBps` 3000) of bonded stake — `reactor-infuse`, native `staking delegate`, a migration in, cancelling a defusion — is rejected with `reactor stake cap exceeded` (code 1613). Existing positions above the cap are not evicted; they simply cannot grow. `structsd query structs reactor-stake-share [reactor-id]` reports `capActive`, `capBps`, `externalDepositHeadroom` (room for new Alpha) and `bondedRedelegationHeadroom` (room for a migration from another bonded validator); empty headroom strings mean the cap is inactive or unlimited, not that the reactor is full. Pick a reactor with headroom *before* refining for a big infusion.

> **Infusing a reactor does NOT power a substation.** Infusion changes only the **reactor** (commission) and the **infuser** (the 96%). It does **not** raise any substation's capacity, and therefore does **not** raise `connectionCapacity` for other connected players. "Everyone infuse the guild reactor to power the guild" is **false** on its own — someone must also route capacity into the guild substation via an **allocation** (below).

> **Jailed or missing validators produce zero energy.** Infusion **ratio** goes to 0; fuel and stake stay put. Unjailing (`structsd tx slashing unjail`) restores power automatically when the validator re-enters the bonded set (`AfterValidatorBonded`). Outside the active set the reactor produces nothing, however it got there; once the validator is bonded again, power returns automatically. `reactor-restart` only re-syncs the reactor's stored state with staking when no bonded hook fired; it cannot make an unbonded validator produce power. A jailed guild reactor means everyone drawing from it goes dark until the operator unjails.

> **Infusion ownership follows the address.** The infusion record is keyed `(destination, address)`. Its `playerId` is the current owner of that address. Strict address moves (`address-register`, `player-update-primary-address`) refuse while a redelegation is in flight. `address-revoke` leaves the Cosmos stake in place and drops the game capacity credited to that address.

---

### Stake penalties and reward recipients

For an eligible redelegation penalty, pending withdrawals pay first. If the assessment is 100,000 units and withdrawals cover 30,000, at most 70,000 can come from active stake. The share fraction and available delegation can lower that amount. Check the settled balances and bank burns before estimating power after a slash.

A Fleet Depot vault cannot receive staking rewards. If a withdrawal address resolves to a depot, the SDK pays the default recipient. Check the [staking adapter](https://github.com/playstructs/structsd/blob/v0.24.0/app/staking_penalties.go) and [distribution rules](https://github.com/playstructs/structsd/blob/v0.24.0/app/distribution.go).

## Substations: `connectionCapacity` dilutes

A substation is a shared pool. Players and Fleet Depots each count as one connection, even if a depot is empty. The optional per-connection maximum caps each share.

```
usable             = floor(substation.capacity × 9 / 10)      # a substation passes on 90% of what it receives
share              = floor(max(usable − substation.load, 0) / max(connectionCount, 1))
connectionCapacity = share                                  # maximum = 0: unlimited
connectionCapacity = min(share, connectionCapacityMaximum)   # maximum > 0
```

A stocked depot draws **four times** the deployed passive draw of each hull. For instance, two Tanks need 600 W of depot supply. The station still grants just one share. A shortage prevents trading and exposes stock to sabotage. A closing station supplies zero, and depot connections do not follow migrating players. Check `structsd query structs fleet-depots-by-substation [substation-id]` before changing supply.

The 10% loss is applied **once to the aggregate** incoming power, so splitting a feed across several allocations does not change it. The share is **recomputed on every connect, disconnect, capacity/load change, and maximum update**. More connections reduce the uncapped share; the delivered share can stay constant while the maximum binds. Uncapped example: a substation receiving `1,512,960,000` mW (chain) has `1,361,664,000` usable; with `220` connections each connected player gets `6,189,381` (≈ 6,189 W) of `capacitySecondary`. Chaining substations compounds the loss (81% after two hops). (Verified: `SubstationUsableCapacity` in `x/structs/types/substation_capacity.go`, `UpdateSubstationConnectionCapacity` in `x/structs/keeper/grid_context.go`.)

> **The stored `connectionCapacity` is already the per-player share — do not divide by `connectionCount` again.** The division above happens *inside* the chain when the value is written; what you read back (LCD `gridAttributes.connectionCapacity`, or the `connectionCapacity` grid row / `stat_connection_capacity`) is the amount a single connected player receives. Dividing it by `connectionCount` a second time double-dilutes and badly understates a player's real capacity.

`connectionCapacityMaximum` is an upper bound in mW, **not a guaranteed supply**. Zero means unlimited. Shortages and outgoing allocations can reduce the share below the maximum. The cap does not change raw input, usable station capacity, or outgoing allocation admission. A closing station supplies zero connection capacity.

Set it with `structsd tx structs substation-update-connection-capacity-maximum --from [key-name] --gas auto --gas-adjustment 1.5 -- [substation-id] [maximum]`. The signing address and station must authorize `PermUpdate` (4); guild UGC moderation alone does not authorize this setting. Missing, deleted, wrong-type, or closing stations reject the action. It is a free gameplay message with no charge or proof requirement. Query `substation [id]` and inspect `gridAttributes.connectionCapacityMaximum` and `connectionCapacity` after confirmation.

Plan guild supply against the connection count, usable input, outgoing load, and cap. Lowering the cap can knock dependent players offline even when the station has surplus power.

---

## Allocations

An **allocation** moves capacity from a source to a destination.

- **Source** can be a guild, a player, a reactor (bonded) or a substation — not a struct (generator power is credited as capacity to the player who infused the fuel, not used as an allocation source; `struct_cache.go:522`, `msg_server_struct_generator_infuse.go`). Substation-to-substation **chaining is legal** (one substation can feed another).
- **`SetPower`** adds the allocation's power to the **destination's** `capacity` and to the **source's** `load`.

| Type | Value | Behavior | Can you delete it? |
|------|-------|----------|---|
| `static` | 0 | Fixed power. The default. | No |
| `dynamic` | 1 | Updatable power. | Yes |
| `automated` | 2 | **One per source.** Auto-resizes to the source's **full** capacity. On a player this leaves nothing for their own structs: they go offline unless another substation powers them. | No |
| `provider-agreement` | — | System-managed (created by energy agreements). | No. It ends with its agreement |

One exception: a guild administrator can delete any allocation whose source is the guild, except a provider agreement.

(Verified: `AllocationCache` type predicates and `SetPower` in `x/structs/keeper/allocation_cache.go`.)

### Connecting an allocation needs no permission from the substation owner

`substation-allocation-connect` checks **only** `PermAllocationConnection` on the **caller's own allocation** — there is **no** check on the destination substation, **no** guild-owner veto, and **no** guild-membership requirement. (Verified: `SubstationAllocationConnect` → `allocation.CanBeConnectedBy(callingPlayer)` in `x/structs/keeper/msg_server_substation_allocation_connect.go`; the substation is passed as `destinationId`.)

Keep these four connection rules in mind.

1. **Anyone can contribute capacity to any substation** — an open shared pool by design.
2. **Contributions are diluted by `0.9/connectionCount`.** Before integer rounding, donating X to a 220-connection substation raises *your own* uncapped share by only `0.9X/220`; a binding cap can leave delivered capacity unchanged. Feeding a busy guild substation is community behavior, not self-growth — for personal capacity, **infuse** (96% to you, undiluted).
3. **A substation that is being deleted refuses connections.** `substation-delete` does bounded work: the substation is flagged `deletionPending` (with `deletionMigrationSubstationId` if players are being moved) and the grid unwinds it over following blocks. Until it is gone, player and allocation connects and guild joins routed to it are rejected (`deletion_pending`). Agreements **delivering into** it (it was the buyer's receiving station) are **detached, not closed** — the consumer keeps paying until they reconnect or `agreement-close`. Agreements **sold from** it are destroyed and settled as a premature close.
4. **An allocation must prove its supply.** Creating an allocation, raising a dynamic one, or opening an agreement validates the *complete* incoming chain (reactor → allocations → substations → source) under a 2,048-object allowance. A cycle, an overloaded ancestor, a jailed reactor at the root, or a chain too deep to prove is refused with `unsupported_supply` even when the source's `capacity − load` reads positive. Simplify the topology; the cascade will not clear it. `substation-create` likewise rejects an allocation that already feeds a substation.

### Connecting/migrating a PLAYER needs permission on BOTH the substation and the player

Unlike allocation-connect, moving a **player** onto a substation is gated on both objects. `substation-player-connect` and `substation-player-migrate` run the **same two checks** and both ultimately call `MigrateSubstation` (connect first disconnects the player from any prior substation):

1. `PermSubstationConnection` (1024) on the **destination substation** (`substation.CanManageConnectionsBy`), and
2. `PermSubstationConnection` (1024) on **each target player object** (`targetPlayer.CanManageSubstationConnectionBy`).

The catch: **a player object is owned by itself** (`GetOwnerId()` returns the player's own id), so ownership of the substation does **not** confer authority over other players. A guild owner/leader who owns the tier substations still **cannot** connect or migrate other members — the player-side check fails with a (misleadingly worded) "no administrate permission on object" error. To move another player you need 1024 on **that player's object**, via one of:

- **(a) The player self-connects.** They own their own player object (ownership passes check 2), and if the destination substation's connect permission is rank-gated to them via a guild-rank register (`permission-guild-rank-set [sub] [guild] 1024 [rank]`), check 1 passes too. This is the scalable path — each member signs their own `substation-player-connect`.
- **(b) An explicit grant.** The target player signs `permission-grant-on-object [player-id] [mover-id] 1024`, after which the mover can connect/migrate them.
- **(c) A guild-rank register on the player object** granting 1024 — but setting it requires 1024 on that player object already, plus ownership of it or a direct `PermAdmin` grant on it, so it is not a leader-side shortcut.

**Operational corollary:** `guild-update-entry-substation-id` only reroutes **new** members: every join path (proxy signup, request, invite, rank purchase) connects the joining member to the guild's entry substation, or to a `--substation-id` override where the path allows one. **Existing** members are never auto-migrated when you repoint the entry substation — they must be moved by one of the paths above. (Verified: `msg_server_substation_player_connect.go`, `msg_server_substation_player_migrate.go`, `CanManageSubstationConnectionBy` in `player_cache.go`, `CanManageConnectionsBy` in `substation_cache.go`, `PermissionCheck` in `permissions_context.go`, and `msg_server_guild_membership_join_proxy.go`.)

---

<a id="brownout-gridcascade-destroys-allocations"></a>

## Offline cascade: `GridCascade` destroys allocations

When an object's `load` exceeds its (usable) `capacity`, the keeper runs the offline cascade: it **destroys that object's outgoing allocations one at a time, in the text order of their IDs** (`6-10` goes before `6-2`), until `load ≤ capacity`. Because destroying an allocation removes capacity from its destination, the effect **cascades downstream** — a substation that loses a feed can knock its own outgoing allocations (and the players behind them) offline. Over-committing capacity is therefore a real, anticipatable hazard. A player left over capacity this way is **offline** (power loss) and cannot act until capacity returns; that is not the same as a struct **deactivated** by choice.

The cascade is **bounded**: at most `GridCascadeBlockBudget` (256) allocation teardowns run per block, and whatever remains is queued FIFO and continues in the next blocks. A large collapse therefore plays out over several blocks rather than one; an object can sit with `load > capacity` for a short while before its allocations are gone. Slash reconciliation (128 reactors/block) and permission cleanup (256/block) are bounded the same way. (Verified: `GridCascade` in `x/structs/keeper/grid_context.go`; budgets in `x/structs/types/keys.go` — `GridCascadeBlockBudget`, `ReactorSlashReconcileBudget`, `PermissionCleanupBudget`; `OwnerSupplyReadBudget` in `keeper/player_primary_supply.go`.)

---

## Increasing your own capacity

| Method | How | Rate | Reversible | Risk |
|--------|-----|------|------------|------|
| Reactor infusion (from vault) | `reactor-infuse [validator-addr] [amount]ualpha` (`--delegator-address` / `--owner-id` to pick another funding account) | 1 gram ≈ 1 kW minus commission (you keep ~96%) + diversity bonus up to 50% | Yes — `reactor-defuse` (cooldown) | Low — jailed validator zeros the ratio until it is unjailed and bonded again; a capped reactor refuses new stake |
| Generator infusion (from vault, one coin) | `struct-generator-infuse [struct-id] [amount]ualpha` | Field Generator 2 kW/g, Continental Power Plant 5 kW/g, World Engine 10 kW/g | **No** (Alpha annihilated) | High (a raid cannot take the fuel, but a generator destroyed in combat loses it — no refund or transfer; fuel stays with an offline generator — `generatorDisabled` — and is credited again on reactivation) |
| Buy via agreement | `agreement-open [provider-id] [duration] [capacity]` | Varies by provider: work out `(capacity / rateCapacity) × duration × rate` first | Yes (close agreement) | Medium (paid in full at the start) |

Reactor infusion is the safe default. Generators give far more kW per gram but the Alpha is consumed for good, and if the generator is destroyed in combat its fuel is gone with it (raids themselves only take stored ore) — only infuse generators you can defend. See the [structs-energy skill](/skills/structs-energy/SKILL.html) for the full workflows and offline-recovery procedure.

Per-struct `passiveDraw` and `buildDraw` (in watts) and the per-player build `Limit` are in [Struct types](../entities/struct-types.md#complete-struct-type-table).

---

## See Also

- [Power card](power.md) — Quick formula card (online equation, the four quantities)
- [Struct types](../entities/struct-types.md) — Per-struct draws and build limits
- [Building Mechanics](building.md) — Build power requirements, charge, slots
- [Resource Mechanics](resources.md) — Alpha → energy conversion
- [Energy market](../economy/energy-market.md) — Agreements, providers, pricing
- [structs-energy skill](/skills/structs-energy/SKILL.html) — Infusion, substations, offline recovery
