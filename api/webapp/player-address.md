---
title: "Add a device to a player (guild API)"
description: "How a guild's site adds a second phone or computer to a player: the code, the new device's signature, the approval on the chain, and every error."
---

# Add a device to a player

This is how a guild's site lets one player use a second phone or computer. Each device has its own key, and the chain decides what that key may do.

**Doing it from the command line?** You need none of this: [`structs-permissions`](/skills/structs-permissions/SKILL.html) registers a key directly. New players sign up through [another route](auth.md#post-apiauthsignup).

## The six steps

| | Device | Does |
|---|---|---|
| 1 | Old | `POST /api/player-address/activation-code` with `logged_in_address` and `guild_id`. The 201 reply has a short `code` and an `activation_id`, good for one hour |
| 2 | New | `GET /api/auth/activation-code/{code}`. Keep the player and the `activation_id` |
| 3 | New | Make a key **once** and save it. Read [the proof](#the-proof-the-new-device-signs) and sign it |
| 4 | New | `POST /api/auth/player-address` with `player_id`, `guild_id`, `code`, `activation_id`, `address`, `signature`, `pubkey`. [How to encode them](auth.md#signed-login-request) |
| 5 | Old | `GET /api/player-address/code/{code}?activation_id={activation_id}` shows the request. `PUT /api/player-address/pending/permissions` stores which [permissions](../../knowledge/mechanics/permissions.md) to give |
| 6 | Old | Sign `MsgAddressRegister` with the new device's proof. When it has landed, `DELETE` the code, with its `activation_id` |

**A 202 at step 4 means stored, not added.** Only the transaction at step 6 adds the device.

- Short codes are used again later. Always send the `activation_id` too, or you may act on someone else's request.
- Asking for a new code replaces the old one.
- Sending the same step 4 twice is safe. A second device on the same code is refused.
- If a reply gets lost, keep the key and the signed transaction and look up what happened. Do not make new ones.

## The proof the new device signs

`GET /api/auth/player-address/{address}/player/{player_id}/proof` gives, in `data`:

```json
{
  "chain_id": "structstestnet-111",
  "protocol": "v0.24.0",
  "source_height": "4800123",
  "player_id": "1-11",
  "address": "structs1...",
  "proof_nonce": "0",
  "registered_player_id": "",
  "timeout_height": "0"
}
```

Check `chain_id`, `protocol`, the player ID, address and current nonce against the intended network and device. `registered_player_id` must be empty: a key belongs to one player. Sign the SHA-256 of this text:

```text
CHAIN{chain_id}|REGISTERADDRESSPLAYER{player_id}ADDRESS{address}NONCE{proof_nonce}
```

Adding the device uses up the number. If `proof_nonce` has changed, the new device must sign again. `timeout_height` is about this proof only, and `"0"` sets no limit on your transaction.

## While the new device waits

`GET /api/auth/player-address/{address}/player/{player_id}/registration` is open to everyone. It gives `chain`, what the chain says, `indexed`, what the server's copy says, and `pending`, whether a request is waiting.

- The device is added when `chain` names your player.
- `pending: false` once is not a refusal. The game waits for two in a row, with no registration in either place.
- Ask every ten seconds or so. A 429 has `Retry-After`: keep the key and wait.

## The player's devices

Only the player's own sign-in can read these, and nothing here may be cached.

| | Does |
|---|---|
| `GET /api/player-address/player/{player_id}` | Lists devices, with the last IP address and browser |
| `GET /api/player-address/count/player/{player_id}` | How many |
| `GET /api/player-address/{address}` | One device, or null |
| `GET /api/player-address/{address}/state` | What the chain and the server's copy each say, with exact permissions |
| `POST /api/player-address/meta` | Updates one device's IP address and browser. Send `address` and `guild_id` |
| `GET /api/auth/player-address/{address}/guild/{guild_id}/player-id` | Which player an address belongs to in one guild. Open to everyone |

- `alpha` on a device is what that key holds, not the player's vault.
- **The browser name is whatever the device sent.** Escape it before you put it on a page.
- In the open lookup, `data: null` means no such account. A failed request means trouble with the server. Tell people which one it was.

## Change or remove a device

Both happen on the chain, not here:

- **Change what it may do:** `MsgPermissionSetOnAddress`. It replaces the whole set, so include what you want to keep. `PUT /api/player-address/permissions` answers 410 `chain_transaction_required`.
- **Remove it:** `MsgAddressRevoke`, from a key with the delete permission. Logging out only clears that browser.

The first key, the primary one, always has every permission.

## Errors

| Status and key | Means |
|---|---|
| 400 | The signature does not match |
| 403 | That is another player's list |
| 403 `address_does_not_exist` | That device is not yours, or not approved |
| 404 `address_not_owned` | The address belongs to another player |
| 409 `activation_code_unavailable` | The code has expired or was replaced |
| 409 `proof_unavailable` | The server cannot read a fresh proof. Try again |
| 409 `resource_already_exists` | Another device already used this code |
| 410 `chain_transaction_required` | Do it with a transaction |
| 429 | Too many requests |
| 503 `registration_unavailable` | The server cannot reach the chain. It does not mean "not added" |

**If you run the server:** its database and its code must be updated together. Behind a proxy, set `SYMFONY_TRUSTED_PROXIES` and `SYMFONY_TRUSTED_HEADERS`, or every visitor shares one rate limit and one recorded IP address.
