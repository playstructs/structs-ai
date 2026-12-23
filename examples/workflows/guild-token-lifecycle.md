---
title: "Guild token lifecycle: mint, convert, redeem"
description: A worked economic workflow covering mint, convert, redeem, and the uguild send restriction end to end.
---

# Guild Token Lifecycle Workflow

**ID**: guild-token-lifecycle

---

## Prerequisites

- Player online, with a signing key that holds `PermTokenTransfer`
- Mint/confiscate need guild bank privileges (`PermGuildTokenMint` / `PermGuildTokenBurn`)
- Alpha in the right **vault**: the guild vault for mint (`structsd query structs vault [guild-id]`), your player vault for convert-in and redeem (`playerInventory.rocks`). The signing key's own balance is not used
- Target guild already exists (convert cannot create a denom)

## Security Warning

Guild tokens are trust-based. Guilds control mint, redeem policy, and confiscate-and-burn. Convert is the open market path; mint/redeem remain guild-privileged.

## Steps

### 1. Read collateral and supply

Guild webapp (session cookie): `GET /api/guild-bank` for every guild's `collateral`, `supply`, and `ratio`; `GET /api/inventory/denom/uguild.{guild-id}/page/1` for holders. See [Webapp analytics and charting API](../../api/webapp/analytics.md).

Chain fallback (authoritative if the indexer lags):

```
structsd query structs guild-bank-collateral-address [guild-id]
structsd query bank balances [collateral-address]
structsd query bank denom-owners uguild.[guild-id]
```

### 2. Mint (guild-privileged)

```
structsd tx structs guild-bank-mint TX_FLAGS -- [alpha-amount] [token-amount]
```

Ratio is captured at action time. Alpha leaves the **guild vault** and the minted tokens land in the guild vault; the signer's funds are untouched. The signer's guild is implicit — a guild owner who is not a member passes `--guild-id`. The guild starts life with 1,000,000 ualpha of collateral and 1,000,000 tokens from founding.

### 3. Convert ualpha → token (open path)

Anyone with `PermTokenTransfer` can buy an existing guild token at the live collateral ratio; the ualpha is debited from the buyer's **player vault** and the tokens are credited there. Convert-in fee stays in that guild's collateral. `min-amount-token` is the required slippage floor:

```
structsd tx structs guild-bank-convert TX_FLAGS -- [guild-id] [alpha-amount] [min-amount-token]
```

### 4. Convert token → token

Atomic source redeem then target convert. Both guilds keep their fees:

```
structsd tx structs guild-bank-convert-token TX_FLAGS -- [amount]uguild.[source-id] [target-guild-id] [min-amount-token]
```

### 5. Redeem for Alpha

Tokens are burned from your player vault and the Alpha is paid into it. Payout is `floor(amount * collateral / supply)` minus the guild's convert-out fee, `ceil(payout * bankConvertOutFee)`. What is left must clear `min-amount-alpha`:

```
structsd tx structs guild-bank-redeem TX_FLAGS -- [amount]uguild.[guild-id] [min-amount-alpha]
```

### 6. Send restriction

`uguild.*` may only go to a registered player, a player or guild **vault**, the structs module account, or an indexed provider pool. IBC and unregistered addresses reject with `recipient_not_eligible`. Prefer `player-send` between registered players.

### 7. Confiscate and burn (Tier 2)

```
structsd tx structs guild-bank-confiscate-and-burn TX_FLAGS -- [token-amount] [address]
```

`[token-amount]` is a raw integer of your guild's own `uguild.<id>` base units, with no denom suffix (`--guild-id` names a guild other than your own). Collateral is untouched, so every remaining token's backing rises. Audited forever. Damages reputation.

## Risks

| Risk | Result | Prevention |
|------|--------|------------|
| Over-minting | Thin collateral, convert/redeem slip | Watch collateral vs supply before mint |
| Slippage miss | Convert rejected | Set `min-amount-token` from the live ratio |
| Send to IBC / raw address | `recipient_not_eligible` | Send only to registered players, vaults, or provider pools |
| Confiscate-and-burn | Holder balance gone, reputation hit | Rank revocation is usually enough |

`TX_FLAGS` per [Structs Skill Conventions](/skills/conventions.html). Canonical economics: [Central Banks](../../knowledge/economy/guild-banking.md).
