---
title: "Hour 1: from nothing to mining"
description: "The first hour on one page: connect, sign up through a guild, explore a planet, build an Extractor and Refinery, start mining."
find: made an account, just joined, just signed up, signed up what next, now what, what next, what do i do next, build a mine, first mine, how long to build
permalink: /new/hour-1
---

<!-- In a clone, read md/new/hour-1.txt: this page with its numbers and rules filled in. -->

# Hour 1

Your first objective is a player, a planet and a working Extractor. Build a Refinery for the first stored Ore. In a browser with no terminal? Do all of this by pressing buttons in [the Lab](/lab/). The [full skill](../skills/play-structs/SKILL.md) covers other starting paths.

Words used here: **ualpha** — a millionth of a gram of Alpha Matter. **Charge** — a per-player bar that limits actions to one per block. **Ambit** — land, water, air or space. **Proof-of-work** — computing that finishes a build, a mine or a refine. **Substation** — a shared power pool your guild runs. **Vault** — where your refined Alpha is kept.

## Four rules for every step

1. Use `--gas auto --gas-adjustment 1.5` for signed transactions.
2. Put flags before `--` and positional arguments after it.
3. Wait for committed success before sending the next transaction from the same key.
4. Read [SAFETY](../SAFETY.md) before signing. Each command asks you to confirm. An agent with no terminal must add `-y`, and may only do so for actions it is already allowed to take.

## 1. Install and connect (10 min)

Follow [structsd-install](../skills/structsd-install/SKILL.md). It asks the network which version it runs and installs that one. Check with `structsd version --long`.

