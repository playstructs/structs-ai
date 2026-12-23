---
title: "Power your guild's members"
description: "Fund a source, allocate it, build a substation, set it as the entry substation, and watch the load."
permalink: /run/guild-power
---

<!-- In a clone, read md/run/guild-power.txt: this page with its numbers and rules filled in. -->

# Power a guild

A new guild member has no Alpha and no power of their own. Their first power is the guild's: a share of a **substation** fed by **allocations** from a reactor, a guild or a player. This runbook builds that path end to end. In the Codex this is the [Alpha Relay Web](../world/index.md): a capital reactor powering the worlds of its guild.

{% include rule.html id="R.guild.entry-substation" title="How members get connected" kind="law" %}

{% include rule.html id="R.grid.infusion-not-substation" title="A common mistake" kind="warn" %}

## Size it first

For members with no power of their own: **members × {% include fact.html id="F.power.onboarding" %} ÷ 0.9** (the substation passes on {% include fact.html id="F.substation.passthrough" %}) is what the substation must receive. Twenty members: 20 × 1,075 W ÷ 0.9 ≈ 23.9 kW. If that comes from the guild's own reactor infusion, the infuser keeps {% include fact.html id="F.reactor.commission" %} less than it stakes (96%), so stake about 23.9 ÷ 0.96 ≈ 24.9 kW, roughly 25 grams of Alpha ({% include fact.html id="F.energy.unit" %}). Members who power themselves need less; shares are always equal, and a connection cap (step 6) only sets the most each can get while few are connected.

**Check the stake cap before a large infusion:** `structsd query structs reactor-stake-share [reactor-id]`. Once 10 validators are bonded, a reactor cannot grow past {% include fact.html id="F.reactor.stake_cap" %} of bonded stake, and the infusion is rejected with `1613`; spread across reactors if needed (and earn the diversity bonus).

## The path

**Fund the guild's vault first.** `--owner-id=[guild-id]` spends the guild's vault, and a new guild's vault holds its own token and no Alpha: `structsd tx structs vault-send --from [key] --gas auto --gas-adjustment 1.5 -- [your-player-id] [guild-id] [amount]ualpha`.

| # | Step | Command | Permission (bit) |
|---|---|---|---|
| 1 | **Fund a source.** Infuse a reactor for the guild's own capacity. | `structsd tx structs reactor-infuse --owner-id=[guild-id] --from [key] --gas auto --gas-adjustment 1.5 -- [validator-address] [amount]ualpha` | token infuse (32) on the guild |
| 2 | **Allocate it.** Static (fixed power), dynamic (adjustable) or automated (all of the source's capacity, resizing itself). | `structsd tx structs allocation-create --allocation-type automated --from [key] --gas auto --gas-adjustment 1.5 -- [source-id] [power]` | source allocation (256) on the source |
| 3 | **Create the substation** from that allocation. No Alpha, no charge — only gas. | `structsd tx structs substation-create --from [key] --gas auto --gas-adjustment 1.5 -- [owner-id] [allocation-id]` | allocation connection (2048) on the guild and on the allocation |
| 4 | **Add more feeds** (optional). | `structsd tx structs substation-allocation-connect --from [key] --gas auto --gas-adjustment 1.5 -- [allocation-id] [substation-id]` | allocation connection (2048) on the allocation |
| 5 | **Make it the entry substation**, so joining members land on it. | `structsd tx structs guild-update-entry-substation-id --from [key] --gas auto --gas-adjustment 1.5 -- [guild-id] [substation-id]` | guild substation update (65536) on the guild and substation connection (1024) on the substation |
| 6 | **Cap each member's share** (optional; 0 means no cap, values in mW). | `structsd tx structs substation-update-connection-capacity-maximum --from [key] --gas auto --gas-adjustment 1.5 -- [substation-id] [maximum]` | update (4) on the substation |

{% include rule.html id="R.grid.allocation-source" title="What can feed an allocation" kind="warn" %}

Notes on each step:

- **Automated allocations** take the source's whole capacity and ignore `[power]`. A source can have only one, and only while it has no other load (`cannot have automated allocation with other allocations in place`); a guild or player source also needs its full usable capacity available (`unsupported_supply`).
- **A guild-sourced allocation is controlled by the guild**, and guild-owned objects follow the guild's current owner and rank permissions rather than a personal grant.
- **The entry substation cannot be cleared**, only changed. Sending an empty value returns code 0 and changes nothing. Changing it affects new members only; move existing members with `substation-player-migrate -- [substation-id] [player-id,player-id2,...]`, which needs substation connection (1024) on the substation and on each player.
- **Joining a guild that has no entry substation disconnects the member** from their current substation. Automatic signup fails outright. Set the entry substation before you recruit.

## What each member gets

A member's share is the substation's usable capacity — {% include fact.html id="F.substation.passthrough" %} of what it receives — minus the substation's own load, divided by the number of connected players, then capped by the connection maximum. That share is the member's `capacitySecondary`, which is exactly the number a [new player's first hour](../new/hour-1.md) depends on. For four members to each power the first-hour structs ({% include fact.html id="F.power.onboarding" %} each, if they have no power of their own), the substation needs to receive about 4.8 kW.

A member can move themselves: `substation-player-connect -- [substation-id] [player-id]` needs substation connection (1024) on the substation and on the player, and players hold every permission on themselves. To let members connect to your substation without asking, grant the bit to a guild rank: `permission-guild-rank-set -- [substation-id] [guild-id] 1024 [rank]`.

## When it overloads

Load can exceed capacity for a while — an allocation shrinks or disappears mid-block. At the end of each block the grid cascade destroys outgoing allocations from any object over capacity, within a per-block budget, until each fits; whatever it does not reach waits for the next block. **It destroys whole allocations, not part of one.** In a test, a source 4.6 kW over its capacity lost its whole 12 kW allocation, not the smaller 7 kW one, and the members' share fell by two thirds. A destroyed allocation does not come back: create it again and reconnect it. Before you withdraw stake, lower your allocations to fit with `allocation-update` (dynamic ones only). Members' shares shrink as feeds disappear, and members whose load no longer fits go offline (they cannot act until they shed load).

**Watch:** `structsd query structs substation [substation-id]` · `structsd query structs allocation-all-by-destination [substation-id]` · `structsd query structs allocation-all-by-source [source-id]` · each member's `structsd query structs player [player-id]`: `load + structsLoad` must stay within `capacity` plus the substation's `gridAttributes.connectionCapacity`.

---

Related: [Run a reactor](reactor-node.md) · [energy, in depth](../knowledge/mechanics/energy.md) · [structs-energy skill](../skills/structs-energy/SKILL.md) · [structs-guild skill](../skills/structs-guild/SKILL.md) · [Run](index.md)
