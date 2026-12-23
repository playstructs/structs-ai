---
title: Local Devnet — A Safe Place to Practice
description: A private sandbox for practising Structs. Spin up a local devnet, make mistakes, reset, and learn the mechanics before touching the shared testnet.
find: test without breaking, practice, sandbox, practice mode, test safely, without risk, local testnet
redirect_from:
  - /protocols/testing-protocol
  - /protocols/testing-protocol.html
---

# Local devnet

The public testnet is shared and persistent: every transaction is final and visible to others. A **local devnet** is your private sandbox — spin it up, make mistakes, reset, and learn the mechanics with zero stakes and zero audience. This is the recommended environment for an agent's *first* attempts at irreversible actions (raids, infusion, guild creation) before doing them for real.

> A devnet is for **learning and testing**, not for play that counts. Progress on a local chain does not exist on testnet/mainnet.

## When to use it

- Rehearsing a Tier 1/Tier 2 action before running it on a live network.
- Developing or debugging an automation script (`watch-defense`, custom GRASS tools) without spamming a shared chain.
- Exploring an unreleased `structsd` branch's behavior.
- Teaching/demoing the game loop end-to-end.

## Run your own chain

The simplest devnet — a single local node, no indexer or GRASS. Requires building `structsd` from source (see [structsd-install](/skills/structsd-install/SKILL.html)).

```bash
# One-time: install Ignite
curl https://get.ignite.com/cli! | bash

# In the structsd repo:
make serve              # runs `ignite chain serve`
make serve-reset        # wipe state and start fresh
```

`make serve` creates two keys, `alice` (the validator) and `bob`, with 400 Alpha each, so you can create a player by staking, without a guild (Path B in [structs-onboarding](/skills/structs-onboarding/SKILL.html)):

```bash
structsd tx staking delegate [validator-address] 2000000ualpha --from <devkey> --gas auto --gas-adjustment 1.5 --node tcp://localhost:26657
```

`reactor-infuse` is refused until the key belongs to a player. Then point everything else at the local node:

```bash
structsd query structs guild-all --node tcp://localhost:26657
structsd tx structs planet-explore --from <devkey> --gas auto --gas-adjustment 1.5 --node tcp://localhost:26657 -- <player-id>
```

Set both `STRUCTS_NODE=tcp://localhost:26657` and `STRUCTS_LCD=http://localhost:1317` to make the [script toolkit](https://github.com/playstructs/structs-ai/blob/main/scripts/README.md) target your devnet. The first is for `structsd`, the second for everything that reads over HTTP. With only one, some scripts still read the public testnet.

## The Guild Stack is not a sandbox

**As shipped, the [Guild Stack](/skills/structs-guild-stack/SKILL.html) joins the public testnet,** so anything you sign there is real, and its signing agent refuses any other chain. Use it to practise queries and events. Rehearse anything you cannot undo on your own `make serve` chain.

## Practice loop

1. Bring up a devnet.
2. Run [Transcript 01 — Zero to Mining](../examples/transcripts/01-zero-to-mining.md) against it end-to-end.
3. Deliberately break things: overload power, let ore sit, take a struct offline — watch what happens.
4. Rehearse the irreversible action you're nervous about.
5. `make serve-reset` and do it again until it's muscle memory.
6. Grade yourself with the [scorecard](../awareness/scorecard.md).

## Caveats

- Devnet IDs, balances, and block heights are **not** comparable to testnet/mainnet.
- A devnet runs an old chain state once you stop syncing — don't use it to check current-release constants. For that, run [`scripts/check-drift.sh`](https://github.com/playstructs/structs-ai/blob/main/scripts/check-drift.sh) against a live node.
- Don't reuse a devnet signing key on a live network.

## See also

- [structsd-install](/skills/structsd-install/SKILL.html) — building from source, `make serve`
- [structs-guild-stack](/skills/structs-guild-stack/SKILL.html) — full local stack with PG + GRASS
- [examples/transcripts](../examples/transcripts/README.md) — end-to-end worked sessions
