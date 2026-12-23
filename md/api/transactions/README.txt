---
layout: null
sitemap: false
permalink: /api/transactions/README.md
---
{% raw %}<!-- Transactions: sending an action | Markdown copy of https://structs.ai/api/transactions/ | links start at https://structs.ai -->

# Transactions

Every action in the game is a signed transaction, and there is one way to send it: [`POST /cosmos/tx/v1beta1/txs`](/api/transactions/submit-transaction.md). `structsd tx structs …` does it for you from a shell.

| You want | Page |
|---|---|
| Which action to send | [Messages and commands](/api/transactions/messages.md): every message with its command |
| Its fields | [Action definitions](/schemas/actions.md), or the [command reference](/reference/commands/index.md) |
| The envelope around it | [Submit a transaction](/api/transactions/submit-transaction.md) |
| The order of steps in a program | [Sending](/patterns/README.md#sending) |
| A worked example of signing | [Sign a chain transaction](/examples/auth/consensus-transaction-signing.md) |
| What it costs | [Transactions and gas](/knowledge/mechanics/transactions.md): nearly everything in the game is free |

## Three rules

1. **One at a time for each key.** Each transaction needs the next sequence number, so wait for the last to commit. More keys do not get round the limits on a player, a struct or a proof.
2. **Accepted is not done.** The first reply says the node took it. Look the hash up for the result, then read the object you meant to change.
3. **No answer? Look the hash up.** Never sign it again to be sure: that can do the thing twice.

If it worked and nothing changed, see [Transaction issues](/troubleshooting/common-issues.md#transaction-issues).
{% endraw %}
