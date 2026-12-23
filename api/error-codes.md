---
title: "Error codes, by number"
description: "Every chain error code worth knowing, with its codespace and what to do about it, plus HTTP statuses and the shape of each kind of error."
redirect_from:
  - /troubleshooting/error-codes
  - /troubleshooting/error-codes.html
  - /schemas/errors
  - /schemas/errors.html
---

# Error codes

Looking for words, not a number? [Look up an error](../play/errors.md) searches the messages.

**A code means nothing without its `codespace`.** `structs` 1200 is low charge; 1200 in another module is something else. The chain's HTTP errors carry a third kind of number: `"code": 2` there only means "read the message".

| Codespace | Code | Name | What to do |
|---|---|---|---|
| `structs-ante` | 2000 / 2001 | `ErrTxTooLarge` / `ErrMsgCountExceeded` | Too big, or too many messages. Split it |
| `structs-ante` | 2002 | `ErrUnknownStructsMessage` | No such message on this version |
| `structs-ante` | 2004 | `ErrNestedStructsMessage` | Send game messages directly, not wrapped in authz or a group. [Why](../knowledge/mechanics/transactions.md#direct-messages-and-nested-execution) |
| `structs-ante` | 2005 | `ErrInvalidProofIdentity` | The proof is for another job or player |
| `structs-ante` | 2010 / 2011 | `ErrUnregisteredAddress` / `ErrMissingPermission` | 2010: the key belongs to no player. 2011: the key lacks the permission |
| `structs-ante` | 2020 / 2021 | `ErrDuplicateChargeInTx` / `ErrChargeAlreadyUsedThisBlock` | Only one action that costs charge in a block. Send it in the next |
| `structs-ante` | 2022 | `ErrPlayerDischargedThisBlock` | Your charge was just spent. Send it in a later block |
| `structs-ante` | 2030 / 2031 | `ErrDuplicateProofInTx` / `ErrProofAlreadyAttemptedThisBlock` | One proof a block. If it was sent already, look it up |
| `structs-ante` | 2032 / 2033 | `ErrDuplicateThrottleKeyInTx` / `ErrObjectThrottledThisBlock` | That object was just acted on. Next block |
| `structs-ante` | 2040 / 2041 | `ErrPlayerMsgCapExceeded` / `ErrCheckTxAddrCapExceeded` | Too many from one player or key at once. Slow down |
| `structs-ante` | 2042 / 2043 | `ErrDuplicateStakingInTx` / `ErrStakingAlreadySubmittedThisBlock` | One staking action a block for each address |
| `structs` | 1002 | `ErrInvalidParameters` | A field is missing or malformed |
| `structs` | 1004 | `ErrProductionClockUnavailable` | The node cannot tell which day it is yet. Wait a block and read `production-window` |
| `structs` | 1005 | `ErrProductionRecordInconsistent` | A fault in the chain's own records, not in your request. Report it |
| `structs` | 1006 | `ErrProductionAccountingInconsistent` | As 1005 |
| `structs` | 1050 | `ErrObjectNotFound` | Nothing has that ID. Check it |
| `structs` | 1100 | `ErrPermission` | Your key or player may not do this to that object. See [Permission issues](../troubleshooting/permission-issues.md) |
| `structs` | 1150 | `ErrPlayerRequired` | The signing key belongs to no player. [Join](../join.md) |
| `structs` | 1151 | `ErrPlayerHalted` | The chain has halted this player, so nothing it sends will work |
| `structs` | 1200 | `ErrInsufficientCharge` | Wait for charge: one a block |
| `structs` | 1201 | `ErrPlayerPowerOffline` | You are offline: your load is above your capacity. [Way back](../playbooks/situations/offline.md) |
| `structs` | 1203 | `ErrPlayerAffordability` | Your vault is short. [Vaults](../knowledge/mechanics/energy.md#vaults-where-game-alpha-lives) |
| `structs` | 1250 | `ErrStructState` | The struct is in the wrong state. The message names the state it is in and the one it needs |
| `structs` | 1260 | `ErrStructCapability` | That type has no such system: no stealth, no mining and so on |
| `structs` | 1265 | `ErrStructCannotDefend` | Only fleet ships can guard |
| `structs` | 1270 | `ErrStructInfuse` | Generator fuel was refused. Check the amount, and send only `ualpha` |
| `structs` | 1301 | `ErrStructOwnership` | That planet or fleet is not yours |
| `structs` | 1302 | `ErrStructLocation` | The type cannot be in that ambit or place, cannot move, or was told to guard itself |
| `structs` | 1350 | `ErrStructBuild` | The slot is taken or does not exist, or there is a Command Ship already |
| `structs` | 1400 | `ErrCombatTargeting` | The target is destroyed, hidden, blocked or out of reach. The message says which |
| `structs` | 1450 | `ErrFleetCommand` | No Command Ship, or it is off |
| `structs` | 1453 | `ErrFleetState` | The fleet is in the wrong place, usually away |
| `structs` | 1500 | `ErrGuildUpdate` | You may not change that guild, or the new owner does not exist |
| `structs` | 1501 | `ErrGuildMembership` | Already a member, not a member, or the guild is not letting people in that way |
| `structs` | 1502 | `ErrGuildMembershipApplication` | The request or invitation is not in a state that allows this |
| `structs` | 1509 | `ErrGuildNameTaken` | Pick another name |
| `structs` | 1510 | `ErrGuildBankDestination` | Guild tokens cannot go to that address |
| `structs` | 1511 | `ErrGuildBankConfiscation` | The guild cannot take tokens from that address |
| `structs` | 1550 | `ErrAllocationCreate` | The source has too little spare power, already feeds that substation, or the field cannot change |
| `structs` | 1600 | `ErrReactor` | Staking was refused. The message names the amount, address, height or entry |
| `structs` | 1613 | `ErrReactorStakeCapExceeded` | That reactor is at its stake cap. Check `reactor-stake-share` and pick another |
| `structs` | 1650 | `ErrPlanetState` | The planet is used up, has no ore, or still has some when you try to leave |
| `structs` | 1700 | `ErrProviderAccess` | That provider is closed to you or to everyone |
| `structs` | 1710 | `ErrParameterValidation` | The named value is out of range. Check its unit |
| `structs` | 1720 | `ErrAgreementSettlement` | Read the provider's reserve and settlement state |
| `structs` | 1750 | `ErrAddressValidation` | The address is malformed, belongs to someone else, or is your main key and must keep full access |
| `structs` | 1760 | `ErrDelegationTransfer` | Stake on the move cannot move again until it arrives |
| `structs` | 1800 | `ErrWorkFailure` | The proof was refused, whatever it was for. Read the job. Too early: wait for its first legal height. Challenge replaced: throw the proof away and start again |
| `structs` | 1851 | `ErrFleetDepotRequest` | Check the listing, amount and denomination |
| `structs` | 1852 | `ErrFleetDepotMarket` | The quote moved, or stock, power or funds ran out. Quote again |
| `structs` | 1853 | `ErrFleetDepotShip` | Check the ship: yours, in place, undamaged and not on guard |
| `structs` | 1854 | `ErrFleetDepotProof` | The sale proof is wrong, or older than 3,600 blocks |
| `structs` | 1855 | `ErrFleetDepotStation` | Check which substation the depot is on |
| `structs` | 1856 | `ErrFleetDepotVault` | Check the depot's vault |
| `structs` | 1857 | `ErrFleetDepotState` | A fault in the depot's records. Stop trading there and report it |

The chain also registers narrower codes, such as 1152 *player is offline* and 1801 *mining work failed*, but nothing returns them: you get 1201 and 1800.

Errors from the Cosmos SDK, such as `sdk` 32 (`account sequence mismatch`) and `sdk` 5 (`insufficient funds`), are in [Look up an error](../play/errors.md).

## HTTP status

| Status | From the chain's API | From a guild's API |
|---|---|---|
| 400 | A malformed ID or parameter | The same |
| 401 | | Sign in again, once |
| 403 | | You may not do this |
| 404 | | No such route or object |
| 409 | | It clashes with what is there. Read it again |
| 429 | | [Slow down](rate-limits.md) |
| 500 | **Often a missing object.** Look for `codespace structs code 1050` in the message | A fault. Try again shortly |
| 501 | No such query on the version the network runs | |

Retry a read that times out or gives 429 or 5xx. **Never re-send a transaction because of one:** [look its hash up](../patterns/README.md#sending).

## Shapes

| From | You get |
|---|---|
| Chain API | `{"code": 2, "message": "codespace structs code 1050: object not found", "details": []}` |
| Guild API | `{"success": false, "errors": {"signature_validation_failed": "Invalid signature"}, "data": null}`. When nothing is wrong, `errors` is an empty array |
| A transaction | `code`, `codespace` and `raw_log`, first from the node and again from the block |

Names and codes are from structsd v0.24.0: [game errors](https://github.com/playstructs/structsd/blob/0cc3a0b9ec0974dcfd668ab862f9ab562ec0575d/x/structs/types/errors.go), [their messages](https://github.com/playstructs/structsd/blob/0cc3a0b9ec0974dcfd668ab862f9ab562ec0575d/x/structs/types/errors_structured.go) and [transaction checks](https://github.com/playstructs/structsd/blob/0cc3a0b9ec0974dcfd668ab862f9ab562ec0575d/app/ante/errors.go).
