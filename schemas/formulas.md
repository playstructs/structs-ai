---
description: "Game formulas for combat, economics, construction, timed openings and production credits."
---

# Structs Formula Definitions

Use the live [work queries](../api/queries/production.md) for the current target, production rules and eligibility. All work calculations below use exact integers.

## Battle Formulas

### Damage Calculation (Multi-Shot System)

**ID**: `damage-calculation`
**Code reference**: `x/structs/keeper/attack_context.go` (`resolveVolleyDamageOn`)

Calculates damage from multi-shot weapon systems.

```
damage = max(1, sum(successful_shots) - damageReduction)   (0 if no shot hits)
if damage >= health then health = 0
else health = health - damage
```

**Algorithm**:

1. Initialize damage = 0
2. For each shot in weaponShots:
   - If the shot is one of the weapon's guaranteed shots, or IsSuccessful(weaponShotSuccessRate): damage += weaponDamage
3. If damage > 0:
   - If the weapon is armour piercing: damageReduction = 0
   - If damageReduction >= damage: damage = 1 (a hit always does at least 1)
   - Else: damage = damage - damageReduction
4. If damage >= health: health = 0
5. Else: health = health - damage

| Variable | Type | Description |
|----------|------|-------------|
| weaponShots | integer | Number of shots fired by weapon |
| weaponShotSuccessRate | object | Success rate for each shot (Numerator/Denominator) |
| weaponDamage | integer | Damage per successful shot |
| damageReduction | integer | Damage reduction from defenses |
| health | integer | Current health of target |

### Evasion Calculation

**ID**: `evasion-calculation`
**Code reference**: `x/structs/keeper/attack_context.go` (`resolveEvasion`)

Determines if target can evade attack based on weapon type.

```
if weaponControl == guided then
  successRate = guidedDefensiveSuccessRate
else
  successRate = unguidedDefensiveSuccessRate

canEvade = IsSuccessful(successRate) if successRate.Numerator != 0
```

| Variable | Type | Description |
|----------|------|-------------|
| weaponControl | enum: `guided`, `unguided` | Weapon control type |
| guidedDefensiveSuccessRate | object | Success rate against guided weapons (Numerator/Denominator) |
| unguidedDefensiveSuccessRate | object | Success rate against unguided weapons (Numerator/Denominator) |

### Recoil Damage

**ID**: `recoil-damage`
**Code reference**: `x/structs/keeper/attack_context.go` (`resolveRecoil`)

Damage taken by attacker from weapon recoil.

```
damage = weaponRecoilDamage
if damage > health then health = 0
else health = health - damage
```

| Variable | Type | Description |
|----------|------|-------------|
| weaponRecoilDamage | integer | Recoil damage from weapon |
| health | integer | Current health of attacker |

### Post-Destruction Damage

**ID**: `post-destruction-damage`
**Code reference**: `x/structs/keeper/struct_cache.go` (`applyPostDestructionDamageCore`), called from `attack_context.go`

Damage dealt to the struct that destroyed this one. Every current struct type has `postDestructionDamage = 0`, so it never fires today.

```
if target destroyed and target.postDestructionDamage > 0 then
  destroyer.health -= target.postDestructionDamage   (destroyer may be destroyed)
```

| Variable | Type | Description |
|----------|------|-------------|
| health | integer | Current health (0 = destroyed) |
| postDestructionDamage | integer | Damage to apply after destruction |

### Blocking Calculation

**ID**: `blocking-calculation`
**Code reference**: `x/structs/keeper/attack_context.go` (`ResolveDefenders`, `resolveBlock`)

Determines which defender blocks. Blocking is deterministic: there is no roll and no `blockingSuccessRate`. The first defender in store key order that qualifies blocks and takes the whole volley. The defender must be in the same ambit as the **target being defended** (not the attacker).

```
if !evaded and weapon.blockable then
  for defender in target.defenders (store key order):
    if defender.ReadinessCheck() and defender.IsProtecting(target)
       and defender.operatingAmbit == target.operatingAmbit then
      blocker = defender
      break
if blocker and !attacker.destroyed then block
```

| Variable | Type | Description |
|----------|------|-------------|
| defender | object | Defender struct assigned to protect target |
| target | object | The struct being defended (attacked) |
| weapon | object | The attacking weapon system |
| evaded | boolean | Whether the target evaded this volley; an evaded volley is never blocked |

### Counter-Attack Damage

**ID**: `counter-attack-damage`
**Code reference**: `x/structs/keeper/attack_context.go` (`resolveCounterDamage`)

