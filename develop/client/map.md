---
title: The tactical map in a Structs client
description: "How the tactical map is built: the ambit stack, the tile grid, fog of war, and the picture-in-picture trick that keeps combat visible."
---

# The tactical map in a Structs client

How the tactical map is built — the ambit stack, the tile grid, fog of war,
and the picture-in-picture trick that keeps combat visible while you scroll.

---

## It's DOM, not canvas

The whole map is nested `<div>` elements with CSS background sprites. No canvas, no WebGL.
That sounds naive for a game map and turns out to be the right call: tiles are 128×128
pixel art on a fixed grid, the whole thing scales with a CSS `transform`, and every tile
is inspectable and event-targetable for free.

Seven stacked layers:

```js
// src/js/view_models/components/map/MapComponent.js
return `
  <div id="${this.mapId}" class="map">
    <div id="${this.terrainId}" class="map-terrain"></div>
    <div id="${this.ornamentsId}" class="map-ornaments"></div>
    <div id="${this.markersId}" class="map-markers"></div>
    <div id="${this.structLayerId}" class="map-struct-layer"></div>
    <div id="${this.structHUDLayerId}" class="map-struct-hud-layer"></div>
    <div id="${this.fogOfWarId}" class="map-fog-of-war-anchor"></div>
    <div id="${this.tileSelectionId}" class="map-tile-selection"></div>
  </div>
`;
```

Terrain, structs and struct HUD all share identical row and column geometry, so a tile at
grid position (row, col) means the same place in all three. Tile size is 128×128,
matching `--tile-width` and `--tile-height` in `sui.css`.

---

## The ambit stack

Only ambits the planet actually has are rendered — the planet's slot counts decide — and
they always stack in the same order, top to bottom: **space, air, land, water**.

```js
// src/js/models/Planet.js
getAmbits() {
  const ambits = [];
  if (this.space_slots && this.space_slots > 0) { ambits.push(AMBITS.SPACE); }
  if (this.air_slots   && this.air_slots   > 0) { ambits.push(AMBITS.AIR); }
  // … land, water
}
```

`.map-terrain` is a column flexbox, so DOM order is visual order. Each ambit is two rows
of tiles (`MAP_TILE_ROWS_PER_AMBIT = 2`).

### Transitions between ambits

Between every pair of ambits — and after the last one — sits a 128px transition band, so
the map reads as a continuous vertical slice of a world rather than as stacked strips:

```js
for (let i = 0; i < ambits.length; i++) {
  let transition = this.transitionBuilder.make(this.mapColCount, lastAmbit, ambits[i]);
  html += transition.renderHTML();
  html += (new MapTerrainAmbitComponent(…)).renderHTML();
  if (i === ambits.length - 1) {
    transition = this.transitionBuilder.make(this.mapColCount, ambits[i]);
    html += transition.renderHTML();
  }
}
```

Some transitions are named rather than generic — entering land gets a `HORIZON` band.

The struct and HUD layers insert their own transition rows at the same offsets, tagged
`data-tile-type="TRANSITION"`, purely to keep the three grids aligned.

---

## Tiles

Terrain tile classes encode ambit plus position within the ambit block:

```js
// src/js/util/TileClassNameUtil.js
getTileClassName(ambit, verticalPos, horizontalPos) {
  return `tile-${ambit.toLowerCase()}-${verticalPos}-${horizontalPos}`;
}
```

Vertical is `top`/`middle`/`bottom`, horizontal is `left`/`middle`/`right`, giving classes
like `.tile-space-top-left` backed by `/img/tiles/space/space-1-1-top-left.png`. Edge
variants (`tile-{ambit}-edge-…`, `tile-horizon-…`) handle the transition bands.

Struct-layer tiles carry their identity in data attributes rather than in classes, which
is what makes hit-testing a click trivial:

```html
<div class="map-struct-layer-tile mod-side-left"
     data-tile-type="PLANETARY_SLOT"
     data-side="left"
     data-player-id="1-118"
     data-ambit="land"
     data-slot="2"
     data-struct-id=""></div>
```

Columns run: defender command ship, planetary slots, defender fleet, a divider, attacker
fleet, attacker command ship. Attacker-side tiles are mirrored with a single CSS rule:

```css
.map-struct-layer-tile.mod-side-right { transform: scaleX(-1); }
```

---

## Fog of war

Two mechanisms for the same idea, applied at different layers.

**An overlay** covers everything from the divider rightwards, but only when you are
looking at your own planet with no attacker present:

```js
shouldDisplayFogOfWar() {
  return !this.attacker && (this.perspective === MAP_PERSPECTIVES.DEFENDER);
}
```

It is a left edge sprite plus a repeating body, sized in pixels from the divider position.

**Fog tiles** replace attacker-side struct tiles with `data-tile-type="FOG_OF_WAR"`
carrying `icon-unknown-territory`. These hold the grid positions so geometry stays
consistent, while making the tiles non-interactive and visibly unknown.

The distinction matters when you are building a scouting or intel view: the overlay is
cosmetic, the tile type is what your click handling should key off.

