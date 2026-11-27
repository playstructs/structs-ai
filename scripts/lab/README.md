# The Lab bundle

Source for [`/lab/`](https://structs.ai/lab/): a disposable testnet player in the browser, made automatically on first visit, with a console of areas (your planet, industry, hashing, war, economy, guild, the live stream, a message builder, system), an Inspector for any ID, transaction or error code, and a terminal.

- `src/main.js`: the shell, the areas, the Inspector and the terminal.
- `src/core.js`: the account, chain REST reads, the Guild API (one sign-in, a 30-second cache, a log of calls), signing, plain-word definitions, failure explanations, and the CLI and Desktop MCP form of each action.
- `src/engine.js`: the hashing engine. It finds the player's proofs (builds, mines, refines, raids) from chain state, waits until difficulty falls to a target without using CPU, hashes on all cores but one, re-checks the proof against the chain's rule, and submits it.
- `src/pow.js`: the chain's proof-of-work rule (hash input, difficulty) and a fast SHA-256 for short inputs. `src/worker.js`: the Web Worker that runs the search.
- `src/registry.js`: only the transaction codecs the Lab signs. `vendor/`: codecs and payload helpers from structs-webapp; see `vendor/PROVENANCE.md`.
- `test/pow.test.mjs`: checks SHA-256 against Node, the docs' worked hash inputs, and the docs' time-to-difficulty table.
- Output: `assets/lab/lab.js` and `assets/lab/hash-worker.js` (committed; CI runs the tests, rebuilds both and fails if they differ).

```
cd scripts/lab && npm ci && npm test && npm run build
```

The page (`lab/index.md`) uses `_layouts/lab.html`, which loads no third-party code and sets a content security policy that only allows the chain (`public.testnet.structs.network`), the guild API (`beta.playstructs.com`) and GRASS (`wss://beta.playstructs.com:1443`). Workers load from this site only.

**The player.** On first visit the Lab makes a key, signs the guild's join request, and waits for the chain to create the player. The player name is `LabSbjct` followed by the UTC year, month, day, hour and minute (`LabSbjct202611272117`). The chain allows player names of 3 to 20 characters, so there is no separator. The key lives in `localStorage` under `structs-lab-account-v1`; the last visit is under `structs-lab-seen-v1`.
