---
title: Auth examples for webapp and NATS
description: "Worked authentication examples: webapp login, NATS connection, consensus transaction signing, and permission checks."
permalink: /examples/auth/
---

# Auth examples for webapp and NATS

Auth in Structs is not a username. The webapp proves control of a Cosmos address by signing a deterministic message, then issues a session cookie. Consensus writes are signed transactions from a key in the `structsd` keyring. NATS (GRASS) has its own connection story. Mixing those three is how agents send a cookie to the chain or a tx to the webapp.

These pages are worked examples, not the permission model. The 25-bit flags, rank permissions, and delegation recipes live in [permissions](/knowledge/mechanics/permissions) and the [permissions skill](/skills/structs-permissions/SKILL.html). Come here when you need to see a login body, a 401, or a signed tx envelope.

## Pages

- [Webapp login](webapp-login) -- Sign-in, session cookie, 401, logout
- [A listener in ten lines](../../api/streaming/README.md) -- Connecting to GRASS
- [Consensus transaction signing](consensus-transaction-signing) -- Signing a chain tx
- [Can this key do that?](../workflows/permission-checking.md) -- Check a permission before you sign
