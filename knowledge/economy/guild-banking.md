---
title: Guild banking and Central Banks
description: "Central Bank mint, redeem, and convert: collateral ratios, uguild send limits, and how guild tokens differ from going it alone."
---

# Central Banks

Every rule of a guild's Central Bank: minting, collateral, converting and redeeming. New to it? Start with [Guild tokens](../../tokenomics/guild-tokens.md).

---

## Overview

Guilds operate **Central Banks** that mint tokens backed by Alpha Matter collateral. This creates guild-specific economies—members can transact in tokens rather than raw Alpha Matter. The system is **trust-based**: token value derives from collateral ratio and guild credibility. Control of a Central Bank is control of a guild's economic engine.

---

## Core Mechanics

| Concept | Description |
|---------|-------------|
| **Founding issuance** | `guild-create` takes 2,000,000 `ualpha` from the founder's vault. It burns half and deposits half as collateral for 1,000,000 base units of `uguild.<id>` issued to the guild vault. Prior deposits at the collateral address increase that initial backing. The fee payer or authorized fee granter also covers the network fee, which can apply even if execution fails |
| **Guild vault** | The guild's own protocol account (`structsd query structs vault [guild-id]`). Holds the founding tokens, mint output, rank-sale revenue and any Alpha the guild earns. Spent with `vault-send`/`player-send` (`PermTokenTransfer` on the guild) |
| **Collateral** | Alpha Matter held in the guild bank collateral pool; backs token value |
| **Collateral ratio** | Read `collateral / supply` in base units at one height. Zero supply leaves the ratio undefined. Both quantities must be positive to convert or redeem. A guild mint can restart issuance |
| **Minting** | Requires `PermGuildTokenMint` and `PermTokenTransfer` on the guild. The minter chooses both positive amounts. `guild-bank-mint` moves Alpha from the guild vault into collateral and issues tokens into the guild vault. A mint can dilute existing holders |
| **Convert** | With `PermTokenTransfer`, spend Alpha from your player vault. The entire input enters collateral. The vault receives `floor((input − ceil(inFee × input)) × supply / collateral)` token units at the pre-trade ratio. Protect the payout with `minAmountToken` |
| **Convert-token** | Redeem source tokens and convert the net Alpha in one transaction. Check a positive minimum on the final target units after both fees and both rounds of integer arithmetic |
| **Redemption** | Tokens are burned from the redeemer's player vault and Alpha is paid into it; gross payout is `floor(amount * collateral / supply)`, minus the convert-out fee (`ceil(outFee * gross)`, which stays in collateral) (`guild-bank-redeem`); CLI requires `min-amount-alpha`, checked against the net payout |
| **Rank sales** | A guild may price ranks in its own token (`guild-update-rank-purchase`); buyers pay from their vault into the guild vault (`guild-rank-purchase`, `guild-membership-join-by-rank-purchase`). Compare revenue with the authority conferred by each rank |
| **Send restriction** | Guild tokens require eligible domestic recipients. Provider pools take Alpha or their own rate currency. Restricted depot deposits require a trade or an authorized parent-guild transfer. Guild tokens cannot leave over IBC. |

### Separate treasury accounts

| Account | Purpose |
| --- | --- |
| Central Bank collateral address | Backs token issuance and redemptions |
| Guild vault `0-N` | Holds treasury coins, rank receipts and mint proceeds |
| Fleet Depot vault `12-N` | Holds trading funds, including other guilds' tokens for imports |
| Provider pools | Retain collateral and earnings until settlement and payout. Guild confiscation is blocked while these pools are indexed. |

Use `vault-send` for treasury transfers between a guild and its own depot. Funding accepts guild tokens. Withdrawals to the guild can recover any coin. The signing key and player need token transfer on the guild for either direction. A depot operator with only a listing grant cannot withdraw. Verify both vault balances independently. See [Fleet Depot trading](../mechanics/fleet-depot.md).

