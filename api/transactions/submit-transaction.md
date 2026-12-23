---
title: "Submit a transaction"
description: "The endpoint that takes a signed transaction, what each field holds, how to read the reply, and what to do when there is none."
redirect_from:
  - /schemas/requests
  - /schemas/requests.html
---

# Submit a transaction

```
POST https://public.testnet.structs.network/cosmos/tx/v1beta1/txs
```

It needs no login: the signature inside is the authority.

```json
{
  "tx_bytes": "BASE64_OF_SIGNED_TXRAW",
  "mode": "BROADCAST_MODE_SYNC"
}
```

| Field | What it is |
|---|---|
| `tx_bytes` | The whole signed `TxRaw` protobuf, in base64. Readable JSON with `body` and `signatures` is refused |
| `mode` | `BROADCAST_MODE_SYNC` waits until the node has checked the transaction. It does not wait for a block |

## Read the reply

```json
{ "tx_response": { "txhash": "A1B2…", "code": 0, "codespace": "", "raw_log": "" } }
```

- **`code` is 0:** the node accepted it. Ask for `GET /cosmos/tx/v1beta1/txs/{hash}` until it is in a block, about a second and a half later. The `code` in *that* answer is the result.
- **Any other `code`:** it was refused and will not run. [Look it up](../error-codes.md), with its `codespace`.
- **No reply:** it may still land. Ask for the hash, which you can work out before you send: the SHA-256 of the `TxRaw` bytes, in capitals. Never sign a second one to be sure.

The guild's own API cannot send a transaction for you, and its login does not sign one. The node's RPC port is another way in; use one or the other, not both.

## See also

- [Sending](../../patterns/README.md#sending): the steps before and after this one
- [Messages and commands](messages.md)
- [How the web client signs](../../develop/client/actions-and-signing.md)
- [A worked example](../../examples/auth/consensus-transaction-signing.md)
