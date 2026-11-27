---
title: "Run: operating the network is playing the game"
description: "The operator door: reactors are validators, Guild Stacks are how guilds see the world, and keeping them running is part of the game."
permalink: /run/
---

# Run: operating the network is playing the game

In Structs the infrastructure is not behind the game; it is part of it. Power comes from validators. A guild's eyes are its indexer. The scores of a contest exist because someone runs the projection that computes them. This door is for the players who keep those machines running.

{% include rule.html id="R.reactor.is-validator" title="A reactor is a validator" kind="law" %}

| You want to | Start here | Then |
|---|---|---|
| Understand reactors end to end | [Reactor](../reactor/index.md) — story to machine on one page | [energy](../knowledge/mechanics/energy.md) |
| Run a guild's node and data | [Guild Stack](../knowledge/infrastructure/guild-stack.md) — node, PostgreSQL, indexer, GRASS, webapp, signing agent | [structs-guild-stack skill](../skills/structs-guild-stack/SKILL.md) · [database schema](../knowledge/infrastructure/database-schema.md) |
| Run a validator (a reactor) | The [Machine depth of Reactor](../reactor/index.md#machine) | [structsd-install](../skills/structsd-install/SKILL.md) |
| Found a guild | `guild-create` with your reactor and an entry substation ({% include fact.html id="F.guild.create_cost" %}) | [structs-guild skill](../skills/structs-guild/SKILL.md) · [guild banking](../knowledge/economy/guild-banking.md) |
| Power your guild's members | A substation fed by allocations; infusing the reactor alone does not do it | [structs-energy skill](../skills/structs-energy/SKILL.md) |
| Stream the world in real time | GRASS over NATS | [structs-streaming skill](../skills/structs-streaming/SKILL.md) · [event types](../api/streaming/event-types.md) |
| Run Structs Desktop for agents | The desktop app and its embedded MCP server | [Structs Desktop](../knowledge/infrastructure/structs-desktop.md) · [TOOLS](../TOOLS.md) |
| Know which repository is right | The order of truth: structsd, then structs-pg, then the webapp | [repos](../develop/repos.md) · [maintenance](../develop/maintenance.md) |

**Network facts** (stored once, with sources, in [facts and rules](../reference/facts.md)): chain ID {% include fact.html id="F.chain.id" %} · RPC {% include fact.html id="F.net.rpc" %} · REST {% include fact.html id="F.net.lcd" %} · planet events on {% include fact.html id="F.grass.planet_subject" %} · blocks on {% include fact.html id="F.grass.block_subject" %}.

**Not written yet:** a full validator operator runbook (creating the validator, commission, key management, unjailing, upgrades) and an end-to-end "found and operate a guild" runbook. Until then, the Cosmos SDK validator documentation applies to the node itself, and the pages above cover what is specific to Structs.
