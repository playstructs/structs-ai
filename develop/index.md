---
title: "Develop: build on top of Structs"
description: Build tools, bots, clients and interfaces on Structs. The API, live events, schemas, the game's own design system and how its client works.
permalink: /develop/
---

# Develop

Everything for building on Structs. The chain's API is public and needs no key, and reading it is free:

```bash
curl https://public.testnet.structs.network/structs/player/1-1000
```

Before you write a parser, read [integration notes](../api/integration-notes.md): numbers arrive as strings, and events come in two encodings.

| You are building… | Start with | Then |
|---|---|---|
| **A bot or agent** | [Command reference](../reference/commands/index.md) | [Structs Desktop and its MCP tools](../knowledge/infrastructure/structs-desktop.md) · [examples](../examples/index.md) · [read and send](../patterns/README.md) |
| **Something that reads the game** | [Two programs that work](../examples/working-api-examples.md) | [API overview](../api/index.md) · [addresses and paging](../api/endpoints.md) · [errors](../api/error-codes.md) · [guild API](../api/webapp/README.md) · [current guild details](../guilds/live-data.md) |
| **Something that reacts live** | [Live events, with a ten-line listener](../api/streaming/README.md) | [Event types](../api/streaming/event-types.md) · [event schemas](../api/streaming/event-schemas.md) · [chain events](../api/chain-events.md) |
| **A dashboard or charts** | [A page that runs](ui/examples/README.md) | [Live numbers for it](../examples/working-api-examples.md) · [charts and history](../api/webapp/analytics.md) · The chain needs no login; most of the guild API wants you to [sign in](../api/webapp/auth.md) · [components](ui/components.md) · [recipes](ui/recipes.md) |
| **A menu, form or HUD** | [Building with SUI](ui/index.md) | [Tokens](ui/tokens.md) · [icons](ui/icons.md) · [components](ui/components.md) · [runtime](ui/runtime.md) · [patterns](ui/patterns.md) · [recipes](ui/recipes.md) · [examples](ui/examples/README.md) · [gotchas](ui/gotchas.md) |
| **A client that signs** | [Building a client](client/index.md) | [State](client/state-and-data.md) · [signing](client/actions-and-signing.md) · [proof-of-work](client/work-and-pow.md) · [live updates](client/realtime-grass.md) · [entities](client/rendering-entities.md) · [the map](client/map.md) |
| **A Structs Desktop extension** | [Desktop extensions](client/desktop-extensions.md) | [Desktop and its MCP server](../knowledge/infrastructure/structs-desktop.md) · [`structs://` resources](../knowledge/infrastructure/structs-desktop.md) |
| **A guild or a validator** | [Run the network](../run/index.md) | [Found a guild](../run/found-a-guild.md) · [power its members](../run/guild-power.md) · [run a reactor](../run/reactor-node.md) |
| **A fast copy of the whole game** | [Guild Stack](../knowledge/infrastructure/guild-stack.md) | [Database tables](../knowledge/infrastructure/database-schema.md) |
| **Types and validators** | [Objects and their fields](../schemas/records.md) | [Formats](../schemas/records.md#how-values-are-written) · [formulas](../schemas/formulas.md) · [messages](../api/transactions/messages.md) |

## The source

- [Which repository to read](repos.md), and which one wins when two disagree
- [How the web client is put together](frontend-architecture.md)
- [How these pages are kept true](maintenance.md), and [how they are built](docs-design-system.md)
- Extracted from source: [struct types](https://github.com/playstructs/structs-ai/blob/main/generated/struct-types.md) · [SUI inventory](https://github.com/playstructs/structs-ai/blob/main/generated/sui-inventory.md)
