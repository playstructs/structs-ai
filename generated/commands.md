---
kind: mechanics
authority: source
verified_against: structsd 0.24.0
verified_at: 2026-12-23
volatility: medium
generated_by: scripts/gen-catalogs.py
---

# CLI command catalog

> Generated from `structsd tx/query structs --help`. These are **CLI command names**, not proto message names. Do not hand-edit.

## `structsd tx structs`

| Command | Description |
|---|---|
| `address-register` | Submit a claim on an address, relating it to a player account |
| `address-revoke` | Remove an address from a player account |
| `agreement-capacity-decrease` | Decrease the Capacity of an established Agreement |
| `agreement-capacity-increase` | Increase the Capacity of an established Agreement |
| `agreement-close` | Close an Agreement with an Energy Provider |
| `agreement-duration-increase` | Increase the Duration of an established Agreement |
| `agreement-open` | Open a player- or guild-owned Agreement (optional --owner-id) |
| `allocation-create` | Create an Allocation of energy from a power source |
| `allocation-delete` | Delete a dynamic Allocation |
| `allocation-transfer` | Transfer Allocation control to a player or guild |
| `allocation-update` | Update a dynamic Allocation |
| `fleet-depot-buy` | Buy into a fleet or import stock at a maximum total in base units |
| `fleet-depot-import` | Buy into a fleet or import stock at a maximum total in base units |
| `fleet-depot-sabotage` | Destroy exposed stock of one type |
| `fleet-depot-sell` | Sell a ship with a signed price floor and completed proof |
| `fleet-depot-sell-compute` | Compute a reusable proof or sell a ship for a positive minimum total in base units |
| `fleet-depot-update-listing` | Replace bid, ask and stock limit |
| `fleet-move` | Move a fleet from one planet to another |
| `guild-bank-confiscate-and-burn` | Confiscate a Guild Token from an address and burn it (--guild-id to name a guild you own but are not in) |
| `guild-bank-convert` | Convert Alpha into a Guild Token at the current collateral ratio (required slippage guard) |
| `guild-bank-convert-token` | Convert one Guild Token into another via Alpha in a single transaction (required slippage guard) |
| `guild-bank-mint` | Mint guild tokens into its vault using treasury Alpha as collateral (--guild-id selects the guild) |
| `guild-bank-redeem` | Redeem a Guild Token for the underlying Alpha asset (required slippage guard) |
| `guild-create` | Found a guild for two Alpha from your player vault |
| `guild-membership-invite` | Invite a player to a guild |
| `guild-membership-invite-approve` | Accept an invitation to a guild |
| `guild-membership-invite-deny` | Deny an invitation to a guild |
| `guild-membership-invite-revoke` | Cancel an invite to a player |
| `guild-membership-join` | Join a guild with enough infusions to meet minimum requirements |
| `guild-membership-join-by-rank-purchase` | Join by purchase when enabled; set --expected-guild-id when leaving another guild |
| `guild-membership-join-proxy` | Add an account a guild and connect them with some power |
| `guild-membership-kick` | Kick a player from a guild |
| `guild-membership-request` | Request entry to a guild |
| `guild-membership-request-approve` | Accept a request from a player to join the guild |
| `guild-membership-request-deny` | Deny a request to join a guild |
| `guild-membership-request-revoke` | Destroy an application to join a guild |
| `guild-rank-purchase` | Purchase a better rank using your player vault's guild tokens (amounts in base units) |
| `guild-update-bank-convert-in-fee` | Update the guild bank convert-in fee (0.0 inclusive, 1.0 exclusive) |
| `guild-update-bank-convert-out-fee` | Update the guild bank convert-out fee (0.0 inclusive, 1.0 exclusive) |
| `guild-update-endpoint` | Update the endpoint Guild setting |
| `guild-update-entry-rank` | Update the entry rank for your guild (--guild-id to name a guild you own but are not in) |
| `guild-update-entry-substation-id` | Update the entry substation Guild setting |
| `guild-update-join-infusion-minimum` | Update the infusion minimum Guild setting |
| `guild-update-join-infusion-minimum-by-invite` | Update the minimum bypass level for invites Guild setting |
| `guild-update-join-infusion-minimum-by-request` | Update the minimum bypass level for requests Guild setting |
| `guild-update-name` | Update the cosmetic name of a guild |
| `guild-update-owner-id` | Update the owner of the Guild |
| `guild-update-pfp` | Update the profile picture of a guild |
| `guild-update-primary-reactor` | Reassign the guild's primary reactor (recovery for retired/jailed validators) |
| `guild-update-rank-purchase` | Configure guild rank sales; minimum rank zero disables sales, prices use base token units |
| `permission-grant-on-address` | Grant a set of permissions to an address |
| `permission-grant-on-object` | Grant a set of permissions on an object to a player |
| `permission-guild-rank-revoke` | Revoke guild rank permission on an object |
| `permission-guild-rank-set` | Set guild rank requirement for a permission on an object |
| `permission-revoke-on-address` | Revoke a set of permissions on from an address |
| `permission-revoke-on-object` | Revoke a set of permissions on an object from a player |
| `permission-set-on-address` | Clear previous permissions and apply a new full set on from an address |
| `permission-set-on-object` | Clear previous permissions and apply a new full set on an object from a player |
| `planet-explore` | Explore a new planet, optionally giving it a name |
| `planet-raid-complete` | Submit the current front fleet’s raid-work proof and decimal nonce |
| `planet-raid-compute` | Keep the best raid proof until eligible |
| `planet-update-name` | Update the cosmetic name of a planet |
| `player-send` | Send tokens from a registered address or authorized player/guild vault, including funding a signing key for fees |
| `player-update-guild-rank` | Update the guild rank of a player in your guild (--guild-id to name a guild you own but are not in) |
| `player-update-name` | Update the cosmetic name of a player |
| `player-update-pfp` | Update the profile picture of a player |
| `player-update-pfp-cr-attributes` | Update the client render attributes for a player's local profile picture |
| `player-update-primary-address` | Update the primary address for a player |
| `provider-create` | Create a player- or guild-owned Energy Provider offering (optional --owner-id) |
| `provider-delete` | Close up to 32 agreements. Repeat while the provider is closing to finish deletion. |
| `provider-recover-balance` | Return the next batch from a deleted provider to its owner vault |
| `provider-update-access-policy` | Update the Access Policy of a Provider |
| `provider-update-capacity-maximum` | Update the Maximum Capacity of a Provider |
| `provider-update-capacity-minimum` | Update the Minimum Capacity of a Provider |
| `provider-update-duration-maximum` | Update the Maximum Duration of a Provider |
| `provider-update-duration-minimum` | Update the Minimum Duration of a Provider |
| `provider-withdraw-balance` | Withdraw provider earnings to its owner vault or an explicit recipient |
| `reactor-begin-migration` | Migrate Alpha from one Reactor to another |
| `reactor-cancel-defusion` | Place cooling Alpha back into the Reactor to resume generating energy |
| `reactor-defuse` | Defuse Alpha from a Reactor, returning it to the player after a cooldown |
| `reactor-infuse` | Infuse Alpha from a vault or registered address into a reactor |
| `reactor-restart` | Queue a Reactor's energy resync with live validator state |
| `struct-activate` | Activate a Struct or start a production puzzle with available ore |
| `struct-attack` | Attack a Struct with a Struct |
| `struct-build-cancel` | Cancel an unfinished Struct |
| `struct-build-complete` | Submit a build-work proof and decimal nonce (producers finish offline) |
| `struct-build-compute` | Keep the best build proof until eligible |
| `struct-build-initiate` | Initiate the construction of a Struct |
| `struct-deactivate` | Take a Struct offline, cancelling active work and retaining previous steps |
| `struct-deactivate-batch` | Deactivate multiple Structs, keeping prior credited steps |
| `struct-defense-clear` | Clear the defensive relationship for a defending Struct |
| `struct-defense-set` | Set a defensive relationship for a Struct |
| `struct-generator-infuse` | Infuse Alpha into a generating Struct (cannot be undone!) |
| `struct-move` | Move a Struct to a different ambit, slot, or location |
| `struct-ore-mine-complete` | Submit one extraction proof and earn ore on the final step |
| `struct-ore-mine-compute` | Solve one activated mine step before the window closes |
| `struct-ore-refine-complete` | Submit one refinement proof and earn Alpha on the final step |
| `struct-ore-refine-compute` | Solve one activated refine step before the window closes |
| `struct-stealth-activate` | Activate the Stealth systems on a Struct |
| `struct-stealth-deactivate` | Deactivate the Stealth systems on a Struct |
| `struct-trash` | Destroy a Struct, consuming build charge and losing its production streak |
| `substation-allocation-connect` | Connect an Allocation to a Substation |
| `substation-allocation-disconnect` | Disconnect an Allocation from a Substation |
| `substation-create` | Create a player- or guild-owned Substation with an initial allocation |
| `substation-delete` | Delete a Substation |
| `substation-fleet-depot-connect` | Connect or move a depot to a substation |
| `substation-fleet-depot-disconnect` | Disconnect or eject a depot |
| `substation-player-connect` | Connect a Player to a Substation |
| `substation-player-disconnect` | Disconnect a Player from a Substation |
| `substation-player-migrate` | Migrate a list of Players to another Substation |
| `substation-update-connection-capacity-maximum` | Set the maximum capacity per player connection (0 removes the limit) |
| `substation-update-name` | Update the cosmetic name of a substation |
| `substation-update-pfp` | Update the profile picture of a substation |
| `vault-ibc-transfer` | Send a vault coin via ICS-20. Set an absolute timeout height or Unix timestamp in nanoseconds |
| `vault-send` | Transfer vault coins, including authorized guild and depot funding |

