---
title: "Raid: story, rules, moves, data, machine"
description: "Raids at every depth: why ore is the prize, what makes a planet raidable, the raid commands, the raid events, and how the raid clock works."
permalink: /raid/
redirect_from:
  - /examples/gameplay-combat-bot
  - /examples/gameplay-combat-bot.html
---

<!-- In a clone, read md/raid/index.txt: this page with its numbers and rules filled in. -->

# Raid

<p class="cx-label">WAR · ACTION ON A PLANET (<code>2-</code>) BY A FLEET (<code>9-</code>)</p>

**A raid sends your fleet to another player's planet to take their stored ore. It is the only way ore changes hands by force, and the only thing a raid can take.** This page reads at five depths; stop at the one you need.

<nav class="cx-depths" aria-label="Depth">
  <a class="story" href="#story">STORY</a>
  <a class="rules" href="#rules">RULES</a>
  <a class="moves" href="#moves">MOVES</a>
  <a class="data" href="#data">DATA</a>
  <a class="machine" href="#machine">MACHINE</a>
</nav>

## Story

1. **Someone mines ore.** Ore in the ground is safe. Mined ore is not, until it is refined into Alpha, which takes six daily steps.
2. **You send your fleet to their planet.** One fleet at a time can raid it. While you are away, your own planet is open too.
3. **Their shields have to be down.** Shields are up while their Command Ship is home and on. So wait until it leaves, or shoot it.
4. **You find a proof.** The clock starts when the shields drop. A bigger shield number makes the proof take longer: 18 blocks at 25, 96 blocks at 212.
5. **You take all of it.** The ore is yours, and your fleet goes home by itself. If their Command Ship comes back first, you get nothing.

## Rules

{% include rule.html id="R.raid.loot" title="What a raid takes" kind="law" %}

{% include rule.html id="R.raid.gate" title="When a raid can complete" %}

<div data-tool="gate"><p><strong>Can your planet be raided now?</strong> In a browser, this checks your own planet. By hand: a planet can be raided while its owner's fleet is away, or while their Command Ship is offline or missing.</p></div>

- A visitor blocks mining and refining **submissions** and personal depot trades. You can activate eligible rigs and keep computing. The original deadlines continue. Recheck each challenge and the available ore when the visitor queue clears.
- Shields go back up the moment the Command Ship is home and on. A player who is offline can still have a Command Ship that is on. Destroying the visiting Command Ship returns its fleet home.
- An active planet with zero buried ore can still be raided. When the owner explores, the planet completes and visitors return home.
- In Sector Blitz, successful raids between players in different guilds can earn coverage and claims. See [contests](../knowledge/mechanics/contests.md).

The visiting fleet's `raid-work` says when a proof can first land: 18 blocks after the shields drop at a shield of 25, and 96 blocks at 212. A defender can change that by adding or losing shields. See [defense](../knowledge/mechanics/defense.md#read-the-response-window-in-blocks).

> **Is the network on v0.23.0?** `scripts/preflight.sh` tells you. That release has no `raid-work`, `build-work` or `--proof-only`. Read `planetAttributes` on the planet instead: `blockStartRaid` is 0 while the shields hold, and otherwise the block the raid clock started. `planet-raid-compute` then finds the proof and sends it itself, so get your yes before you launch it.
{: .cx-note }

## Moves

Moving a fleet and submitting a proof are signed actions. Get approval first unless your [standing orders](../SAFETY.md) already cover them.

**Move your fleet to the target**

```bash
structsd tx structs fleet-move --from [key-name] --gas auto --gas-adjustment 1.5 -- [fleet-id] [destination-planet-id]
```

**Check the work it needs.** This only reads.

```bash
structsd query structs raid-work [fleet-id]
```

**Find a proof without signing.** Then submit it yourself.

```bash
structsd tx structs planet-raid-compute --proof-only -- [fleet-id]
structsd tx structs planet-raid-complete --from [key-name] --gas auto --gas-adjustment 1.5 -- [fleet-id] [proof] [nonce]
```

**Or let one worker find it and submit it.** It signs when it finishes, so it needs its approval before it starts.

```bash
structsd tx structs planet-raid-compute --from [key-name] --gas auto --gas-adjustment 1.5 -y -- [fleet-id]
```

**Defend.** Put a ship in front of your Command Ship.

```bash
structsd tx structs struct-defense-set --from [key-name] --gas auto --gas-adjustment 1.5 -- [defender-struct-id] [command-ship-id]
```

[Every raid command](/reference/commands/combat), with its arguments and checks.

**Find a target.** `node scripts/open-planets.mjs [your-player-id]` lists every planet a raid could finish on now, richest first. It takes about 15 seconds and needs no key. In a browser, the Lab's [War board](/lab/#war) does the same.

Then scout one: `scripts/scout.sh [planet-id]` gives a go/no-go from the target's Command Ship and fleet status. A `GO` is a hypothesis; re-scout right before committing work. Under attack yourself: [under attack](../playbooks/situations/under-attack.md). Full procedures: [structs-combat](../skills/structs-combat/SKILL.md).

## Data

- Is a raid live on a planet? `structsd query structs planet [planet-id]`: a non-empty `locationListStart` means a fleet heads its raid queue.
- Raid events arrive as `raid_status` on {% include fact.html id="F.grass.planet_subject" %}, with `detail.status` one of: {% include fact.html id="F.grass.raid_statuses" %}. The raid clock starts with `block_raid_start`; shield changes arrive as `shield_change` ([event schemas](../api/streaming/event-schemas.md)).
- Watch your own planet: `node scripts/watch-defense.mjs 'structs.planet.[planet-id].*'`.
- Raid history and stats live in the guild webapp's analytics ([api/webapp](../api/webapp/analytics.md)).

## Machine

`MsgPlanetRaidComplete` checks the visiting fleet’s identity and front position, the raider’s power and authority, the defender’s current home and Command Ship, and the current proof target. A waiting job has a challenge but no legal target. Closed, queued and invalid jobs have no usable challenge. A promoted fleet needs its own challenge even if the start height carries over.

For an eligible job compare the unsigned score with the current inclusive `limit`. Recheck challenge bytes, which appear as base64 in query JSON and hex in proof-only output. A successful raid takes all stored ore at that block, including zero, and returns the fleet automatically. Confirm the committed transaction, `raidSuccessful` and `EventOreTheft`. See [raid mechanics](../knowledge/mechanics/combat.md#what-a-raid-does).