---

## Token Lifecycle

| Phase | Action | Notes |
|-------|--------|-------|
| **Founding** | 1,000,000 ualpha collateral → 1,000,000 `uguild.<id>` in the guild vault | Automatic on `guild-create`; another 1,000,000 ualpha is burned |
| **Minting** | Guild vault deposits Alpha; tokens land in the guild vault | Privileged; the minter picks both amounts, so a mint can dilute holders |
| **Convert in** | Holder spends `ualpha` for tokens at the live ratio | Open market path; fee stays in collateral |
| **Circulation** | Tokens used for payments, agreements, rank purchases and Fleet Depot trades | Trust in guild still determines acceptance; `vault-send` is the native rail |
| **Convert across** | `guild-bank-convert-token` redeems source then mints target | Both guilds keep their fees |
| **Redemption** | Token holders redeem for Alpha | `floor` against current collateral and supply, minus the convert-out fee; CLI requires `min-amount-alpha` slippage |

---

## Strategic Importance

| Factor | Implication |
|--------|-------------|
| Strong reserves | Guild can extend credit, pay mercenaries, fund operations in token |
| Dilution and burns | Collateral sits in a module account raids cannot touch (raids take stored ore only). Backing falls when a mint issues tokens below the live ratio, and rises when tokens are confiscated and burned, since collateral is untouched |
| Guild stability | Agents should evaluate collateral health when assessing guild viability |
| Independent operators | Eligible players can acquire tokens by conversion or trade and use them in depot transactions without joining the issuing guild |

---

## Collateral Management

- **Reserve health**: Monitor Alpha Matter reserves vs. token circulation.
- **Raid vulnerability**: Alpha Matter in reserve is on-chain and not stealable; but raids on member planets can drain guild's ability to maintain reserves if members contribute from mined ore.
- **Redemptions** reduce both collateral and supply. At a positive remaining supply, fees and rounding can increase the backing per token. Compare the ratio before and after a mint to check for dilution. Each fee rate can reach nearly 100%. A [worked example](../../tokenomics/guild-tokens.md#turning-alpha-into-tokens-and-back) shows how a 50% fee affects remaining holders.

---

## Agent Considerations

- Evaluate guild stability before recommending token acceptance or guild membership.
- Collateral ratio is a key metric for guild economic health.
- Raids cannot drain the collateral pool. Watch instead for mints that issue tokens below the live ratio, which dilute every holder.
- Mercenary contracts may specify payment in guild tokens; verify guild credibility.

**Issuer risk.** A guild can dilute backing through a mint or exercise confiscation powers over eligible holdings. Check the current supply, collateral and protected pool status before accepting a large payment.

> **HTTP bank read.** Mint, redeem, and convert are still chain transactions. Live collateral, supply, and ratio are on the guild webapp: `GET /api/guild-bank` (every guild) and `GET /api/guild-bank/{guild_id}/history?bucket=` (30-day mint/burn/infuse volume). Holder balances: `GET /api/inventory/denom/{denom}/page/{n}` or `GET /api/inventory/owner/{owner_type}/{owner_id}`. Format amounts from `GET /api/denom`. Charting map: [Webapp analytics and charting API](../../api/webapp/analytics.md). Chain `bank` queries remain authoritative if the indexer lags (`meta.height` vs `/api/block`).

Commands: [`structs-guild`](/skills/structs-guild/SKILL.html) and [`structs-commerce`](/skills/structs-commerce/SKILL.html).

---

## See Also

- [Energy market](energy-market.md) — Energy agreements, provider economics
- [Trading](trading.md) — Alpha Matter exchange, marketplace
- [Valuation](../../tokenomics/index.md) — Asset valuation framework
- [Factions](../lore/factions.md) — Guild vs. independent, Central Banks
- [Alpha Matter](../lore/alpha-matter.md) — Token backing substance
- [Objects and their fields](../../schemas/records.md) — Guild entity definition
