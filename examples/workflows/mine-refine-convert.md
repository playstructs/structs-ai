---
title: Mine ore, refine Alpha and fund a reactor
description: "Activate production, secure daily credits, confirm a vault payout and estimate the power from a reactor infusion."
---

# Mine, Refine, Convert Workflow

Under the default rules the first ore takes three consecutive mining credits. Refining that ore takes six consecutive refining credits. Each operation can earn one credit per player per UTC day. With an empty store, start refinement after the first ore arrives. If enough time, charge and power remain, that first refining credit can land on the same day as the mining payout.

## 1. Check today’s operations

```sh
structsd query structs production-window
structsd query structs production-by-player [player-id]
structsd query structs planet [planet-id]
structsd query structs player [player-id]
```

Read `window.rules`, `window.height`, `window.deadline`, `mine` and `refine`. Compare the planet’s buried `gridAttributes.ore` with the player's stored `gridAttributes.ore`. Confirm a built rig in the correct home slot and sufficient usable capacity. The production query can report `powerChecked=false`. A completed Extractor or Refinery starts offline. Each activation needs two charge and 500,000 mW of headroom.

## 2. Earn one mining credit

If `solvedToday` is true, wait for the next window. Reuse an active booking. Otherwise, when the Extractor has buried ore and no activation blocker, activate it and wait for commitment.

```sh
structsd tx structs struct-activate --from [key] --gas auto --gas-adjustment 1.5 -- [extractor-id]
structsd query structs production [extractor-id]
structsd tx structs struct-ore-mine-compute --proof-only -- [extractor-id]
```

The last command computes locally. Keep the challenge, proof, nonce, day and attempt. Production work is fixed for the window. The worker rejects `-D`. Before signing, read `production` again. Compare the challenge as bytes (base64 in the query, hex in worker output). Verify `firstLegalHeight`, ore, owner power, an empty `submissionBlocker` and enough time before the deadline. The earliest legal submission is the block after activation.

```sh
structsd tx structs struct-ore-mine-complete --from [key] --gas auto --gas-adjustment 1.5 -- [extractor-id] [proof] [nonce]
structsd query tx [transaction-hash]
structsd query structs production [extractor-id]
```

Submit the 64-character lowercase hex proof and canonical decimal nonce for this attempt. Check committed code zero, `EventProduction` credit and the resulting state. A credit takes the rig offline and releases its draw. The first two default credits yield no ore. On step three, verify `EventOreMine`, one fewer buried ore and one additional stored ore.

## 3. Earn a refining credit

With stored ore, an available operation, power and charge, follow the same checks on the Refinery. Wait for activation to commit and verify its challenge before computing. Use the Refinery’s own proof.

```sh
structsd tx structs struct-activate --from [key] --gas auto --gas-adjustment 1.5 -- [refinery-id]
structsd query structs production [refinery-id]
structsd tx structs struct-ore-refine-compute --proof-only -- [refinery-id]
structsd query structs production [refinery-id]
```

When eligible, submit once and wait for confirmation before signing anything else from that account.

```sh
structsd tx structs struct-ore-refine-complete --from [key] --gas auto --gas-adjustment 1.5 -- [refinery-id] [proof] [nonce]
structsd query tx [transaction-hash]
structsd query structs production-by-player [player-id]
structsd query structs player [player-id]
```

Stored ore remains exposed through the first five credits. The sixth consumes one ore and deposits **1,000,000 ualpha** into the player vault. Verify the payout with the committed result, `EventAlphaRefine` and `playerInventory.rocks`. Check the next window for both operations. They can run concurrently when supplied and powered.

## 4. Handle interruptions

- A visitor blocks submission even with your Command Ship defending. You can activate and compute during the blockade. Keep a solution while its challenge remains valid. Recheck ore and power when clear. Stolen ore can be replaced before the deadline.
- A successful step locks that operation for the day, even across a rebuild. Missing a window breaks the streak. Deactivation cancels the current attempt, and reactivation changes the challenge.
- Check the committed outcome by transaction hash before retrying. Never apply a previous attempt’s proof to a new job.

## 5. Use refined Alpha for capacity

Check the vault balance, operating reserve, reactor commission, validator status, stake cap and existing portfolio before committing funds. Confirm the approved amount and the unbonding implications.

```sh
structsd query structs vault [player-id]
structsd query bank spendable-balances [vault-address]
structsd query structs reactor [reactor-id]
structsd query structs owner-reactor-diversity [player-id]
structsd tx structs reactor-infuse --from [key] --gas auto --gas-adjustment 1.5 -- [validator-address] [amount]ualpha
```

At a fuel ratio of one, 1,000,000 ualpha provides 1,000,000 mW before commission and the diversity bonus. At 4% commission that gives the owner 960,000 mW before the bonus. Verify the committed infusion, remaining vault balance and usable power. See [production](/skills/structs-production/SKILL.html), [power](../../knowledge/mechanics/power.md) and [reactor infusion](reactor-staking-infuse.md).
