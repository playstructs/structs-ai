---
title: Fleet Depot trading and custody
description: Quote a ship purchase, prepare a hull for sale, import stock between guilds and protect depot inventory against power shortages.
---

# Fleet Depot

A guild's Fleet Depot buys and sells ships in its own guild token. For guild `0-42`, query `12-42` and confirm `view.guildId`, `view.denom` and `view.vaultAddress` before moving funds. Guild creation provisions the depot. A missing query result gives you no authority to trade or fund it.

## Find the right listing

Each depot has 12 listings. A listing counts ships by **type ID**. A deployed ship also has an individual **struct ID** such as `5-123`. Use the type for a purchase or import and the individual ID to sell.

| Ambit | Type IDs |
| --- | --- |
| Space | 2 Battleship, 3 Starfighter, 4 Frigate |
| Air | 5 Pursuit Fighter, 6 Stealth Bomber, 7 High Altitude Interceptor |
| Land | 8 Mobile Artillery, 9 Tank, 10 SAM Launcher |
| Water | 11 Cruiser, 12 Destroyer, 13 Submersible |

Command Ships and planetary structs have no listing. Read [struct types](../entities/struct-types.md) for passive draw and slot requirements.

```sh
structsd query structs fleet-depot 12-42
structsd query structs fleet-depot-quote 12-42 9 --player-id 1-2 --operating-ambit land --slot 0
structsd query structs fleet-depot-quote 12-42 9 --player-id 1-2 --struct-id 5-123
structsd query structs fleet-depot-quote 12-42 9 --recipient-depot-id 12-9 --quantity 2
```

These quotes cover three independent actions. An omitted or zero quantity quotes one ship. A purchase message must specify a positive quantity. Use your own IDs. Read `blockedReason` even on a successful query. Compare `denom`, `unitPrice`, `total`, `requiredPower`, `supply` and `drawAfter` at the returned `height`. A quote reserves nothing. Verify the signing key and player permissions separately. All prices and totals are unsigned integers in base units. A zero bid or ask closes that side.

| `blockedReason` | What it means |
|---|---|
| empty | The quoted checks pass at that height. Permissions, proof and price limits still apply |
| `invalid_quantity_or_power` | The depot has no substation or is short of power |
| `insufficient_stock` | It holds fewer ships than you asked for |
| `intake_limit` | It is full, or has no power left for another ship |
| `closed_or_overflow` | The price is zero or the total exceeds the unsigned 64-bit limit |
| `insufficient_funds` | The paying vault lacks spendable tokens in the quoted denomination |
| `defense_limit` | The hull has more than 64 incoming defense assignments |
| `not_ship_owner` | The player does not own the named hull |
| `not_home_online` | You are offline, or your fleet is not home |
| `planet_unavailable` | You have no active planet, or a fleet is visiting it |
| `command_required` | You need a built Command Ship that is on |
| `ship_capacity` | You already own the most of that type you may, or have too little free power to run it |
| `ineligible_hull` | The ship you are selling is not built, is off, or is not in your fleet |
| `damaged_or_unaccounted_ship` | Check full health, type, ambit, owner count and power accounting |

## Buy one ship

Both retail trades require an online player with the fleet on station at the player's active home planet and no visiting fleets. The player and signing key need play and token transfer (mask `17`). Neither personal trade spends charge.

For a purchase, check the depot's `askQuantity`, your spendable player vault balance, build limit and available passive power. You need a built, online Command Ship and an empty, compatible fleet slot. The example permits a total of at most 100 units.

```sh
structsd tx structs fleet-depot-buy --from "$KEY" --gas auto --gas-adjustment 1.5 -- 12-42 9 uguild.0-42 100 land 0
```

