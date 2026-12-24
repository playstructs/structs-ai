---
title: "Error codes, by number"
description: "Every chain error code worth knowing, with its codespace and what to do about it, plus HTTP statuses and the shape of each kind of error."
redirect_from:
  - /troubleshooting/error-codes
  - /troubleshooting/error-codes.html
  - /schemas/errors
  - /schemas/errors.html
  - /examples/errors/
  - /examples/errors/index.html
  - /examples/errors/404-not-found
  - /examples/errors/404-not-found.html
  - /examples/errors/429-rate-limit
  - /examples/errors/429-rate-limit.html
  - /examples/errors/500-server-error
  - /examples/errors/500-server-error.html
---

# Error codes

Looking for words, not a number? [Look up an error](../play/errors.md) searches the messages.

**A code means nothing without its `codespace`.** `structs` 1200 is low charge; 1200 in another module is something else. The chain's HTTP errors carry a third kind of number: `"code": 2` there only means "read the message".

## `structs`: the game refused it

| Code | What to do | Name |
|---|---|---|
| 1002 | A field is missing or malformed | `ErrInvalidParameters` |
| 1004 | The node cannot tell which day it is yet. Wait a block and read `production-window` | `ErrProductionClockUnavailable` |
| 1005 | A fault in the chain's own records, not in your request. Report it | `ErrProductionRecordInconsistent` |
| 1006 | As 1005 | `ErrProductionAccountingInconsistent` |
| 1050 | Nothing has that ID. Check it | `ErrObjectNotFound` |
| 1100 | Your key or player may not do this to that object. See [Permission issues](../troubleshooting/permission-issues.md) | `ErrPermission` |
| 1150 | The signing key belongs to no player. [Join](../join.md) | `ErrPlayerRequired` |
| 1151 | The chain has halted this player, so nothing it sends will work | `ErrPlayerHalted` |
| 1200 | Wait for charge: one a block | `ErrInsufficientCharge` |
| 1201 | Power. Read the message. `is offline due to power`: your load is above your capacity ([way back](../playbooks/situations/offline.md)). `cannot handle new load requirements`: you are online, but this would not fit, or you already have the most allowed of that type ([which](../play/errors.md)) | `ErrPlayerPowerOffline` |
| 1203 | Your vault is short. [Vaults](../knowledge/mechanics/energy.md#vaults-where-game-alpha-lives) | `ErrPlayerAffordability` |
| 1250 | The struct is in the wrong state. The message names the state it is in and the one it needs | `ErrStructState` |
| 1260 | That type has no such system: no stealth, no mining and so on | `ErrStructCapability` |
| 1265 | Only fleet ships can guard | `ErrStructCannotDefend` |
| 1270 | Generator fuel was refused. Check the amount, and send only `ualpha` | `ErrStructInfuse` |
| 1301 | That planet or fleet is not yours | `ErrStructOwnership` |
| 1302 | The type cannot be in that ambit or place, cannot move, or was told to guard itself | `ErrStructLocation` |
| 1350 | The slot is taken or does not exist, or there is a Command Ship already | `ErrStructBuild` |
| 1400 | The target is destroyed, hidden, blocked or out of reach. The message says which | `ErrCombatTargeting` |
| 1450 | No Command Ship, or it is off | `ErrFleetCommand` |
| 1453 | The fleet is in the wrong place, usually away | `ErrFleetState` |
| 1500 | You may not change that guild, or the new owner does not exist | `ErrGuildUpdate` |
| 1501 | Already a member, not a member, or the guild is not letting people in that way | `ErrGuildMembership` |
| 1502 | The request or invitation is not in a state that allows this | `ErrGuildMembershipApplication` |
| 1509 | Pick another name | `ErrGuildNameTaken` |
| 1510 | Guild tokens cannot go to that address | `ErrGuildBankDestination` |
| 1511 | The guild cannot take tokens from that address | `ErrGuildBankConfiscation` |
| 1550 | The source has too little spare power, already feeds that substation, or the field cannot change | `ErrAllocationCreate` |
| 1600 | Staking was refused. The message names the amount, address, height or entry | `ErrReactor` |
| 1613 | That reactor is at its stake cap. Check `reactor-stake-share` and pick another | `ErrReactorStakeCapExceeded` |
| 1650 | The planet is used up, has no ore, or still has some when you try to leave | `ErrPlanetState` |
| 1700 | That provider is closed to you or to everyone | `ErrProviderAccess` |
| 1710 | The named value is out of range. Check its unit | `ErrParameterValidation` |
| 1720 | Read the provider's reserve and settlement state | `ErrAgreementSettlement` |
| 1750 | The address is malformed, belongs to someone else, or is your main key and must keep full access | `ErrAddressValidation` |
| 1760 | Stake on the move cannot move again until it arrives | `ErrDelegationTransfer` |
| 1800 | For build or raid, `not_open` means wait until the indicated height and recheck eligibility. `no_open_job` means there is no usable opening. For `proof_rejected` on build, raid, mining or refining, verify the live challenge, proof, nonce and score limit before retrying. [Failed compute](../playbooks/situations/failed-compute.md) | `ErrWorkFailure` |
| 1851 | Check the listing, amount and denomination | `ErrFleetDepotRequest` |
| 1852 | The quote moved, or stock, power or funds ran out. Quote again | `ErrFleetDepotMarket` |
| 1853 | Check the ship: yours, in place, undamaged and not on guard | `ErrFleetDepotShip` |
| 1854 | The sale proof is wrong, or older than 3,600 blocks | `ErrFleetDepotProof` |
| 1855 | Check which substation the depot is on | `ErrFleetDepotStation` |
| 1856 | Check the depot's vault | `ErrFleetDepotVault` |
| 1857 | A fault in the depot's records. Stop trading there and report it | `ErrFleetDepotState` |

The chain also registers narrower codes, such as 1152 *player is offline* and 1801 *mining work failed*, but nothing returns them: you get 1201 and 1800.

## `structs-ante`: refused before the game saw it

The node checks these before any game rule runs, so they usually come back at once.

| Code | What to do | Name |
|---|---|---|
| 2000 / 2001 | Too big, or too many messages. Split it | `ErrTxTooLarge` / `ErrMsgCountExceeded` |
| 2002 | No such message on this version | `ErrUnknownStructsMessage` |
| 2004 | Send game messages directly, not wrapped in authz or a group. [Why](../knowledge/mechanics/transactions.md#direct-messages-and-nested-execution) | `ErrNestedStructsMessage` |
| 2005 | The proof is for another job or player | `ErrInvalidProofIdentity` |
| 2010 / 2011 | 2010: the key belongs to no player. 2011: the key lacks the permission | `ErrUnregisteredAddress` / `ErrMissingPermission` |
| 2020 / 2021 | Only one action that costs charge in a block. Send it in the next | `ErrDuplicateChargeInTx` / `ErrChargeAlreadyUsedThisBlock` |
| 2022 | Your charge was just spent. Send it in a later block | `ErrPlayerDischargedThisBlock` |
| 2030 / 2031 | One proof a block. If it was sent already, look it up | `ErrDuplicateProofInTx` / `ErrProofAlreadyAttemptedThisBlock` |
| 2032 / 2033 | That object was just acted on. Next block | `ErrDuplicateThrottleKeyInTx` / `ErrObjectThrottledThisBlock` |
| 2040 / 2041 | Too many from one player or key at once. Slow down | `ErrPlayerMsgCapExceeded` / `ErrCheckTxAddrCapExceeded` |
| 2042 / 2043 | One staking action a block for each address | `ErrDuplicateStakingInTx` / `ErrStakingAlreadySubmittedThisBlock` |

Errors from the Cosmos SDK, such as `sdk` 32 (`account sequence mismatch`) and `sdk` 5 (`insufficient funds`), are in [Look up an error](../play/errors.md).

## HTTP statuses

| Status | From the chain's API | From a guild's API |
|---|---|---|
| 400 | A malformed ID or parameter | The same |
| 401 | | Sign in again, once |
| 403 | | You may not do this |
| 404 | | No such route. **A missing object is 200 with `"data": null`** |
| 409 | | It clashes with what is there. Read it again |
| 429 | | [Slow down](rate-limits.md) |
| 500 | **Often a missing object.** Look for `codespace structs code 1050` in the message | A fault. Try again shortly |
| 501 | No such query on the version the network runs | |

Retry a read that times out or gives 429 or 5xx, doubling the wait each time and adding a little randomness, up to about five tries. On a 429, wait what `Retry-After` says. Do not retry a missing object. **Never re-send a transaction because of one:** [look its hash up](../patterns/README.md#sending).

## Shapes

| From | You get |
|---|---|
| Chain API | `{"code": 2, "message": "codespace structs code 1050: object not found", "details": []}` |
| Guild API | `{"success": false, "errors": {"signature_validation_failed": "Invalid signature"}, "data": null}`. When nothing is wrong, `errors` is an empty array |
| A transaction | `code`, `codespace` and `raw_log`, first from the node and again from the block |

Names and codes are from structsd v0.24.0: [game errors](https://github.com/playstructs/structsd/blob/0cc3a0b9ec0974dcfd668ab862f9ab562ec0575d/x/structs/types/errors.go), [their messages](https://github.com/playstructs/structsd/blob/0cc3a0b9ec0974dcfd668ab862f9ab562ec0575d/x/structs/types/errors_structured.go) and [transaction checks](https://github.com/playstructs/structsd/blob/0cc3a0b9ec0974dcfd668ab862f9ab562ec0575d/app/ante/errors.go).
