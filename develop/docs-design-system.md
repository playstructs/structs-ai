---
title: "Structs Documentation Design System"
description: "How structs.ai pages are built: SUI tuned for reading, the page layout, every cx- component, live tools, search and the guest player."
---

# Docs design system

This is the kit structs.ai pages are made from. It is [SUI](ui/index.md), the game's own design system, tuned for long pages of text. Use SUI for a game screen, and this for anything people read.

One stylesheet holds all of it: [`/assets/docs/docs.css`](/assets/docs/docs.css). Class names start with `cx-`.

## How it differs from SUI

| | SUI | Documentation |
|---|---|---|
| Sentences | DirectiveZero, 16px | Inter, 15px on a 24px line, 72 characters wide |
| Tables | 16px rows | Inter, 13px on 20px, tabular figures |
| Commands and IDs | DirectiveZero | The reader's own monospace face, 13px |
| Titles | ExtremeHazard 16px | ExtremeHazard 32px for the page, 16px for sections |
| Steel frames | Around everything | Only around things you use: navigation, your player, live tools, search |
| Ground behind words | Map art | Flat `--page-background` |

The rest is SUI's: the palette, both pixel faces, the icons, the frame art, square corners, no shadows, no gradients.

## Rules

1. **Pixel faces are for short text.** ExtremeHazard for titles, tabs and buttons. DirectiveZero for labels and figures. Both at 16px or 32px (24px on phones) only, because they blur between. Sentences are always Inter.
2. **A steel frame means "this works".** If nothing inside can be used, do not frame it.
3. **One meaning per colour.** Teal is you. Red is danger. Amber is a warning. Gold is a law of the game. Lavender is something you can press.
4. **Say it in words too.** Colour and sprites never carry a meaning alone.
5. **The page works without JavaScript.** Live parts replace fallback text that already answers the question.
6. **Numbers and rules come from the atoms.** Use the `fact.html` and `rule.html` includes. Never retype a value.

## The page

```text
header         brand · six tabs · search · Lab
status bar     your player, power, ore, Alpha · what the docs and the network run
shell          navigation rail │ article │ "On this page"
footer
```

The header scrolls away. The rail and "On this page" stay, and a page with more than sixteen headings lists only the parts of the section you are in.

Front matter changes the page:

| Key | Does |
|---|---|
| `front: true` | A full-width front page: no rail, breadcrumbs or contents. Only the home page |
| `layout_class: is-commands` | Command names as headings, set in monospace. Only the command reference |

The article is first in the HTML and the rails come after it, so a machine reading the source meets the content before the menus.

## Where pages live

Seven tabs, each a question a reader arrives with:

| Tab | The reader |
|---|---|
| Start | is new, or has been away |
| Play | wants to do something in the game, or understand it |
| Tokenomics | wants to understand `ualpha` and the economy |
| Help | has a problem now |
| Agents | is an agent, or runs one |
| Develop | is building on Structs, or running its network |
| Reference | needs one fact, word or ID |

The Lab is a place to play, so it is a button and not a tab. Under a tab, pages are grouped by subject, never by document type. Beside each title the rail says what the page is for: **rules** (how it works), **steps** (what to type) or **advice** (how to decide).

`_data/nav.yml` holds all of it. Each page has one home. A page with no row opens the group with the longest `match` prefix for its path, and `scripts/ci/check-nav.py` fails if a page has no home. Moving a page between groups does not change its URL. Listed pages also get previous and next links.

## Small screens

Below 1280px the tabs take a row of their own. Below 1240px "On this page" folds into a closed list under the page bar. Below 860px everything is one column, article first, and the status bar keeps only the player and the power figure.

## Components