The player vault pays the depot vault. The depot releases one unit of stock and the fleet receives a full-health, online ship with a fresh ID. Confirm `EventFleetDepotShipIn`, the fleet slot and [status 135](building.md#status-field-numeric) before issuing orders.

## Sell one ship

Choose a fully built, online, undamaged ship in its recorded fleet slot. A hidden or purchased hull can qualify. Sale requires at most 64 incoming defense assignments and can proceed without a Command Ship. Check the depot's `bidQuantity` and set a positive minimum total.

```sh
structsd query structs fleet-depot-sell-work 5-123
structsd tx structs fleet-depot-sell-compute --proof-only -- 5-123
```

The work query gives a hex challenge and header. A hull must already exist at the committed reference height `R`. The proof is eligible for execution from `R+1` through `R+3600` inclusive. Use the returned `work`, `limit` and `expiresAt`. The proof binds the chain, player, hull, type and reference block. The signer chooses the depot and price floor separately. The proof-only command prints `referenceHeight`, `proof` and `nonce` without submitting a trade.

You can prepare a sale proof during construction. Check `blockedReason` again after the hull is built. Expected work stays fixed for its type.

| Type IDs | Expected work |
|---|---:|
| 3, 5, 9 | 600,000,000 |
| 4, 6, 7, 8, 10, 13 | 1,200,000,000 |
| 2, 11, 12 | 2,400,000,000 |

Recheck eligibility, stock, price and power before signing. For a minimum of 90 base units, submit the returned values once.

```sh
structsd tx structs fleet-depot-sell --from "$KEY" --gas auto --gas-adjustment 1.5 -- 12-42 5-123 uguild.0-42 90 "$REF" "$PROOF" "$NONCE"
```

Sale and build completion share one proof attempt per struct per block. Check the committed result before retrying. `EventFleetDepotShipOut` retires the hull, clears its defense links, releases the slot and draw, and adds one unit to depot stock. The depot pays the player's vault. Record a sale separately from combat losses.

## What a ship is worth

Start from a live quote for its exact type. A posted bid counts only if the depot has room, funds and power to take the ship. Then weigh the work to sell it, the time to replace it, the cover it gives you now, and what the guild's token is worth to you.

## Import between depots

The receiving depot pays the **source depot's token** at its ask. Check the receiver's balance in that denomination, remaining intake and power. Its own bid may be zero. You need token transfer on the receiver. Both CLI purchases use `MsgFleetDepotBuy`. An import moves stock directly between distinct depots without creating a deployed hull.

```sh
structsd tx structs fleet-depot-import --from "$KEY" --gas auto --gas-adjustment 1.5 -- 12-42 9 uguild.0-42 200 12-9 2
```

Here 200 is the maximum **total** for both Tanks. Confirm `EventFleetDepotImport`, the two stock changes and the single payment. For every trade, match the receipt's payment addresses, denomination and total to the bank transfer in that message. Stock moves in the opposite direction. The Guild Stack ledger records this exchange from each vault's perspective. The buyer has a `purchase` debit for the tokens and a `purchase` credit for the ships. The seller has the corresponding `sale` credit and debit. Look up `struct-9` for Tanks, for example. The suffix is the **type ID**. This ledger denomination tracks units in trade history, so it cannot be sent with a bank command. Query the depot or fleet for current inventory.

## Run a depot

| Action | Required authority |
| --- | --- |
| Set bid, ask and maximum or import stock | Token transfer on the managed depot |
| Fund or withdraw through `vault-send` | Token transfer on the parent guild |
| Connect | Substation connection on the depot and access to connect at the destination |
| Disconnect | Depot connection rights or ownership or direct administration of the current substation |
| Sabotage exposed stock | Play on the acting player |

The guild vault may fund its own depot with guild tokens, including another guild's currency for imports. Only the parent guild vault can receive a treasury withdrawal, which may recover any denomination. Depot custody excludes ordinary bank transfers, staking, reward destinations and IBC. Keep depot balances separate from player funds, the guild vault and Central Bank collateral.

```sh
structsd tx structs substation-fleet-depot-connect --from "$KEY" --gas auto --gas-adjustment 1.5 -- 12-42 4-8
structsd tx structs vault-send --from "$KEY" --gas auto --gas-adjustment 1.5 -- 0-42 12-42 1000uguild.0-42
structsd tx structs fleet-depot-update-listing --from "$KEY" --gas auto --gas-adjustment 1.5 -- 12-42 9 90 100 3
```

The listing bids 90, asks 100 and accepts up to three Tanks in stock. Lowering `maximum` leaves existing stock intact. Read `view.depot.listings` for configured terms and `view.fills` for current per-type limits. The bid depends on spare intake, available power and spendable funds. Different rows compete for the same funds and power. The ask depends on stock and the maximum representable total.

A connected depot takes one substation share even when empty. Each stored hull draws **four times** its deployed passive draw. A Tank draws 75 W in a fleet and 300 W in storage. A disconnected or closing station supplies zero. If draw exceeds supply, trades stop and any player with play authority can target a stocked type with `fleet-depot-sabotage [depot-id] [type-id]`. The loss is the smaller of available stock and `ceil(shortage / storage draw per hull)`. Use a trusted station. Its administrator can disconnect the depot and expose stock immediately. Restoring power stops further losses once supply covers draw. Destroyed stock stays lost. Changing prices or lowering intake leaves draw unchanged.

See the [guild and depot queries](../../api/queries/guild.md) and [permission rules](permissions.md).
