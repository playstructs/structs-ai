# The Lab bundle

Source for [`/lab/`](https://structs.ai/lab/): a disposable testnet player in the browser, live Guild API lookups, the GRASS stream, and a message builder that explains failures.

- `src/main.js` — the Lab. `src/registry.js` — only the transaction codecs the Lab signs.
- `vendor/` — codecs and payload helpers from structs-webapp; see `vendor/PROVENANCE.md`.
- Output: `assets/lab/lab.js` (committed; CI rebuilds it and fails if it differs).

```
cd scripts/lab && npm ci && npm run build
```

The page (`lab/index.md`) uses `_layouts/lab.html`, which loads no third-party code and sets a content security policy that only allows the chain (`public.testnet.structs.network`), the guild API (`beta.playstructs.com`) and GRASS (`wss://beta.playstructs.com:1443`). The disposable key lives in `localStorage` under `structs-lab-account-v1`.
