---
title: "Common issues: an action did nothing"
description: "A build, explore or transaction that did nothing: the check that finds the cause and the command that fixes it, one short entry each."
find: nothing happened, did not work, build failed, cannot build, cannot explore, stuck, struct offline, built but offline, will not turn on, extractor offline, refinery offline, cant build anything, nothing works, is the server down, is the network down, network down, chain halted, site down
redirect_from:
  - /troubleshooting/edge-cases
  - /troubleshooting/edge-cases.html
  - /troubleshooting/reactor-staking-issues
  - /troubleshooting/reactor-staking-issues.html
---

# Common issues

You sent something and nothing changed. If you have the error's words, [look them up](../play/errors.md) first: that is faster. Otherwise find the action below.

## Everything fails: is the network down?

Ask the chain for its newest block, twice, a few seconds apart:

```sh
curl -s https://public.testnet.structs.network/blockheight
```

| You see | It means |
|---|---|
| The number goes up | The chain is fine. The trouble is on your side, or in one guild's server |
| The same number for a minute | Check [another endpoint and the block time](../reference/upgrade-v0-24-0.md). If the network is paused, wait for blocks to resume. Check pending hashes before retrying |
| No answer | That server is down, or you are offline. Open any other site to tell which |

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

The same fleet query prints `status: away` when the fleet is out. When it is home the command line prints no `status` at all; the REST answer says `onStation`. If it is away, bring it home. The move is immediate and costs no charge.

```sh
structsd tx structs fleet-move --from [key] --gas auto --gas-adjustment 1.5 -- [fleet-id] [your-planet-id]
```

### Building fails: Insufficient power

Read `usablePrimaryCapacity` with `structsd query structs owner-reactor-diversity [player-id]` at the same height as player and substation. A build needs its full draw free before it starts: `(usablePrimaryCapacity + capacitySecondary) - (load + structsLoad)`. `capacitySecondary` is your substation's `gridAttributes.connectionCapacity`.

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

### Built, but offline

**An Extractor or a Refinery always finishes switched off,** and it goes off again after each daily step. That is normal. Switch it on for the next step:

```sh
structsd tx structs struct-activate --from [key] --gas auto --gas-adjustment 1.5 -- [struct-id]
```

It needs 2 charge, 500 W free, and something to work on: ore left in the planet for the Extractor, ore in store for the Refinery. `is solved_today` means its step is done, so wait for the next day.

Everything else comes on by itself. If it did not, or went off later, you are short of power: see [Offline](../playbooks/situations/offline.md).

### A build you cannot finish or switch off

An unfinished build holds its full draw. `struct-deactivate` refuses it (`is building but must be built`). Drop it with `struct-build-cancel`, which is free and works while you are offline.

## Exploration issues

### Exploration fails: Current planet has ore

You may leave a planet only when its buried ore is 0.

```sh
structsd query structs planet [planet-id] -o json | jq .gridAttributes.ore      # missing or "0" means empty
```

If any is left, mine it. When it is 0, read [Planet depletion](../playbooks/situations/planet-depletion.md) before you go: exploring destroys every struct on the old planet.

### Exploration fails: Player not online

You are offline when `load + structsLoad` is above `usablePrimaryCapacity + capacitySecondary`. Waiting does not fix it. [Shed load](../playbooks/situations/offline.md), then explore again.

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

See [Offline](../playbooks/situations/offline.md) for the way back and [Power](../knowledge/mechanics/energy.md) for the sums.

### Resource balances unavailable

Your Alpha is in your player's vault, not on your key. A key can look empty while the vault is full, and the other way round.

```sh
structsd query structs player [player-id]       # spendable Alpha: playerInventory.rocks, in ualpha (1,000,000 is 1 gram)
                                                # stored ore: gridAttributes.ore; a missing key means 0
structsd query structs vault [player-id]        # only the vault's address
```

## Staking issues

Stake is paid from your **vault**, not your key. Staking works while you are offline, and it is one way back.

| What you see | What to do |
|---|---|
| `insufficient funds` | Your vault is short. Find it with `structsd query structs vault [player-id]` and fund it with `player-send` |
| `reactor stake cap exceeded`, code 1613 | Pick another reactor. `structsd query structs reactor-stake-share [reactor-id]` shows how much room each has |
| `vault_owner_mismatch` | `--owner-id` and `--delegator-address` name different payers. Drop one |
| Did it work? | `structsd query staking delegation [vault-address] [validator-address]` |
| You withdrew, and no Alpha came back | It returns when unbonding ends. `structsd query staking unbonding-delegation [vault-address] [validator-address]` gives `completion_time` |
| Cancelling a withdrawal fails | Match the funding account, validator and `creation_height` on an unexpired entry. Check its remaining amount, validator jail status and `externalDepositHeadroom` when the cap is active |
| `too many unbonding delegation entries` | Wait for one to finish, or cancel one |

Step by step: [Stake Alpha](../examples/workflows/stake-alpha.md).

## Still stuck

- A worker that died or gave no result: [Failed compute](../playbooks/situations/failed-compute.md)
- Refused for permissions: [Permission issues](permission-issues.md)
- An error you can quote: [Look up an error](../play/errors.md)
