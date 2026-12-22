---
description: "A worked workflow covering StructSweepDelay: what happens after a struct is destroyed, and when its slot actually clears."
---

# Struct Lifecycle - Sweep Delay Workflow

**Description**: Detailed workflow for StructSweepDelay behavior after struct destruction

StructSweepDelay is 5 blocks, about 7.5 seconds. The examples use an Ore Extractor in land slot 0 of planet `2-1`. An empty slot is the empty string `""`.

---

## Workflow: Struct Destruction and Sweep Delay

### Step 1: Check Struct Before Destruction

Query struct to verify it exists and get slot information.

**Endpoint**: `GET /structs/struct/{structId}`

**Expected Fields**:

| Field | Expected Value |
|-------|----------------|
| `Struct.id` | `5-1` |
| `Struct.locationType` | `planet` |
| `Struct.locationId` | `2-1` |
| `structAttributes.isOnline` | `true` |
| `structAttributes.isDestroyed` | `false` |

**Slot Info** -- `GET /structs/planet/{planetId}`:

```json
{
  "Planet": {
    "land": ["5-1", "", "", ""]
  }
}
```

Struct occupies slot 0 in the land ambit.

### Step 2: Destroy Struct

Destroy struct (via combat, planet completion, or explicit action).

**Triggers**:

1. Combat destruction
2. Planet completion
3. `struct-trash`, or `struct-build-cancel` for an unfinished build

**Expected Result**:

| Field | Value |
|-------|-------|
| `structAttributes.isDestroyed` | `true` |
| `structAttributes.status` | Has bit 32 (destroyed) set, so it is not `0` |

> **Note**: Struct is marked as destroyed but persists for StructSweepDelay period. From v0.24.0 the chain also emits `EventStructDestroyed`.

### Step 3: Verify Struct Destroyed

Query struct to confirm destroyed status.

**Endpoint**: `GET /structs/struct/{structId}`

**Expected Fields**:

| Field | Expected Value |
|-------|----------------|
| `structAttributes.isDestroyed` | `true` |
| `structAttributes.status` | Has bit 32 (destroyed) set, so it is not `0` |

**Database Query**:

```sql
SELECT * FROM structs.struct WHERE id = $1 AND is_destroyed
```

The row also holds `destroyed_block`.

### Step 4: Check Slot During Delay Period

Query planet/fleet slots during StructSweepDelay period (blocks 0-4).

During blocks 0 through 4, the slot still references the destroyed struct ID.

**Endpoint**: `GET /structs/planet/{planetId}`

| Block | `Planet.land[0]` | Note |
|-------|--------------------------|------|
| 0 | `5-1` | Slot still references destroyed struct ID |
| 1 | `5-1` | Slot still references destroyed struct ID |
| 2 | `5-1` | Slot still references destroyed struct ID |
| 3 | `5-1` | Slot still references destroyed struct ID |
| 4 | `5-1` | Last block of delay |

### Step 5: Wait for Sweep Delay to Complete

Wait for StructSweepDelay (5 blocks) to complete.

**Monitoring**:

| Parameter | Value |
|-----------|-------|
| Method | Poll planet/fleet slots |
| Interval | Every block |
| Max Blocks | 5 |
| Check Field | `Planet.land[0]` |

### Step 6: Verify Slot Cleared After Delay

Query planet/fleet after StructSweepDelay to confirm slot is cleared.

**Endpoint**: `GET /structs/planet/{planetId}`

**Expected Fields**:

| Field | Expected Value |
|-------|----------------|
| `Planet.land[0]` | `""` |

Slot is cleared after 5 blocks, available for new structs.

The database has no slot column on `structs.planet`. Use the chain query for slots.

### Step 7: Verify Struct No Longer Queryable

Confirm destroyed struct is no longer queryable after delay.

**Endpoint**: `GET /structs/struct/{structId}`

**Expected Response** (HTTP 500):

```json
{
  "code": 2,
  "message": "codespace structs code 1050: object not found",
  "details": []
}
```

The chain removes the struct after the sweep delay.

**Database Query**:

```sql
SELECT id, is_destroyed, destroyed_block FROM structs.struct WHERE id = $1
```

The indexed database keeps the row with `is_destroyed` true. Filter it out when you list live structs.

---

## Struct Destruction Timeline

| Block | Event | `isDestroyed` | Slot Status | Struct Queryable |
|-------|-------|--------------------|-------------|------------------|
| 0 | Struct destroyed | `true` | occupied (references destroyed struct) | Yes |
| 1 | Delay period continues | `true` | occupied (references destroyed struct) | Yes |
| 2 | Delay period continues | `true` | occupied (references destroyed struct) | Yes |
| 3 | Delay period continues | `true` | occupied (references destroyed struct) | Yes |
| 4 | Last block of delay | `true` | occupied (references destroyed struct) | Yes |
| 5 | Sweep delay complete | removed | cleared (`""`) | No |

