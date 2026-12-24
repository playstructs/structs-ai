---
title: "Read the block height and settings (chain API)"
description: "Query system-level state on the consensus network: chain parameters, vault addresses, and signature validation."
---

# Read the block height and parameters

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address.

| `GET` | Gives |
|---|---|
| `/blockheight` | Current block height |
| `/structs/structs/params` | Module parameters |
| `/structs/vault/{ownerId}` | Vault address for a player or guild |
| `/structs/structs/guild_charter` | Charter timing and difficulty |
| `/structs/validate_signature/{address}/{proofPubKey}/{proofSignature}/{message}` | Validate a signature |

## Get Current Block Height

`GET /blockheight`

Returns the current block height of the blockchain.

```bash
curl https://public.testnet.structs.network/blockheight
```

```json
{
  "blockHeight": "12345"
}
```

`blockHeight` is a uint64, so it is a decimal string. This route does not use the `/structs` base path.

## Get Module Parameters

`GET /structs/structs/params`

Returns the current module parameters for the Structs module. Staking-related params worth reading before you infuse: `diversityMaxBonusBps` (5000), `diversityTargetExtraReactors` (9), `reactorStakeCapBps` (3000), `reactorStakeCapMinValidators` (10). The charter settings `guildCharterDifficultyRange` and `guildCharterReactorAge` do not gate guild creation.

## Vault

`GET /structs/vault/{ownerId}`

Resolves the deterministic vault account for a player (`1-N`) or guild (`0-N`). **CLI**: `structsd query structs vault [owner-id]`. Response: `ownerId`, `address` (bech32), `provisioned` (whether the account exists on chain yet — it is created lazily on the first write). Refined Alpha, stake and Central Bank balances live at this address; read them with the standard `bank` module (`/cosmos/bank/v1beta1/balances/{address}`). See [Vaults](../../knowledge/mechanics/energy.md#vaults-where-game-alpha-lives).

## Guild Charter

`GET /structs/structs/guild_charter`

The `guild-charter` query returns `anchor`, `age`, `difficulty` and `difficultyRange`. To [found a guild](../../run/found-a-guild.md), use `guild-create`. It charges the signing player’s vault {% include fact.html id="F.guild.create_cost" %} and rejects charter proofs.

## Validate Signature

`GET /structs/validate_signature/{address}/{proofPubKey}/{proofSignature}/{message}`

**CLI**: `validate-signature`. Used by guild proxy signup verification, not gameplay.
