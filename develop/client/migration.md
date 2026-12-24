---
title: "Port a client: the checklist"
description: "What to change, in order, when you adapt a fork of the Structs web client: exact values, vault funds, signing that survives a reload, and refresh."
---

# Port a client: the checklist

Use this checklist for a fork of structs-webapp or a client built to the same rules.
Ship the browser, its workers and the API together. A successful page load alone
does not show that a user can read balances or sign.

## 1. Read exactly

- [ ] Validate the [snapshot metadata](state-and-data.md#snapshot-metadata-and-readiness) on the response you use. The client requires `structstestnet-111`, `v0.24.0`, activation height `4796000` and `structs-api-v024-1`.
- [ ] Amounts, ranks, heights and proof inputs stay decimal **strings** from the API to your storage. Turn one into a JavaScript number only to display it.
- [ ] Generate protobuf types from the release you run. Do not edit them by hand.
- [ ] Scale a decimal such as `0.1` to `100000000000000000` once, when you encode it. The chain's REST answers are already plain decimals.
- [ ] An answer that did not arrive is **unknown**, never zero and never "none".

[State and data](state-and-data.md)

## 2. Pay from the vault

- [ ] A player's vault, main address and signing key are three different things. Spend from the vault.
- [ ] If the vault is short and another address the player controls holds the rest, collect only the shortfall, in the **same** transaction as the spend.
- [ ] To take back stake, use the vault's own first.

[Player funds](../../api/webapp/player.md) · [reactor positions](../../api/webapp/infusion.md)

## 3. Send once

- [ ] Save the signed bytes, hash, account and expiry **before** you broadcast.
- [ ] After a reload or a lost connection, look the hash up. Never send again because you did not hear back.
- [ ] Treat a transaction as gone only when it has expired, the chain has no record of it, and the account's sequence has not moved.
- [ ] One queue for each account, shared by every tab.
- [ ] "Accepted" is not "worked". Check the result in the block, then wait for your API to catch up before you show new numbers.
- [ ] Signing out forgets the key but keeps the record of anything still uncertain.

[Actions and signing](actions-and-signing.md)

## 4. Register devices with consent

- [ ] The device that holds the new key signs `CHAIN<chainId>|REGISTERADDRESSPLAYER<playerId>ADDRESS<address>NONCE<nonce>`. Read the nonce from the chain's address query.
- [ ] Change what a key may do with `MsgPermissionSetOnAddress`, and keep any permission your screen does not show.

[Devices](../../api/webapp/player-address.md) · [sign in](../../api/webapp/auth.md)

## 5. Prove work and stay fresh

- [ ] Keep the job, challenge, limit, first legal height and deadline together. A changed challenge means a new proof.
- [ ] Read daily progress separately from live work. Use the block timestamp for the UTC deadline. A rig can lapse without a status event.
- [ ] Handle a Fleet Depot sale separately from a destroyed ship. A sale frees its slot immediately. A wreck occupies it until the sweep.
- [ ] Live events have no replay. Refresh authoritative state after a reconnect.

[Proof of work](work-and-pow.md) · [live events](realtime-grass.md)

## 6. If you run the servers too

- [ ] Deploy the database migrations and the indexer that match each other. Check the inventory and work projections at the indexed height.
- [ ] For a mounted webapp checkout run `npm ci` and `npm run build` in its `src/` directory. Check that the served page loads the hashed entry in `public/js/manifest.json`, then reload open tabs. Use `npm run dev` there to watch for edits.
- [ ] Run **one** copy of the web app. Its sessions, limits and locks are not shared between copies.
- [ ] Tell it which proxies to trust, or every visitor shares one rate limit.
- [ ] Practise a restore before you need one.

[Guild Stack](../../knowledge/infrastructure/guild-stack.md) · [database](../../knowledge/infrastructure/database-schema.md)

## Before you ship

Try each of these in a real browser, over HTTPS:

- [ ] Two tabs open. A reload in the middle of a send. The network lost just after a send.
- [ ] A very large amount goes out and comes back unchanged.
- [ ] A new device is added, limited and removed.
- [ ] A proof finishes while the tab is in the background. A daily reset occurs while it is offline.
- [ ] A cloaked ship dies to a counter. A sold ship disappears. A replacement occupies the slot before a delayed read returns.

## Where the web client does it

Paths are in [structs-webapp](../repos.md). Its tests, under `tools/proto/`, are the best examples to copy.

| Step | Files | Tests |
|---|---|---|
| 1 | `tools/proto/generate.cjs`, `src/js/util/MessagePayload.js`, `ExactInteger.js` | `wire`, `query` |
| 2 | `src/js/managers/TransferPreparation.js`, `VaultFunding.js`, `ReactorPreparation.js` | `transfer`, `retained-funding`, `reactor` |
| 3 | `src/js/managers/SigningSubmission.js`, `SigningQueueManager.js`, `TransactionJournal.js` | `submission`, `session`, `startup` |
| 4 | `src/js/managers/AuthManager.js`, `DeviceRegistrationStore.js` | `registration`, `device-change` |
| 5 | `src/js/managers/TaskManager.js`, `WorkRefreshManager.js`, `ProductionManager.js`, `src/js/workers/TaskWorker.js` | `work`, `work-recovery`, `production`, `fleet-depot`, `gameplay` |

```bash
npm ci --prefix src
npm ci --prefix tools/proto --ignore-scripts
npm --prefix src run test:proto
```

These run offline. They do not show that a live node accepts what your fork signs, and database tests need a throwaway database, never your guild's.
