---
title: "Permission issues: the action was refused"
description: "Refused for permission: what the two numbers in the error mean, the usual causes, and how to add a bit to a key, a player or a guild rank."
---

# Permission issues

**The signing key must hold the bit. Then any one of these is enough:** you own the object, you have a direct grant with every bit the action needs, or your guild rank does.

| What you see | Why | What to do |
|---|---|---|
| `wants 16 for … (has 6291457)`, code 2011 | The key's own value lacks a bit. The first number is what the action needs, the second is what the key has | Sign with your main key, or raise this key's value to the sum of both |
| `address is not registered as a player`, code 2010 | The key belongs to no player | [Join](../join.md), or [register it to your player](/skills/structs-permissions/SKILL.html) |
| Code 1100 on somebody else's object | You have no grant there, and your rank gives you none | Ask its owner for a grant, or the guild for a rank |
| `primary address … must keep full access`, code 1750 | You tried to limit your main key | Make a second key for the limited job |
| A worker's proof is refused for permission | Each kind of proof has its own bit: build, mine, refine, raid | Grant that bit, or all four: `15728640` |
| Your own code says yes and the chain says no | You tested `value & needed != 0`, which passes when only one bit matches | Test `(value & needed) == needed` |
| A grant changed nothing | You read the wrong record. Its ID is `[object-id]@[player-id]` | `structsd query structs permission-by-object [object-id]` |

Every bit and its value: [Permissions](../knowledge/mechanics/permissions.md).

## Adding and removing bits

A value is the sum of its bits, so set it whole. To add, take `old | new`. To remove, take `old & ~gone`. In a browser, [Keys in the Lab](/lab/#keys) does the sum from tick boxes.

| Value | Holds |
|---|---|
| `6291456` | Submit mine and refine proofs for activated rigs |
| `6291457` | Also grants Play, including activation, combat and irreversible trash |
| `15728640` | The four proof bits |
| `16777216` | Changing names and pictures in your guild |
| `33554431` | Everything |

## Giving a whole rank a permission

```bash
# object, guild, permission, and the lowest rank that gets it
structsd tx structs permission-guild-rank-set --from [key] --gas auto --gas-adjustment 1.5 -- 0-1 0-1 16777216 2

# take it back
structsd tx structs permission-guild-rank-revoke --from [key] --gas auto --gas-adjustment 1.5 -- 0-1 0-1 16777216
```

Rank 1 is the highest, so rank 2 here means ranks 1 and 2.
