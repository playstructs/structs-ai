---
title: "Short of resources: find the bottleneck"
description: "Stuck without power, ore or Alpha? Find which one is short, then do the one thing that fixes it. No planet holds more ore than another."
find: no ore, out of ore, no alpha, broke, poor, stuck, cannot afford
---

# Short of resources

You are short of exactly one thing at a time. Find it, fix it, and the next one shows itself.

```bash
scripts/assess.sh [player-id]                          # power, stored ore, charge
structsd query structs planet [planet-id]              # gridAttributes.ore is buried ore
structsd query structs player [player-id]              # playerInventory.rocks is your Alpha, in ualpha
```

| Short of | You see | Do this |
|---|---|---|
| **Power** | A rig will not switch on, or you are offline | Run one rig at a time: 575 W covers you, your Command Ship and one rig. On v0.24.0 each rig stops drawing when its step lands. Still short? [Join a guild with more power for each member](../../guilds/index.md). It is free |
| **Buried ore** | Your planet's ore is 0 | Finish refining, then [explore the next planet](planet-depletion.md). It always has 5 ore |
| **Stored ore** | The Refinery will not switch on | Mine. On v0.24.0 that is three daily steps in a row for one ore |
| **Alpha** | You have ore but an empty vault | Refine, and guard the ore until it pays. On v0.24.0 that is six daily steps in a row for one gram |
| **Charge** | An action is refused although everything else is fine | Wait. One charge comes back every block, about 1.5 seconds |

## What does not help

- **Looking for a better planet.** Every planet starts with 5 ore. There is no richer place to find.
- **More rigs.** One Extractor and one Refinery is the limit for a player.
- **Burning Alpha in a generator.** The smallest needs 500 W free before it makes any, and the fuel never comes back. [Stake it](../../tokenomics/energy.md) instead: you can take it out again.
- **Renting power at a price you have not worked out.** [Check the whole price](../../tokenomics/providers.md) first.

## Raiding when you have nothing

A raid can bring in ore faster than your own Extractor, and with no ore at home you have nothing to lose by leaving. You still need a fleet that survives the trip and a target whose guard is down. [Find one](../../awareness/opportunity-identification.md#ore-that-nobody-is-guarding), check your [approval](../../SAFETY.md), and remember that stolen ore is still ore. On v0.24.0, each one takes six days to make safe.
