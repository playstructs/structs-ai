---
title: Protocols for agents calling Structs
description: "How agents should call Structs: query, action, auth, streaming, errors, gameplay, economics, testing, and the webapp protocol."
permalink: /protocols/
---

# Protocols

How to behave around the endpoints: what to check before you send, and what to do with the answer. For the paths themselves, use the [API](../api/index.md). For code to copy, use [reading and sending from a program](../patterns/README.md).

| You are… | Read |
|---|---|
| Reading game state | [Query protocol](query-protocol.md) |
| Sending a transaction | [Action protocol](action-protocol.md) |
| Signing in, or registering a key | [Authentication](authentication.md) |
| Listening for events | [Streaming](streaming.md) |
| Holding an answer you did not expect | [Error handling](error-handling.md) |
| Using a guild's own API | [Webapp API protocol](webapp-api-protocol.md) |
| Running mining, building or raids from a program | [Gameplay protocol](gameplay-protocol.md) |
| Running agreements and trades from a program | [Economic protocol](economic-protocol.md) |
| Testing without touching the live network | [Testing protocol](testing-protocol.md) · [local devnet](../reference/local-devnet.md) |
