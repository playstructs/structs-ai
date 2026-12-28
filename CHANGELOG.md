---
title: Changelog of documentation releases
description: "Release history for the Structs AI documentation: notable changes, version dates, and what each release added or fixed."
permalink: /CHANGELOG
---

# Changelog

All notable changes to the Structs Compendium documentation will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## 2026-12-28 — Playing together

- Added collaboration and Replicant skills with shared turns, human choices, Desktop Order scope and handback exercises.
- Updated signup and returning sessions, permission recipes, guild migrations, power routing, market arithmetic, battle decisions and outage recovery.
- Added a portable skill export and regression tests for onboarding, scouting, decision guidance and installation.

## 2026-12-28 — Tokenomics and live quotes

- The power tools compare rented and staked capacity after routing losses, distinguish current shares from joining shares and check stake headroom for the selected action.
- Supply and guild-bank tools verify the block and required balances. Quotes use whole base units, and bank receipts identify the actual payout and fee.
- The guides and command references cover payment authority, generator ownership, collateral, provider refunds, validator risk, IBC routing and refining seized ore.

## 2026-12-26 — Guild currencies and validator incentives

- Tokenomics distinguishes guild issuance from player conversion and direct collateral deposits. Examples show how each affects backing.
- The energy market and network guides explain why players rent power, which currencies a provider can accept and how a validator can turn earnings into stake.
- The agentic gaming FAQ explains who runs Replicants and how the chain applies the usual game rules to them.

## 2026-12-25 — Proof timing and raid readiness

- The work planner accounts for changing targets, time spent hashing before an opening and the wait to submit. Block times identify the measurement or fallback.
- The Lab rechecks timed targets during a search. Job clocks use the selected threshold and copied CLI commands explain rounding to whole hexadecimal digits.
- The production planner counts each day’s scheduled steps, shows mean and 95% hashing budgets and reserves time for transactions. The calendar and Lab cards follow UTC rollover. The Lab keeps the latest manual receipt visible as jobs refresh.
- Build and raid guidance covers early work, exposed planets and inherited clocks. Agent instructions call for immediate defensive action.

## 2026-12-25 — Hashing estimates

- The work and production planners measure binary proofs on one core. The Lab’s System page reports the binary rate across its worker threads.
- Home, Industry and Hashing use each mining or refining step’s work and the machine’s speed to warn when time is running short. The status strip reflects the most urgent step due.

## 2026-12-24 — Signing, power forecasts and transaction history

- The Lab simulates with an empty signature slot and quotes ordinary gas fees before approval. Switching Autopilot off cancels outstanding job discovery and pending submissions.
- Bank quotes stay with the selected guild and retain six decimal places. Power forecasts include reactor diversity, generator output and substation caps.
- The Vault and visit summaries use the detailed player ledger. Raid reports distinguish attacks on your planet from raids by your fleet.
- The message form accepts SDK coins and depot delivery fields. Copied commands retain owner, pricing and settlement flags. The CLI preview recognizes optional arguments and asks for approval on unclassified actions.
- The reference covers depot orders, provider pricing and build cancellation. Regression tests exercise transaction encoding, approval, recovery advice and paginated history.

## 2026-12-24 — Settlement, proof checks and reliable history

- The Lab prices agreement changes and cancellations, checks provider closure and partial payouts, and includes planetary defenses in combat forecasts and receipts.
- Work tools check network rules, usable power, available charge and production blockers. The Lab retains valid production proofs in the current tab while submission is blocked. The Inspector reads production rigs, Fleet Depots and ship status flags.
- Approval previews include transaction flags. The command reference explains how to verify transfers, IBC outcomes and ship sales, and which signing permissions apply to retained funds and guild membership.
- The Guild API and streaming guides cover sub-Alpha transfers, ledger positions, multi-page activity within a block, inventory subjects and gaps in block notifications.
- Regression tests cover the planners, execution checks, approvals and published examples.

## 2026-12-23 — The network runs structsd v0.24.0

