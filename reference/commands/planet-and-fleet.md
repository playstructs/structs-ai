---
title: "Explore and move: structsd commands"
description: "Claim a planet and send your fleet somewhere. Arguments, permissions, examples and checks."
permalink: /reference/commands/planet-and-fleet
find: "planet-explore fleet-move planet-update-name"
layout_class: is-commands
generated_by: scripts/gen-command-ref.py
---

# Explore and move

Claim a planet and send your fleet somewhere. Checked against structsd v0.24.0. [How to read these pages](/reference/commands/#how-to-read-a-command).

| Command | What it does |
|---|---|
| [`planet-explore`](#planet-explore) | Claim a new planet |
| [`fleet-move`](#fleet-move) | Send your fleet to another planet |
| [`planet-update-name`](#planet-update-name) | Rename a planet |

## planet-explore

Claim a new planet.

```
structsd tx structs planet-explore TX_FLAGS -- [player-id] [name]
```

| Argument | Type | Meaning |
|---|---|---|
| `player-id` | ID | A player, `1-N` |
| `name` | text, optional | The new planet's name |

- **Signing key needs**: `PermPlay` (1)
- **Network fee**: Free
- **Limit**: One a block for each object
- **Sends**: `MsgPlanetExplore`
{: .cx-spec}

- The first one also creates your fleet and Command Ship.
- After that, the planet you hold must be mined out. Leaving it destroys everything built on it.

**Example**

```bash
structsd tx structs planet-explore --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Explore and move](/skills/structs-planets-fleet/SKILL.html)
{: .cx-seealso}

## fleet-move

Send your fleet to another planet.

```
structsd tx structs fleet-move TX_FLAGS -- [fleet-id] [destination-location-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `fleet-id` | ID | A fleet, `9-N` |
| `destination-location-id` | ID | The planet to go to, `2-N` |

- **Signing key needs**: `PermPlay` (1)
- **Network fee**: Free
- **Limit**: One a block for each object
- **Sends**: `MsgFleetMove`
{: .cx-spec}

- Needs an online Command Ship on the fleet.
- **While your fleet is away your own planet can be raided.** Send it back by naming your own planet.
- Moving to an occupied planet joins its queue. Only the first fleet in line can raid.

**Example**

```bash
structsd tx structs fleet-move --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 9-100 2-90
```

**Check that it worked**

```bash
structsd query structs fleet 9-100
```

See also: [Fleet](/knowledge/mechanics/fleet.html)
{: .cx-seealso}

## planet-update-name

Rename a planet.

```
structsd tx structs planet-update-name TX_FLAGS -- [planet-id] [name]
```

| Argument | Type | Meaning |
|---|---|---|
| `planet-id` | ID | A planet, `2-N` |
| `name` | text | The new name. Guilds can moderate it |

- **Signing key needs**: `PermUpdate` (4) on the planet, or `PermGuildUGCUpdate` on the owner's guild
- **Network fee**: Free
- **Sends**: `MsgPlanetUpdateName`
{: .cx-spec}

**Example**

```bash
structsd tx structs planet-update-name --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 2-63 "Tyjuq"
```

**Check that it worked**

```bash
structsd query structs planet 2-63
```

See also: [Names and moderation](/knowledge/mechanics/ugc-moderation.html)
{: .cx-seealso}
