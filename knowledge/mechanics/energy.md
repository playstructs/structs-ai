---
title: "Energy and load: stay online, share power"
description: "The rules of power: when you are online, what each struct draws, how staking, substations and allocations work, and what is cut when load is too high."
redirect_from:
  - /knowledge/mechanics/power
  - /knowledge/mechanics/power.html
  - /patterns/decision-tree-power-management
  - /patterns/decision-tree-power-management.html
---

# Energy and load

Power decides whether you can act at all.

- **You are online when `load + structsLoad` is no more than `usablePrimaryCapacity + capacitySecondary`.** Over that, nearly everything you send is refused. The ways back still work.
- **A reactor gives 960 W for each Alpha you stake,** and you can withdraw the Alpha later.
- **A generator gives 2 to 10 kW for each Alpha,** and burns it.
- **A substation passes on 90% of what it receives,** in equal shares.
- **Give away more than you make, and your allocations are destroyed** until the rest fits.

Power cannot be stored. What you do not use in a block is gone.

<div data-tool="power"><p><strong>Power board</strong> In a browser, this starts from your own power and shows what adding or switching off a struct would do. In a terminal: <code>structsd query structs player [player-id]</code>, then use the sum below.</p></div>

Steps: [get more power](/skills/structs-energy/SKILL.html) · [get back online](../../playbooks/situations/offline.md) · [stake Alpha](../../examples/workflows/stake-alpha.md). What power is worth: [Tokenomics: energy](../../tokenomics/energy.md).

## The online equation

```
headroom = (usablePrimaryCapacity + capacitySecondary) - (load + structsLoad)
```

| Number | What it is | Where to read it |
|---|---|---|
| `usablePrimaryCapacity` | Your own usable power, including the eligible diversity bonus | `structsd query structs owner-reactor-diversity [player-id]` |
| `capacitySecondary` | Your share of the substation you are connected to | `gridAttributes.connectionCapacity` of the substation in `Player.substationId`. It is not on the player. Not connected: 0 |
| `load` | Power you give away in allocations | `gridAttributes` of the player |
| `structsLoad` | 25 W for you, plus what your structs draw | `gridAttributes` of the player |

Zero headroom still counts as online. Read all four at the same block height. Match `stored.ownerId` to the player and `storedCapacity` to `gridAttributes.capacity`. Stored capacity can include stale stake or bonus power. Use `usablePrimaryCapacity` once and require `infusionInventoryComplete` before planning a build. An unreadable share or incomplete inventory leaves headroom unknown.

**Being offline does not freeze you.** The chain checks power for each message. Building, moving, attacking and mining are refused. Switching structs off, staking, and guild, bank and permission actions still work.

<a id="units"></a>

**Units.** The chain counts in milliwatts: 1 W is `1000`, and 1 kW is `1000000`. One Alpha is 1,000,000 ualpha, and each staked ualpha makes 1 mW before the reactor's share.

## What your structs draw

- **An unfinished build** holds its `buildDraw`. When it finishes, it goes online and takes its `passiveDraw`.
- **An Ore Extractor or Ore Refinery finishes switched off.** Each time you switch it on, it books 500 W until its step is credited, you switch it off, or the UTC day ends. A visitor at your planet does not end the booking.
- **A ship you buy** arrives online and draws power at once.

