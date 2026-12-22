---
description: "Validation rules and patterns for agents: input validation, UGC name and profile picture rules, and response validation."
---

# Validation Rules and Patterns

- **Schema**: JSON Schema Draft-07
- **Description**: Validation rules, patterns, and validators for AI agents to validate API requests and responses. See [Structs Data Format Specifications](formats.md) for format specifications.
{: .cx-spec}

---

## Definitions

### ValidationRule

A validation rule definition.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string | Yes | Unique rule identifier |
| name | string | Yes | Rule name |
| field | string | No | Field to validate (dot notation) |
| type | string | Yes | Validation type: `required`, `type`, `format`, `range`, `pattern`, or `custom` |
| value | any | No | Validation value (depends on type) |
| message | string | No | Error message if validation fails |

### ValidationPattern

A validation pattern composed of multiple rules.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string | Yes | Pattern identifier |
| name | string | Yes | Pattern name |
| description | string | No | Pattern description |
| rules | array of ValidationRule | Yes | Validation rules for this pattern |

---

## Input Validation

### playerId

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| required | boolean | true | Whether field is required |
| type | string | `string` | Allowed types: `string`, `number` |
| pattern | string | | Regex pattern for player ID format |

### planetId

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| required | boolean | true | Whether field is required |
| type | string | `string` | Allowed type: `string` |
| pattern | string | | Regex pattern for planet ID format (e.g., `\d+-\d+`) |

### blockchainAddress

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| required | boolean | true | Whether field is required |
| type | string | `string` | Allowed type: `string` |
| pattern | string | | Regex pattern for blockchain address (e.g., `^structs1[a-z0-9]{38}$`) |

---

## UGC (Name and Pfp) Validation

User-generated identity fields (player/guild/planet/substation names and pfps) are normalized to NFC and run through the chain validators in `x/structs/types/ugc.go`. See [Names and moderation](../knowledge/mechanics/ugc-moderation.md) for the full narrative, rationale, and reference Python/JavaScript translations of each validator.

### playerName (`MsgPlayerUpdateName`, `MsgGuildMembershipJoinProxy.playerName`)

| Property | Value |
|----------|-------|
| length (runes after NFC) | 3-20 |
| pattern | `^[\p{L}0-9\-_]{3,20}$` |
| forbidden | combining marks (`Mn`/`Me`), bidi/zero-width/format runes, anything matching `^[0-9]+-[0-9]+$`, invalid UTF-8 |
| spaces | not allowed |
| apostrophe | not allowed |
| validator (Go) | `types.ValidatePlayerName` |

### entityName (`MsgGuildUpdateName`, `MsgSubstationUpdateName`)

| Property | Value |
|----------|-------|
| length (runes after NFC) | 3-20 |
| pattern | `^[\p{L}0-9\-_' ]{3,20}$` |
| forbidden | combining marks, bidi/zero-width/format, leading/trailing space, double space, object-id-shaped strings, invalid UTF-8 |
| validator (Go) | `types.ValidateEntityName` |

### planetName (`MsgPlanetUpdateName`)

| Property | Value |
|----------|-------|
| length (runes after NFC) | 3-25 |
| pattern | `^[\p{L}0-9\-_' ]{3,25}$` |
| forbidden | combining marks, bidi/zero-width/format, leading/trailing space, double space, object-id-shaped strings, invalid UTF-8 |
| validator (Go) | `types.ValidatePlanetName` |

### pfp (`MsgPlayerUpdatePfp`, `MsgGuildUpdatePfp`, `MsgSubstationUpdatePfp`, `MsgGuildMembershipJoinProxy.playerPfp`)

| Property | Value |
|----------|-------|
| empty allowed | yes (clears the pfp field) |
| max runes | 256 (`MaxPfpLength`) |
| forbidden chars | control chars `0x00..0x1F` and `0x7F`, bidi/zero-width/format runes, any of `<`, `>`, `` ` ``, `"`, `\`, whitespace |
| no `:` -> opaque | must match `^[A-Za-z0-9._/\-]{1,256}$` |
| has `:` -> URL | scheme (lowercased) must be one of `https`, `http`, `ipfs`, `ipns`, `ar`; URL must `url.Parse` cleanly; for `https`/`http` the host must be non-empty; for `ipfs`/`ipns`/`ar` at least one of host, opaque, or path must be non-empty |
| validator (Go) | `types.ValidatePfp` |

