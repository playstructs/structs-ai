---
title: SUI component DOM contracts
description: The required DOM shape for every SUI component, the traps in each, and an honest list of what the design system does not give you.
---

# SUI component DOM contracts

The required DOM shape for every SUI component, the traps in each, and an
honest list of what SUI does not give you.

Every component here has a **markup contract**. SUI styles descendants and siblings, so
wrapping an element in an extra `<div>`, or moving a control outside its label, can
silently unstyle it. There is no error — it just renders wrong.

---

## Panel — the outer chrome

```html
<div class="sui-panel sui-theme-player">
  <div class="sui-panel-edge-left"></div>
  <div class="sui-panel-chunk">
    <div class="sui-screen"><!-- anything to be read --></div>
  </div>
  <div class="sui-panel-edge-right"></div>
</div>
```

- **The two edges and the chunk's own border are the pixel-art frame.** Omit an edge and the panel looks cut off.
- **Put readable content in a `.sui-screen` inset.** The panel itself is grey, and SUI's teal text on it is too faint to read.
- **To fill the width,** add `sui-mod-grow sui-mod-shrink` to the chunk. A HUD bar stays as wide as its contents.
- **`.sui-panel-top-fill-background` and `-bottom-fill-background` are for the full-page menu only.** They are positioned across the whole page, so in a smaller panel they leak out of it.

## Screen and nav — the tab bar

```html
<div class="sui-screen sui-screen-full-width">
  <div class="sui-screen-nav">
    <div class="sui-screen-nav-items">
      <a class="sui-screen-nav-item sui-mod-active" href="#/a">Alpha</a>
      <a class="sui-screen-nav-item" href="#/b">Beta</a>
    </div>
  </div>
</div>
```

- `.sui-screen-nav` is `justify-content: space-between`, so a second child right-aligns
  — useful for a refresh button or a timestamp.
- It also has `overflow-x: scroll`. **Items scroll out of view rather than wrapping**,
  with no indicator that anything is hidden. Keep the item count low, or hide right-hand
  extras at narrow widths.
- Active state is `sui-mod-active`.

To keep items at the right beside a close button, wrap them in
`.sui-screen-nav-right`. The game's menu does this for its Settings cog, which
opens the Account page; FLEET, GUILD and JOURNAL stay on the left:

```html
<div class="sui-screen-nav">
  <div class="sui-screen-nav-items">
    <a class="sui-screen-nav-item sui-mod-active" href="javascript:void(0)">FLEET</a>
    <a class="sui-screen-nav-item" href="javascript:void(0)">GUILD</a>
    <a class="sui-screen-nav-item" href="javascript:void(0)">JOURNAL</a>
  </div>
  <div class="sui-screen-nav-right">
    <div class="sui-screen-nav-items">
      <a class="sui-screen-nav-item" href="javascript:void(0)" aria-label="Settings"><i class="sui-icon sui-icon-settings"></i></a>
    </div>
    <a class="sui-screen-nav-close" href="javascript:void(0)"><i class="sui-icon-sm icon-close"></i></a>
  </div>
</div>
```

An icon-only item needs an `aria-label`. When the menu shows another player's
profile in preview mode, only the active item is shown, so the cog shows as an
ACCOUNT text tab there.

## Data card — the workhorse container

```html
<div class="sui-data-card sui-theme-player">
  <div class="sui-data-card-header sui-text-header">GUILD POWER</div>
  <div class="sui-data-card-body">
    <div class="sui-data-card-row"><span>Label</span><span>Value</span></div>
  </div>
</div>
```

- The header is a **teal fill with inverted text**, centre-justified.
- `sui-mod-spacing-xl` is the **only** spacing modifier that exists. It changes padding
  from `8px 16px` to `16px` and gap from `0` to `16px`. Use it for forms. Leave it off for
  label/value rows: they are 36px tall already.
