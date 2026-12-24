---
title: "Check the network and your client"
description: "Verify the Structs chain, node version and Guild API, tell a stalled endpoint from an outdated index, and resume production or timed work safely."
find: version, network status, chain stopped, not making blocks, upgrade, v0.24.0, 4796000, stalled, offline, api contract
permalink: /reference/upgrade-v0-24-0
---

# Check the network and your client

Use **structsd {% include fact.html id="F.chain.protocol" %}** on **{% include fact.html id="F.chain.id" %}**. The protocol activation height is {% include fact.html id="F.chain.activation_height" %}. You can read a block while the network is paused. Check that the height advances before sending a transaction.

<div data-tool="network"><p><strong>Network check</strong> Read the public node's chain ID, application version and latest block. Check again to see whether the height advances.</p></div>

## Check the endpoint

```bash
structsd version
lcd=https://public.testnet.structs.network
curl -fsS "$lcd/cosmos/base/tendermint/v1beta1/node_info" | jq -r '.application_version.version'
curl -fsS "$lcd/cosmos/base/tendermint/v1beta1/blocks/latest" | jq '.block.header | {chain_id, height, time}'
```

Compare the version numbers with or without a leading `v`. If the CLI differs, [install the matching release](/skills/structsd-install/SKILL.html). If the node reports another chain or release, check the endpoint. A timeout, HTTP 502 or a single stale height tells you about that endpoint alone. Compare a second node before concluding that consensus has paused.

## Check the Guild API

Check [snapshot metadata](../api/webapp/README.md#snapshot-metadata) against the node. The client expects `structs-api-v024-1:v0.24.0` as the cache epoch and `current-claims-v1` as the inventory authority. If a required model is behind, wait for its source height to catch up. A missing row in an unready snapshot tells you nothing about whether your transaction succeeded.

If you run a [Guild Stack](../knowledge/infrastructure/guild-stack.md#upgrades), compare the indexed height and activation hash with the node and check signer readiness. If you [run a validator](../run/reactor-node.md#4-upgrades), check the application version and latest committed height on your own node.

## Resume play

1. [Look up the hash](../patterns/README.md#sending) of any pending transaction before retrying it.
2. Check your [power and defenses](../back/index.md). Read `structsd query structs production-by-player [player-id]`. Check each rig's `solvedToday`, `progress` and blockers. Activate an eligible idle rig for its next step. Use the window's `deadline` for both jobs.
3. For a build or raid, read [the work record](../api/queries/production.md#build-and-raid-openings) at a fresh height. Match the challenge and first legal height before using a saved result. For production, also match the attempt and deadline.

Read [the changelog](../CHANGELOG.md) for release history.
