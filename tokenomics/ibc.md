---
title: "IBC and other chains: what can cross, and when"
description: "Which coins can cross chains, how to identify IBC vouchers, and how to confirm delivery or a refund."
find: ibc, bridge, cosmos, osmosis, usdc, atom, mainnet, launch, withdraw, transfer out, voucher, exchange, other chains, external assets, cash out, for dollars, real money, real cash, usd
---

# IBC and other chains

IBC carries coins between chains. **There is no approved outbound route for native Alpha.** An open channel alone cannot authorize an Alpha export. Guild tokens, ore and ships stay on Structs.

**Spending a voucher on Structs** requires a spendable balance and an eligible recipient. A [provider](providers.md) accepts only its exact denomination. A closed channel can prevent a return transfer while local payments still work.

**Crossing chains** requires an open ICS-20 channel, a working relayer and an accepted denomination. Verify the channel and the full trace. Returning along the incoming route unwinds that hop. Sending through another channel can forward the voucher and add another hop.

## What can cross

| Thing | Leave Structs? | Why |
|---|---|---|
| `ualpha` | **No approved route** | The chain requires a reviewed route with caps on outstanding Alpha and outbound volume over a rolling day |
| An outside coin | On a valid channel | The chain must recognize its `ibc/<hash>` trace |
| Guild tokens | **Never** | The issuing guild can take them back, which cannot work on another chain |
| Ore, structs, energy | **Never** | They are not coins |

The caps on Alpha are a safety limit. If something goes wrong on a route, the Alpha at risk stops at its cap. They do not protect the other side: if another chain fails, its coins here can become worthless. Because the list of routes is part of the software, adding one takes a new release that validators choose to run.

## How an outside coin looks here

It arrives as `ibc/` and a long code, called a voucher. The code stands for the exact path it took, so the same coin arriving by two routes is two different things. **Check the path, not the name.** Anyone can create a coin called `ualpha` on their own chain and send it over. It would not be Alpha.

Read where one came from with `structsd query ibc-transfer denom [ibc-denom]`.

## What an outside coin can and cannot do here

| It can | It cannot |
|---|---|
| Sit in a player or guild [vault](vaults.md) | Pay network fees, which are in `ualpha` |
| Be sent to other players | Be staked, or make power directly |
| Pay a provider that prices in it | Pay a provider that prices in something else |
| Cross an eligible channel, including back along the incoming route | Back a guild token. Only Alpha does that |

## If a transfer fails

A committed send creates a packet. Keep its source port, source channel and sequence. A successful acknowledgement confirms delivery. A relayed error acknowledgement or timeout refunds the originating account, including the original vault if its keys or owner have changed. Passing the packet deadline alone does not credit a refund.

[Trading](../knowledge/economy/trading.md#vault-ibc-transfers) has the commands. A [governance vote](network.md#who-decides) can pause or resume sends and receives. Acknowledgements, timeouts and client updates remain available during a pause.
