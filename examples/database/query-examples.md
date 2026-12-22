---
description: "Query examples against the database schema: destroyed structs, cheatsheet details, and permission hashes."
---

# Database Schema Query Examples

Query examples for database schema features

---

## Overview

These examples demonstrate SQL queries for database schema features: destroyed structs tracking, cheatsheet details on struct types, the permission hash level, and signer transaction table changes.

### Features Covered

- `destroyed_structs` -- `is_destroyed` and `destroyed_block` columns on `structs.struct`
- `cheatsheet_details` -- Cheatsheet text columns on `structs.struct_type`
- `perm_hash_*` -- Hash permission columns on `view.permission_player` / `view.permission_address`
- `signer_tx_changes` -- The `signer.tx` queue and its `signer.tx_submission` records

Game tables live in the `structs` schema, views in `view`, and the signing queue in `signer`. Parameters are PostgreSQL placeholders: `$1`, `$2`.

## Destroyed Structs

`structs.struct` has `is_destroyed` (since 2025-12-29) and `destroyed_block` (since 2026-02-07). The slot stays taken for 5 blocks (StructSweepDelay, about 7.5 seconds). The database row itself is kept, so filter on `is_destroyed` when you want live structs.

### Find All Destroyed Structs

```sql
SELECT * FROM structs.struct WHERE is_destroyed
```

Example result:

```json
[
  {
    "id": "5-1",
    "index": 1,
    "type": 14,
    "creator": "structs1...",
    "owner": "1-11",
    "location_type": "planet",
    "location_id": "2-1",
    "operating_ambit": "land",
    "slot": 0,
    "is_destroyed": true,
    "destroyed_block": 4731088,
    "created_at": "2026-01-01T10:00:00Z",
    "updated_at": "2026-01-01T10:05:00Z"
  }
]
```

Status flags such as online and hidden are not on this table. Read them from `view.struct_status` or from `structs.struct_attribute` with `attribute_type = 'status'`.

### Find Destroyed Structs by Owner

```sql
SELECT * FROM structs.struct WHERE owner = $1 AND is_destroyed
```

Parameter: `$1` = `1-11`

### Find Destroyed Structs on a Planet

```sql
SELECT * FROM structs.struct WHERE location_type = 'planet' AND location_id = $1 AND is_destroyed
```

Parameter: `$1` = `2-1`

Destroyed structs persist for StructSweepDelay (5 blocks) before the slot is cleared.

### Count Destroyed Structs

```sql
SELECT COUNT(*) FROM structs.struct WHERE is_destroyed
```

### Find Recently Destroyed Structs

```sql
SELECT * FROM structs.struct
WHERE is_destroyed
  AND destroyed_block > (SELECT height FROM structs.current_block LIMIT 1) - 5
```

Useful for monitoring structs during the StructSweepDelay period.

### Use Cases

**Monitor sweep delay**: Query destroyed structs to track which ones are still in the delay period and haven't been cleaned up yet.

**Free slots**: A slot can be built on again once `destroyed_block + 5` has passed.

## Cheatsheet Details

**Database changes**:
- 2025-11-29: Added the cheatsheet text columns, such as `unit_description`, to `structs.struct_type`
- 2025-12-02: Added the extended columns, such as `primary_weapon_description`
- 2025-12-03: Updated the text

There is no single `cheatsheet_details` column. Each part has its own column: `unit_description`, `primary_weapon_label`, `primary_weapon_description`, `secondary_weapon_label`, `drive_label`, `drive_description` and more. The type's name is in `type`.

### Get Cheatsheet Details for a Struct Type

```sql
SELECT id, type, unit_description, drive_description FROM structs.struct_type WHERE id = $1
```

Parameter: `$1` = `14`

Example result:

```json
{
  "id": 14,
  "type": "Ore Extractor",
  "unit_description": "...",
  "drive_description": "..."
}
```

### Get All Struct Types with Cheatsheet Details

```sql
SELECT id, type, unit_description, primary_weapon_description
FROM structs.struct_type
WHERE unit_description IS NOT NULL
```

### Search Cheatsheet Content

```sql
SELECT * FROM structs.struct_type
WHERE unit_description ILIKE $1 OR primary_weapon_description ILIKE $1
```

Parameter: `$1` = `%keyword%`

Useful for finding struct types by searching their cheatsheet content.

### Use Cases

**Documentation generation**: Query cheatsheet details to build comprehensive struct type documentation automatically.

**Struct type lookup**: Query cheatsheet details for quick reference information about any struct type.

## Permission Hash

Hash permissions are stored as granular boolean columns (`perm_hash_build`, `perm_hash_mine`, `perm_hash_refine`, `perm_hash_raid`) on the `view.permission_player` and `view.permission_address` views, mapping to bits 20-23 in the API permission value. PermHashAll = 15728640. The full permission bitmask is 25 bits (PermAll = 33554431); bit 24 (`PermGuildUGCUpdate` = 16777216) for guild-moderated UGC updates is not exposed as a dedicated column -- check the raw integer on the base table with `(structs.permission.val & 16777216) > 0`.

### Get Hash Permissions for a Specific Permission

```sql
SELECT object_id, player_id, perm_hash_build, perm_hash_mine, perm_hash_refine, perm_hash_raid
FROM view.permission_player WHERE object_id = $1 AND player_id = $2
```

Parameters: `$1` = `0-1`, `$2` = `1-11`

Example result:

```json
{
  "object_id": "0-1",
  "player_id": "1-11",
  "perm_hash_build": true,
  "perm_hash_mine": true,
  "perm_hash_refine": true,
  "perm_hash_raid": true
}
```