### pfpClientRenderAttributes (`MsgPlayerUpdatePfpClientRenderAttributes`, `MsgGuildMembershipJoinProxy.playerPfpClientRenderAttributes`)

| Property | Value |
|----------|-------|
| empty allowed | yes (clears the field) |
| max size | 512 **bytes** (`MaxPfpClientRenderAttributesBytes`), byte-denominated not rune count |
| required shape | must decode as a JSON **object** (arrays, scalars, and malformed JSON are rejected) |
| stored form | compacted (whitespace-stripped) JSON |
| schema | none enforced on-chain — but the official webapp convention is 5 layer indices `{head, neck, body, arms, background}`; see [Names and moderation](../knowledge/mechanics/ugc-moderation.md#official-webapp-client-convention-the-5-layer-avatar). Renderers must clamp out-of-range indices. |
| permission | owner-only / self-service (does not route through `UGCPermissionCheck`; not guild-moderatable) |
| validator (Go) | `types.ValidatePfpClientRenderAttributes` |

### Name uniqueness comparison

Uniqueness indexes (e.g. guild names) MUST key on the `NormalizeName` form: NFC + ASCII lowercase + trim leading/trailing whitespace. Two names that produce the same `NormalizeName` value are considered identical and cannot both be registered.

---

## Response Validation

### statusCode

| Property | Type | Description |
|----------|------|-------------|
| expected | array of integer | Expected status codes |
| retryable | array of integer | Retryable status codes (5xx) |

### requiredFields

Required fields by endpoint, defined as key-value pairs where the key is the endpoint path and the value is an array of required field names.

### schemaValidation

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| enabled | boolean | true | Whether schema validation is enabled |
| strict | boolean | false | Strict schema validation (reject unknown fields) |

---

## Transaction Validation

### messageType

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| required | boolean | true | Whether message type is required |
| pattern | string | | Message type pattern (e.g., `/structs.structs.Msg.*`) |

### creator

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| required | boolean | true | Whether creator address is required |
| format | string | `blockchain-address` | Expected format |

### gasLimit

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| min | integer | 200000 | Minimum gas limit |
| max | integer | 20000000 | Gas cap for a transaction made only of free Structs messages |

---

## Validation Patterns

### Player Query Validation

**ID**: `player-query`

Validation for player query endpoints.

| Rule ID | Rule Name | Field | Type | Value | Message |
|---------|-----------|-------|------|-------|---------|
| player-id-required | Player ID Required | id | required | | Player ID is required |
| player-id-format | Player ID Format | id | pattern | `^1-[0-9]+$` | Player ID must be in format `1-X` where X is the player index (e.g., `1-11`) |

### Planet Query Validation

**ID**: `planet-query`

Validation for planet query endpoints.

| Rule ID | Rule Name | Field | Type | Value | Message |
|---------|-----------|-------|------|-------|---------|
| planet-id-required | Planet ID Required | id | required | | Planet ID is required |
| planet-id-format | Planet ID Format | id | pattern | `^2-[0-9]+$` | Planet ID must be in format `2-X` where X is the planet index (e.g., `2-1`) |

### Transaction Validation

**ID**: `transaction`

Validation for transaction submission.

| Rule ID | Rule Name | Field | Type | Value | Message |
|---------|-----------|-------|------|-------|---------|
| message-type-required | Message Type Required | body.messages[].@type | required | | Message type is required |
| creator-required | Creator Required | body.messages[].creator | required | | Creator address is required |
| creator-format | Creator Format | body.messages[].creator | format | `blockchain-address` | Creator must be a valid blockchain address |
| gas-limit-range | Gas Limit Range | auth_info.fee.gas_limit | range | min: 200000, max: 20000000 | Gas limit must be between 200000 and 20000000 |

---

## Validators

Standalone validators for common field types.

| Validator | Type | Pattern | Description |
|-----------|------|---------|-------------|
| playerId | string | `^1-[0-9]+$` | Player ID must be in format `1-X` where X is the player index (e.g., `1-11`). Type 1 = Player. |
| planetId | string | `^2-[0-9]+$` | Planet ID must be in format `2-X` where X is the planet index (e.g., `2-1`). Type 2 = Planet. |
| blockchainAddress | string | `^structs1[a-z0-9]{38}$` | Blockchain address must start with `structs1` and be 45 characters |
| structId | string | `^5-[0-9]+$` | Struct ID must be in format `5-X` where X is the struct index (e.g., `5-42`). Type 5 = Struct. |
| fleetId | string | `^9-[0-9]+$` | Fleet ID must be in format `9-X` where X is the fleet index (e.g., `9-11`). Type 9 = Fleet. |
| guildId | string | `^0-[0-9]+$` | Guild ID must be in format `0-X` where X is the guild index (e.g., `0-1`). Type 0 = Guild. |

---

## Response Validation Rules

### Required Fields by Endpoint

| Endpoint | Required Fields |
|----------|----------------|
| `/structs/player/{id}` | Player, gridAttributes, playerInventory (online = capacity vs load) |
| `/structs/planet/{id}` | Planet, gridAttributes, planetAttributes |
| `/structs/guild/{id}` | Guild |
| `/api/player/{player_id}` | success, errors, data |
| `/api/planet/{planet_id}` | success, errors, data |

### Status Codes

| Category | Codes |
|----------|-------|
| Expected | 200 |
| Retryable | 502, 503, 504, and 500 unless the chain body says `object not found` (code 1050) |
| Client Errors | 400, 401, 403, 404 |
| Server Errors | 500, 502, 503, 504 |

---

## Action Validation

### Struct Build Validation

**ID**: `struct-build-validation`

Validation requirements for `MsgStructBuildInitiate`.

#### Pre-Action Checks

| Check ID | Name | Query | Field | Expected | Condition | Message |
|----------|------|-------|-------|----------|-----------|---------|
| player-online | Player Online | `GET /structs/player/{playerId}` | capacity/load | load side ≤ capacity side | | Player must be online |
| command-ship-online | Command Ship Online | `GET /structs/fleet/{fleetId}` | | | locationType = planet | Command Ship must be built and online in fleet |
| fleet-on-station | Fleet On Station | `GET /structs/fleet/{fleetId}` | status | onStation | locationType = planet | Fleet must be on station (not away) |
| sufficient-power | Sufficient Power | `GET /structs/player/{playerId}` | gridAttributes.capacity, load, structsLoad, plus `connectionCapacity` from `GET /structs/substation/{substationId}` | | | Must have sufficient power capacity |

#### Post-Action Verification

- **Query**: `GET /structs/planet/{planetId}` or `GET /structs/fleet/{fleetId}`, then `GET /structs/struct/{structId}`
- **Filter**: Read the struct ID from the slot array of the chosen ambit
- **Expected**: The slot holds the new struct ID
- **On Failure**: Check requirements and retry

### Planet Exploration Validation

**ID**: `planet-explore-validation`

Validation requirements for `MsgPlanetExplore`.

#### Pre-Action Checks

| Check ID | Name | Query | Field | Expected | Message |
|----------|------|-------|-------|----------|---------|
| current-planet-empty | Current Planet Empty | `GET /structs/planet/{currentPlanetId}` | `gridAttributes.ore` | `0` | Current planet must be depleted before exploring |
| fleet-on-station | Fleet On Station | `GET /structs/fleet/{fleetId}` | status | `onStation` | Fleet must be home (not away) |
| player-online | Player Online | `GET /structs/player/{playerId}` | capacity/load | load ≤ capacity | Player must be online |

#### Post-Action Verification

- **Query**: `GET /structs/planet_by_player/{playerId}`
- **Expected**: New planet owned by player
- **On Failure**: Current planet still has ore

---

## Common Failures

### Transaction Broadcasts But Action Doesn't Occur

**ID**: `broadcast-no-result`

Transaction shows `broadcast` status but action didn't happen.

- **Symptom**: Transaction status = `broadcast` but game state unchanged
- **Cause**: On-chain validation failed (requirements not met)

**Diagnosis**:
1. Query game state to verify action occurred
2. Compare expected vs actual game state
3. Check action requirements in [Structs Action Definitions](actions.md)
4. Identify missing requirement

**Solution**:
1. Fix missing requirement
2. Retry action
3. Verify success

**Prevention**:
1. Always check requirements before acting
2. Query game state before action
3. Verify all requirements met
4. Then perform action

### Building on Planet Without Command Ship

**ID**: `command-ship-not-online`

Attempting to build on planet without Command Ship online.

- **Symptom**: `MsgStructBuildInitiate` broadcasts but struct not created on planet
- **Cause**: Command Ship not built or not online in fleet

**Diagnosis**:
1. Query fleet: `GET /structs/fleet/{fleetId}`
2. Check for Command Ship struct
3. Verify Command Ship status is `online` (not just materialized)
4. Verify fleet status is `onStation`

**Solution**:
1. Build Command Ship in fleet (`MsgStructBuildInitiate`)
2. Complete Command Ship build (`MsgStructBuildComplete`)
3. Check it is online. Completing the build brings it online by itself when there is power for it
4. Then build on planets

**Reference**: See [Structs Action Definitions](actions.md) MsgStructBuildInitiate for complete requirements.

### Building Without Sufficient Power

**ID**: `insufficient-power`

Attempting to build struct without sufficient power capacity.

- **Symptom**: `MsgStructBuildInitiate` broadcasts but struct not created
- **Cause**: Insufficient power capacity for struct passive draw

**Diagnosis**:
1. Query player: `GET /structs/player/{playerId}`
2. Check `gridAttributes.capacity` + the substation's `connectionCapacity` against `load` + `structsLoad`
3. Check struct requirements for passive draw
4. Verify capacity > current load + struct load

**Solution**:
1. Increase power capacity (build reactors/generators)
2. Reduce current power load
3. Then retry build

### Exploration With Ore Remaining

**ID**: `planet-not-empty`

Attempting to explore new planet while current planet has ore.

- **Symptom**: `MsgPlanetExplore` broadcasts but planet ownership unchanged
- **Cause**: Current planet still has ore remaining

**Diagnosis**:
1. Query current planet: `GET /structs/planet/{planetId}`
2. Check the planet's `gridAttributes.ore`. The status stays `active` until you explore
3. Confirm fleet `status` is `onStation`

**Solution**:
1. Mine all ore from current planet until `gridAttributes.ore` is 0
2. Recall fleet if away
3. Then explore new planet

---

## Validation Flow

### Transaction Flow

1. Create transaction (pending)
2. Sign transaction
3. Submit to `POST /cosmos/tx/v1beta1/txs`
4. Transaction moves to `broadcast` status
5. On-chain validation occurs
6. Action succeeds OR fails based on validation
7. Query game state to verify action actually occurred
8. If action didn't occur, check requirements and retry

### Verification Pattern

1. Submit transaction
2. Wait for transaction to reach `broadcast` status
3. Query game state to verify action actually occurred
4. If action didn't occur, check requirements
5. Fix requirements and retry if needed

### Pre-Action Check Pattern

1. Query current game state
2. Verify all requirements met (see Action Validation above)
3. If not met, fix requirements first
4. Then perform action

---

**IMPORTANT**: Transaction status `broadcast` does NOT mean action succeeded. Validation happens on-chain after broadcast. Always verify game state to confirm action occurred.

---

## References

- [Structs Action Definitions](actions.md) - Complete action requirements
- [Validation Patterns](../patterns/validation-patterns.md) - Detailed validation patterns
- [Error Handling Protocol](../protocols/error-handling.md) - Error handling patterns
