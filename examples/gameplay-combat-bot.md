---
description: A combat bot pointed at the real raid and defense procedures, with minimal checklists for attacker and defender.
---

# Combat Bot Example

Run the bot as an observer until the commander authorizes specific actions. A battle order should name the target, units, spend limits, withdrawal conditions and permitted submissions. Authorizing a standing autonomous combat Order is a Tier 2 decision.

The bot reads the current planet, both players and fleets, Command Ships, occupied slots and the visitor queue at one height. A raid can seize all stored ore, including zero. Direct attacks damage built structs. Neither action transfers ownership of the planet.

## Canonical workflows

| Goal | Follow |
|------|--------|
| Scout / go-no-go | [`structs-combat` skill](/skills/structs-combat/SKILL.html) + [`structs-intel`](/skills/structs-intel/SKILL.html); transcript [02-raid-go-no-go](transcripts/02-raid-go-no-go.md) |
| Attack / siege / raid | [Combat](../knowledge/mechanics/combat.md) — destroy defender CMD to open `shieldsVulnerable`, then raid PoW |
| Defend under raid | [under-attack](../playbooks/situations/under-attack.md) — Read the first legal height, restore home defense and target the raiding Command Ship |
| Team / Response Order (`autoresponse`) | [team-operations](../playbooks/meta/team-operations.md) + SAFETY Standing Automation Grants |

---

## Minimal raid checklist (attacker)

1. Verify the owner's current active planet, stored ore, fleet position, Command Ship and visitor capacity. Include the risk of exposing your home in the decision.
2. After an authorized move commits, query `structsd query structs raid-work [fleet-id]`. Validate fleet and planet IDs. Stop if closed, queued or invalid. Only the front visitor can settle.
3. On `waiting` or `eligible`, run `structsd tx structs planet-raid-compute --proof-only -- [fleet-id]`. Keep the best score for this challenge. Query bytes are base64 and the proof-only rendering is hex.
4. Recheck the opening, owner power, front position, authority and current `limit`. Submit once on `eligible` if the score qualifies and the approval still applies.

```sh
structsd tx structs planet-raid-complete --from [key] --gas auto --gas-adjustment 1.5 -- [fleet-id] [proof] [nonce]
```

5. Persist the transaction hash and check the committed result before retrying. On success verify `EventOreTheft`, the automatic return and the player's stored ore. Check refinery availability for today's step.

## Minimal defense checklist

1. Check power and the visiting fleet’s `firstLegalHeight`. Restore your online Command Ship and on-station fleet.
2. Inspect the front raider's Command Ship, blockers and weapon reach. Fire only within the authorized scope. A destroyed visiting Command Ship sends that fleet home.
3. Retain eligible production work during the blockade. The deadline continues while visitors block submission. After the queue clears, recheck ore, power and the same booking before submitting.
4. Report the outcome, including surviving units, committed events and any unresolved transactions.

## See Also

- [03-combat-and-raid transcript](transcripts/03-combat-and-raid.md)
- [Safety and approval](../SAFETY.md) — battle orders and combat-Order grants