Damage from defensive counter-attack. Counter-attacks are **ambit-independent from the defended target** — a space defender can counter-attack a space attacker even while defending a land struct. Requires the defender's weapons to reach the attacker's ambit (`CanCounterTargetAmbit`).

```
if weapon.counterable and !defender.destroyed and !attacker.destroyed then
  if defender.CanCounterTargetAmbit(attacker.operatingAmbit) then
    if defender.operatingAmbit == attacker.operatingAmbit then
      counterDamage = defenderType.counterAttackSameAmbit
    else
      counterDamage = defenderType.counterAttack
```

| Variable | Type | Description |
|----------|------|-------------|
| weapon | object | The attacking weapon system (must be counterable) |
| defender | object | Defender struct (must not be destroyed) |
| attacker | object | Attacking struct (must not be destroyed) |
| counterAttackSameAmbit, counterAttack | integer | Per-type counter damage, same ambit and cross ambit (`StructType.GetCounterAttackDamage`, `x/structs/types/struct_type.go`) |

### Planetary Defense Cannon Damage

**ID**: `planetary-defense-cannon-damage`
**Code reference**: `x/structs/keeper/attack_context.go` (`resolvePlanetaryDefense`)

Damage the attacker takes from planetary defense cannons. It applies once per `struct-attack` message, after all targets resolve, for each planet whose planetary structs were targeted.

```
if attack.counterable and planet.owner.online then
  damage = defensiveCannonQuantity
```

| Variable | Type | Description |
|----------|------|-------------|
| defensiveCannonQuantity | integer | Number of online Planetary Defense Cannons on the planet; each deals 1 |
| attack.counterable | boolean | Hull `attackCounterable` and the weapon's counterable flag. Mobile Artillery's hull is `false`, so it takes no cannon damage |
| planet.owner.online | boolean | The planet owner's capacity covers their load; an offline owner's cannons do not fire |

### Success Rate Probability (IsSuccessful)

**ID**: `success-rate-probability`
**Code reference**: `x/structs/keeper/struct_cache.go` (`IsSuccessful`)

Determines if action succeeds based on success rate and randomness.

```
seed = int64(first 8 bytes of the block's app hash) + playerNonce
roll = random integer from 1 to successRate.Denominator (Go math/rand with that seed)
isSuccessful = roll <= successRate.Numerator
```

| Variable | Type | Description |
|----------|------|-------------|
| successRate | object | Success rate (Numerator/Denominator) |
| app hash | bytes | `AppHash` from the current block header |
| playerNonce | integer | The struct owner's nonce, which rises with every roll |

---

## Economic Formulas

### Reactor Energy Production

**ID**: `reactor-energy-production`
**Code reference**: `x/structs/types/keys.go` (ReactorFuelToEnergyConversion = 1)

Energy output from reactor based on Alpha Matter input.

```
Energy Output (milliwatts) = Alpha Matter Input (micrograms) x 1
```

| Unit | Description |
|------|-------------|
| Input | micrograms (1 gram = 1,000,000 micrograms) |
| Output | milliwatts (1 watt = 1,000 milliwatts) |
| Rate | 1 |

**Example**: 1 gram of alpha (1,000,000 micrograms) = 1,000 watts of energy (1,000,000 milliwatts)

### Generator Energy Production

**ID**: `generator-energy-production`
**Code reference**: `x/structs/types/genesis_struct_type.go` (GeneratingRate: 2, 5, 10)

Energy output from generators (multiple types with different rates).

```
Energy Output = Base Energy x GeneratingRate
```

| Generator | Rate | Description |
|-----------|------|-------------|
| Field Generator | 2 | Energy output = Base Energy x 2 |
| Continental Power Plant | 5 | Energy output = Base Energy x 5 |
| World Engine | 10 | Energy output = Base Energy x 10 |

### Player Passive Draw

**ID**: `player-passive-draw`
**Code reference**: `x/structs/types/keys.go` (PlayerPassiveDraw = 25000)

Base power consumption for player when online.

```
Passive Draw = 25,000 milliwatts (25 watts)
```

---

## Struct Building Formulas

### Charge Accumulation

**ID**: `charge-accumulation`
**Code reference**: `x/structs/keeper/player_cache.go` (`GetCharge`)

Charge accumulates over time based on blocks since last action.

```
charge = CurrentBlockHeight - lastAction
# missing / omitted lastAction ⇒ treat as 0 (full charge)
```

| Variable | Type | Description |
|----------|------|-------------|
| charge | integer | Current charge value |
| CurrentBlockHeight | integer | Current blockchain block height |
| LastActionBlock | integer | Block height of last action |

### Power Capacity Calculation

**ID**: `power-capacity`
**Code reference**: `x/structs/keeper/player_cache.go` (GetAvailableCapacity)

