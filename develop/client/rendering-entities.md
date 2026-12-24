---
description: "How players and structs are drawn: layered profile-picture compositing, struct art selection, and the Lottie animation queue."
---

# Rendering entities

How players and structs are drawn — layered PFP compositing, struct art
selection, the Lottie lifecycle, and the queue that keeps combat animations coherent.

---

## Profile pictures

A player's avatar is not an image file. It is **five PNG layers composited by index**,
painted back to front: background, arms, body, neck, head.

```js
// src/js/view_models/components/PfpViewerComponent.js
const layers = [
  ['background', this.pfp.background],
  ['arms', this.pfp.arms],
  ['body', this.pfp.body],
  ['neck', this.pfp.neck],
  ['head', this.pfp.head],
];

return layers
  .filter(([, index]) => index !== null && index !== undefined)
  .map(([part, index]) =>
    `<img class="pfp-viewer-layer" src="/img/pfp/${part}/pfp_${part}_${index}.png" alt="">`
  )
  .join('');
```

Path convention is `/img/pfp/{part}/pfp_{part}_{index}.png`. All five layers are absolutely
positioned at 72×72 in the portrait container, so later DOM nodes paint on top.

Indices are **1-based** and bounded by:

```js
// src/js/constants/PfpConstants.js
head: 87, neck: 10, body: 57, arms: 34, background: 6
```

That is 87 × 10 × 57 × 34 × 6 ≈ 10.1 million combinations from 194 assets.

The indices live on the player as `pfp_client_render_attributes`, parsed from chain data
by `PlayerFactory`. Note the trap: `Player` also has a `pfp` string field that is **not
used for rendering**. Reading it and expecting an image URL is a natural mistake.

Two fallback behaviours, and one gap:

- No attributes at all, or unparseable JSON → `/img/portrait-placeholder.png`.
- An individual layer index that is `null` → that layer is skipped.
- **An out-of-range index is not validated.** The browser requests a URL that doesn't
  exist and you get a broken image. Clamp against `PFP_PART_COUNTS` yourself.

Rendering a PFP requires no network call beyond the layer PNGs, which makes it cheap to
show avatars in a long roster. Randomising one at signup is `Math.floor(Math.random() *
count) + 1` per layer.

---

## Struct art

Two rendering modes, and the choice between them is about state, not about quality.

| Mode | Used for |
|---|---|
| **Static still** — layered PNGs | Resting appearance on a map tile |
| **Lottie animation** — SVG | Combat, deployment, movement, stealth, destruction, active loops |

### Stills

`StructTypeArtSetBuilder` maps each struct type to its PNG layers under `/img/structs`:

```js
buildCruiser(structType) {
  const art = new StructTypeArtSet(structType);
  art[STRUCT_STILL_LAYERS.STRUCT_VARIANT_BASE]  = this.structImageDir + '/cruiser/cruiser-struct-base.png';
  art[STRUCT_STILL_LAYERS.STRUCT_VARIANT_DMG]   = this.structImageDir + '/cruiser/cruiser-struct-dmg.png';
  art[STRUCT_WEAPON_SYSTEM.PRIMARY_WEAPON]      = this.structImageDir + '/cruiser/cruiser-top-weapon-ballistic.png';
  art[STRUCT_WEAPON_SYSTEM.SECONDARY_WEAPON]    = this.structImageDir + '/cruiser/cruiser-top-weapon-smart.png';
  art[STRUCT_WATER_RIPPLE]                      = this.structImageDir + '/cruiser/cruiser-bottom-ripples.png';
  return art;
}
```

**Folder for each type.** The names are not always guessable. Each folder has `[folder]-struct-base.png` and `[folder]-struct-dmg.png`. The other layers are named in the builder.

| Type | Folder | | Type | Folder |
|---|---|---|---|---|
| Command Ship | `cmd-ship` | | Cruiser | `cruiser` |
| Battleship | `battleship` | | Destroyer | `destroyer` |
| Starfighter | `starfighter` | | Submersible | `submersible` |
| Frigate | `frigate` | | Ore Extractor | `extractor` |
| Pursuit Fighter | `pursuit-fighter` | | Ore Refinery | `refinery` |
| Stealth Bomber | `stealth-bomber` | | Orbital Shield Generator | `orb-shield` |
| High Altitude Interceptor | `interceptor` | | Jamming Satellite | `jamming-sat` |
| Mobile Artillery | `mobile-artillery` | | Ore Bunker | `ore-bunker` |
| Tank | `tank` | | Planetary Defense Cannon | `pdc` |
| SAM Launcher | `sam-launcher` | | Field Generator | `generator` |

The builder has no art for the Continental Power Plant or the World Engine, and throws an error if asked. Give those two a fallback.

Variant selection is driven by health, with per-type layout differences — a Frigate puts
its primary weapon on the bottom detail layer, a Cruiser on top:

```js
renderHTML(currentHealth = -1, structVariant = '') {
  if (currentHealth === 0) {
    return `<div class="struct-still"></div>`;      // destroyed: nothing
  }
  if (structVariant === '') {
    structVariant = (0 < currentHealth && currentHealth < this.structType.max_health)
      ? STRUCT_STILL_LAYERS.STRUCT_VARIANT_DMG
      : STRUCT_STILL_LAYERS.STRUCT_VARIANT_BASE;
  }
  return `
    <div class="struct-still">
      ${this.renderTopDetailLayers(structVariant)}
      ${this.renderStructVariant(structVariant)}
      ${this.renderBottomDetailLayers(structVariant)}
    </div>
  `;
}
```

