---
description: "Exact transaction intents, wallet proofs, native preparation, durable submissions, charge scheduling, and confirmed outcomes."
---

# Actions and signing

The client saves an intent, prepares it against current indexed/native evidence,
signs and verifies the exact transaction, journals it before sending, then reconciles
its committed result. A timeout or CheckTx acceptance cannot establish success.
Use matching API, schema, generated types and workers. The queue accepts fresh
intents only for the protocol in [the client snapshot](state-and-data.md#snapshot-metadata-and-readiness).

## Wallet

`WalletManager` uses CosmJS `DirectSecp256k1HdWallet` with prefix `structs` and a
12-word mnemonic generated from 16 random bytes. It supplies no custom `hdPaths`.
The reference browser stores wallet material in localStorage; that storage is within
the page's trust boundary. See [Safety and approval](../../SAFETY.md) before adopting its custody
model. Do not put private keys in API bodies, journals or diagnostics.

### Off-chain proof signatures

The browser signs the SHA-256 digest of the exact UTF-8 string with secp256k1.
Its CosmJS signature is hex-encoded and contains 32 bytes of R, 32 bytes of S
and one recovery byte. Verification uses the 64-byte R and S pair. The public
key is compressed 33-byte hex. Keep these proofs separate from protobuf
transaction signing.

| Use | Signed message |
|---|---|
| Guild proxy signup | `GUILD{guildId}ADDRESS{address}NONCE0` |
| API login/token | `LOGIN_GUILD{guildId}ADDRESS{address}DATETIME{unixTimestamp}` |
| Address registration | Exact preimage below; the separator is one literal pipe |

```text
CHAIN{chainId}|REGISTERADDRESSPLAYER{playerId}ADDRESS{address}NONCE{proofNonce}
```

Login timestamps are canonical decimal strings less than 600 seconds from server
time in either direction. Registration reads the current native address nonce and
requires the target to be unassociated. It also carries the issued activation UUID
through the [device workflow](../../api/webapp/player-address.md). An uncertain registration must be reconciled before requesting a replacement.
Denying an activation removes its pending code. A definitive failure lets the
waiting device start over.

Before revoking a device the browser checks whether the chain can sweep its
balances. If funds may remain or the preview is unavailable, the user must
agree to leave balances behind. A device without authority to revoke itself
can sign out locally. That leaves its on-chain registration intact.

## Signing client and registry

`SigningClientManager` combines CosmJS `defaultRegistryTypes` with generated
`src/js/ts/structs.structs/registry.ts`. Pin the [release source](../../reference/facts.md#source-repositories), Buf dependencies and generator tools together. Check generated codecs and registered messages against the client’s supported operations.

`forceLong=string` preserves 64-bit protobuf fields. `MessagePayload` validates the
actual generated request schema before persistence and again on restore; unknown
fields and already-rounded unsafe numbers are rejected. Keep integer and coin
amounts as canonical decimal strings. LegacyDec protobuf strings encode scaled
18-place integer atoms, while LCD JSON uses decimal text; the codec adapter handles
that distinction without Number arithmetic.

`creator` is injected from the transaction's fixed signing account when encoding.
A source address, target device or spending owner is a subject, not an alternate
signer. Vault addresses have no private keys. The queue checks account scope again
before preparation and sending.

### Protocol-aware intents

| Intent | Preparation |
|---|---|
| Alpha transfer | Current native ownership/TokenTransfer and vault-first funding with eligible retained collection; selected player resolves to that player's vault, explicit address stays literal |
| Reactor change | Same-height native/indexed complete positions; vault first, then eligible retained addresses deterministically |
| Generator funding | Native target/type/owner/TokenInfuse, vault-first funding with eligible retained collection and current stored output |
| Address registration | Target consent, current nonce/protocol, current signing key and requested grant |
| Device change | Current ownership, nonce lifetime and appropriate permission ceiling; native permission-set/revoke |
| Gameplay | `GAMEPLAY_PERMISSIONS` lists 108 message types. Check actor, payload and required key bits, then simulate the exact transaction. Some permissions depend on the object or role and are selected by the native handler. |

The generated registry describes wire types. `GameplayIntent` fixes the actor
and payload and `MessageRules` checks fields before queuing. An entry here
does not imply a menu button. In particular, the low-level queue methods
expect exact payment terms and asset owners from the caller. Use the
`queueMsg…` builders or an economic or device intent. A plain queue entry
without a matching `intentProtocol` cannot be signed.

| SigningClientManager operation | What the caller approves |
|---|---|
| `queueMsgFleetDepotBuy` | One ship, the selling guild's denom, maximum total, destination ambit and slot |
| `queueMsgFleetDepotImport` | A `MsgFleetDepotBuy` with `deliveryMode: 'depot'`, quantity and a distinct receiving depot. The receiving depot pays. |
| `queueMsgFleetDepotSell` | A specific ship, [sale proof](work-and-pow.md#fleet-depot-sales), depot, denom and positive minimum total |
| `queueMsgVaultSend` | Sending and receiving owner IDs and coins. A Fleet Depot can exchange treasury funds only with its own guild. |
| `queueMsgVaultIBCTransfer` | A fixed voucher amount, source channel, receiver, absolute destination timeout and optional packet memo. Only `ibc/` followed by 64 uppercase hex digits is accepted. No route is approved for native Alpha. |

Check the [Fleet Depot trade conditions](../../knowledge/mechanics/fleet-depot.md)
again at submission. For an [IBC transfer](../../tokenomics/ibc.md) track the
packet after the source transaction commits. Its timeout is independent of
the local transaction's validity window.

For provider deletion, `queueMsgProviderDelete` closes at most 32 agreements
per transaction. Recheck the provider after each confirmed batch. When
`queueMsgProviderRecoverBalance` reports `incomplete`, another recovery is
needed. Confirm each result before submitting another request.

Reactor withdrawal creates one atomic transaction across at most 16 positions.
It rejects an incomplete request rather than making a partial withdrawal. Native
pagination and request/time budgets are bounded, every batch is simulated, and
ineligible retained stake does not become a fabricated available balance. See
[Client state, data, and precision](state-and-data.md) for exact read models.

### Fees and exact signed preparation

The client requests zero `ualpha` in fees. The default `FEE` has gas
`500000` for a single-message Alpha transfer. Gameplay, device registration
and management, reactor and generator preparation and transfers collecting
retained funds request `20000000` gas.

The gas request does not decide the fee route. `MsgVaultIBCTransfer`,
`MsgGuildCreate` and `MsgReactorRestart` use ordinary gas. A node with a
minimum gas price can refuse the browser's zero fee on those routes. Check
[transaction routing](../../knowledge/mechanics/transactions.md) and the
node's policy before promising a free action.

`SigningSubmission.prepare` reads account number/sequence and authority at a pinned
native height, checks the API contract and required projection evidence, then calls
CosmJS `sign` with that explicit account/chain context. Installed CosmJS uses Number
for account number/sequence and query heights; unsupported unsafe values are refused.

The client decodes and checks the wallet's returned message bytes, order, memo,
timeout, fee, mode, signer and signature against the intended transaction. It hashes
the exact TxRaw bytes. Reviewed intents simulate those same signed bytes at the
preparation height; simulation must fit the selected gas limit. Before sending,
the client rechecks the connection and account identity. Simulation reserves nothing;
only committed chain execution determines success. Reactor/generator preparation
compares the signing sequence at the indexed height with a fresh native read and
defers when they differ, so readable but lagging state cannot sign an old sequence.
The browser sets the signed timeout height to the observed native height plus
60 blocks. If that timeout height has already committed by the end of preparation,
the client defers the unsent intent.

## The dual-lane queue

`SigningQueueManager` keeps FIFO action and immediate lanes. It selects at most one
new transaction per observed block per address. An eligible charged action has
priority; a blocked action head permits immediate work, including proof completions.
An uncertain submission that can still execute reserves new sends in both lanes. Historical unknown outcomes do not reserve the signing account.

### Sequence numbers and account ownership

Same-origin tabs share a Web Lock keyed by chain and signing account. Inside that
lock the queue reloads the per-intent journal before preparing or sending. A missing
Web Locks implementation or failed durable storage prevents a new send; there is no
unlocked fallback. A secure context with Web Locks is required: localhost was tested; a non-local deployment needs HTTPS and origin-specific acceptance. Different origins/devices need their own account coordination.

Account changes suspend and drain the old queue, persist its evidence under its own
scope, cancel its observers and only then attach the new wallet. A save failure
refuses the handoff. A sequence change elsewhere never proves an old transaction
failed and never authorizes automatically signing its replacement.

### Charge gating

The browser's conservative scheduler/display convention is:

```text
projectedCharge(H) = H - (max(confirmedLastAction, scheduleAnchor) + 1)
```

This client offset is separate from the chain's elapsed-block charge calculation.
The action lane waits until its confirmed last-action source has loaded. A local
optimistic drain affects only display. The anchor advances on a verified successful
charged transaction's inclusion height and disappears when confirmed state catches
up. When charge is short the head waits for another block.

### Persistence

`SigningTransaction.isFromThisRelease()` checks the saved `intentProtocol`
against `v0.24.0`. Discard an unsent intent or unsent prepared transaction
with a mismatched protocol. Preserve anything that might have been sent and
look it up by its original hash. A protocol mismatch never authorizes replay.

Queue snapshot version 3 uses `signingQueue:{wsUrl}:{address}`. Each intent also has
an independent `signingJournal:{chainId}:{address}:{id}` record. The snapshot cannot
erase signed evidence. Signed bytes/hash and the `prepared` record must be durably
written before the separate `broadcasting` marker; only then can the network send
run. The connection epoch/account check also runs before the broadcasting marker:
a failure there leaves a prepared, provably unsent intent. Queue snapshots merge
other tabs' unseen unsent entries before writing, and a failed session-boundary
check restores the selected intent to its lane. Terminal history is bounded, except records still referenced by saved device-action pointers. Unresolved evidence is never pruned simply for its age.

| Journal/state | Recovery meaning |
|---|---|
| queued / current-format preparing without send evidence | Demonstrably unsent; revalidate before trying |
| prepared journal | Exact bytes saved, but no durable send marker; rebuild only this unsent intent |
| broadcasting / accepted / unknown | May have reached the chain; retain bytes/hash and reconcile only |
| historical / unknown | Record without signed identity, or durable native proof its signed sequence was consumed; preserve the unknown outcome and permit new explicit actions, never replay it |
| succeeded | Matching committed code 0 |
| dropped | Definitive rejection, failure before sending, or proved non-execution after signed expiry |
| cancelled | Explicit cancellation of unsent work |

The 30-minute age limit applies only to unsent intents. In-flight records
without signed identity remain unknown history and never become fresh sends. They
do not block new explicit actions. Corrupt active queues or journals still block
signing until explicitly recovered. The Account page (the menu's Settings cog)
offers "Set Aside and Continue" for this case, with an unknown-outcome warning. Under the account lock,
unreadable records are copied unchanged into `signingJournal:quarantine:...`;
the copy is read back before the active record is removed. Readable journal
records continue through ordinary reconciliation. This is not automatic storage
clearing, cancellation or evidence that a send failed. Quarantined copies survive
logout. Logout clears private browser state
and closes the unsigned session boundary while retaining public journals.

Lane entries with a nonzero attempt count or recorded broadcast block are
possible sends, even when their status says queued or an earlier import saved them
as version 3. They remain unknown history. The current endpoint/account's `.corrupt`
backup is preserved verbatim. Identifiable possible sends are imported for
observation; malformed backups are not executed and do not reserve the account.
A backup with valid current signed identity still follows native reconciliation.
Unsigned-only backups are not replayed. Historical import itself does not require
the explicit unreadable-active-state recovery action described above.
This preserves evidence without resolving an identity-free transaction's outcome
or inspecting another origin's storage. A manually repeated action can execute
again if the earlier action already committed; no automatic repeat is permitted.

### Retries and settlement

The queue never resends signed bytes automatically. The [task manager](work-and-pow.md#restoring-after-a-reload)
can offer a proof again after a terminal refusal and a fresh work check. `broadcastTxSync` code 0 is admission,
not completion. A valid CheckTx rejection can settle failure; an ambiguous transport
failure cannot. `find` looks up the original hash and verifies exact bytes, hash,
chain, block/commit identity, transaction index and execution code. A missing hash,
RPC outage or local deadline leaves the result unknown. After exact native TxNotFound, a nonzero signed timeout can settle as dropped only when a later committed snapshot proves the same account number and an unchanged signed account sequence. A passed height alone is insufficient. A later committed snapshot of the same account
with an advanced sequence proves the old signed bytes cannot execute again. Save
that proof durably and release the signing reservation while keeping the outcome
unknown; this is not a failed or successful receipt. Conflicting/unavailable
evidence stays held. Retain the original bytes and proof; never automatically sign
a replacement. Bounded lookups prioritize possible live sends before historical
records and rotate within each group. Historical lookups start with a 10-block
interval and double up to 600 blocks; this in-memory schedule does not expire
submission evidence.

`whenSettled(id, signal)` resolves with the terminal transaction; check `status`.
It remains pending for uncertainty. Aborting a view observer rejects only that
observer, not the transaction. Persist the queue ID with the action/work so reload
reattaches to the same operation. `SIGNING_TRANSACTION_SETTLED` notifies observers,
including the authoritative Alpha refresh path.

### Recovering a silently dead signing socket

`OwnedRpcClient` owns the socket and bounds requests. Resume checks use fresh chain
status, share one in-flight probe, respect connection/session epochs and do not
replace the first startup connection. Visibility, focus, pageshow, online and
watchdog paths can recover transport and reconcile journals. A dead socket does
not become a failed payment.

## End to end: building a struct

```text
Existing Deploy control
  → capture gameplay intent and enqueue in the action lane
Block / confirmed charge
  → read API/native authority, sign, verify, simulate exact bytes
  → journal prepared + send marker
  → broadcast once and reconcile original hash
Matching committed success
  → observe indexed work with the original start anchor
  → match the challenge, start height and current target before submitting proof
  → queue completion and retain its durable transaction ID
```

Pending visuals are not receipts. Refresh authoritative indexed state after inclusion
and on notification loss/reconnect. The [work lifecycle](work-and-pow.md) keeps local
worker completion distinct from successful native completion.

## Error handling

Keep view, session and action lifetimes separate. Closing an offcanvas cancels its
preview work, while the action observes its persisted transaction. Stale reads and
notifications must not complete a different action or affect a new wallet session.

The existing transfer flow returns a definitive failure to its confirmation screen
with recipient/amount preserved. An unknown send stays protected against duplicates.
Deploy and action controls handle enqueue refusal before adding pending visuals, and release only their own operation lock after a definitive failure. Device and gameplay actions likewise require terminal evidence before reporting
success. Transfer/reactor waiting views can be left while the action continues;
a committed receipt awaiting indexing is reported separately and never becomes a
new send. A successful self-revoke may clear local state without waiting for an API
read that the revoked key can no longer authenticate.

### Desktop adds a native Replicant signer

The separately reviewed Desktop source has two additional signing modes for Replicants (virtual players).
Its baseline below does not certify compatibility with this webapp integration:

- `sync` / `async` use the Rust ↔ webview bridge and CosmJS.
- `native` / `native_async` sign in Rust and broadcast through LCD REST.

At sign-in, `native_signer_import` can transfer the mnemonic from the webview once. Rust
normalizes it, verifies that `m/44'/118'/0'/0/0` derives the signed-in device address,
stores it in the OS keychain, and retains a zeroized BIP39 seed in memory. A child key at
`m/44'/118'/0'/0/N` is derived per sign and dropped before the first await. Until import
succeeds, native modes fall back to the webview bridge.

Native signing tracks account number/sequence per address, advances on mempool acceptance,
and resets from the chain's expected sequence on disagreement. A per-account mutex is
shared with the JS bridge so modes cannot race one account; `tx_gate_cap` bounds
cross-account concurrency. `native_async` returns after CheckTx acceptance and later emits
`tx_settled`, while `native` waits for inclusion.

MCP callers request signatures without receiving the mnemonic. The Rust process
and OS keychain belong inside the signing trust boundary. See [Agent security](../../awareness/agent-security.md).

*Browser preparation and recovery reviewed against structs-webapp `b7ef5c5d`
in WalletManager, SigningClientManager, SigningSubmission, SigningTransaction,
SigningQueueManager, AuthManager, GameplayIntent, MessageRules, ChainProtocol
and the preparation modules.*

*Desktop integration retains its separate verification against
`3f04437d5606d6736df41301bb980893129a7912`: `mcp/native_signer.rs`,
`vplayer_bridge.rs`, `tx_gate.rs`, `tx_retry.rs`, and `tools/system.rs`.*