Available power capacity for player.

```
availableCapacity = (usablePrimaryCapacity + CapacitySecondary) - (Load + StructsLoad)
```

| Variable | Type | Unit | Description |
|----------|------|------|-------------|
| availableCapacity | integer | milliwatts | Available power capacity |
| usablePrimaryCapacity | integer | milliwatts | From `owner-reactor-diversity` at the same height |
| CapacitySecondary | integer | milliwatts | Secondary capacity |
| Load | integer | milliwatts | Current load |
| StructsLoad | integer | milliwatts | Load from structs |

### Allocatable Capacity Calculation

**ID**: `allocatable-capacity`
**Code reference**: `x/structs/keeper/player_cache.go` (GetAllocatableCapacity)

Capacity available for allocation (primary capacity only).

```
allocatableCapacity = Capacity - Load
```

| Variable | Type | Unit | Description |
|----------|------|------|-------------|
| allocatableCapacity | integer | milliwatts | Allocatable capacity |
| usablePrimaryCapacity | integer | milliwatts | From `owner-reactor-diversity` at the same height |
| Load | integer | milliwatts | Current load |

### Build Difficulty (Proof-of-Work)

**ID** `build-difficulty` · `x/structs/types/timed_work.go`

A build uses its type's range. A raid uses the range derived from the current displayed shield. Use the returned `firstLegalHeight` and `limit` for submission. The following rules describe the version 1 query output.

```
age = height - startHeight
band = min(displayedShield - 25, 200)            # shield >= 25
raidRange = displayedShield - band + floor(75 * band / 100)
```

With a valid opening and range R ≥ 2, age under two blocks yields zero work. For 2 ≤ age < R, let k be the largest integer with `R^k ≤ age^252`. Required bits are `256 - k`. Above the 31-bit opening gate work is zero. Otherwise work is `2^requiredBits`. For age ≥ R, required bits are 4 and work is 16. The first legal age is the smallest integer a ≥ 2 with `a^252 ≥ R^225`. A changed shield can change that age.

For any positive work the inclusive limit is `floor((2^64 - 1) / work)`. Work zero closes submission. See [work mechanics](../knowledge/mechanics/hashing.md).

## Resource Formulas

### Ore Mining Difficulty

**ID** `ore-mining-difficulty` · `x/structs/types/production_rules.go` and `production_work.go`

The window defines fixed work for each production step. Defaults are 600,000,000 work, 86,400 seconds, three mining credits and six refining credits. Use `production-window` for the live rules.

```
day = floor(blockUnixSeconds / windowSeconds)
deadline = (day + 1) * windowSeconds
firstLegalHeight = activationHeight + 1
limit = floor((2^64 - 1) / work)
```

### Ore Refining Difficulty

**ID** `ore-refining-difficulty`

Refining uses the same window work and limit as mining. Each operation can credit once per player per window. Both require input Ore at activation and submission. The submission block time must be earlier than `deadline`.

### Ore Extraction Rate

**ID** `ore-extraction-rate` · `x/structs/keeper/production.go`

Credit advances progress by one. At the required step the payout occurs and progress returns to zero. Missing an entire window breaks consecutive progress. Mining pays one stored Ore and removes one buried Ore on payout. An intermediate credit moves zero Ore.

### Ore to Alpha Matter Conversion

**ID**: `ore-refining-conversion`
**Code reference**: `x/structs/keeper/production.go` calls `DepositRefinedAlpha` only on the final refining credit

Conversion rate: 1 ore = 1 Alpha Matter (1,000,000 micrograms).

```
alphaMatter = 1,000,000 micrograms per ore
```

| Direction | Unit | Amount |
|-----------|------|--------|
| Input | ore | 1 |
| Output | micrograms | 1,000,000 (equivalent: 1 gram) |

### Planet Starting Ore

**ID**: `planet-starting-ore`
**Code reference**: `x/structs/types/keys.go` (PlanetStartingOre = 5)

Initial ore amount for all planets.

```
maxOre = 5 (fixed for all planets; chain constant PlanetStartingOre)
```

---

## Formula Categories

| Category | Formulas |
|----------|----------|
| Battle | damage-calculation, evasion-calculation, recoil-damage, post-destruction-damage, blocking-calculation, counter-attack-damage, planetary-defense-cannon-damage, success-rate-probability |
| Economic | reactor-energy-production, generator-energy-production, player-passive-draw |
| Struct Building | charge-accumulation, power-capacity, allocatable-capacity, build-difficulty |
| Resource | ore-mining-difficulty, ore-refining-difficulty, ore-extraction-rate, ore-refining-conversion, planet-starting-ore |
