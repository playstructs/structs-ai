---
title: SUI recipes for dashboards and HUDs
description: "The four surfaces you'll actually be asked to build, assembled end to end: dashboard, form, menu, and HUD."
---

# SUI recipes for dashboards and HUDs

The four surfaces agents are actually asked to build — dashboard, form,
menu, HUD — assembled end to end, with the decisions behind each.

Each recipe assumes you have settled the
[scaling model](index.md#decide-the-scaling-model-first) and are loading SUI's CSS in
the right order:

```html
<link rel="stylesheet" href="/assets/sui/css/normalize.css">
<link rel="stylesheet" href="/assets/sui/css/structicons.css">
<link rel="stylesheet" href="/assets/sui/css/sui/sui.css">
<link rel="stylesheet" href="/assets/sui/sui-patch.css">   <!-- the gaps SUI leaves, last -->
```

All four run: the dashboard and its form in [starter.html](examples/starter.html), the menu, HUD and dialog in [hud.html](examples/hud.html). [Copy them](examples/README.md) with SUI itself from this repository.

---

## Dashboard

The most common request. A grid of data cards, each holding a few statistics. For real numbers to put in them, start from [two programs that work](../../examples/working-api-examples.md). The chain needs no login and answers a web page directly.

```html
<div class="sui-theme-player dash-grid">

  <div class="sui-data-card">
    <div class="sui-data-card-header sui-text-header">POWER</div>
    <div class="sui-data-card-body">
      <div class="sui-data-card-row">
        <span class="sui-text-label">CAPACITY</span>
        <span class="num sui-text-primary">18,400</span>
      </div>
      <div class="sui-data-card-row">
        <span class="sui-text-label">LOAD</span>
        <span class="num sui-text-warning">17,950</span>
      </div>
    </div>
  </div>

  <div class="sui-data-card">
    <div class="sui-data-card-header sui-text-header">STORES</div>
    <div class="sui-data-card-body">
      <div class="sui-resource"><span class="num">1,204</span><i class="sui-icon sui-icon-sm sui-icon-alpha-matter"></i></div>
      <div class="sui-resource"><span class="num">86</span><i class="sui-icon sui-icon-sm sui-icon-alpha-ore"></i></div>
    </div>
  </div>

</div>
```

```css
.dash-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: var(--spacing-xl); }
.num       { font-variant-numeric: tabular-nums; }
```

Decisions worth copying:

**Colour carries the meaning, not weight.** Capacity is `sui-text-primary` (teal, ours),
load is `sui-text-warning` (amber, watch this). If load exceeded capacity it would be
`sui-text-destructive`. A reader scanning ten cards sees the amber before they read a
number. Never bold a figure to emphasise it.

**`tabular-nums` on every figure.** SUI sets `font-variant-numeric` nowhere, so a
refreshing dashboard jitters column-by-column as digit widths change.

**`minmax(260px, 1fr)`** rather than a fixed column count. Cards below about 260px start
breaking their label/value rows onto two lines.

**Do not wrap statistics in badges.** A grid where every value is a `sui-mod-solid`
badge is unreadable; see [the note on solid](components.md#badge--four-variants-and-only-four).

---

## Form / settings page

```html
<div class="sui-data-card sui-theme-player">
  <div class="sui-data-card-header sui-text-header">SCAN FILTERS</div>
  <div class="sui-data-card-body sui-mod-spacing-xl">

    <label class="sui-input-text"><span>Guild</span>
      <select id="f-guild"><option value="">Any</option></select>
    </label>

    <label class="sui-input-text"><span>Fleet Status</span>
      <div class="sui-checkbox-container">
        <input type="checkbox" class="sui-checkbox" id="f-away">
        <span class="sui-checkbox-display"></span>
        <label for="f-away">Fleet away only</label>
      </div>
    </label>

    <label class="sui-input-text" for="f-ore"><span>Minimum Ore</span>
      <div class="sui-input-stepper">
        <button type="button" class="sui-screen-btn sui-mod-secondary" data-step="-1" aria-label="Less">
          <i class="sui-icon sui-icon-md icon-subtract"></i>
        </button>
        <input type="number" id="f-ore" step="1" min="0" max="99" value="0">
        <button type="button" class="sui-screen-btn sui-mod-secondary" data-step="1" aria-label="More">
          <i class="sui-icon sui-icon-md icon-add"></i>
        </button>
      </div>
      <div class="sui-input-text-warning" role="alert" id="f-error"></div>
    </label>

    <a class="sui-screen-btn sui-mod-primary" id="f-submit"><span>Scan</span></a>
  </div>
</div>
```

**Show a field's error** by filling `.sui-input-text-warning` and adding `sui-mod-show`. Say what is wrong and what would be right: "You have 4g. Send 4g or less."

The contract violations that break this silently, in order of how often they
happen:

1. Putting a class on the `<input>`. SUI styles it as a descendant of
   `label.sui-input-text`; the input itself must be unclassed.
2. Making the checkbox container a `<span>`. Then `label.sui-input-text span` matches it
   and styles it as the field label — the 40px control balloons to about 106px.
3. Wrapping a stepper button in a `<div>` for layout. The
   [stepper JS](runtime.md#suiinputstepper) walks `previousElementSibling`, so the
   buttons stop working with no error.
4. Leaving `for` off a stepper's label. The label then belongs to the minus button, so
   clicking the words changes the number.

On the stepper: `SUIInputStepper` binds once at init, so a form built from data after
page load will not be wired. Handle `data-step` yourself:

```js
form.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-step]');
  if (!btn) return;
  const input = btn.parentElement.querySelector('input[type=number]');
  const next = Number(input.value) + Number(btn.dataset.step);
  input.value = Math.min(Number(input.max), Math.max(Number(input.min), next));
});
```

Give the number input real width — it defaults to 25px, which fits two digits.

---

## Menu and navigation

```html
<div class="sui-panel sui-theme-player">
  <div class="sui-panel-edge-left"></div>
  <div class="sui-panel-chunk sui-mod-grow sui-mod-shrink">

    <div class="sui-screen sui-screen-full-width">
      <div class="sui-screen-nav">
        <div class="sui-screen-nav-items">
          <a class="sui-screen-nav-item sui-mod-active" href="#/overview">Overview</a>
          <a class="sui-screen-nav-item" href="#/roster">Roster</a>
        </div>
        <div class="sui-screen-nav-items">
          <a class="sui-nav-btn" id="refresh" aria-label="Refresh"><i class="sui-icon sui-icon-sm icon-refresh-8"></i></a>
        </div>
      </div>
    </div>

    <div class="sui-screen sui-screen-full-width sui-screen-shrink">
      <div class="sui-page-body-screen">
        <div class="sui-page-body-screen-content">
          <div class="sui-screen-body" id="page"></div>
        </div>
      </div>
    </div>

  </div>
  <div class="sui-panel-edge-right"></div>
</div>
```

**The body needs its own screen.** The tabs are one `.sui-screen` and the page is a second, both inside a panel. The second one gives the solid dark teal. Without it, your content sits on the striped page background.

`.sui-screen-nav` is `justify-content: space-between`, so that second `nav-items` block
right-aligns without any work — the idiomatic home for a refresh control or a
last-updated timestamp.

**Watch the item count.** The nav is `overflow-x: scroll`, not wrapping. A seventh tab
does not move to a second line; it becomes invisible, with no scrollbar hint at these
sizes. If you need more destinations than fit, group them into areas with a second level
of sub-navigation rather than letting the bar overflow.

For paginated content below, follow the
[pagination contract](components.md#pagination--a-precise-contract) exactly: five slots
maximum, prev absent on page 1, next absent on the last page, ellipsis as a `<div>`.
Deviating is immediately visible to anyone who also uses the game client.

---

## HUD and overlay

A HUD sits above content, so the [z-index scale](tokens.md#z-index--a-defined-stack-use-it)
matters. Use the tokens rather than inventing values, or your overlay will end up under
the game's own dialogue layer.

```html
<div class="hud sui-theme-player">
  <div class="sui-panel">
    <div class="sui-panel-edge-left"></div>
    <div class="sui-panel-chunk">
      <div class="sui-screen">
        <div class="sui-screen-battery" role="img" aria-label="Charge: 3 of 5">
          <div class="sui-battery-chunk sui-mod-filled"></div>
          <div class="sui-battery-chunk sui-mod-filled"></div>
          <div class="sui-battery-chunk sui-mod-filled"></div>
          <div class="sui-battery-chunk"></div>
          <div class="sui-battery-chunk"></div>
        </div>
      </div>
      <div class="sui-action-bar-btn-group">
        <a class="sui-panel-btn sui-mod-default" href="javascript:void(0)" role="button" aria-label="Defend"><i class="sui-icon-md icon-defend"></i></a>
      </div>
    </div>
    <div class="sui-panel-edge-right"></div>
  </div>
</div>
```

```css
.hud { position: absolute; bottom: 0; left: 0; z-index: var(--hud-z-index); }
```

- **The bar is as wide as its contents.** The game never stretches it across the window.
- **The battery sits in a `.sui-screen`.** Straight on the grey panel, SUI's colours are too faint to read.
- **Keep both edge divs.** With the chunk's border they are the pixel-art frame.
- **`absolute`, inside [the scaled element](index.md#decide-the-scaling-model-first).** On an unscaled page, use `fixed`.

To ask before something that cannot be undone, use the [system modal](components.md#messages--three-levels).

For a detail drawer, use the [offcanvas](runtime.md#suioffcanvas--the-singleton-drawer)
rather than building a second panel. It is a singleton on `<body>`, which means two
things: you cannot stack drawers, and your app-scoped CSS will not reach it.

**Badge discipline matters most here.** A HUD is glanceable, so `sui-mod-solid` should
mark the one state you want someone to notice from across a room. If every indicator is
solid teal, none of them are.

---

*Verified against structs-webapp `08e13e2` (2026-09-30). Runnable versions:
[examples/](examples/README.md).*