All hash columns `true` maps to `(permission.value & 15728640) == 15728640` in the API (HasAll check).

### Get All Permissions with All Hash Permissions

```sql
SELECT * FROM view.permission_player
WHERE perm_hash_build = true
  AND perm_hash_mine = true
  AND perm_hash_refine = true
  AND perm_hash_raid = true
```

Example result:

```json
[
  { "object_id": "0-1", "player_id": "1-11", "perm_hash_build": true, "perm_hash_mine": true, "perm_hash_refine": true, "perm_hash_raid": true }
]
```

### Get Permissions with Specific Hash Bit (e.g., Mine)

```sql
SELECT * FROM view.permission_player WHERE player_id = $1 AND perm_hash_mine = true
```

Parameter: `$1` = `1-11`

### Get Hash Permissions for an Object

```sql
SELECT * FROM view.permission_player WHERE object_id = $1
  AND (perm_hash_build = true OR perm_hash_mine = true
       OR perm_hash_refine = true OR perm_hash_raid = true)
```

Parameter: `$1` = `0-1`

### Count Permissions with Any Hash Bit

```sql
SELECT COUNT(*) FROM view.permission_player
WHERE perm_hash_build = true
   OR perm_hash_mine = true
   OR perm_hash_refine = true
   OR perm_hash_raid = true
```

### Database to API Mapping

| Database Column | Bit | API Equivalent (HasAll check) |
|----------------|-----|-------------------------------|
| `perm_hash_build = true` | 20 | `(permission.value & 1048576) == 1048576` |
| `perm_hash_mine = true` | 21 | `(permission.value & 2097152) == 2097152` |
| `perm_hash_refine = true` | 22 | `(permission.value & 4194304) == 4194304` |
| `perm_hash_raid = true` | 23 | `(permission.value & 8388608) == 8388608` |
| All hash columns `true` | 20-23 | `(permission.value & 15728640) == 15728640` |

The raw integer bitmask (`val`) lives on the base table `structs.permission`; the views expose one boolean column per bit instead.

Example mapping:

```json
{
  "database": { "perm_hash_build": true, "perm_hash_mine": true, "perm_hash_refine": true, "perm_hash_raid": true },
  "api": { "value": "33554431", "hasAllHashPermissions": true, "hasGuildUgcUpdate": true }
}
```

### Use Cases

**Permission audit**: Query hash permission columns to find all hash permission grants across the system, broken down by operation type.

**Access control**: Query the specific hash column (e.g., `perm_hash_mine`) to verify a player has the required hash permission before allowing the operation.

## Signer Transaction Changes

**Database changes**:
- 2025-12-15: The proof-of-work wrapper functions take the nonce as `CHARACTER VARYING`, not `INTEGER`
- 2025-12-18: Added Hash permission levels and more transaction types

The queue is `signer.tx`. `command` holds the CLI verb, `args` a JSON array of its arguments and `permission_requirement` the permission bits it needs. The signed bytes, hash and result are in `signer.tx_submission`, joined on `tx_id`.

### Get Signer Transaction by Hash

```sql
SELECT t.id, t.command, t.args, t.permission_requirement, s.tx_hash, s.state
FROM signer.tx t
JOIN signer.tx_submission s ON s.tx_id = t.id
WHERE s.tx_hash = $1
```

Parameter: `$1` = the transaction hash in upper case hex

Example result:

```json
{
  "id": 42,
  "command": "struct-build-complete",
  "args": ["5-1", "[proof]", "[nonce]"],
  "permission_requirement": 1048576,
  "tx_hash": "[64 hex characters]",
  "state": "committed"
}
```

The nonce is the last item in `args`, as text.

### Get Transactions by Permission Level

```sql
SELECT * FROM signer.tx WHERE (permission_requirement & 15728640) > 0
```

### Get Transactions by Type

```sql
SELECT * FROM signer.tx WHERE command = $1
```

Parameter: `$1` = `struct-build-complete`

### Get Transactions with Hash Complete Nonces

```sql
SELECT id, command, args->>0 AS object_id, args->>1 AS proof, args->>2 AS nonce
FROM signer.tx
WHERE command::text LIKE '%-complete'
```

A nonce can be larger than an integer column holds. Keep it as text.

### Get Recent Signer Transactions

```sql
SELECT * FROM signer.tx ORDER BY created_at DESC LIMIT $1
```

Parameter: `$1` = `100`

### Use Cases

**Transaction audit**: Query `signer.tx` to track all transactions that need a Hash permission.

**Nonce verification**: Query `signer.tx` to read back the proof and nonce of a submission.

**Transaction type tracking**: Query `signer.tx` to analyze the distribution of transaction types.

## Combined Queries

### Destroyed Structs with Type Details

```sql
SELECT s.*, st.type AS type_name, st.unit_description
FROM structs.struct s
JOIN structs.struct_type st ON s.type = st.id
WHERE s.is_destroyed
```

Provides comprehensive information about destroyed structs including their type name and cheatsheet details.

### All Hash Permissions for a Player

```sql
SELECT * FROM view.permission_player WHERE player_id = $1
  AND (perm_hash_build = true OR perm_hash_mine = true
       OR perm_hash_refine = true OR perm_hash_raid = true)
```

Audits all hash permissions granted to a specific player across all objects, broken down by operation type.

## Cross-References

- Database schema: [Structs Database Schema](../../schemas/database-schema.md)
- Permission examples: [Permission Examples](../auth/permission-examples.md)
- Struct lifecycle workflow: [Struct Lifecycle](../workflows/struct-lifecycle-sweep-delay.md)