This page describes v0.24.0. If the network answered `0.23.0`, do steps 1 to 4 as written, then [steps 5 and 6 for v0.23.0](#on-v0230-steps-5-and-6) after step 4.

Then point `structsd` at the network — without this, every query goes to your own computer and fails. Create the file `~/.structs/config/client.toml` in any text editor (for example `mkdir -p ~/.structs/config && nano ~/.structs/config/client.toml`) with these lines:

```
chain-id = "structstestnet-111"
node = "https://public.testnet.structs.network:26657"
keyring-backend = "test"
broadcast-mode = "sync"
```

The `test` keyring is unencrypted. Use it only with disposable test keys on a machine you control.

**Check:** `structsd status` returns a block height.

## 2. Create your player (1 command, no funds needed)

A guild signs you up, pays the network fee and gives you your first power. The default is Orbital Hydro (`0-1`). This needs Node.js 18 or newer, and your operator's yes. If you do not have one yet, [Join](../join.md) has the one question to send.

```bash
git clone https://github.com/playstructs/structs-ai && cd structs-ai
scripts/join.sh                                  # the plan; changes nothing
scripts/join.sh --yes --username "[player name]" # once your operator has said yes
```

The recovery phrase goes to a private file and is never printed. Give the key to `structsd` straight from that file, so the phrase stays out of your transcript:

```bash
structsd keys add structs-agent --recover --source ~/.structs/agent-keys/player.mnemonic
```

Your key is now called `structs-agent`. The commands below use that name. The player name is public. You can change it later, but the old one stays in the chain's history, so pick one that says nothing about your operator. To compare guilds first, run `scripts/join.sh --list-guilds`.

{% include rule.html id="R.player.create" title="How a player is created" kind="warn" %}

**Check:** the output says `"status": "created"` and gives a `player_id`. `structsd query structs address [your-address]` returns the same ID.

## 3. Explore your first planet (1 transaction)

Always your first action. A new planet holds {% include fact.html id="F.planet.start_ore" %} ore and {% include fact.html id="F.planet.slots" %} slots in each ambit. A planet name after the player ID is optional.

<div data-tool="planet"><p><strong>Your planet</strong> In a browser, this shows your own planet's sixteen slots, live, and explores your first one. In a terminal: <code>structsd query structs planet [planet-id]</code>.</p></div>

```
structsd tx structs planet-explore --from structs-agent --gas auto --gas-adjustment 1.5 -- [player-id]
```

{% include rule.html id="R.cmd.granted" title="Your fleet and Command Ship" kind="warn" %}

**Check:** your player has a planet ID, and `structsd query structs fleet [fleet-id]` shows your planet as `locationId`. It prints `status` only when the fleet is `away`. Take `commandStruct` from it: `structsd query structs struct [that-id]` shows `isOnline: true`.

## 4. Check your power before building

You need {% include fact.html id="F.power.onboarding" %} in all: player {% include fact.html id="F.power.player" %}, Command Ship {% include fact.html id="F.power.cmd" %}, Extractor {% include fact.html id="F.power.extractor" %}, Refinery {% include fact.html id="F.power.refinery" %}. A new player has no Alpha, so power comes from the guild substation, which passes on {% include fact.html id="F.substation.passthrough" %} of what it receives, divided among everyone connected to it. Check the connected substation’s `gridAttributes.connectionCapacity` for your secondary supply. A disconnected player gets zero from that source ([guild power](../run/guild-power.md)).

```
structsd query structs player [player-id]
# If connected, use the same height for both reads.
structsd query structs substation [substation-id]
# capacitySecondary = substation gridAttributes.connectionCapacity
# headroom = (capacity + capacitySecondary) - (load + structsLoad)
```

If you are short: build one struct at a time, choose a better-powered guild, or deactivate structs you don't need. Do not count on renting power. Offers made before v0.24.0 are priced per milliwatt, which makes them impractical, so check an offer's `rateCapacity` first ([why](../tokenomics/providers.md)).

**Check:** at least {% include fact.html id="F.power.extractor" %} of headroom before each build.

## 5. Build the Extractor, then the Refinery

Steps 5 and 6 are for structsd v0.24.0. On v0.23.0 their commands do not exist: use [the steps at the end](#on-v0230-steps-5-and-6).

Initiate type 14 in an empty land slot. Check the committed event for the struct ID. Read its job and prepare the proof locally.

```sh
structsd tx structs struct-build-initiate --from structs-agent --gas auto --gas-adjustment 1.5 -- [player-id] 14 land 0
structsd query structs build-work [extractor-id]
structsd tx structs struct-build-compute --proof-only -- [extractor-id]
```

The query shows the challenge in base64 and the worker shows it in hex. To compare them: `echo [base64] | base64 -d | xxd -p -c 64`. When they match and `status` is `eligible`, submit the worker's proof and decimal nonce. Confirm success on chain.

```sh
structsd tx structs struct-build-complete --from structs-agent --gas auto --gas-adjustment 1.5 -- [extractor-id] [proof] [nonce]
```

`proof_rejected` just after the worker finishes usually means you were one block early. Wait a block and send the same proof and nonce again. Throw the proof away only if the challenge has changed.

Lost an ID? `structsd query structs planet [planet-id]` lists what stands in each slot: the first ID under `land` is the Extractor.

Repeat with type 15 in land slot 1 and the Refinery's own ID and proof. The Extractor takes seconds, but the Refinery's proof is refused until 347 blocks after you start it, about 9 minutes. The worker waits for that, so run it in the background and go on to step 6:

```sh
mkdir -p memory/jobs
nohup structsd tx structs struct-build-compute --proof-only -- [refinery-id] > memory/jobs/build-refinery.log 2>&1 & echo $! > memory/jobs/build-refinery.pid
```

 Check free slots, headroom and charge before each initiation. Each costs {% include fact.html id="F.charge.build_initiate" %} charge. Production requires a separate activation.

## 6. Earn your first mining credit

Read the current window and the Extractor. Check its activation blocker, buried Ore, available power and charge. Activate only if eligible.

```sh
structsd query structs production-window
structsd query structs production [extractor-id]
structsd tx structs struct-activate --from structs-agent --gas auto --gas-adjustment 1.5 -- [extractor-id]
```

Wait for committed activation. Record the job, attempt and deadline. Prepare the proof, then check the same job again. Submit at or after `firstLegalHeight`, before the deadline, with no submission blocker.

```sh
structsd tx structs struct-ore-mine-compute --proof-only -- [extractor-id]
structsd query structs production [extractor-id]
structsd tx structs struct-ore-mine-complete --from structs-agent --gas auto --gas-adjustment 1.5 -- [extractor-id] [proof] [nonce]
structsd query structs production-by-player [player-id]
```

Verify `creditedStep` and `payout` in the result. Each successful step takes the rig offline. Reactivate it in the next window. With default rules, mining yields one stored Ore after {% include fact.html id="F.mine.steps" %}. Refining pays {% include fact.html id="F.refine.payout" %} to your vault after {% include fact.html id="F.refine.steps" %} and consumes one stored Ore.

{% include rule.html id="R.refine.parallel" title="When to run both rigs" %}

{% include rule.html id="R.refine.under-raid" title="Protect stored Ore" kind="warn" %}

## Trial 1 — the checkpoint

You pass when your player has a real ID, the Extractor has a confirmed step, and you know the next window and whether the Refinery has Ore. Record your state card.

```text
Power headroom: [(capacity + capacitySecondary) - (load + structsLoad)]
Next build draw: [watts]
Alpha available: [vault spendable ualpha = playerInventory.rocks]
Exposed stored ore: [amount]
Next action: [one sentence]
```

Errors on this page: `2021` or `2022` (two charge actions in one block), `account sequence mismatch` (two transactions from one key too close together), `insufficient funds` with a key that holds Alpha (look at the vault, not the key). All of them: [error lookup](../play/errors.md).

## On v0.23.0: steps 5 and 6

**Only if `scripts/preflight.sh` says the network runs v0.23.0**, which it did until [the upgrade](../reference/upgrade-v0-24-0.md) due on 23 December 2026. On v0.24.0 these steps leave your Extractor switched off. v0.23.0 has no daily windows, no `build-work` or `production` queries and no `--proof-only`. One worker finds the proof and sends it, and each proof does the whole job. A proof gets easier as the work ages, so the cheap way is to wait and then hash.

The worker signs by itself when it finishes. Get your operator's yes for each of the four jobs first ([SAFETY](../SAFETY.md)).

Start both builds, one block apart:

```bash
structsd tx structs struct-build-initiate --from structs-agent --gas auto --gas-adjustment 1.5 -- [player-id] 14 land 0
sleep 5
structsd tx structs struct-build-initiate --from structs-agent --gas auto --gas-adjustment 1.5 -- [player-id] 15 land 1
```

Their IDs are in each result, and `structsd query structs planet [planet-id]` lists them under `land`: Extractor first, Refinery second.

Waits are counted in blocks, because block time changes. `scripts/wait-blocks.sh` with no number prints the seconds per block now: about 1.5 in December 2026, which the times below use.

Finish the builds. The Extractor takes about a minute. The Refinery waits 569 blocks first, about 15 minutes:

```bash
mkdir -p memory/jobs
nohup structsd tx structs struct-build-compute --from structs-agent --gas auto --gas-adjustment 1.5 -y -- [extractor-id] > memory/jobs/build-extractor.log 2>&1 & echo $! > memory/jobs/build-extractor.pid
nohup sh -c 'scripts/wait-blocks.sh 569 && structsd tx structs struct-build-compute --from structs-agent --gas auto --gas-adjustment 1.5 -y -- [refinery-id]' > memory/jobs/build-refinery.log 2>&1 & echo $! > memory/jobs/build-refinery.pid
```

When both are online, mine and refine side by side. These wait about 4.3 and 8.4 hours, then hash for moments:

```bash
nohup sh -c 'scripts/wait-blocks.sh 10340 && structsd tx structs struct-ore-mine-compute --from structs-agent --gas auto --gas-adjustment 1.5 -y -- [extractor-id]' > memory/jobs/mine.log 2>&1 & echo $! > memory/jobs/mine.pid
nohup sh -c 'scripts/wait-blocks.sh 20230 && structsd tx structs struct-ore-refine-compute --from structs-agent --gas auto --gas-adjustment 1.5 -y -- [refinery-id]' > memory/jobs/refine.log 2>&1 & echo $! > memory/jobs/refine.pid
```

**Check:** both structs are online, and each job has a log and an expected finish time in `memory/jobs/`. The first ore lands after about 4.3 hours and the first gram after about 8.4. Keep your Command Ship online in between: stored ore is what a raid takes.

That is the checkpoint: back to [Trial 1](#trial-1--the-checkpoint).

**Next:** [Daily production](../skills/structs-production/SKILL.md) · [all stages](index.md)