| Write this | For |
|---|---|
| Markdown headings, lists, tables, code | Almost everything. Tables scroll inside their frame; code gets Copy, and Run when it is a public read |
| `{% raw %}{% include fact.html id="F.refine.steps" %}{% endraw %}` | A number, with its source on hover |
| `{% raw %}{% include rule.html id="R.raid.loot" title="The first law" kind="law" %}{% endraw %}` | A rule. No `kind` is a hard rule (red), `warn` is amber, `law` is gold |
| `<nav class="cx-depths">` | One topic at five depths: story, rules, moves, data, machine |
| A list ending `{: .cx-spec}` | Facts about one thing, each `**Label**: value`. Sets as a two-column table |
| A table ending `{: .cx-cmdlist}` | Many commands in few lines |
| `See also: …` ending `{: .cx-seealso}` | The last line of a command |
| `<p class="cx-actions">` with `<a class="cx-btn is-primary">` | One main action, then others without `is-primary` |
| `<ul class="cx-hangar">` | Sprites with a name and one line each |
| `<div data-tool="…">` | A live tool, below |

## Live tools

Put the fallback inside the div. It is what readers without JavaScript, and agents reading the Markdown, get.

```html
<div data-tool="lookup"><p><strong>Look up an ID</strong> In a terminal: …</p></div>
```

| `data-tool` | Does |
|---|---|
| `lookup` | Reads any ID or address from the chain |
| `gate` | Says whether the visitor's planet can be raided now, and why |
| `planet` | Draws the visitor's sixteen slots; explores the first planet when pressed |
| `error` | Explains a pasted error from the error index |

Five more are instruments: a dark screen in a wide frame, for a question with moving parts. They load only on the pages that use them.

| `data-tool` | The question |
|---|---|
| `power` | What do I have, what do I use, and does one more struct fit? |
| `work` | When should I start hashing a build or raid, and what will it cost? |
| `production` | When does the first gram arrive, and what does a missed day do? |
| `reach` | What can this ship hit, and what hits back? |
| `galaxy` | How much power does each guild give a member? `data-limit="6"` shows the largest six |
| `supply` | How much Alpha exists, and where is it? `data-history="date:alpha,…"` draws its growth instead |
| `bank` | What Alpha is behind each guild's token, and what would a trade pay? |
| `rent` | What does an energy agreement cost, beside making the power yourself? |

An instrument opens on the visitor's own player, or on an example that says it is one. The answer comes first, in large figures, then the drawing, then the controls. Everything is to scale. The arithmetic is in `scripts/lab/src/docs/plan.js` and tested against the chain's source; `instruments.js` only draws it.

The status bar turns amber if the node and docs report different versions. Its link opens the network check, where readers can compare the chain ID, application version and latest block.

A tool never signs on its own. The one that sends a transaction does it when its button is pressed, and shows the same command for a terminal.

## Placeholders

Write `[player-id]`, `[fleet-id]` or `[your-address]` in a command and the page shows the visitor's own value once they have a player. Copy and Run use it too. `[planet-id]`, `[struct-id]` and `[guild-id]` stay as written, because they often mean someone else's. Run fills those with the visitor's own.

## The guest player

`scripts/lab/src/chain/guest.js` decides and `guest-run.js` acts; the Lab uses the same two. [What it makes and how to refuse](../join.md#the-guest-player).

| State | The page shows |
|---|---|
| `making` | "Making your player". Reading works as normal |
| `ready` | The player and its readings in the status bar, live values and Run with your IDs |
| `off` | "No player: you turned it off", with a button to make one |
| `failed` | "Your player could not be made yet". It tries again in ten minutes |

A page can listen for `structs:player` on `document`, or wait for `structsDocs.ready`.

## Files

| Path | What |
|---|---|
| `assets/docs/docs.css` | Every token and component |
| `assets/docs/fonts/` | Inter, with its licence. The pixel faces are in `assets/sui/fonts/` |
| `assets/docs/img/` | Struct sprites and map tiles, made from structs-webapp by `scripts/generate-docs-art.py` |
| `_data/nav.yml` | Tabs, groups and the home of every page |
| `_layouts/default.html` | The page |
| `scripts/gen-command-ref.py` | Writes `reference/commands/` from the chain's source and `scripts/command-notes.json` |
| `scripts/lab/src/docs/` | The script, built to `assets/lab/docs.js` with the Lab |
| `search.json` | The search index. A page can add `find: word, phrase` to its front matter for words readers type that it does not use |

After changing the script, run `npm test && npm run build` in `scripts/lab`.
