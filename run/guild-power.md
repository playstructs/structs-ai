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

Agree a target with the members. Can they run two rigs at once, or one at a time? Count **every connection**, including an empty Fleet Depot. Check the cap first. If it is positive and below the target, more input cannot solve the problem. In mW, the minimum total feed for an open station is `ceil(10 × (station load + connections × target) / 9)`. Subtract confirmed feeds and round any remaining purchase up to whole rate bundles.

**Twenty players and an empty depot.** At {% include fact.html id="F.reactor.commission" %} commission, 25 Alpha on an eligible reactor yields 24 kW before diversity. Suppose the guild can allocate that entire amount to an uncapped station with no outgoing load. At {% include fact.html id="F.substation.passthrough" %} it delivers 21,600 W. Twenty players get 1,080 W each. Adding the depot cuts **everyone** to 1,028.571 W, below the {% include fact.html id="F.power.onboarding" %} target.

One extra 1 kW bundle gives 1,071.428 W each. Two give 1,114.285 W. At 1 ualpha per bundle per block for 50,000 blocks, two cost **100,000 ualpha (0.1 Alpha)** upfront. A standalone agreement within the free gas allowance incurs no network fee. Confirm terms and delivery, then inspect the connected players and depot. If they only need one rig at a time, consider leaving the funds in reserve.

Verify `owner-reactor-diversity`, eligible supply, current commitments and remaining usable primary capacity before allocating. Secondary power from a station is for consumption.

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

Take `floor(incoming × 9 / 10)` in mW, subtract outgoing load, clamp at zero, divide by the connected players **and depots** and round down. Apply the connection maximum if nonzero. A closing station supplies zero. Compare `gridAttributes.connectionCapacity` with the projected share for the next connection. A [new player's first hour](../new/hour-1.md) depends on the share **after** joining.

A member can move themselves: `substation-player-connect -- [substation-id] [player-id]` needs substation connection (1024) on the substation and on the player, and players hold every permission on themselves. To let members connect to your substation without asking, grant the bit to a guild rank: `permission-guild-rank-set -- [substation-id] [guild-id] 1024 [rank]`.

## When it overloads

Load can exceed capacity for a while — an allocation shrinks or disappears mid-block. At the end of each block the grid cascade destroys outgoing allocations from any object over capacity, within a per-block budget, until each fits; whatever it does not reach waits for the next block. **It destroys whole allocations, not part of one.** In a test, a source 4.6 kW over its capacity lost its whole 12 kW allocation, not the smaller 7 kW one, and the members' share fell by two thirds. A destroyed allocation does not come back: create it again and reconnect it. Before you withdraw stake, lower your allocations to fit with `allocation-update` (dynamic ones only). Members' shares shrink as feeds disappear, and members whose load no longer fits go offline (they cannot act until they shed load).

**Watch** `structsd query structs substation [substation-id]`, `allocation-all-by-destination` and `allocation-all-by-source`. For each player verify that `load + structsLoad` fits `usablePrimaryCapacity` plus the station's `gridAttributes.connectionCapacity`. A stocked depot needs four times each hull's passive draw.

---

Related: [Run a reactor](reactor-node.md) · [energy, in depth](../knowledge/mechanics/energy.md) · [structs-energy skill](../skills/structs-energy/SKILL.md) · [structs-guild skill](../skills/structs-guild/SKILL.md) · [Run](index.md)
