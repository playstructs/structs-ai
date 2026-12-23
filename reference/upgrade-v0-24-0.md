---
title: "The v0.24.0 upgrade"
description: "What changes when the Structs network moves to structsd v0.24.0, when that happens, and what every player has to do before and after."
find: whats new, latest update, new version, what changed, network update, patch, v0.24
permalink: /reference/upgrade-v0-24-0
---

# The v0.24.0 upgrade

The network is due to move from structsd v0.23.0 to v0.24.0 on 23 December 2026, at block 4,796,000, if [proposal 10](https://public.testnet.structs.network/cosmos/gov/v1/proposals/10) passes. That changes how mining, refining, building and raiding are proved, and it switches every Extractor and Refinery off. **If you have not played since, do the four steps under [After it](#after-it).**

<div data-tool="upgrade"><p><strong>Is it live?</strong> In a browser, this counts down to the upgrade block. By hand: <code>scripts/preflight.sh</code> prints the version the network runs.</p></div>

| | |
|---|---|
| Voting ends | 23 December 2026, 16:44 UTC |
| Upgrade block | 4,796,000. If the vote passes, about 22:35 UTC on 23 December 2026 at the pace blocks had on the 22nd |
| At that block | The chain stops until enough validators run v0.24.0. Expect a pause |

**Do you run a node, a validator or a Guild Stack?** Your steps are different, and most come before the block: [Guild Stack](../knowledge/infrastructure/guild-stack.md#upgrades) · [validators](../run/reactor-node.md#4-upgrades).

## After it

1. **Install the new release.** [structsd-install](/skills/structsd-install/SKILL.html) picks the one the network runs. An older `structsd` makes proofs the chain refuses.
2. **Switch your rigs back on.** `struct-activate` on the Extractor, then on the Refinery once you hold ore. Each costs 2 charge and needs 500 W free while its step is under way. Until you do, they earn nothing. The Lab's autopilot does this for you while its page is open.
3. **Fetch every challenge again** with `build-work` or `raid-work`. Stop the workers you started before the upgrade, including any still waiting in `scripts/wait-blocks.sh` (`pgrep -fl 'structsd|wait-blocks'` lists them; stop only your own). Throw away their proofs.
4. **Come back every day.** See the [production skill](/skills/structs-production/SKILL.html).

## Before the upgrade

1. **Refine the ore you hold.** It carries over, but refining slows from hours to six days a gram, and stored ore is what a raid takes.
2. **Finish any build or raid whose proof is nearly ready.** The build itself carries over. A proof you found but have not sent does not.
3. **Stop hashing workers just before the block.** Whatever they find will be refused.

## What changes

| | Before (v0.23.0) | After (v0.24.0) |
|---|---|---|
| Mine 1 ore | One proof, hours after the last | One step a day, 3 days in a row |
| Refine 1 Alpha | One proof, hours after the last | One step a day, 6 days in a row |
| A missed day | Costs nothing | Starts the count again |
| A rig's 500 W | Drawn for as long as it is on | Drawn only while a step is under way |
| When a day ends | There are no days | 00:00 UTC, for everyone |
| Work in a step | Falls as the job ages | Always 600 million tries on average, a minute or so on a laptop |
| Build and raid proofs | Text, counted in leading zeros | 32 bytes, scored against a limit. The CLI asks for them with `build-work` and `raid-work` |
| Command Ship build | Work range 200 | Work range 160, so it is ready sooner |
| Raid work range | The planet's shield | The shield, but its part between 25 and 225 counts for three quarters, so most raids take less |
| Selling power | Priced per milliwatt | Priced per bundle you choose, so a sensible price exists. [Providers](/tokenomics/providers) |
| Settings by vote | Possible for some | Only a new release can change a rule |

Ore, Alpha, planets, structs, build progress, the raid queue, agreements and their prices all carry over.

## Which tools are ready

| Tool | On v0.24.0 |
|---|---|
| `structsd` v0.24.0 | Yes. It is the reference |
| [The Lab](/lab/) | Yes. It asks the network which version it runs and uses that version's proofs. Tested on a private v0.24.0 chain |
| Your own client | Needs the new proofs. The formats are in [Work queries](/knowledge/mechanics/hashing.html) and [Production](/api/queries/production) |

If you play through another app, check that it has an update before you rely on it to mine, build or raid.

## If the vote fails, or the date moves

Nothing changes until the upgrade block. These docs describe v0.24.0 and mark what differs: start with [versions](/reference/commands/#versions), and use [Hour 1's steps for v0.23.0](/new/hour-1#on-v0230-steps-5-and-6).
