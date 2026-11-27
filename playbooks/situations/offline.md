---
title: "Situation: Offline / cannot act"
description: Load exceeded capacity and you cannot build, mine, fight or defend. Sixty-second diagnosis, then the recovery steps in order.
---

# Situation: Offline / cannot act

**Triggers**: A struct won't come online; actions fail with power/online errors; your player
shows load exceeding capacity. Offline = you cannot build, mine, fight, or defend.

## 60-second diagnosis

```
structsd query structs player [player-id]      # compare load vs capacity, online status
```

- **load > capacity** → you're in brownout; the grid shed you. Reduce load or add capacity.
- **capacity dropped** → a reactor/generator/agreement went offline (maybe a raid, a defused
  reactor, an expired agreement, or a **jailed validator** — infusion ratio goes to 0 until
  the validator is unjailed and bonded again; power then returns automatically).
- **a single struct won't start** → its activation would push load over capacity.

## Do this, in order

1. **Shed load fast (free, works offline):** deactivate non-essential structs —
   `struct-deactivate` / `struct-deactivate-batch` cost 0 charge and work while offline.
   Priority to keep: defense and your Command Ship.
2. **Recover capacity:** if a reactor/agreement dropped, restore it. If you have Alpha in your vault,
   infuse for more capacity (see [energy skill](/skills/structs-energy/SKILL.html)); a generator
   can also be refuelled while you are offline, since the check is the generator's own power, not yours.
3. **Re-balance:** bring structs back online one at a time, checking headroom after each.
4. **Verify:** re-query the player; confirm `online` and load < capacity.

## Stop / escalate

- If capacity loss came from a **raid or reactor defuse**, treat it as a security event →
  [under attack](under-attack.md).
- If infusion would exceed your operator's Tier-1 caps → escalate per
  `config/operator.md`.

## See also

- Skill: [energy](/skills/structs-energy/SKILL.html)
- Mechanics: [power](../../knowledge/mechanics/power.md) · [energy](../../knowledge/mechanics/energy.md)
