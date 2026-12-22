---
description: "An automated bot for resource extraction, refinement and energy production: configuration, capabilities, and the full workflow."
---

# Economic Bot Example

Automated resource extraction, refinement, and energy production

---

## Overview

The Economic Bot automates the core economic loop in Structs: mining Alpha Ore, refining it into Alpha Matter, and producing energy (Watts). It uses a primary resource-extraction strategy with secondary energy-production capability, operating at medium risk tolerance.

## Bot Configuration

```json
{
  "id": "economic-bot-001",
  "name": "Economic Bot",
  "purpose": "Automated resource extraction, refinement, and energy production",
  "strategy": {
    "primary": "resource-extraction",
    "secondary": "energy-production",
    "riskTolerance": "medium"
  }
}
```

## Capabilities

### Mining and refining

Use `production-window` for the deadline and default step counts. Read the actual rig and player slots. Activate an Extractor with buried Ore or a Refinery with stored Ore. A valid submission needs a later block. A visitor blocks submission while computation can continue. A paid-out extraction adds one stored Ore. A paid-out refinement consumes one stored Ore and credits one Alpha to the player vault.

### Energy Production

Multiple options with varying rates and risk profiles:

| Generator | Action | Rate | Risk | Status |
|-----------|--------|------|------|--------|
| Reactor | `MsgReactorInfuse` | 1x | Low | Enabled |
| Field Generator | `MsgStructGeneratorInfuse` | 2x | High (design intent) | Enabled |
| Continental Power Plant | `MsgStructGeneratorInfuse` | 5x | High (design intent) | Disabled |
| World Engine | `MsgStructGeneratorInfuse` | 10x | High (design intent) | Disabled |

Generator conversion is deterministic: no risk calculation is implemented, despite the design intent mentioning risk for generators.

## Workflow

### Step 1. Earn an extraction credit

Confirm activation, then prepare the current challenge with the mining worker. Check the challenge, attempt, deadline, supply and blockers before signing. Reconcile the committed `creditedStep` and `payout` before scheduling the next UTC window.

### Step 2. Refine stored Ore

Use the separate refining slot. A successful step takes the producer offline. With default rules, reactivation and credit in six consecutive windows pays the vault. Defend stored Ore throughout the streak. See [production](../skills/structs-production/SKILL.md).

### Step 3: Produce Energy

Choose a conversion method based on risk tolerance. For low risk, use the Reactor:

```json
{
  "body": {
    "messages": [
      {
        "@type": "/structs.structs.MsgReactorInfuse",
        "creator": "structs1...",
        "validator_address": "structsvaloper1...",
        "amount": { "denom": "ualpha", "amount": "100000000" }
      }
    ]
  }
}
```

Energy is ephemeral and must be consumed immediately. Have consumption ready before producing energy.

## Conversion Formulas

| Conversion | Formula | Rate |
|------------|---------|------|
| Ore to Matter | 1 gram Alpha Ore = 1 gram Alpha Matter | 1:1 |
| Matter to Energy (Reactor) | Energy (kW) = Alpha Matter (grams) x 1 | 1x |
| Matter to Energy (Field Generator) | Energy (kW) = Alpha Matter (grams) x 2 | 2x |
| Matter to Energy (Continental Power Plant) | Energy (kW) = Alpha Matter (grams) x 5 | 5x |
| Matter to Energy (World Engine) | Energy (kW) = Alpha Matter (grams) x 10 | 10x |

## Example Flows

### Complete Flow (Reactor)

1. Mine ore on planet: output is Alpha Ore (stealable), one gram for each paid-out streak. This example assumes 100 grams in total
2. Refine ore (`MsgStructOreRefineryComplete`): output is 100 grams Alpha Matter (non-stealable)
3. Convert via Reactor (`MsgReactorInfuse`): output is 100 kW Energy (ephemeral, must consume immediately)

### Generator Flow (Field Generator)

1. Mine ore on planet: output is Alpha Ore (stealable), one gram for each paid-out streak. This example assumes 100 grams in total
2. Refine ore (`MsgStructOreRefineryComplete`): output is 100 grams Alpha Matter (non-stealable)
3. Convert via Field Generator (`MsgStructGeneratorInfuse`): output is 200 kW Energy (2x efficiency, higher risk by design intent)

### Reactor Staking Flow

Reactor staking manages validation delegation at the player level through Reactor Infuse/Defuse actions.

**Delegate validation stake** (`MsgReactorInfuse`):

```json
{
  "body": {
    "messages": [
      {
        "@type": "/structs.structs.MsgReactorInfuse",
        "creator": "structs1...",
        "validator_address": "structsvaloper1...",
        "amount": { "denom": "ualpha", "amount": "1000000000" }
      }
    ]
  }
}
```

The stake is paid from the vault of the signing player, or of `ownerId` when you set it. The signer needs `PermTokenInfuse` on that owner. No permission on the reactor is needed. Read the validator address from `GET /structs/reactor/{reactorId}`.

**Begin redelegation** (`MsgReactorBeginMigration`):

```json
{
  "body": {
    "messages": [
      {
        "@type": "/structs.structs.MsgReactorBeginMigration",
        "creator": "structs1...",
        "validator_src_address": "structsvaloper1aaa...",
        "validator_dst_address": "structsvaloper1bbb...",
        "amount": { "denom": "ualpha", "amount": "1000000000" }
      }
    ]
  }
}
```

**Undelegate validation stake** (`MsgReactorDefuse`):

```json
{
  "body": {
    "messages": [
      {
        "@type": "/structs.structs.MsgReactorDefuse",
        "creator": "structs1...",
        "validator_address": "structsvaloper1...",
        "amount": { "denom": "ualpha", "amount": "1000000000" }
      }
    ]
  }
}
```

**Cancel undelegation** (`MsgReactorCancelDefusion`, optional):

```json
{
  "body": {
    "messages": [
      {
        "@type": "/structs.structs.MsgReactorCancelDefusion",
        "creator": "structs1...",
        "validator_address": "structsvaloper1...",
        "amount": { "denom": "ualpha", "amount": "1000000000" },
        "creation_height": "123456"
      }
    ]
  }
}
```

For detailed staking workflows, see:
- [Reactor Staking](workflows/reactor-staking-infuse.md)
- [Reactor Staking](workflows/reactor-staking-defuse.md)
- [Reactor Staking](workflows/reactor-staking-begin-migration.md)
- [Reactor Staking](workflows/reactor-staking-cancel-defusion.md)

## Security Policies

**Ore security**: Activate each rig when its Ore is available. Alpha Ore can be stolen; Alpha Matter cannot.

**Energy management**: Consume immediately. Energy is ephemeral and cannot be stored.

## Error Handling

| Error | Recovery |
|-------|----------|
| Insufficient Alpha Matter | Mine more ore, then refine to matter |
| Insufficient Energy | Produce more energy from Alpha Matter |
| Ore stolen | Check the original attempt and deadline if Ore returns. Keep the Command Ship online |
| Energy expired | Consume immediately next time -- have consumption ready before production |
| Invalid delegation status (staking) | Wait for migration to complete or cancel defusion |

## Cross-References

- Economic calculations: [Economic Calculation Examples](economic-calculations.md)
- Energy production guide: [structs-commerce skill](/skills/structs-commerce/SKILL.html)
- Formulas: [Structs Formula Definitions](../schemas/formulas.md)
- Economics schema: [Structs Economic Entity Definitions](../schemas/economics.md)
