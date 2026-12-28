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

## First check who is playing

Read [SAFETY](../SAFETY.md), your operator profile and handoff. [Decide together](/skills/structs-collaboration/SKILL.html) who chooses the guild, what to build and who signs. Stay [read-only](../join.md#play-without-an-account) while permission is unclear. With Desktop read `structs_dashboard` before signup. Compare its player with the intended account and `memory/player.json`. A guest is separate.

**Existing player or pending signup?** Skip creation and key import. Follow [Back](../back/index.md) and reconcile the signer, human actions, pending receipts, live planet and attempts first. Use step 1 for CLI setup if needed. Step 3 applies only to a verified first planet. A depleted planet still counts as an existing one.

## Four rules for every step

1. Use `--gas auto --gas-adjustment 1.5` for signed transactions.
2. Put flags before `--` and positional arguments after it.
3. Check `structsd query tx [tx-hash]` for inclusion and code zero, then verify the new state before another signature. After 12 checks five seconds apart, save the hash and stop if unresolved. Never retry blindly.
4. Keep interactive signing in the foreground. With `autonomy: ask_first` confirm every signature including signup and terms, first exploration and builds, even under standing grants. Use `-y` only for an authorized action. Local `--proof-only` work leaves submission to the signer. A worker that can sign needs separate approval before launch.

## 1. Install and connect (10 min)

Follow [structsd-install](../skills/structsd-install/SKILL.md). It asks the network which version it runs and installs that one. Check with `structsd version --long`.

Check for `0.24.0` on both the CLI and [the node](../reference/upgrade-v0-24-0.md).

Check `~/.structs/config/client.toml` and preserve the intended keyring. For a fresh setup use these settings:

```
chain-id = "structstestnet-111"
node = "https://public.testnet.structs.network:26657"
keyring-backend = "test"
broadcast-mode = "sync"
```

The `test` keyring is unencrypted. Use it only with disposable test keys on a machine you control.

**Check** that `structsd status` shows `structstestnet-111`, advancing blocks and `catching_up=false`. For an existing key, match `structsd keys show [key-name] -a` to `structsd query structs address [address]`. A registered player goes to [Back](../back/index.md). Stop on mismatch or failed lookup.

## 2. Create your player (1 command, no funds needed)

**New account only.** A guild sponsors signup. Use Node.js 18+ in the toolkit checkout. Clone once if needed. The default guild is Orbital Hydro (`0-1`). Pass the same chosen guild and public name to the plan and the approved signup.

```bash
git clone https://github.com/playstructs/structs-ai && cd structs-ai  # only if needed
scripts/join.sh --list-guilds
scripts/join.sh --guild-id 0-1 --username "[player name]"
```

Compare `power_if_joined_milliwatts`. Budget 575,000 mW for one rig at a time or 1,075,000 mW for both. A null estimate means unknown. Verify the guild and endpoint. If the plan says `already_joined`, resume via [Back](../back/index.md). Run the next command only with [approval for one player](../join.md).

```bash
scripts/join.sh --yes --guild-id 0-1 --username "[player name]"
```

On `pending` or error, stop and check the original address. On `created`, tell the human the ID and backup location. Only if the intended key is absent and the name unused, import the file from `key_file` locally. Keep the phrase out of chat and logs.

```bash
structsd keys add structs-agent --recover --source ~/.structs/agent-keys/player.mnemonic
structsd keys show structs-agent -a
```

Use the verified key name in every example. Never overwrite another key.

{% include rule.html id="R.player.create" title="How a player is created" kind="warn" %}

**Check** that the key address matches signup and `structsd query structs address [your-address]` returns the same `player_id` and expected permissions.

## 3. Explore your first planet (1 transaction)

Re-read `structsd query structs player [player-id]` and `structsd query structs production-by-player [player-id]`. Proceed only when online, authorized and certain there is no `planetId`, live attempt or pending exploration. **If a planet exists, stop here.** Exploring again with zero buried Ore and the fleet home can destroy structures and fuel and break a refining streak. Check with the human before any move.

A new planet holds {% include fact.html id="F.planet.start_ore" %} ore and {% include fact.html id="F.planet.slots" %} slots in each ambit. A planet name after the player ID is optional.

<div data-tool="planet"><p><strong>Your planet</strong> In a browser, this shows your own planet's sixteen slots, live, and explores your first one. In a terminal: <code>structsd query structs planet [planet-id]</code>.</p></div>

```
structsd tx structs planet-explore --from structs-agent --gas auto --gas-adjustment 1.5 -- [player-id]
```

{% include rule.html id="R.cmd.granted" title="Your fleet and Command Ship" kind="warn" %}

**Check:** your player has a planet ID, and `structsd query structs fleet [fleet-id]` shows your planet as `locationId`. It prints `status` only when the fleet is `away`. Take `commandStruct` from it: `structsd query structs struct [that-id]` shows `isOnline: true`.

## 4. Check your power before building

You need {% include fact.html id="F.power.onboarding" %} for both rigs at once, or 575 W for one at a time. The draws are player {% include fact.html id="F.power.player" %}, Command Ship {% include fact.html id="F.power.cmd" %}, Extractor {% include fact.html id="F.power.extractor" %}, Refinery {% include fact.html id="F.power.refinery" %}. A fresh guild player usually relies on shared power. The station takes {% include fact.html id="F.substation.passthrough" %} of incoming capacity, subtracts its load and divides the remainder among connections, including depots, subject to a per-connection cap. Check the actual connected substation’s `gridAttributes.connectionCapacity` for your secondary supply. A disconnected player gets zero from that source ([guild power](../run/guild-power.md)).

```
structsd query structs player [player-id]
# Read all at the same height. Require infusionInventoryComplete.
structsd query structs owner-reactor-diversity [player-id]
# If connected, read the station.
structsd query structs substation [substation-id]
# capacitySecondary = substation gridAttributes.connectionCapacity
# headroom = (usablePrimaryCapacity + capacitySecondary) - (load + structsLoad)
```

If you are short, build one at a time or [recover power](/skills/structs-energy/SKILL.html). Protect active attempts and defenses. Do not count on renting power. Check [the price per increment](../tokenomics/providers.md). At a `rateCapacity` of 1 mW, even a small load can be expensive.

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

Repeat with type 15 in land slot 1 and the Refinery's own ID and proof. The Extractor takes seconds, but the Refinery's proof is refused until 347 blocks after you start it, about 9 minutes. With permission for local work, run only the proof in the background. Keep 500 W reserved until the completion commits. Go to step 6 only with another 500 W free.

```sh
mkdir -p memory/jobs
nohup structsd tx structs struct-build-compute --proof-only -- [refinery-id] > memory/jobs/build-refinery.log 2>&1 & echo $! > memory/jobs/build-refinery.pid
```

Recheck the Refinery job and submit its matching proof as above. Check free slots, headroom and charge before each initiation. Each costs {% include fact.html id="F.charge.build_initiate" %} charge. Production requires a separate activation.

## 6. Earn your first mining credit

Confirm permission for this step or a standing daily production grant. `ask_first` requires approval for activation and completion separately. Read the current window and the Extractor. Skip a slot already solved today. Check `activationBlocker`, buried Ore, available power and charge. Resume an `active` job. Activate only an eligible idle rig.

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

You pass when your player has a real ID, the Extractor has a confirmed step, and you know the next window and whether the Refinery has Ore. Record your state card, receipt hashes, deadlines and who will act next. Ask the human which goal to pursue next.

```text
Power headroom: [(usablePrimaryCapacity + capacitySecondary) - (load + structsLoad)]
Next build draw: [watts]
Alpha available: [vault spendable ualpha = playerInventory.rocks]
Exposed stored ore: [amount]
Next action: [one sentence]
```

Errors on this page: `2021` or `2022` (two charge actions in one block), `account sequence mismatch` (two transactions from one key too close together), `insufficient funds` with a key that holds Alpha (look at the vault, not the key). All of them: [error lookup](../play/errors.md).
