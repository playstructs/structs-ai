---
title: "Spot opportunities worth taking"
description: "Four openings to look for in Structs, the reads that show each one, the sum that says whether it pays, and what it costs you to try."
find: opportunity, target, find a target, who can i raid, cheap power
---

# Spot opportunities

Look for these once you are online, unvisited, and today's steps are done. Each has a test. If it fails the test, it is not an opening.

## Ore that nobody is guarding

**Test:** the owner holds stored ore, and their fleet is away or their Command Ship is offline or gone.

```bash
node scripts/open-planets.mjs       # exposed planets with stored ore
scripts/scout.sh [planet-id]        # ore, fleet, Command Ship, defenders, and a verdict
```

In Structs Desktop: `valid_targets {near}`, then `scout {location_id}`.

- **An owner who has not played for weeks is not an easy target.** A Command Ship that is on keeps guarding with nobody there.
- **A guarded planet needs a siege.** You destroy the Command Ship first. `simulate {attacker, target}` shows what each shot would do.
- **The cost is your own guard.** Your ore is open for as long as your fleet is away, so refine first or hold none.

Then read [Raid](../raid/index.md) and get the [approval](../SAFETY.md) it needs.

## Power priced below staking

**Test:** the offer costs less than you would lose by locking up the same Alpha in a reactor. Remember that staked Alpha comes back and rent does not.

```bash
structsd query structs provider-all
```

Work out the price for a kilowatt for a day from the offer's rate **and** its `rateCapacity`. Two offers with the same rate can differ a million times over. [Providers](../tokenomics/providers.md) has the sum and a calculator, and `market` in Desktop lists what is on sale. **Check that the provider has been there a while:** if its supply fails, so do you.

## A guild that gives you more

**Test:** its power per member beats what you have now, and it lets you join.

The [guild directory](../guilds/index.md) reads every guild's members and power live. A big guild with a full substation can give you less than a small one. Moving also changes where your power comes from, so check that you stay online on the new share.

## A guild token worth more than its price

**Test:** the Alpha behind each token is more than you would pay for it, and you would trust the guild not to print more.

[Guild tokens](../tokenomics/guild-tokens.md) shows the backing for each one. A guild can dilute its own token at any time.

## What is not an opening

- **Unclaimed planets.** There are none. Each `planet-explore` makes a new planet with 5 ore for whoever explores, so you never race anyone for one.
- **A richer planet.** They all start the same.
- **A weak shield on its own.** The shield number sets the work range. A clock requires a front visitor and shields down. Check your fleet’s `raid-work` after arrival.

## Before you commit

1. Will you have the power, and the charge, when it lands?
2. What do you leave open at home?
3. Does it need your operator's yes?

Then [set priorities](priority-framework.md). An opening never outranks a threat.