Three z-index bands order the layers: bottom detail 100, body 200, top detail 300.

Stealth is handled two ways. Most types get 50% opacity via `struct-stealth-active`; a
Submersible swaps to a dedicated `STRUCT_VARIANT_HIDDEN` sprite, because a half-transparent
submarine is not the same idea as a submerged one.

### Lottie

`lottie-web` 5.12.2, loaded from `/js/vendor/`, always with the SVG renderer. Animation
JSON lives at predictable paths:

```
/lottie/deployment_{space|air|land|water}/data.json      shared by ambit
/lottie/attack_primary_weapon/{snake_case_type}/data.json    per struct type
/lottie/stealth_activate/{snake_case_type}/data.json         per struct type
```

For an active loop, keep the still visible until the animation images have
loaded. Check the struct again before hiding the still. Stealth, going offline
or a stopped loop can change the picture while assets load. An online
Extractor or Refinery shows its still during a raid even while the worker can
continue hashing. The [submission blocker](work-and-pow.md#production) holds
the proof until the rig can submit it or the window closes.

**Lottie lifecycle is where the memory leaks are**, and the reference client is explicit
about it:

```js
/**
 * Tear down all lottie players owned by this viewer. Must be called before
 * the viewer is dereferenced (e.g. when its tile is cleared or the viewer
 * is replaced), otherwise lottie-web's internal animation registry keeps
 * the JSON, image bitmaps, rAF subscription, and DOM listeners alive.
 */
```

Dropping the reference is not enough — `lottie-web` holds its own registry. The teardown
chain is `MapStructViewerComponent.destroy()` → `lottieCustomPlayer.destroyAll()` →
`animation.destroy()`, and the map layer calls it **before** overwriting a tile, not
after.

Animations load lazily on first play. During playback the client swaps struct PNGs into
named SVG placeholders (`.struct_init`, `.struct_top_layer_1`), using a generation counter
so a stale async swap from a previous animation cannot land on the current one.

---

## The animation event queue

A single attack produces a burst of GRASS events: the attacker fires, the defender
evades, a point-defence cannon counters, a struct takes damage, a struct is destroyed.
Played concurrently, they trample each other's partial state — health bars and still
images end up showing a mixture of moments that never existed.

`AnimationEventQueue` serialises them globally. One animation plays at a time, and the
next starts only when the previous reports it has ended:

```js
// src/js/data_structures/AnimationEventQueue.js
enqueue(event) {
  super.enqueue(event);
  if (!this.isPlaying) {
    this.playNext();
  }
}

playNext() {
  if (this.isEmpty()) {
    const wasPlaying = this.isPlaying;
    this.isPlaying = false;
    this.currentEvent = null;
    if (wasPlaying) {
      window.dispatchEvent(new CustomEvent(EVENTS.ANIMATION_QUEUE_EMPTY));
    }
    return;
  }
  this.isPlaying = true;
  this.currentEvent = super.dequeue();
  window.dispatchEvent(this.currentEvent);
}
```

`StructListener.handleStructAttack` expands one `struct_attack` message into an ordered
list of `AnimationEvent`s and enqueues them in narrative order.

Three consequences ripple outward from this design, and each is worth copying:

**Game state and displayed state diverge on purpose.** Refreshes bring `gameState`
to authoritative post-attack values, while queued animation events carry
`options.healthAfter` for the intermediate moment. Do not write those temporary
values back over final indexed state. The bars catch up as the sequence plays.

A reported target counter plays even when rebound later destroys that target. Show
volley damage, then the counter, then rebound and final destruction. A blocked or
evaded volley does not damage the target; net volley damage is carried on the final
projectile row. Preserve the release flags and defense metadata, rather than
inferring that a final destroyed flag means the earlier counter never happened.
Every participant is refreshed, including countering defenders. Large notification
stubs must first resolve by exact event identity, preserving per-planet order; see
[GRASS](realtime-grass.md).

**Other renderers defer to the queue.** The HUD layer holds back struct-HUD renders while
an animation is playing and flushes them on `ANIMATION_QUEUE_EMPTY`:

```js
if (this.gameState.animationEventQueue && this.gameState.animationEventQueue.isPlaying) {
  this.deferredHudRenders.set(event.struct.id, event.struct);
  return;
}
```

`StructManager` likewise skips showing a still while `isStructAnimating(struct.id)`, so a
routine refresh cannot tear down a Lottie mid-play.

**Chained side effects hang off `onAnimationEnd`.** A move sequence clears the old tile
and refreshes the struct after the departure animation and before the arrival one, which
is the only way to get that ordering right.

**The still after an animation comes from current struct state.** The viewer restores a
Submersible's hidden art from `struct.isHidden()` after ordinary animations; only the
stealth activate/deactivate animations override that value while their confirming state
event is still in flight. Low-orbit ballistic interception also has its own evade Lottie,
and the Cruiser primary uses the delayed-impact sequence against both land and water
targets.

Deployment animations are the exception: they autoplay when a struct first renders after
being built, bypassing the queue entirely, because nothing else is competing at that
moment.

---

*Verified against structs-webapp `ae4457e2` (2026-10-30):
`src/js/view_models/components/PfpViewerComponent.js`, `StructStillRenderer.js`,
`MapStructViewerComponent.js`, `MapStructLottieAnimationSVG.js`,
`src/js/data_structures/AnimationEventQueue.js`, and
`src/js/factories/AnimationEventFactory.js`.*

*PFP counts, loop transitions and attack ordering reviewed against `b7ef5c5d` in PfpConstants, MapStructViewerComponent, StructListener and StructManager.*
