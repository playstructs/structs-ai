---
title: "Run: operating the network is playing the game"
description: "The operator door: reactors are validators, Guild Stacks are how guilds see the world, and keeping them running is part of the game."
permalink: /run/
---

<!-- In a clone, read md/run/index.txt: this page with its numbers and rules filled in. -->

# Run the network

In Structs the infrastructure is not behind the game; it is part of it. Power comes from validators. A guild's eyes are its indexer. The scores of a contest exist because someone runs the projection that computes them. This door is for the players who keep those machines running.

{% include rule.html id="R.reactor.is-validator" title="A reactor is a validator" kind="law" %}

| You want to | Start here | Then |
|---|---|---|
| Understand reactors end to end | [Reactor](../reactor/index.md) — story to machine on one page | [energy](../knowledge/mechanics/energy.md) |
| Run a guild's node and data | [Guild Stack](../knowledge/infrastructure/guild-stack.md) — node, PostgreSQL, indexer, GRASS, webapp, signing agent | [structs-guild-stack skill](../skills/structs-guild-stack/SKILL.md) · [database schema](../knowledge/infrastructure/database-schema.md) |
| Run a validator (a reactor) | **[Run a reactor](reactor-node.md)** — create, keep signing, unjail, upgrade | [Reactor, Machine depth](../reactor/index.md#machine) |
| Found a guild | `guild-create` with your reactor and an entry substation ({% include fact.html id="F.guild.create_cost" %}) | [structs-guild skill](../skills/structs-guild/SKILL.md) · [guild banking](../knowledge/economy/guild-banking.md) |
| Power your guild's members | **[Guild power](guild-power.md)** — source, allocation, substation, entry substation, overload | [structs-energy skill](../skills/structs-energy/SKILL.md) |
| Stream the world in real time | GRASS over NATS | [structs-streaming skill](../skills/structs-streaming/SKILL.md) · [event types](../api/streaming/event-types.md) |
| Run Structs Desktop for agents | The desktop app and its embedded MCP server | [Structs Desktop](../knowledge/infrastructure/structs-desktop.md) · [TOOLS](../TOOLS.md) |
| Know which repository is right | The order of truth: structsd, then structs-pg, then the webapp | [repos](../develop/repos.md) · [maintenance](../develop/maintenance.md) |

**Network facts** (stored once, with sources, in [facts and rules](../reference/facts.md)): chain ID {% include fact.html id="F.chain.id" %} · RPC {% include fact.html id="F.net.rpc" %} · REST {% include fact.html id="F.net.lcd" %} · planet events on {% include fact.html id="F.grass.planet_subject" %} · blocks on {% include fact.html id="F.grass.block_subject" %}.

**Not written yet:** an end-to-end "found and operate a guild" runbook joining these pages (reactor → `guild-create` → guild power → recruiting).
