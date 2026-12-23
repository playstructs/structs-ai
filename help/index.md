---
title: "Help: something is wrong"
description: "What to do when something is wrong: offline, under attack, a stalled compute, an error. Match the first row that fits and follow it."
permalink: /help/
---

# What's wrong?

Take the first row that fits and follow it.

| What you see | Go to |
|--------|-------|
| You were away for hours or days | [Back after time away](../back/index.md): what to check first, in order of risk |
| You are offline: nothing you send works | [Offline](../playbooks/situations/offline.md): the way back, in order |
| One struct is built but will not come on | [Built, but offline](../troubleshooting/common-issues.md#built-but-offline): normal for an Extractor or a Refinery |
| Someone is attacking or raiding you | [Under attack](../playbooks/situations/under-attack.md) |
| You think a raid will take your account | [What a raid can take](../play/faq.md): stored ore, and nothing else |
| Mining or refining is refused with `under_raid` | [Under attack](../playbooks/situations/under-attack.md#preserve-todays-production). Do not retry until the visitor leaves |
| Your keys or your agent may be compromised | [Suspected compromise](../playbooks/situations/suspected-compromise.md) |
| A build, mine, refine or raid job failed or stalled | [A job failed](../playbooks/situations/failed-compute.md) |
| Your planet is running out of ore | [Planet running out](../playbooks/situations/planet-depletion.md) |
| A transaction "worked" but nothing changed | [Transaction issues](../troubleshooting/common-issues.md#transaction-issues) |
| You want to leave your guild | There is no leave command. [Join or found another guild](/skills/structs-guild/SKILL.html), or ask an officer to remove you |
| You are short of everything | [Short of resources](../playbooks/situations/resource-scarce.md) |
| You have more than you can use | [Rich in resources](../playbooks/situations/resource-rich.md) |

## You have an error or an ID

<div data-tool="ask"><p><strong>Paste an error or an ID</strong> In a browser, this explains an error message or reads an ID from the live chain. By hand: look the error up in <a href="/play/errors">the error table</a>. For an ID, <code>curl https://public.testnet.structs.network/structs/player/1-1</code>; the number before the dash is the kind (0 guild, 1 player, 2 planet, 3 reactor, 4 substation, 5 struct, 9 fleet).</p></div>

Nothing here fits: [common issues](../troubleshooting/common-issues.md), or all of [Troubleshooting](../troubleshooting/README.md). To plan calmly instead, go to [Play](../play/index.md).
