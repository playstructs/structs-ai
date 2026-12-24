---
description: The four optional behaviours SUI ships, how to load them without breaking, and the browser behaviour to watch for.
---

# The SUI JavaScript runtime

The four optional behaviours SUI ships, how to load them without breaking,
and the browser behaviour to watch for.

SUI's CSS works with no JavaScript at all. Four behaviours are optional add-ons in
`src/js/sui/`: an input stepper, a tooltip, a cheatsheet overlay, and an offcanvas
drawer.

---

## Loading them

`SUI.js` bundles all four behind `new SUI().autoInitAll()`. **Do not use it outside a
bundler.**

```js
// src/js/sui/SUI.js
import {SUIInputStepper} from "./SUIInputStepper.js";
import {SUITooltip} from "./SUITooltip.js";
import {SUICheatsheet} from "./SUICheatsheet.js";
import {SUIOffcanvas} from "./SUIOffcanvas";   // ← extensionless
```

That fourth import has no `.js` extension. Webpack resolves it; a browser loading a
plain `<script type="module">` does not — it 404s and takes the whole module down with
it, including the three behaviours that would otherwise have worked.

Import the classes you actually need, directly:

```html
<script type="module">
  import { SUIInputStepper } from './sui/SUIInputStepper.js';
  import { SUIOffcanvas }    from './sui/SUIOffcanvas.js';

  const stepper = new SUIInputStepper();  stepper.autoInitAll();
  const oc      = new SUIOffcanvas();     oc.autoInitAll();
  window.SUIRuntime = { offcanvas: oc };
</script>
```

This is what the Structs Desktop Console does. The webapp, which runs through
Webpack, uses the bundled `SUI` facade and exposes it as `MenuPage.sui`.

---

## SUIInputStepper

Wires the ± buttons on a numeric input.

- **Selector:** `.sui-input-stepper input[type=number]`.
- **Contract:** takes `previousElementSibling` as decrement and `nextElementSibling` as
  increment. **Any wrapper element around a button breaks it silently** — no error, the
  buttons just do nothing.
- Clamps to `min`/`max` on input and disables the buttons at the bounds.
- **Binds once, at `autoInitAll()`.** It calls `querySelectorAll` a single time. Steppers
  you create later are not wired.

That last point matters more than it sounds. Any UI that renders steppers from data —
a settings page, a filter panel, anything paginated — creates them after page load. For
those, implement your own ± handlers against the same markup and skip this module. You
keep the visual contract and lose nothing.

---

## SUITooltip

- **Trigger:** `data-sui-tooltip="text"` on any element.
- **Press-and-hold, not hover.** The tooltip appears 100ms after `mousedown` or
  `touchstart`. Users who expect hover will conclude it is broken.
- Optional `data-sui-mod-placement="bottom"`; the default is above.
- Delegated on `document.body`, so dynamically added triggers work — the one behaviour
  here that does survive re-rendering.
- Current SUI CSS suppresses iOS Safari's native callout, selection, and image-drag UI on
  the trigger and its descendants. Without those descendant selectors, Safari consumes
  the same long press before the SUI tooltip or cheatsheet can use it.

Two things to watch:

**It sets `position: relative` on the trigger's *parent*** (if that parent computes to
`static`) and appends the tooltip there. Give each trigger its own wrapper, or tooltips
land in odd places relative to a shared ancestor.

**Content is injected with `innerHTML`.** Escape untrusted text before it reaches a
`data-sui-tooltip` attribute. Player names and guild names are user-controlled — see
[agent-security](../../awareness/agent-security.md) on adversarial UGC.

---

## SUICheatsheet

A long-press overlay showing contextual reference content, used in the game's deploy
picker to explain struct types. It has its own content builder and renderer
(`SUICheatsheetContentBuilder.js`, `SUICheatsheetRenderer.js`) and appends to
`<body>` as `#sui-cheatsheet-container`.

Its energy cost uses `NumberFormatter.formatPowerHTML()` to show a scaled amount with the unit in small type.

It is tightly coupled to game concepts. Most companion apps will not want it, but if you
have long-press interactions elsewhere, know that its open delay competes with yours.

---

## SUIOffcanvas — the singleton drawer

```js
oc.setHeader('Player 1-194');
oc.setContent(''); // cancels observers of the previous drawer content
const body = oc.offcanvasElm.querySelector('.sui-offcanvas-body');
body.appendChild(node);
oc.setPlacement('right');
oc.open();          // or oc.open('narrow') or oc.open('objectives')
oc.close();
```

- **It needs a `.hidden` rule.** `hide()` only adds the class `hidden`, which SUI does not
  define. Without `.hidden { display: none !important; }` the drawer covers the page from
  the start. The [example patch](https://github.com/playstructs/structs-ai/blob/main/develop/ui/examples/sui-patch.css) has it.
- **One instance per document**, `id="sui-offcanvas"`, appended to `<body>`. It builds
  its own panel, nav and body internally. There is no stacking two drawers.
- `setContent()` takes an HTML **string**. To append nodes, query `.sui-offcanvas-body`
  directly, as above.
- `open('objectives')` uses a 360px drawer capped at the viewport width.
  The Extractor and Refinery menus share this width. Hiding or reopening clears
  width modifiers first. Placement and theme setters replace their own classes.
- Outside clicks close the drawer. The handler checks the original event path
  so a button that redraws its own panel still counts as an inside click. The listener is attached inside a `setTimeout(0)` so the click
  that opened it does not immediately close it. `hide()` cancels the pending timer
  and removes the listener, preventing a late attachment after closing.
- `signal` is the lifetime of the current drawer content. `setContent()` aborts the
  old signal and creates a new one; `hide()` aborts it; reopening renews an aborted
  signal. Capture it when starting a read/observer and stop on abort. Directly
  replacing `innerHTML` does not provide that cancellation boundary.
- Cancelling a drawer observer does not cancel a submitted native transaction. Its
  durable journal and account-scoped outcome reconciliation remain active.

### It lives on `<body>`

Any CSS you scoped to your app root (`#my-app .foo`) does not reach the drawer.
Duplicate those selectors for `#sui-offcanvas`. The same applies to whatever scaling you
chose — `#sui-offcanvas` needs it too, and the stylesheet already targets it by ID
(`#sui-offcanvas.sui-mod-narrow`).

---

*Runtime entry point, controls and drawer behavior reviewed against
structs-webapp `b7ef5c5d` in `src/js/sui/` and `src/public/css/sui/sui.css`.*