- **The body centres its text.** `.sui-data-card-row` re-asserts `text-align: left`, so
  label/value pairs are fine — but a bare `<div>` you drop into the body is not. See
  [gotchas](gotchas.md#the-whole-document-is-centre-aligned).

## Result row — the list idiom

SUI has **no table component**. This is what lists look like.

```html
<div class="sui-result-rows sui-result-table">
  <div class="sui-result-row">
    <div class="sui-result-row-left-section">
      <div class="sui-result-row-portrait">
        <div class="sui-result-row-portrait-icon">
          <i class="sui-icon sui-icon-md icon-planet"></i>
        </div>
      </div>
      <div class="sui-result-row-player-info">
        <div class="sui-text-label-block">NAME<br><span class="sui-text-hint">subtitle</span></div>
      </div>
    </div>
    <div class="sui-result-row-right-section">
      <div class="sui-result-row-resources">
        <div class="sui-resource"><span>42</span><i class="sui-icon sui-icon-sm sui-icon-alpha-ore"></i></div>
      </div>
    </div>
  </div>
</div>
```

- `.sui-result-rows` gives an 8px gap. Adding `.sui-result-table` sets the gap to 0 and
  uses borders instead. **It must be the first child of its parent,** or it has no top line.
- For a picture, use `.sui-result-row-portrait-image` (44px) in place of
  `.sui-result-row-portrait-icon`.
- Both sections are `flex: 1 0 0` with `min-width: 256px` (left) and `224px` (right).
  **Those minimums cause most narrow-window overflow** — see
  [gotchas](gotchas.md#result-row-minimums-force-wrapping).
- The row is header-less by design: each row self-describes.

## Form fields — `label.sui-input-text` wraps everything

This is the contract most people get wrong. `label.sui-input-text` is not just for text
inputs. Its `<span>` labels **any** control.

```html
<!-- text -->
<label class="sui-input-text"><span>Name</span><input type="text"></label>

<!-- select -->
<label class="sui-input-text"><span>Guild</span>
  <select><option>Any</option></select>
</label>

<!-- checkbox, nested inside the label -->
<label class="sui-input-text"><span>Fleet Status</span>
  <div class="sui-checkbox-container">
    <input type="checkbox" class="sui-checkbox" id="x">
    <span class="sui-checkbox-display"></span>
    <label for="x">Fleet Away</label>
  </div>
</label>

<!-- stepper -->
<label class="sui-input-text" for="ore"><span>Min Ore</span>
  <div class="sui-input-stepper">
    <button type="button" class="sui-screen-btn sui-mod-secondary" aria-label="Less"><i class="sui-icon sui-icon-md icon-subtract"></i></button>
    <input type="number" id="ore" step="1" min="0" max="99" value="0">
    <button type="button" class="sui-screen-btn sui-mod-secondary" aria-label="More"><i class="sui-icon sui-icon-md icon-add"></i></button>
  </div>
  <div class="sui-input-text-warning sui-mod-show" role="alert">You have 4g. Choose 4 or less.</div>
</label>
```

**Field errors** use `.sui-input-text-warning`, as the last child of the label. It is hidden until you add `sui-mod-show`.

**Give a stepper's label a `for`, and its buttons `type="button"`.** Without `for`, the label belongs to the minus button, so clicking the words changes the number. Without `type`, the buttons submit the form.

Three things that will bite:

1. SUI styles inputs by **descendant selector** (`label.sui-input-text input[type=text]`),
   so the control must sit **inside** the label and carry **no class of its own**. A bare
   `<input class="sui-input-text">` gets none of the styling.
2. **The checkbox container must be a `<div>`.** Using a `<span>` makes
   `label.sui-input-text span` match it and style it as the field *label* — a 40px
   control balloons to roughly 106px.
3. The stepper's ± buttons must be the input's literal `previousElementSibling` and
   `nextElementSibling`. Any wrapper breaks the JS silently — see
   [runtime](runtime.md#suiinputstepper).

`label.sui-input-text` has `min-width: 256px` and `width: 100%`.

## Buttons

```html
<a class="sui-screen-btn sui-mod-secondary" href="javascript: void(0)">
  <i class="sui-icon sui-icon-sm icon-send-alpha"></i><span>Send</span>
</a>
```

| Class | What it is |
|---|---|
| `.sui-screen-btn` | The standard button. Fixed 36px height, ExtremeHazard 8px uppercase, `margin: 2px` |
| `.sui-nav-btn` | Nav and back links, no frame |
| `.sui-panel-btn` | 44×48 pixel-art HUD buttons |

`.sui-screen-btn` takes `sui-mod-primary`, `-secondary`, `-destructive`, `-disabled`,
and `-align-flex-end`, each with a hover state. `.sui-panel-btn` takes `sui-mod-default`,
`-pressed`, `-active-defense`, `-active-offense`, `-disabled`.

It works on `<button>` *and* `<a>` — `:link` and `:visited` are both covered, so anchors
don't turn purple.

> **Fixed height plus a wrapping label equals overflow.** A two-word label wraps to
> three lines inside an unyielding 36px box. Put `white-space: nowrap` on the button's
> `<span>` and let the button grow sideways.

## Badge — four variants, and only four

```html
<span class="sui-badge sui-mod-default">READY</span>
```

| Modifier | Look |
|---|---|
| `sui-mod-default` | Teal outline, teal text |
| `sui-mod-warning` | Amber outline, amber text |
| `sui-mod-destructive` | Red outline, red text |
| `sui-mod-solid` | **Filled teal, inverted text** |

There is **no** `sui-mod-secondary` badge. The modifier exists globally and will set the
text colour, but you get no border and no badge shape.

> **`sui-mod-solid` is the loudest thing on a page.** Do not use it for the common case.
> A list where every row says SUCCESS in filled teal draws the eye to the least
> informative thing on screen. Outline for routine, amber for "didn't happen", red for
> failed.

## Messages — three levels

```html
<!-- inline: within a card -->
<div class="sui-message-inline-alert sui-mod-warning">
  <i class="sui-icon sui-icon-md icon-alert"></i>
  <div class="sui-message-inline-alert-text">Charge is low.</div>
</div>

<!-- system alert: page-level banner -->
<div class="sui-message-system-alert">
  <div class="sui-message-system-alert-icon-container">…</div>
  <div class="sui-message-system-alert-text-container">…</div>
  <div class="sui-message-system-alert-close-container">…</div>
</div>

<!-- system modal: blocking confirmation. Toggle `hidden` on the overlay -->
<div class="sui-message-system-model-overlay">   <!-- "model" [sic] -->
<div class="sui-message-system-modal" role="dialog" aria-modal="true">
  <div class="sui-message-system-modal-frame">
    <div class="sui-message-system-modal-frame-left">
      <div class="sui-message-system-modal-frame-left-top"></div>
      <div class="sui-message-system-modal-frame-left-middle">
        <i class="sui-icon sui-icon-md icon-attention"></i>
      </div>
      <div class="sui-message-system-modal-frame-left-bottom"></div>
    </div>
    <div class="sui-message-system-model-frame-center">…</div>   <!-- "model" [sic] -->
  </div>
  <div class="sui-message-system-modal-cta">
    <div class="sui-message-system-modal-cta-btn-wrapper">
      <a class="sui-screen-btn sui-mod-secondary">Cancel</a>
    </div>
    <div class="sui-message-system-modal-cta-btn-wrapper">
      <a class="sui-screen-btn sui-mod-destructive">Send</a>
    </div>
  </div>
</div>
</div>
```

> **Two typos to copy verbatim.** `sui-message-system-model-frame-center` and
> `sui-message-system-model-overlay` say **model**, not modal.
>
> **The overlay is the backdrop:** fixed, centred and 70% black. The centre of the frame is a
> flex row, so give it one child, or a title and its text land side by side. SUI has no script for it:
> [hud.html](examples/hud.html) shows opening, closing and keyboard focus.

The inline alert has a severity trap that costs everyone an hour —
[gotchas](gotchas.md#severity-colours-the-icon-but-not-the-text).

## Pagination — a precise contract

```html
<div class="sui-pagination">
  <a><i class="sui-icon sui-icon-md icon-chevron-left"></i></a>
  <div class="sui-pagination-numbers">
    <a class="sui-pagination-number sui-mod-active">1</a>
    <a class="sui-pagination-number">2</a>
    <div class="sui-pagination-number">...</div>
    <a class="sui-pagination-number">16</a>
  </div>
  <a><i class="sui-icon sui-icon-md icon-chevron-right"></i></a>
</div>
```

From the shipping `src/js/view_models/templates/partials/Pagination.js`:

- **At most five slots.** A short list uses only as many as it needs.
- **Prev is omitted entirely on page 1; next is omitted on the last page** — not
  disabled, absent from the DOM.
- **Ellipsis is a `<div>`, not an `<a>`**, because it isn't clickable.
- Slot logic: 5 or fewer pages shows them all. Current page ≤ 3 gives `1 2 3 … last`.
  Deep in the middle gives `1 … current … last`. Near the end gives `1 … n-2 n-1 n`.

Pass a distinct `pageParam` to each `Pagination` on a page with multiple lists.
It defaults to `page`. `goto()` scrolls to the top and changes that option while
preserving the others.

## Resource chip

```html
<div class="sui-resource"><span>1,204</span><i class="sui-icon sui-icon-sm sui-icon-alpha-matter"></i></div>
```

Value first, icon second. `min-height: 32px`. Works as an `<a>` too.

A unit goes after its value in small type: `<small class="sui-unit">` sets
8px on a 12px line. The game writes power as `575<small class="sui-unit">w</small>`
or `7.25<small class="sui-unit">kw</small>`, and ore and Alpha in `g`, `kg` and `Mg`.
Inside `.sui-text-header`, the unit keeps its case so a gram still reads
`g`. Use [the client formatter](../client/state-and-data.md#display-units)
for fractional Alpha and for exact quantities on adjustment controls.

## Status bar and map ticker

The HUD's top-left `.sui-status-bar-panel` shows **net power**, capacity minus
load, with a sign: "+7.63kw", not load/capacity. Here the icon comes first and
the unit is a `<small>` after the value. The menu header keeps load/capacity
("575w/7.25kw"). An Objectives button (`sui-icon-objectives`, `aria-label="Objectives"`)
joins the same panel once the player has an objective, so the panel widens.

```html
<div class="sui-status-bar-panel">
  <a class="sui-resource" href="javascript: void(0)">
    <i class="sui-icon sui-icon-energy"></i>
    <span class="energy-usage-net"><span class="energy-usage-value">+7.63</span><small class="energy-usage-unit">kw</small></span>
  </a>
  <a class="sui-resource" href="javascript: void(0)" aria-label="Objectives"><i class="sui-icon sui-icon-objectives"></i></a>
</div>
```

The panel is at least 32px tall, with 8px side padding and 12px gaps. Its 4px
rim is a real border pulled back by `margin: -4px`, not a `border-image` outset:
iOS Safari leaves an outset rim behind when the panel widens.

The map ticker is a short feed of recent events (ore, Alpha, deployed structs,
Journal unlocks, "Objectives Updated") that sits just above the player's action
bar. Its styles are in `sui.css`; its timing is the client's `Ticker`
(`js/framework/Ticker.js`):

```html
<div id="hud-ticker" class="hud-ticker" aria-live="polite">
  <div class="hud-ticker-line"><i class="sui-icon sui-icon-alpha-ore"></i><span class="hud-ticker-text">…</span></div>
</div>
```

- At most 4 lines; a 5th removes the oldest at once.
- Each line shows for 6 seconds, then fades over 2 (`sui-mod-hidden`). Lines that
  arrive together come in 0.5 seconds apart.
- While a dialogue, the menu or the loading screen covers the map, or the HUD is
  hidden, lines wait unshown and their 6 seconds do not start. Code that covers
  or uncovers the map calls `Ticker.refresh()`.
- Text is Inter 12px white (`--text-ticker`) with a text shadow, on
  `--surface-ticker`.

## Section tag and progress bar

`.sui-section-tag` is the filled uppercase label that sits on top of a bordered
box or list (`margin-bottom: -1px` overlaps the border), as in the Journal and the
Objectives panel. `.sui-progress-bar` is the menu's 8px track; its child
`.sui-progress-bar-fill` takes the filled share as an inline `width` percentage.
It is distinct from the action bar's chunked progress bar.

## Battery and progress

```html
<div class="sui-battery sui-theme-player">
  <span class="sui-battery-chunk sui-mod-filled"></span>
  <span class="sui-battery-chunk"></span>
</div>

<div class="sui-action-bar-progress-bar-wrapper">
  <div class="sui-action-bar-progress-bar">
    <div class="sui-action-bar-progress-bar-chunk sui-mod-filled"></div>
  </div>
</div>
```

Battery chunks are 4×16px PNGs, themed by the ancestor `sui-theme-*`. Add
`sui-mod-animated` to the progress bar for an indeterminate marquee. At small row
heights the PNG chunks are heavy; a CSS-only meter is a reasonable local substitute.

### Production progress

`ProductionOffcanvas` opens the left drawer with `open('objectives')`. The
Extractor menu has three daily steps and the Refinery has six. Count completed
steps from the [rig progress record](../client/work-and-pow.md#reading-work-in-the-browser).
The bar within a step shows an estimate for the current proof.

```html
<div class="sui-action-bar-progress-bar-wrapper sui-mod-long">
  <div class="sui-action-bar-progress-bar">
    <div class="sui-action-bar-progress-bar-fill" style="width: 62%"></div>
  </div>
</div>
```

The wrapper is 24px tall and fills the available width. One striped fill grows
from the left. A full bar can mean a proof is on hold during a raid or while
the player lacks Ore. Show the blocker beside the estimate. Mark a step done
only when the rig record confirms it.

---

## Themes

`sui-theme-player` (teal), `sui-theme-enemy` (red/purple), `sui-theme-neutral` (gold).
Set one on an **ancestor**; components read it via descendant selectors:

```css
.sui-theme-player .sui-screen-nav { background: var(--surface-player-highlight); }
.sui-theme-enemy  .sui-battery-chunk.sui-mod-filled { background-image: url(".../battery-chunk-enemy.png"); }
```

Some components accept the theme on themselves *or* an ancestor
(`.sui-theme-player.sui-battery` and `.sui-theme-player .sui-battery` are both handled).
`sui-theme-player` is the default for operator-facing UI.

---

## What SUI does not give you

Budget for these. They are all yours to build:

- **No table, sort control, or column header**
- **No row hover or row-selected state**
- **No sticky headers, no virtualisation**
- **No empty state, skeleton, or spinner**
- **No toast or snackbar** — there is an alert, but no queue and no auto-dismiss
- **No date, time, or number formatting**
- **No `tabular-nums` anywhere**
- **No responsive utilities** — the one breakpoint family in `main.css` is tied to the
  game's scaling, not to component layout
- **No focus-visible ring.** `input:focus { outline: none }` with no replacement, so SUI
  actively *removes* the default focus indicator

**The sanctioned way to build a real table** is to keep `.sui-result-row`'s border and
padding and swap its two `flex: 1 0 0` sections for a CSS grid. You get true columns
without inventing a new visual language.

---

## Modifier reference

**Global colour utilities**, valid on any element: `sui-mod-primary`,
`sui-mod-secondary`, `sui-mod-destructive`, `sui-mod-disabled`, `sui-mod-warning`.

| Modifier | Applies to |
|---|---|
| `sui-mod-active` | Nav item, pagination number, panel button |
| `sui-mod-active-defense`, `-active-offense`, `-pressed` | Panel button |
| `sui-mod-align-flex-end` | Screen button |
| `sui-mod-animated` | Progress bar |
| `sui-mod-default` | Badge, panel button |
| `sui-mod-disabled-active` | Panel button, pressed while disabled |
| `sui-mod-filled` | Battery chunk, progress chunk |
| `sui-mod-grow`, `sui-mod-shrink` | Panel chunk |
| `sui-mod-header` | Offcanvas header nav item |
| `sui-mod-inverted` | Inverted-fill text |
| `sui-mod-left`, `-right`, `-top`, `-bottom` | Offcanvas placement, tooltip placement |
| `sui-mod-long` | Full-width production progress wrapper |
| `sui-mod-minimized` | Status bar |
| `sui-mod-narrow`, `sui-mod-objectives` | Offcanvas width (`sui-mod-objectives` is the 360px Objectives and production panel width) |
| `sui-mod-show` | Tooltip visibility (set by JS) |
| `sui-mod-solid` | Badge only |
| `sui-mod-spacing-xl` | Data card body — the only spacing modifier |

---

*Pagination, resource units and progress controls reviewed against structs-webapp
`b7ef5c5d` in sui.css, Pagination, NumberFormatter, EnergyUsageComponent,
ProductionConstants and ProductionOffcanvas.*

*Navigation, status bar, section tag and ticker verified against webapp
`247ac06d` in sui.css, templates/game/index.html.twig, MenuPage,
ObjectivesButtonComponent, ProgressBarComponent and Ticker.*
