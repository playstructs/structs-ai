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

Check for `0.24.0` on both the CLI and [the node](../reference/upgrade-v0-24-0.md).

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
# Read all at the same height. Require infusionInventoryComplete.
structsd query structs owner-reactor-diversity [player-id]
# If connected, read the station.
structsd query structs substation [substation-id]
# capacitySecondary = substation gridAttributes.connectionCapacity
# headroom = (usablePrimaryCapacity + capacitySecondary) - (load + structsLoad)
```

If you are short: build one struct at a time, choose a better-powered guild, or deactivate structs you don't need. Do not count on renting power. Check [the price per increment](../tokenomics/providers.md). At a `rateCapacity` of 1 mW, even a small load can be expensive.

**Check:** at least {% include fact.html id="F.power.extractor" %} of headroom before each build.

## 5. Build the Extractor, then the Refinery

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

For `not_open until height N`, wait until N and check `build-work` again. `no_open_job` means there is no usable opening. Check the struct ID and whether construction finished. For `proof_rejected`, verify the challenge, lowercase hex proof, decimal nonce and current limit. Recompute if the solution is invalid.

Lost an ID? `structsd query structs planet [planet-id]` lists what stands in each slot: the first ID under `land` is the Extractor.

Repeat with type 15 in land slot 1 and the Refinery's own ID and proof. The Extractor takes seconds, but the Refinery's proof is refused until 347 blocks after you start it, about 9 minutes. The worker waits for that, so run it in the background and go on to step 6:

```sh
mkdir -p memory/jobs
nohup structsd tx structs struct-build-compute --proof-only -- [refinery-id] > memory/jobs/build-refinery.log 2>&1 & echo $! > memory/jobs/build-refinery.pid
```

 Check free slots, headroom and charge before each initiation. Each costs {% include fact.html id="F.charge.build_initiate" %} charge. Production requires a separate activation.

## 6. Earn your first mining credit

Read the current window and the Extractor. Check `activationBlocker`, buried Ore, available power and charge. Resume an `active` job. Activate only an eligible idle rig.

```sh
structsd query structs production-window
structsd query structs production [extractor-id]
structsd tx structs struct-activate --from structs-agent --gas auto --gas-adjustment 1.5 -- [extractor-id]
```

Wait for committed activation. Record the job, attempt and deadline. Prepare the proof, then check the same job again. Submit at or after `firstLegalHeight`, before the deadline, with an empty `submissionBlocker`. During `under_raid` you can still compute. Keep your proof and nonce, leave the rig active and recheck the attempt, challenge, Ore and power when the visitor queue clears. The deadline stays the same.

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
Power headroom: [(usablePrimaryCapacity + capacitySecondary) - (load + structsLoad)]
Next build draw: [watts]
Alpha available: [vault spendable ualpha = playerInventory.rocks]
Exposed stored ore: [amount]
Next action: [one sentence]
```

Errors on this page: `2021` or `2022` (two charge actions in one block), `account sequence mismatch` (two transactions from one key too close together), `insufficient funds` with a key that holds Alpha (look at the vault, not the key). All of them: [error lookup](../play/errors.md).