---

## The struct layer

`MapStructLayerComponent.renderStruct()` resolves a tile's `data-*` attributes to a struct
and then takes one of three paths: no struct → destroy any old viewer and clear the tile;
unbuilt struct → show the deployment indicator; built struct → create a
`MapStructViewerComponent` and mount it.

Planetary tile lookup also requires the struct's `location_id` to match the map's planet, preventing a same-owner/same-slot struct on another planet from landing here.

Preview maps read the preview defender and attacker through `PreviewStructManager`.
Live maps read the active players. Keep those copies separate so an old scan
cannot put a departed ship back on a live tile.

`DestroyedStructManager` checks wrecks and cancelled builds on each block.
The slot becomes available when
`currentBlockHeight >= destroyed_block + STRUCT_SWEEP_DELAY`. Clear it only
if it still belongs to that struct and planet. A replacement may already occupy
the slot. For a [Fleet Depot sale](realtime-grass.md#destruction-cancellation-and-sale)
the slot is freed on removal without a wreck delay.

**The old viewer is always destroyed before the tile is overwritten**, for the Lottie
reasons in [Rendering entities](rendering-entities.md#lottie).

Updates arrive as `window` CustomEvents, so the map never polls:

| Event | Effect |
|---|---|
| `RENDER_ALL_STRUCTS` | Full resync |
| `RENDER_STRUCT` | Re-render one struct |
| `ANIMATION` | Play a queued animation on the matching viewer |
| `RENDER_DEPLOYMENT_INDICATOR` | Show the building indicator |
| `CLEAR_STRUCT_TILE` | Clear |
| `SHOW`/`CLEAR_DEFEND_TARGETS`, `SHOW`/`CLEAR_ATTACK_TARGETS` | Targeting highlights |

The chain of custody for a live update is worth tracing once:
GRASS → `StructListener` → `StructManager.refreshStruct()` → `RenderStructEvent` or an
enqueued animation → the map layer.

### Selection, targeting, and power state

Selection is a separate transparent anchor grid above the art. Selecting a struct causes
its HUD status context to dominate: unrelated destroyed/offline/overloaded indicators
are hidden, while the selected struct's defender/protected relationships remain visible.
A visitor blocks production submissions. Show the remaining window and current attempt. A UI pause does not extend the deadline. Recheck the production view when the visitor leaves.

Offline structs use the 32px `energy-deactivated` sprite; an online struct whose owner is
overloaded uses `no-power`.

Attack target validity is recomputed while choosing a target, including when stealth
changes. Only the active map is repainted, avoiding stale invalid-selection marks on the
other still-mounted map. A destroyed source or target is ineligible immediately.
A sold source also ends selection when the read confirms its removal.
During attack, move or defense target selection, an invalid
or empty tile keeps the current source/selection mode; cancellation comes from the
action control. A valid selection plays an 800 ms target indicator: enemy, friendly
or neutral. Preloaded blobs receive per-play object URLs that are revoked on cleanup.
The indicator confirms selection, not native execution.

### Mouse drag panning

One document-level `MapPanController` pans every `.map-container` by scrolling the
window opposite the mouse delta. It starts only after a 5px threshold, captures the
pointer, suppresses the click that ends a pan, prevents native anchor dragging, and uses
viewport pixels so movement stays 1:1 under the 2×/4× CSS map scale. Touch and pen retain
native drag scrolling.

---

## Picture-in-picture

A neat solution to a real problem. The map is larger than the viewport and scaled with a
CSS `transform`, so during a combat sequence the struct that is currently animating may be
entirely off-screen — you hear about a battle you cannot see.

`MapPictureInPictureComponent` is a fixed 128×128 viewport appended to `document.body`
(outside the scaled container, so it can position against the viewport) that mirrors the
animating struct whenever its real tile is fully off-screen. It slides in from whichever
side the struct is on, tracks visibility on scroll and resize, and slides out when the
[animation queue](rendering-entities.md#the-animation-event-queue) drains.

Each PIP is scoped to its owning `mapId` and struct-layer container. Hidden maps are
ignored, so an animation on the background map cannot open its bubble on the visible
map. Counter and block animations carry badges because a single-struct PIP lacks the
other participant that explains the action.

The critical detail is one flag:

```
 * The PIP's struct viewer runs in "muted" mode (no `AnimationEndEvent`
 * dispatch) so its lottie completions can't drive the global
 * `AnimationEventQueue`.
```

Two viewers play the same animation, so without muting, the queue would advance twice per
event and the sequence would run at double speed and then desynchronise. Any time you
mirror an animation, mute the copy.

---

*Verified against structs-webapp `ae4457e2` (2026-10-30):
`src/js/view_models/components/map/`, `src/js/util/TileClassNameUtil.js`,
`src/js/models/Planet.js`, and `src/js/framework/MapPanController.js`.*

*Live and preview lookups, swept slots and targeting checked against `b7ef5c5d` in StructManager, PreviewStructManager, DestroyedStructManager, StructListener and AttackTargetUtil.*
