---
description: "Signing and submitting transactions to the consensus network, step by step: get account info, build, sign, broadcast."
---

# Consensus Transaction Signing

**In JavaScript,** read how the [Lab](/lab/) does it with CosmJS: [`signer.js`](https://github.com/playstructs/structs-ai/blob/main/scripts/lab/src/signer.js) loads the messages, and `signTx` in [`core.js`](https://github.com/playstructs/structs-ai/blob/main/scripts/lab/src/core.js) signs. The steps below use the command line.

This example initiates one Ore Extractor for an existing player. Use a trusted `structsd` keyring or an established Cosmos SDK signer. Keep private keys, mnemonics and credentials local. Review [SAFETY](../../SAFETY.md) and the operator's spending and autonomy limits before approving a transaction.

## Step 1: Get Account Information

Check the intended chain ID with `structsd status`. Resolve the signing address and confirm authority over the player. At one committed height, check the home fleet and planet, the player's charge and available power, and the selected land slot.

```sh
structsd keys show [key] -a
structsd query structs address [signing-address]
structsd query structs player 1-7
structsd query structs fleet 9-7
structsd query structs planet [planet-id]
structsd query structs struct-type 14
```

For an ordinary account, `GET /cosmos/auth/v1beta1/accounts/{address}` returns the account number and sequence. Read both as exact integers. Manage one outstanding signing sequence per account. The account sequence is separate from an address registration nonce, a guild proxy nonce or a work proof nonce.

## Step 2: Create Transaction

For this example, player `1-7` is online with one charge, an online Command Ship on station, no existing Extractor and at least 500,000 mW of available power. Land slot zero is free. The following is the message inside `body.messages`. Replace the illustrative creator with the actual signing address.

```json
{
  "@type": "/structs.structs.MsgStructBuildInitiate",
  "creator": "structs1...",
  "playerId": "1-7",
  "structTypeId": "14",
  "operatingAmbit": "land",
  "slot": "0"
}
```

Type 14 determines that the build belongs on the player's planet. The chain validates ownership, position, limits and power. Initiation reserves the draw and creates a struct ID. A separate timed completion is required.

## Step 3: Sign Transaction

The interactive CLI constructs the transaction, simulates gas and prompts for confirmation before signing and broadcasting. Verify the network, signer, message, gas and any fee at that prompt. This example uses the keyring configured for the intended chain.

```sh
structsd tx structs struct-build-initiate --chain-id [chain-id] --from [key] --gas auto --gas-adjustment 1.5 -- 1-7 14 land 0
```

For an SDK integration using `SIGN_MODE_DIRECT`, have the signer encode the approved body and auth info, including signer sequence and simulated gas. The protobuf `SignDoc` binds those bytes to the chain ID and account number. Preserve the exact body and auth-info bytes in `TxRaw` with the resulting signature. A change to those fields requires fresh review and signing.

## Step 4: Submit Transaction

Use one submission path. The interactive command above already broadcasts. An SDK client submitting its own signed transaction can send the following body to `POST /cosmos/tx/v1beta1/txs` with JSON content type.

```json
{
  "tx_bytes": "base64_encoded_TxRaw",
  "mode": "BROADCAST_MODE_SYNC"
}
```

Record the transaction hash. A synchronous response with `tx_response.code = 0` indicates admission. Check inclusion and execution separately.

```sh
structsd query tx [transaction-hash]
structsd query structs struct [new-struct-id]
structsd query structs build-work [new-struct-id]
```

Check committed code zero, owner, type, slot and the work challenge for the newly created ID. After completion the Extractor waits offline for explicit activation. See [planet setup](../workflows/planet-setup.md).

## Handling Sequence Errors

Resolve any pending hash and check current game state first. If the requested build already exists, continue with its job. If the transaction was definitively rejected, refresh account number, sequence, authorization, charge and slot availability before generating and signing another request. A timeout or missing immediate lookup alone leaves the outcome unresolved.

## Cross-References

- API quick reference: [API Quick Reference](../../reference/api-quick-reference.md)
- Action protocol: [Action protocol for submitting transactions](../../patterns/README.md#sending)
- Permission examples: [Permission Examples](permission-examples.md)
- Error handling: [Error Handling Protocol](../../patterns/README.md#errors)
- Security patterns: [Keys and sessions](../../patterns/README.md#keys-and-sessions)