> **Note**: At block 5, the chain removes the struct and the slot is available for new structs.

---

## Slot Clearing Behavior

### During Delay (Blocks 0-4)

| Property | Value |
|----------|-------|
| Slot Status | occupied |
| Slot Value | destroyed struct ID |
| Available for New Struct | No |

Slot back reference persists during delay.

### After Delay (Block 5+)

| Property | Value |
|----------|-------|
| Slot Status | cleared |
| Slot Value | `""` |
| Available for New Struct | Yes |

Slot is fully cleared and available.

### Planet Slots Example

**Before Destruction**:

```json
{
  "space": ["", "", "", ""],
  "air": ["", "", "", ""],
  "land": ["5-1", "5-2", "", ""],
  "water": ["", "", "", ""]
}
```

**During Delay**: Slot 0 still references destroyed struct `5-1`:

```json
{
  "land": ["5-1", "5-2", "", ""]
}
```

**After Delay**: Slot 0 is cleared, slot 1 still has struct `5-2`:

```json
{
  "land": ["", "5-2", "", ""]
}
```

### Fleet Slots Example

A Command Ship has no slot. When it is swept, the fleet's `commandStruct` becomes `""`.

**Before Destruction**:

```json
{
  "space": ["5-3", "", "", ""]
}
```

**During Delay**: Slot still references destroyed struct:

```json
{
  "space": ["5-3", "", "", ""]
}
```

**After Delay**: Slot is cleared:

```json
{
  "space": ["", "", "", ""]
}
```

---

## Query Patterns

### During Delay

**Query Destroyed Struct** -- `GET /structs/struct/{structId}`:

| Field | Value |
|-------|-------|
| `structAttributes.isDestroyed` | `true` |
| `structAttributes.status` | Has bit 32 (destroyed) set, so it is not `0` |

Struct is queryable but destroyed.

**Query Planet Slots** -- `GET /structs/planet/{planetId}`:

| Field | Value |
|-------|-------|
| `Planet.land[0]` | destroyed struct ID |

Slot still references destroyed struct.

**Query All Destroyed Structs** (database):

```sql
SELECT * FROM structs.struct WHERE is_destroyed
```

Returns all destroyed structs, both in the delay period and long gone.

### After Delay

**Query Destroyed Struct** -- `GET /structs/struct/{structId}`:

Returns HTTP 500 with `code 1050: object not found`. The struct no longer exists on the chain.

**Query Planet Slots** -- `GET /structs/planet/{planetId}`:

| Field | Value |
|-------|-------|
| `Planet.land[0]` | `""` |

Slot is cleared and available.

**Query Structs Still in the Delay Period** (database):

```sql
SELECT * FROM structs.struct
WHERE is_destroyed
  AND destroyed_block > (SELECT height FROM structs.current_block LIMIT 1) - 5
```

---

## State Transitions

### Struct States

| State | `status` value | Destroyed | Queryable on chain | Slot Occupied | Note |
|-------|--------|-----------|-----------|---------------|------|
| Before Destruction | `7` (materialized, built, online) | `false` | Yes | Yes | -- |
| After Destruction | bit 32 set | `true` | Yes | Yes | In StructSweepDelay period |
| After Sweep Delay | removed | -- | No | No | Removed from the chain; kept in the database |

### Slot States

| State | Status | Value | Available |
|-------|--------|-------|-----------|
| Before Destruction | occupied | struct ID | No |
| During Delay | occupied | destroyed struct ID | No |
| After Delay | cleared | `""` | Yes |

---

## Examples

### Combat Destruction

1. Struct attacked and destroyed
2. Struct marked as destroyed
3. Slot remains occupied for 5 blocks
4. After 5 blocks, slot cleared

### Planet Completion

1. Planet completion triggers struct destruction
2. All structs marked as destroyed
3. Slots remain occupied for 5 blocks each
4. After 5 blocks, all slots cleared

### Explicit Destruction

1. Player destroys struct
2. Struct marked as destroyed
3. Slot remains occupied for 5 blocks
4. After 5 blocks, slot cleared

### Building After Delay

1. Struct destroyed
2. Wait 5 blocks for sweep delay
3. Slot cleared
4. Build new struct in cleared slot

---

## Monitoring

### Track Sweep Delay

- **Description**: Monitor structs during sweep delay period
- **Query**: `SELECT id, destroyed_block FROM structs.struct WHERE is_destroyed AND destroyed_block > $1`
- **Polling**: Check every block
- **Action**: Track which structs are in delay period

### Wait for Slot Clear

- **Description**: Wait for slot to clear before building
- **Query**: `GET /structs/planet/{planetId}`
- **Check**: `Planet.land[slotIndex] === ''`
- **Action**: Only build when slot is cleared