## `structsd query structs`

| Command | Description |
|---|---|
| `address` | Show the details of a specific Address |
| `address-all` | Returns all Addresses |
| `address-all-by-player` | Returns all Addresses for a specific Player |
| `agreement` | Show the details of a specific Agreement |
| `agreement-all` | Returns all Agreements |
| `agreement-all-by-provider` | Returns all Agreements from a specific Provider |
| `allocation` | Show the details of a specific Allocation |
| `allocation-all` | Returns all Allocations |
| `allocation-all-by-destination` | Returns all Allocations connected to a specific destination |
| `allocation-all-by-source` | Returns all Allocations originating from a specific source |
| `block-height` | Get the current Block Height |
| `build-work` | Show the build challenge, target and first legal height |
| `fleet` | Show the details of a specific Fleet |
| `fleet-all` | Returns all Fleets |
| `fleet-by-index` | Show the details of a specific Fleet, as looked up by the index |
| `fleet-depot` | Show inventory, prices, vault and power |
| `fleet-depot-all` | List guild fleet depots |
| `fleet-depot-quote` | Preview a purchase, import or sale without reserving stock |
| `fleet-depot-sell-work` | Get a recent header-bound sale challenge |
| `fleet-depots-by-substation` | List attached fleet depots |
| `grid` | Show the details of a specific Grid Attribute |
| `grid-all` | Returns all Grid Attributes |
| `guild` | Show the details of a specific Guild |
| `guild-all` | Returns all Guilds |
| `guild-bank-collateral-address` | Lookup a Guild Bank Collateral Address |
| `guild-bank-collateral-address-all` | Show all Guild Bank Collateral Addresses |
| `guild-charter` | Show legacy charter data. Guild creation no longer requires a proof |
| `guild-membership-application` | Show the details of a specific Membership Application |
| `guild-membership-application-all` | Returns all Guild Membership Applications |
| `guild-rank-permission-by-object` | List guild rank permissions for an object |
| `guild-rank-permission-by-object-and-guild` | List guild rank permissions for an object and guild |
| `infusion` | Show the details of a specific Infusion |
| `infusion-all` | Returns all Infusions |
| `infusion-all-by-destination` | Returns all Infusions to a specific destination |
| `owner-reactor-diversity` | Show stored diversity, current live bonus and usable owner capacity |
| `params` | Shows the parameters of the module |
| `permission` | Show the details of a specific Permission |
| `permission-all` | Returns all Permissions |
| `permission-by-object` | List permissions for an object |
| `permission-by-player` | List permissions for a player |
| `planet` | Show the details of a specific Planet |
| `planet-all` | Returns all Planets |
| `planet-all-by-player` | Show all Planets belonging to a Player |
| `planet-attribute` | Show the details of a specific Planet Attribute |
| `planet-attribute-all` | List planet attributes |
| `player` | Show the details of a specific Player |
| `player-all` | Returns all Players |
| `player-me` | Show a player by address, ID or the first matching keyring entry |
| `production` | Show a producer's current challenge, UTC deadline and step |
| `production-by-player` | Show both production streaks and window locks |
| `production-window` | Show fixed production work, inclusive limit and UTC deadline |
| `provider` | Show the details of a specific Provider |
| `provider-all` | Returns all Providers |
| `provider-collateral-address` | Lookup a Provider Collateral Address |
| `provider-collateral-address-all` | Show All Provider Collateral Addresses |
| `provider-earnings-address` | Lookup a Provider Earnings Address |
| `provider-earnings-address-all` | Show all Provider Earnings Addresses |
| `provider-recovery` | Show the owner and pools of an unfinished provider deletion payout |
| `raid-work` | Show the raid challenge, live shield, target and first legal height |
| `reactor` | Show the details of a specific Reactor |
| `reactor-all` | Returns all Reactors |
| `reactor-stake-share` | Show validator stake share, cap headroom by funding source, and commission repair state |
| `struct` | Show the details of a specific Struct |
| `struct-all` | Returns all Structs |
| `struct-attribute` | Show the details of a specific Struct Attribute |
| `struct-attribute-all` | List struct attributes |
| `struct-type` | Show the details of a specific Struct Type |
| `struct-type-all` | Returns all Struct Types |
| `substation` | Show the details of a specific Substation |
| `substation-all` | Returns all Substations |
| `sweep-preview` | Preview one bounded sweep at current balances, before staking settlement |
| `validate-signature` | Verify a message signature against an address and public key |
| `vault` | Show a player, guild or depot vault address; query balances through the bank module |

