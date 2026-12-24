---
title: Building with SUI
description: Build an interface that looks and behaves like Structs, using SUI, the design system the game itself is built with. Start here.
permalink: /develop/ui/
---

# Building with SUI

Build an interface that looks and behaves like Structs, using the same
design system the game itself is built with.

SUI is the Structs UI design system: one stylesheet, two icon systems, three display
fonts, and four optional JavaScript behaviours. No build step, no preprocessor, no
framework.

> **The single most useful sentence:** SUI is a component sheet, not a framework. It
> gives you painted parts. Layout, state, data flow, tables, sorting and virtualisation
> are yours.

For how a Structs client actually *works* — signing transactions, proof-of-work,
real-time events — see [develop/client/](../client/index.md).

---

## Orientation

| | |
|---|---|
| Stylesheet | `src/public/css/sui/sui.css` — one file |
| Icon fonts | `src/public/css/structicons.css` (75 glyphs) + 43 sprite icons in `sui.css` |
| Display fonts | `ExtremeHazard` (chrome/labels), `DirectiveZero` (content/numbers), `Inter` (tickers) |
| JS runtime | `src/js/sui/` — four optional behaviours, ES modules |
| Naming | `.sui-<component>[-<part>]` + `.sui-mod-<variant>` + `.sui-theme-<faction>` |
| Mental model | Sci-fi terminal HUD. Hard edges, no radii, uppercase chrome, pixel-art assets |

Paths are relative to a [structs-webapp](../repos.md) checkout, the canonical source.
The stylesheet defines 75 tokens, 146 component classes and 30 modifiers. See
[generated/sui-inventory.md](https://github.com/playstructs/structs-ai/blob/main/generated/sui-inventory.md).

---

## Decide the scaling model first

The game renders its entire UI at `transform: scale(2)` once the window is 1152px wide **or**
1024px tall, and at `scale(4)` from 2304px wide or 2048px tall. That is why 8px labels and 25px inputs are
sane *in the game*: on screen they are 16px and 50px.

**If you build a companion app that does not scale, SUI's dimensions are half size or
less.** Three options:

| Option | Trade-off |
|---|---|
| Apply the same scaling | Most faithful; costs you CSS-pixel layout maths |
| Run at 1× and override sizes locally | Keep SUI's colours, borders and structure; bump font sizes and control widths where legibility demands. Document each override |
| Mix | Scale the game-like surfaces, run dense data views at 1× |

**To scale as the game does,** put the whole interface in one element:

```css
.viewport { position: relative; width: 100vw; height: 100dvh; overflow: hidden; }
@media (min-width: 1152px), (min-height: 1024px) {
  .viewport { width: 50vw; height: 50dvh; transform: scale(2); transform-origin: 0 0; }
}
```

**Inside it, use `position: absolute`, not `fixed`.** A transformed element becomes the frame for everything in it, so a `fixed` bar no longer sticks to the window. The drawer sits on `<body>`, outside this element, so scale it separately, from its own corner (`top right` for a right-hand drawer). A working page: [hud.html](examples/hud.html).

Whichever you choose, decide it **before writing markup**. Retrofitting is a long tail
of "why is this control 8px tall". The Structs Desktop Console took option one: it
doubles on the same breakpoints, then draws at three quarters of that by default, and the player
can change the text size.

Note that `#sui-offcanvas` and `#sui-cheatsheet-container` append themselves to
`<body>`, so they need the same treatment as your app root.

---

## The five rules

Break these and it stops reading as Structs even if every class name is right.

1. **Nothing is rounded.** `border-radius: 0` appears explicitly throughout. Hard edges
   and 1–2px borders.
2. **Emphasis is colour and case, never weight.** Font weight is `500` almost
   everywhere. To emphasise, change the colour token or use an uppercase ExtremeHazard
   label. Do not reach for `font-weight: 700`.
3. **Chrome is uppercase and tiny; content is normal case and larger.** Nav items,
   buttons, card headers, field labels: ExtremeHazard, 8px, uppercase. Body copy:
   DirectiveZero, 16px.
4. **Colour is semantic, from tokens.** Never a hex literal. Teal is *you*, red is *the
   enemy*, amber is *warning*, gold is *third parties*, grey-blue is *hint*.
5. **Density over whitespace.** This is an operations console. Spacing tokens top out
   at 32px and most gaps are 8–16px.

And one inherited default that will surprise you: `sui.css` sets `text-align: center`
on `body`. Every string in your app is centred until you say otherwise — see
[gotchas](gotchas.md#the-whole-document-is-centre-aligned).

---

## Where to go next

| You want to | Read |
|---|---|
| Look up a colour, size, or z-index | [SUI tokens and typography](tokens.md) |
| Find an icon that exists | [SUI icon systems and inventories](icons.md) |
| Get the markup right for a card, form, row, badge | [SUI component DOM contracts](components.md) |
| Wire up steppers, tooltips, or the drawer | [The SUI JavaScript runtime](runtime.md) |
| Understand why your layout is broken | [SUI gotchas that cost debug time](gotchas.md) |
| Keep a multi-page console coherent | [SUI patterns for multi-page consoles](patterns.md) |
| Build a dashboard, form, menu, or HUD | [SUI recipes for dashboards and HUDs](recipes.md) |
| Copy something that already runs | [examples/](examples/README.md) |

---

## Read the CSS, not the docs

Several documented behaviours contradict what the markup looks like it should do. Every
claim on these pages was verified against source, and the pages say which revision they
describe. When in doubt, open `sui.css` — and when it disagrees with anything here,
`sui.css` wins. If you find a divergence, [Keeping the develop docs true](../maintenance.md)
explains how to get it corrected.

The published component gallery at <https://structs.design> is useful for seeing parts
rendered, but it is served from the [structs-ui](../repos.md) repo, which lags the
webapp considerably.

---

*Scaling, inventory and typefaces verified against structs-webapp `b7ef5c5d` (2026-12-23). Inventory:
[generated/sui-inventory.md](https://github.com/playstructs/structs-ai/blob/main/generated/sui-inventory.md).*
