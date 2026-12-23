---
layout: null
sitemap: false
permalink: /develop/ui/examples/README.md
---
{% raw %}<!-- Runnable SUI example files | Markdown copy of https://structs.ai/develop/ui/examples/ | links start at https://structs.ai -->

# Runnable SUI example files

Two pages you can open now, and the two files they share.

| File | What it is |
|---|---|
| [starter.html](/develop/ui/examples/starter.html) ([source](https://github.com/playstructs/structs-ai/blob/main/develop/ui/examples/starter.html)) | A dashboard page at normal size: cards, a list, a form, the four states, pagination and a drawer |
| [hud.html](/develop/ui/examples/hud.html) ([source](https://github.com/playstructs/structs-ai/blob/main/develop/ui/examples/hud.html)) | A game screen at the game's own scale: status bar, menu page, a form with a field error, a dialog and an action bar |
| [sui-kit.js](https://github.com/playstructs/structs-ai/blob/main/develop/ui/examples/sui-kit.js) | Functions that build each piece correctly, so you never repeat SUI's markup by hand |
| [sui-patch.css](https://github.com/playstructs/structs-ai/blob/main/develop/ui/examples/sui-patch.css) | What SUI leaves out: alert colours, focus rings, the `hidden` class, tabular numerals |

## Run them on your machine

This repository includes SUI, so nothing else is needed:

```bash
git clone https://github.com/playstructs/structs-ai && cd structs-ai
python3 -m http.server 8000
```

Open <http://localhost:8000/develop/ui/examples/starter.html>.

## Start your own page

```bash
mkdir -p my-app/assets
cp -R structs-ai/assets/sui my-app/assets/
cp structs-ai/develop/ui/examples/{starter.html,hud.html,sui-kit.js,sui-patch.css} my-app/
cd my-app && python3 -m http.server 8000
```

**Keep SUI at `/assets/sui/`.** Its stylesheet finds fonts and pictures from the web root. From any other place, or over `file://`, every icon disappears without an error. `starter.html` logs one, and that check is worth keeping. To serve SUI from somewhere else, rewrite the `url()` targets in `sui.css` and `structicons.css`.

SUI is under the Apache License 2.0. Keep the `LICENSE` file with it.

## Why the kit works this way

- **`stepper()` handles its own clicks.** SUI's `SUIInputStepper` connects once, when the page loads, so it never sees a control you add later.
- **`field()` points its label at the input.** Otherwise the label belongs to the stepper's minus button, and clicking the word changes the number.
- **`paginationSlots()` is separate,** so you can test it without a page.

## Related

- [SUI component contracts](/develop/ui/components.md): the markup these files build
- [Recipes](/develop/ui/recipes.md): each surface, explained
- [Gotchas](/develop/ui/gotchas.md): why the patch exists
{% endraw %}