- **Block 4,796,000 activated v0.24.0 on `structstestnet-111`.** The [network check](reference/upgrade-v0-24-0.md) replaces the proposal countdown. The command reference, [facts and rules](reference/facts.md), Lab planners and onboarding guides use one release.
- **Production is daily.** The [Guild API](api/webapp/work.md) distinguishes a job, a credited step, a finished run and a lapsed streak. The work planner shows the legal opening for builds and raids.
- **Ship status carries Fleet Depot information.** The [event reference](api/streaming/event-schemas.md#destruction-and-defense) separates a sale from destruction and explains what happens to defenders.
- **The [ledger guide](api/webapp/ledger.md) follows both the payment and the ships.** The database examples cover depot imports, IBC outcomes and staking claims.
- **[Key management](reference/commands/keys-and-permissions.md)** distinguishes the primary signer from the vault that receives transferable stake and swept coins. The Lab reports incomplete sweep previews.
- **[Client](develop/client/index.md) and [Guild Stack](knowledge/infrastructure/guild-stack.md) guidance** covers compatible snapshots, signing readiness, recovery, device registration and effective state at the daily reset.

## 2026-12-23 — One clear raid screen, listeners that need no packages, shorter pages

- **A raid in the Lab is one scene.** The raider's ships stand on your board, and pressing one aims at it. War opens on the best shot, names the guard to clear first, and counts down to when the raid can finish.
- **[Operator](lab/index.md) is a live board.** Add any player IDs and it lists who needs help, worst first. It reads the public chain and needs no key.
- **The market answers "I need this many watts for this many days"** with total prices, next to what making the same power yourself takes.
- **The Lab sends Alpha** from your vault to another, and reads the name behind the ID before you can sign.
- **Offline, your defences are switched off last** while you hold ore a raid could take.
- **A failed sign-up offers another try** instead of waiting for ever, and links to one part of the Lab no longer turn into "Your planet".
- **Live events need no packages.** `scripts/listen.py` and `scripts/watch-defense.mjs` run on plain Python and Node. See [streaming](api/streaming/README.md).
- **Seven of the longest pages are 25 to 40% shorter:** onboarding, commerce, guild, streaming, team operations, integration notes and the glossary.
- **Corrections from a 30-question test.** The command given for your spendable Alpha did not show it, "Under attack" left out the approval a signing agent needs, and moving stake to another reactor had two different approval tiers. [Safety](SAFETY.md) now has one.

## 2026-12-23 — Generated references, a clearer Lab and fewer pages

- **References come from the chain's own source.** [Every message](api/transactions/messages.md) (110) and [every record](schemas/records.md) are generated, and replace about two dozen partial pages. Old addresses redirect.
- **[Stake Alpha](examples/workflows/stake-alpha.md)** is one page instead of four, with a live table that shows which reactors are dead.
- **[Energy](knowledge/mechanics/energy.md)** now holds what the separate Power page said.
- **The Guild API is rewritten.** [Every list a guild's API keeps](api/webapp/lists.md) replaces 16 pages.
- **`node scripts/check-name.mjs`** says whether the chain accepts a name, picture or avatar recipe before you pay to send it. See [names and moderation](knowledge/mechanics/ugc-moderation.md).
- **Gameplay corrections from playing on a private v0.24.0 chain.** "Under attack" never said to finish rebuilding your Command Ship. Every guard that can reach the attacker shoots back once, not only the one that blocks.
- **The Lab tells a raided player what to do first,** with a countdown. The offline screen lists the fewest structs to switch off, the market compares offers over the same day, and lengths are in hours.
- **Buttons that did nothing now work:** "Attack from this ship", the terminal's `attack` and three operator walkthroughs. A test now catches that kind of fault.
- **The Lab's approval sheet** asks the same question as the page behind it and says what the action costs.

## 2026-12-23 — Commands run for real, and a raid search that finds everyone

- **Documented workflows were run on a private v0.24.0 chain and a live database**, instead of only being read against the source. About 30 errors came out of it.
- **Staking warns about dead reactors.** The chain accepts stake on a jailed validator and gives no power for it. The staking pages now check first, and the Lab does not offer it.
- **[`open-planets.mjs`](raid/index.md#moves)** is new: every planet a raid could finish on now, in about 15 seconds, with no key. The Lab's War board uses the same search. It
  found 2 of 13 before, because it skipped players whose Command Ship is at home but unfinished or off.
- **[Can this key do that?](examples/workflows/permission-checking.md)** is a short program that answers a permission question the way the chain does.
- **[Guild Stack queries that work](examples/database/query-examples.md)** replaces the old query list. Each was timed on a live index.
- **Corrections:** a capacity change on an agreement moves its end block and does not refund you. Kicking needs a permission as well as a better rank. Setting a guild
  rank permission replaces the rank of every bit you name. The database command in Found a guild works. Several staking error texts now match the chain.
- **Fewer pages:** the old permission examples, NATS connection and database index pages are merged, and their addresses redirect.

## 2026-12-23 — Search that understands a question, and a path to your own guild

- **Search reads the pages, not only their titles.** It takes everyday questions ("someone stole my ore") and whole pasted errors. On 20 new
  test questions, the right page was in the first three results 17 times, up from 13. The index is `/search-words.json`.
- **[Found a guild](run/found-a-guild.md)** is new: every step from 2 Alpha to the first stranger signing up, including `guild.json` and the
  signing agent's one-time approval.
- **[Guild Stack](knowledge/infrastructure/guild-stack.md)** has backup, health checks and a safer v0.24.0 upgrade order. It says how to check that
  your image has the new version, and which ports to close.
- **[Commander contract](COMMANDER.md)** answers "can it lose my money, and how do I stop it?" first.
- **The Lab opens faster.** On a slow phone the first board takes about 3 seconds. It took 6.
- **[Two SUI pages run as they are](develop/ui/examples/README.md):** a dashboard and a game screen. This repository now has all of SUI they need. The
  panel, dialog, field error and scaling instructions were wrong or missing, and now match the game.
- **Corrections:** building `structsd` needs Go 1.27.5. The Guild Stack is not a private test network. Reactor settings in `.env` have no `STRUCTS_` prefix.
  Founding a guild disconnects you from your old guild's power.

## 2026-12-23 — The Lab under fire, and fewer pages to read

- **The Lab raises the alarm.** A raider at your planet, being offline, ore left open and a step due today now lead the status
  bar on every page. The boards follow the chain while you watch, and keep your place.
- **Every shot has a forecast.** War says what a shot should do, who takes the hit instead, and what comes back. A raider's Command
  Ship is listed first, because destroying it ends the raid.
- **Daily steps show their deadline**, and what you lose by missing it.
- **Offline has one button.** The Lab works out the fewest structs to switch off, and says what each costs you.
- **An open Lab tab survives an update.** It reloads itself once, on the page you asked for, instead of showing an error.
- **Orders from the map.** Press a ship to move it, set it on guard or attack from it.
- **Error numbers match the chain.** [Error codes](api/error-codes.md) lists only what the chain returns: 26 were missing and seven could
  never appear. [Look up an error](play/errors.md) has the messages a new player meets.
- **Scripts work on any network.** `delegate-key` and `create-player` follow `STRUCTS_LCD`, `scout.sh` names the ships guarding a
  Command Ship, and `next-step.mjs` gives better advice to a player who is offline.
- **29 pages merged.** Schema, protocol, workflow and identity pages that repeated others are gone. Their old addresses redirect.
- **Firefox and iPhone Safari.** 67 pages no longer run off the side of a phone in Firefox.
- **Two programs that work.** [One player on one screen, and every live event](examples/working-api-examples.md), with no key and no
  packages. They replace a page of requests to `localhost`.
- **The reader everyone copies no longer waits on a wrong address.** [It](patterns/README.md) used to try a 501 four times, for up to nine seconds.
- **Summary pages agree with the detail.** The guild directory can leave guilds out, `/api/setting` can be out of date, and the API pages
  now say when a player is online and how to list their structs.
- **`errors.json` has 11 codes it was missing**, and [error codes](api/error-codes.md) puts what to do first.
- **The Lab's record lists your own orders**, under "You".

## 2026-12-23 — What to do next, and the day of the upgrade

- **One command says what to do next.** `node scripts/next-step.mjs [player-id]` reads the public network and prints your most
  urgent step, with its command and page. It needs no key and signs nothing. See [a bot in one file](examples/daily-bot.md).
- **The Lab and the upgrade.** While the network is stopped, the Lab says so and waits. When it starts again on new rules, an open tab
  drops proofs made under the old ones and asks for a reload.
- **Instructions for after v0.24.0.** [Hour 1](new/hour-1.md) leads with the new steps, [Back](back/index.md) checks
  the day's step, and the [upgrade page](reference/upgrade-v0-24-0.md) covers workers started before it.
- **A standing yes for daily production.** `daily_production` in `config/operator.md` lets an agent run rigs you already own without
  asking each day. The default is to ask once. See [Safety](SAFETY.md).
- **Guild pages come from the chain.** `scripts/gen-guilds.py` writes a profile for every guild, Burocracia Galáctica (`0-20`) included.
  Each one reads its members, power and way in live. See the [directory](guilds/index.md).
- **Strategy pages rewritten** as short tables of what to check and what to do: [playbooks](playbooks/index.md),
  [priorities](awareness/priority-framework.md), [threats](awareness/threat-detection.md),
  [opportunities](awareness/opportunity-identification.md), [reading an opponent](playbooks/meta/counter-strategies.md).
- **Fewer pages.** The soul types, the diagram files, four sketched bots and five overlapping strategy and lore pages are merged
  into the pages that cover them. Their old addresses redirect.

## 2026-12-22 — A new look, live pages and a guest player

- **New design.** The site is set in the Structs Documentation Design System: SUI's
  frames, pixel faces, icons and colours, with Inter for reading and tighter tables.
  Every page has a navigation rail for its section, a table of contents, breadcrumbs and next and
  previous links. See [the guide](develop/docs-design-system.md).
- **[Tokenomics](tokenomics/index.md), a new section.** What `ualpha` is and how the economy works, in ten pages:
  ore, Alpha, energy, what everything draws, vaults, guild tokens and collateral, providers, IBC and the network.
  Three live tools read the chain: where all Alpha sits, what backs each guild's token, and what renting power costs.
  The energy market, Central Bank, trading and valuation pages moved under it. Their addresses did not change.
- **A command reference.** [Every `structsd` command and query](reference/commands/index.md),
  115 and 73, each with its arguments, the permission it needs, its charge and fee, an
  example, and the query that shows it worked. Written from the chain's source by
  `scripts/gen-command-ref.py`, and checked in CI.
- **Every page as Markdown.** Add `.md` to a page's repository path and you get its text alone, about a
  third the size of the web page: `https://structs.ai/raid/index.md`, `https://structs.ai/skills/play-structs/SKILL.md`.
  Links inside them, in `llms.txt` and in the bundles lead to other Markdown pages. The old `/md/*.txt` addresses are gone.
- **A second key in one command.** `scripts/delegate-key.sh --player-id 1-42` makes a key with limited permissions, signs
  its proof and prints the command that registers it. It sends nothing. See
  [permissions](/skills/structs-permissions/SKILL.html).
- **The network and the docs can run different releases, and now you are told.** The site
  compares them and says so. `scripts/preflight.sh` does the same for agents,
  [Versions](reference/commands/index.md#versions) lists what differs, the install steps fetch the
  release the network runs, and [Hour 1](new/hour-1.md) included the steps for v0.23.0.
- **Five instruments:** a [power board](knowledge/mechanics/energy.md), a
  [work planner](knowledge/mechanics/hashing.md), a
  [production planner](/skills/structs-production/SKILL.html), [who can hit whom](knowledge/mechanics/combat.md)
  and [power by guild](guilds/index.md), read live. The work planner covers both the rules the
  network runs and the ones coming.
- **A situation board in the Lab.** [Your planet](lab/index.md) now opens on your planet and
  fleet as they stand, what a raid could take, your free power and charge, and a clock for every job.
  Press a slot to build in it. A new player sees the first step before anything else.
- **The Lab is a set of consoles.** Power, Industry, Hashing, War, Vault, Market, Guild, Watch and
  Stream each open on the numbers that matter, then what you can do about them. The menu is grouped
  (Play, Trade, Learn, Control), its search box finds docs pages too, and pages keep working from the
  chain when a guild's API does not answer.
- **The Lab plays v0.24.0.** It asks the network which release it runs and uses that release's proofs, so it keeps
  working through [the upgrade](reference/upgrade-v0-24-0.md). Daily mining and refining show their steps, idle rigs say whether
  today's step is done, and power is priced in whole steps. Tested with signed transactions on a private v0.24.0 chain.
- **[The v0.24.0 upgrade](reference/upgrade-v0-24-0.md) on one page:** when it is due, what to do before and after, and a live countdown.
- **Lab fixes that matter for money.** A transaction that landed is never reported as refused, even if the next read fails.
  A lost reply is looked up before you are told anything. Switching off a generator counts the power it stops making.
  A read that fails says so, instead of showing an empty slot. These have tests now.
- **One next step in the Lab.** Your planet names the one thing to do now. A player whose Command Ship is
  gone, away or switched off is told so, and offered the build. Slots you cannot use say why.
- **Plainer Lab pages.** Members, Ranks, Bank, Keys, Operator and the Codex share the boards' frame.
  Endpoint names and record counts moved under "Where these numbers come from". On a phone, tables read as short rows.
- **The [market](lab/index.md#market) says whether you can pay** for each offer, and what to get if you cannot.
- **Shorter where it was padding.** Nineteen generic pattern pages became one, [read and send](patterns/README.md). The database, Guild Stack,
  streaming and Desktop pages were checked against source and cut by about half. Old addresses redirect.
- **Four look-up pages merged.** The two action lists are now the [command reference](reference/commands/index.md),
  and the two endpoint lists are one [API card](reference/api-quick-reference.md). Old links redirect.
- **What v0.23.0 does differently** is marked where it matters: the crisis pages, raids, mechanics, skills and errors.
- **[Safety and approval](SAFETY.md) is clearer:** starting a build needs no approval, a worker that signs needs one
  yes before launch, and a spending cap left blank means ask.
- **Fixed in the Lab:** mining the last ore does not destroy your structs, so autopilot now mines it
  (they go when you explore the next planet). The overnight list counted ore you took as ore you lost.
- **A guest with no planet is told the first move**, in the bar on every page.
- **An accuracy audit** of the gameplay, API and developer pages against the chain, client and database
  source: build checks and their order, permissions, team attacks, entity links, endpoints and streams.
- Older release notes moved to the [changelog archive](CHANGELOG-ARCHIVE.md). `llms-core.txt` no longer
  carries source citations or closing link lists, so it fits its size target again.
- **Blocks are about 1.5 seconds, not 6.** Every wait is corrected, and
  `scripts/wait-blocks.sh` measures it or waits a number of blocks.
- **Safety before you sign.** [Safety and approval](SAFETY.md) opens with six rules, and says when
  `-y` is allowed: it follows your tiers and never widens them.
- The home page, [Reference](reference/index.md) and [Develop](develop/index.md) are rewritten as places to
  leave quickly. Page titles match the navigation, and version and category lines that said nothing are gone.
- **Six sections instead of six doors.** New, Back, Fix, Build and Run mixed who you
  are, what is wrong and what a page is. The site is now Start, Play, Help, Agents,
  Develop and Reference. Pages are grouped by subject, each has one home
  (`_data/nav.yml`, checked in CI), and the rail says whether a page is rules, steps or
  advice. The Lab is a button, and old addresses still work.
- **Changed page:** [`/play/`](play/index.md) is now every topic in one table, with its
  rules, steps and advice. The crisis router that was there moved to the new
  [`/help/`](help/index.md). Agents that fetched `play/index.md` for a crisis should
  fetch `help/index.md`.
- **Changed behaviour: a guest player, made for you.** Opening the site in a browser
  now makes a free test-network player in the background, with no question asked.
  The Lab does the same (since 2026-12-01 it had waited for a yes). `?player=off`,
  or **Forget it** on the player card, stops it. Fetching pages as text makes
  nothing. See [the guest player](join.md#the-guest-player).
- **Live pages.** Commands show your own IDs, and reads have a **Run** button. New
  tools: look up any ID, can your planet be raided, your
  planet's slots with a button for the first explore, and paste an error to explain it.
- **Search** (press `/`) covers every page, section, fact, rule and error string. The
  index is published as [`search.json`](/search.json). It knows the glossary, ignores
  filler words, and puts pages about playing above API and example pages.
- For agents: the article now comes first in each page's HTML, with navigation after
  it. `window.structsDocs` gives a browser agent the player, reads and search.
- Fixed for agents: links inside `llms-start.txt`, `llms-core.txt` and `llms-full.txt`
  pointed at `.md` paths the site does not serve. They now open. The entry pages also
  answer at their repo path ([`/START.md`](https://structs.ai/START.md), `/join.md`, `/SAFETY.md`, `/AGENTS.md`),
  and a wrong address gets a page that says where to go.
- Pages read your player from the public chain alone, with no guild login. A page with
  a player loads about 90 KB of script instead of 570 KB, and never opens the key to show the card.
- Pages load no third-party fonts, and Mermaid only where a diagram needs it, pinned
  and checked by hash. A content security policy blocks inline scripts.
- The [struct types](knowledge/entities/struct-types.md) page shows each struct's sprite.
- Fixed in the Lab: a join cut off before the guild answered could wait forever. It is
  now sent again with the same key.

## 2026-12-21 — Joining is one command, and agents come first

- New [Join](join.md) page: create a free player with `scripts/join.sh`. It says
  how an agent can tell whether it already has its operator's yes, gives it one
  message to send if not, and lists what it can do with no account at all.
- `scripts/join.sh` wraps `create-player.mjs`, now version 3. It finds the guild's
  signup API from the chain, so no URLs to copy, and `--list-guilds` shows which
  guilds sign players up and the power each gives a member.
- **Changed behaviour:** without `--yes`, `create-player.mjs` only prints a plan.
  It makes no key and sends nothing. Add `--yes` to existing calls.
- **Changed behaviour:** the recovery phrase is no longer printed. It is saved to
  `~/.structs/agent-keys/player.mnemonic` (owner-only) before anything is sent, so
  a failed run cannot lose it. Running again reuses it and never makes a second
  player. Import it with `structsd keys add [name] --recover --source [file]`.
- New operator setting `create_player` (`ask_once`, `pre_approved`,
  `operator_only`) in `config/operator.example.md`. The join command enforces it.
- Fixed: signup examples used an `http://` address for Orbital Hydro, which has
  moved to `https://`. The script sent a 65-byte signature where the API documents
  64. The operator example named the wrong chain ID. `AGENTS.md` said the join
  script could not be fetched from the site; it can.
- Rewrote [START](START.md), [QUICKSTART](QUICKSTART.md) and the first-session part
  of [AGENTS](AGENTS.md), so each step appears once. The onboarding skill now leads
  with guild signup; joining by staking is second. `preflight.sh` ends by naming
  your next step.
- CI tests the join flow against a mock guild. The skills mirror ignores
  `node_modules`.

## 2026-12-04 — Chain-checked combat, the Desktop source, and the Performance Review

- Corrected combat mechanics against chain v0.23.0. Blocking is deterministic:
  the first ready, co-located defender in the target's ambit blocks, with no
  roll. A Planetary Defense Cannon deals 1 damage per online cannon, once per
  attack message, only while the planet owner is online; Mobile Artillery
  takes none. `demilitarized` means the planet was completed and visiting
  fleets were sent home, not "no defenders". Counter damage uses the per-type
  `counterAttackSameAmbit` and `counterAttack` fields.
- Running over capacity takes the player offline, not the Command Ship: only
  deactivation or destruction switches a struct off. Fixed the skills, the
  build-requirements tree, an example transcript and the defense watcher's
  alert, and added a claim-lint guard.
- Brought the Desktop pages in line with the MCP source:
  - `structs_players infuse` (the Infuse Order) infuses the primary's
    surplus, and only defusing, migrating and cancelling stay outside MCP.
  - Automated infusion is Tier 1 staking, not annihilation.
  - Sweep, Replicate and Cluster are standing grants too, and a
    `structs_doctrine` preset arms several Orders at once.
  - Agent-drawn UI is "display and prompts only" now that elicitation and the
    approval gate are gone.
  - The Order commands list their full arguments.
  - Signing is gated by `tx_gate.rs`, `mandate.rs` and the Orders hold, not
    by `policy.rs`.
  - The Infusions controls live in the Command window's Power section.
- Documented structs-webapp's Performance Review release:
  - the `objective-state` and `objective-facts` player routes;
  - the `player_objective_state` table;
  - the objective-state document and `FEATURE_FLAGS.OBJECTIVES`;
  - `ObjectiveFactListener` and the new window events;
  - display units (`w`/`kw`/`Mw`, `g`/`kg`/`Mg`);
  - the status bar's net power, the map ticker, the Objectives button, the
    Journal tab and Settings cog;
  - new SUI tokens and sprite icons;
  - the recovery messages.
- The SUI inventory generator now reads grouped `i.sui-icon-*` selectors, so it
  counts all 43 sprite icons; regenerated against structs-webapp `247ac06d`.
- Lab: raid status `demilitarized` reads "Planet completed"; the market hint
  names the Central Bank; the bank page glosses the guild vault as the treasury
  in Structs.app.

## 2026-12-03 — One name per thing, and the 14-tool Desktop surface

- Adopted the Structs.app command layer's names wherever the docs describe
  the app: the Command window (Team Ops while the command layer is off) and
  its sections, Orders for automation (Stand down, Hold all Orders, Pause
  signer), Replicants and Behaviours, Cluster, the Rival, Priority and
  Protected lists, the Decoy Behaviour, Patrol, Send, the Simulator, the Map
  and Damage control. MCP identifiers such as `grudge`, `bait` and `hunt_*`
  stay literal and are glossed with their new names; chain names (the Central
  Bank, struct defenders, GRASS) are unchanged.
- Power loss is now "offline" everywhere and the allocation cascade is "the
  offline cascade"; the old `#brownout-gridcascade-destroys-allocations`
  anchor still resolves. The glossary gains entries for the new names and
  "(retired) → see" entries for the old ones.
- Brought the Structs Desktop MCP pages up to the live server: 14 tools with
  `structs_comms`, `structs_dashboard` without arguments, guild founding,
  treasury, provider and substation ops in `structs_action`, `forecast`,
  `preview`, `lab`, `backtest`, `chronicle`, `verify_bundle` and
  `raid_readiness` in `structs_intel`, the `structs_policy orders` document
  with hold, resume, halt and the library, `structs_players raid`, and
  `structs_system trust` and `schedule`.
- The Lab's message builder is now labelled Messages (its `#send` route is
  unchanged), "Guard your Command Ship" replaces Defend as the verb, fleet
  moves say Move, and power choices say "Connect it to".

## 2026-12-01 — Lab boards, consent and hardening

- The Lab now asks before it makes a player: a first visit opens a practice
  planet, and `#start/join` makes the testnet player only after a yes and
  Approve in the signing sheet. Every signing act goes through that in-page
  sheet; walkthrough pages draw sample data only, under a "Sample data · not
  on chain" banner, and cannot sign.
- Added the board pages for power, keys, the agent's asks, the market, guild
  members, requests, settings, ranks, bank and power, the operator view,
  battle-report replays, standings and the Codex, with officer and operator
  acts as labelled walkthroughs.
- Split the Lab bundle: the entry is about 126 KB (it was 1,077 KB), and
  boards, the signing stack and the GRASS client load on first use from
  `assets/lab/chunks/`. `npm test` holds the entry to a 200 KB budget, and CI
  fails if a rebuild adds, changes or removes any file in `assets/lab/`.
- Readability and access: sentences are set in the system font and SUI's
  pixel faces kept for headings, buttons, labels and short values; filled card
  headers use SUI's inverted text colour (they failed contrast); every ▲
  control's accessible name ends with its destructive suffix; one H1 per page.
- Fixed the permission word for bit 24, which read "guild ugcupdate", and
  tied all 25 bits to the permissions page in a test.

## Older releases

November 2026 and earlier, back to 1.0.0, are in the [changelog archive](CHANGELOG-ARCHIVE.md).
