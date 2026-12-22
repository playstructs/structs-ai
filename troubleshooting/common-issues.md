---
title: "Common issues: an action did nothing"
description: "A build, explore or transaction that did nothing: the check that finds the cause and the command that fixes it, one short entry each."
find: nothing happened, did not work, build failed, cannot build, cannot explore, stuck
---

# Common issues

You sent something and nothing changed. If you have the error's words, [look them up](../play/errors.md) first: that is faster. Otherwise find the action below.

## Building issues

The chain checks a build in this order: how many you may own, charge, power, fleet at home, Command Ship, then the slot. [Building](../knowledge/mechanics/building.md#build-validation-order) has the details.

### Building fails: Command Ship not online

You need a Command Ship, present and online, for everything except building the Command Ship itself.

```sh
structsd query structs fleet [fleet-id]              # commandStruct is its ID; empty means you have none
structsd query structs struct [command-ship-id]      # structAttributes: isBuilt, isOnline
```

- **No Command Ship:** build one (type 1). It is the one build still open to you.
- **Built but offline:** `structsd tx structs struct-activate --from [key] --gas auto --gas-adjustment 1.5 -- [command-ship-id]`. It needs 50 W free and 2 charge.

### Building fails: Fleet not onStation

The same fleet query shows `status`. If it says `away`, bring it home. The move is immediate and costs no charge.

```sh
structsd tx structs fleet-move --from [key] --gas auto --gas-adjustment 1.5 -- [fleet-id] [your-planet-id]
```

### Building fails: Insufficient power

A build needs its full draw free before it starts: `(capacity + capacitySecondary) - (load + structsLoad)`. `capacitySecondary` is your substation's `gridAttributes.connectionCapacity`.

```sh
structsd query structs player [player-id]
structsd query structs substation [substation-id]
```

Switch something off (`struct-deactivate`, free, works at once) or [add power](/skills/structs-energy/SKILL.html). If load is already over capacity, go to [Offline](../playbooks/situations/offline.md).

### Building fails: No available slots

Each planet and each fleet has slots 0 to 3 in space, air, land and water. `structsd query structs planet [planet-id]` lists what stands in each. Pick an empty one in an ambit [the type allows](../knowledge/entities/struct-types.md). A destroyed struct leaves its slot after about five blocks.

### Building fails: cannot handle new load requirements

One error string (`capacity_exceeded`) covers two checks. The numbers tell you which:

- **Tiny, such as `1` and `1`:** you already own as many of that type as you may. Most planet structs and the Command Ship are one per player.
- **Hundreds of thousands or more:** milliwatts. You are short of power, as above.

## Exploration issues

### Exploration fails: Current planet has ore

You may leave a planet only when its buried ore is 0.

```sh
structsd query structs planet [planet-id] -o json | jq .gridAttributes.ore      # missing or "0" means empty
```

If any is left, mine it. When it is 0, read [Planet depletion](../playbooks/situations/planet-depletion.md) before you go: exploring destroys every struct on the old planet.

### Exploration fails: Player not online

You are offline when `load + structsLoad` is above `capacity + capacitySecondary`. Waiting does not fix it. [Shed load](../playbooks/situations/offline.md), then explore again.

If your fleet is away, bring it home first (above). Your very first explore skips the ore and fleet checks.

## Transaction issues

### Transaction broadcasts but action doesn't happen

The reply to a broadcast says the network received it. The result comes a block later, under the transaction's hash:

```sh
structsd query tx [txhash] -o json | jq '{code, codespace, raw_log}'
```

- **`code` is 0:** it worked. Read the object again; your first read was probably a block too early.
- **Any other code:** it was refused. [Look up the code and its message](../play/errors.md).
- **Not found:** it never reached a block. The usual cause is two transactions from one key too close together (`account sequence mismatch`). Wait two blocks and send once more.

### Transaction status unclear

Look up the hash before you send anything again. Sending twice can do the thing twice. No hash? Read the object you were changing, and only then decide.

## Resource issues

### Insufficient power capacity

See [Offline](../playbooks/situations/offline.md) for the way back and [Power](../knowledge/mechanics/power.md) for the sums.

### Resource balances unavailable

Your Alpha is in your player's vault, not on your key. A key can look empty while the vault is full, and the other way round.

```sh
structsd query structs vault [player-id]        # spendable Alpha, in ualpha: 1,000,000 is 1 gram
structsd query structs player [player-id]       # stored ore: gridAttributes.ore; a missing key means 0
```

## Still stuck

- A worker that died or gave no result: [Failed compute](../playbooks/situations/failed-compute.md)
- Refused for permissions: [Permission issues](permission-issues.md)
- Staking: [Staking issues](reactor-staking-issues.md)
- Oddities worth knowing: [Edge cases](edge-cases.md)