The player record already counts all of this, and what has ended is already gone from it. Do not subtract it again. Every draw is in the [struct table](../entities/struct-types.md#complete-struct-type-table).

<a id="new-player-power-budget"></a>

**A new player's budget:**

| You have | Load |
|---|---:|
| Only yourself | 25 W |
| A Command Ship, online | 75 W |
| That, and one build or one booked rig | 575 W |
| That, and two builds, two booked rigs, or one of each | 1,075 W |

With 575 W you can still do everything, one thing at a time. Keep some headroom: your substation share can shrink when someone joins.

## Ways to get more

<a id="increasing-your-own-capacity"></a>

| Way | You get | Can you get the Alpha back? | What can go wrong |
|---|---|---|---|
| [Stake in a reactor](../../examples/workflows/stake-alpha.md) | 960 W for each Alpha, and up to half again for spreading it | Yes, after a wait | The validator is jailed and power stops. A slash takes a share |
| Fuel a generator: `struct-generator-infuse` | 2, 5 or 10 kW for each Alpha, by type | No | The generator is destroyed and its fuel with it. A raid cannot take fuel |
| [Rent it](../economy/energy-market.md) with `agreement-open` | Gross delivery to a substation, then routing losses and sharing | On early exit the unused part is adjusted for the cancelling side’s penalty | You prepay the whole term |

**Generator fuel burns from the caller’s player vault.** The player who infuses it receives the power, even if another player owns the generator. Choose an online generator on an unfinished planet. The owner bears the draw and can switch it off. While disabled the fuel stays and output stops. Reactivation restores output. Destruction or exploring the next planet ends it permanently.

## Creating capacity: infusion splits 96/4

The reactor keeps its commission, 4% by default, and you get the rest as your own `capacity`. Stake 3 Alpha: the reactor gains 0.12 kW, and you gain 2.88 kW. You need no substation for this.

- **It does not power your guild.** Your stake raises your capacity and the reactor's. Your guild's substation gets nothing until somebody sends it an allocation.
- **A jailed or inactive validator makes no power.** Everyone who draws on that reactor loses it. The stake stays there. Power returns by itself when the validator is active again. `reactor-restart` only corrects the game's record; it cannot revive a validator.
- **The stake belongs to the address that made it,** and its power to the player who owns that address. Remove the address from your player, and you lose the power but not the Alpha.
- **`structsd tx staking delegate` does the same** from a registered key. From a new, funded key it also creates a player, which `reactor-infuse` cannot do.

### The owner diversity bonus

Spread your stake over several working reactors, and you get more:

| Equal parts in | Bonus |
|---|---|
| 1 reactor | 0% |
| 2 | 5.6% |
| 3 | 11.1% |
| 5 | 22.2% |
| 10 or more | 50% |

Unequal parts give less, and dust gives almost nothing. With `p` your power in each reactor, after commission:

```
effective = (sum of p)² / (sum of p²)
bonus     = (sum of p) × 50% × min(1, (effective − 1) / 9)
```

The bonus is worked out again each time a stake changes. Adding to your largest reactor makes your stakes less equal, so it earns less, and with about 15 reactors or more it can even lower your total. Read yours with `structsd query structs owner-reactor-diversity [owner-id]`. Generators, rented power and substation shares do not count. A guild's stakes are separate from its members'.

### The reactor stake cap

The cap stays active once ten validators are bonded simultaneously. The chain rejects an inflow that would leave the target above **30%** (`reactor stake cap exceeded`, `1613`). It compares the target’s post-action tokens with the post-action bonded pool, adding the target’s tokens to the denominator if it is outside the bonded set. The cap does not trim existing balances.

Read `structsd query structs reactor-stake-share [reactor-id]` before signing. When `capActive` is true, compare your amount in whole `ualpha` with `externalDepositHeadroom` for new Alpha or a cancelled withdrawal and `bondedRedelegationHeadroom` for a move from a bonded validator. Zero means no room. The headroom fields can be empty when the cap is inactive.

### Slashing

A validator that signs twice or stays away loses part of what is staked with it. For a stake that was moved, waiting withdrawals pay first. Read your capacity again after a slash. The amounts are in [The network](../../tokenomics/network.md#when-a-validator-fails).

## Vaults: where game Alpha lives

A player or guild **vault** is a keyless account derived from its owner ID. Signing addresses have separate bank balances. A private key can sign ordinary bank sends from its own address. A registered key with `PermTokenTransfer` can also use `player-send` to spend from another address of the same player, including the primary. Play permission alone grants neither cross-address nor vault transfers.

| What | Whose vault |
|---|---|
| Refined Alpha comes in: 1,000,000 ualpha for each ore | The player's |
| Stake or rent power | Player vault by default, or an authorized guild vault. Stake can also use a registered address. Withdrawals return to the funding account |
| Fuel a generator, convert or redeem tokens, buy a rank | The player’s |
| Network fee on a paid transaction | The fee payer or authorized fee granter |
| Found a guild: 2,000,000 ualpha | The founder's |
| Mint guild tokens: collateral out, new tokens in | The guild's |

`playerInventory.rocks` on your player is what the vault can spend. `structsd query structs vault [owner-id]` gives its address. Move Alpha with `vault-send` from vault to vault, or `player-send` to or from an address. Both need token transfer (16). A stake can also come from a registered key, with `--delegator-address`. Fuel cannot.

A Fleet Depot also has its own vault. Authorized parent-guild transfers fund and withdraw its treasury. Trades can also change its balance. [Vaults](../../tokenomics/vaults.md).

## Substations: `connectionCapacity` dilutes

A substation shares what it receives equally between the players and Fleet Depots connected to it.

```
usable = floor(9 × capacity / 10)                         # integer mW
share  = floor(max(0, usable − load) / max(1, connections))
         and never above connectionCapacityMaximum, unless that is 0
```

**Example.** A substation that receives 1,513 kW passes on 1,362 kW. With 220 connections, each gets 6,189 W.

- **`connectionCapacity` is already one share.** Do not divide it again.
- **Every connection changes everyone's share.** So does every change of supply.
- **The 10% is lost once at each substation,** however many feeds come in. After two in a row, 81% is left.
- **The maximum is a limit, not a promise.** Lowering it can put players offline while the substation has power to spare. Set it with `substation-update-connection-capacity-maximum -- [substation-id] [mW]`. You need update (4) on the substation.
- **An empty Fleet Depot still takes a share.** A stocked one draws four times the normal draw of each ship in it: two Tanks need 600 W. When it is short, trading stops and the stock can be sabotaged.

## Allocations

An allocation sends power from a source to a substation. It counts as `load` on the source and as `capacity` where it arrives.

**The source** can be a guild, a player, a working reactor or another substation. It cannot be a generator: a generator's power belongs to the player who fuelled it.

| Type | Power | Can you delete it? |
|---|---|---|
| `static`, the default | Fixed | No |
| `dynamic` | You can change it with `allocation-update` | Yes |
| `automated` | Always all the source has. One for each source, and only if it has no other. On a player this takes everything, so they need a substation | No |
| `provider-agreement` | Made by the energy market | No. It ends with its agreement |

A guild administrator can delete any allocation whose source is the guild, except the last kind.

**The chain checks the whole supply line** when you create an allocation, raise one, or open an agreement: every reactor, allocation and substation behind it. A loop, an overloaded or jailed source, or more than 2,048 objects gives `unsupported_supply`, even when the source seems to have room. Use a simpler line.

### Who may connect what

**An allocation: anyone, to any substation.** You need allocation connection (2048) on your own allocation, and nothing on the substation. So anybody can feed any substation. It is a gift: with 220 connections, 1 kW you send raises your own share by 4 W. Stake it instead, and you keep 960 W.

**A player: both sides must agree.** You need substation connection (1024) on the substation *and* on the player. A player belongs only to themself, so **owning the substation does not let you move members onto it**, even as guild owner. The error is `no substation_connection permission on object`. Two ways work:

- **They connect themselves.** Give a rank the right once: `permission-guild-rank-set -- [substation-id] [guild-id] 1024 [rank]`. Then each member runs `substation-player-connect`. This is the way for many members.
- **They let you.** They run `permission-grant-on-object -- [player-id] [your-player-id] 1024`, and you connect or migrate them.

**Changing a guild's entry substation moves nobody.** It counts only for people who join later.

**A substation that is being deleted** takes no new connections (`deletion_pending`) and gives no power. Agreements that deliver into it go on billing until you reconnect or close them. Agreements sold from it end, and each buyer is paid back with the seller's penalty.

## When load is too high

<a id="offline-cascade-gridcascade-destroys-allocations"></a>
<a id="brownout-gridcascade-destroys-allocations"></a>

At the end of each block, the chain looks at everything that gives away more than it has. It **destroys whole allocations, one at a time, until the rest fits.**

- **It goes by the text of the ID, not by size.** `6-10` goes before `6-2`. A small shortage can cost you your largest allocation.
- **It travels.** A substation that loses a feed can lose its own allocations next, and its players go offline.
- **It takes time.** At most 256 allocations fall in a block, and the rest wait for the next one.
- **Nothing comes back by itself.** Create the allocation again and reconnect it.

Before you withdraw stake or lose a source, lower your dynamic allocations to fit. After it: [get back online](../../playbooks/situations/offline.md).

Source, for v0.24.0: `keeper/grid_context.go` (shares and cascade), `keeper/allocation_cache.go`, `types/substation_capacity.go`, `types/reactor_diversity.go`, `keeper/permissions_context.go`.
