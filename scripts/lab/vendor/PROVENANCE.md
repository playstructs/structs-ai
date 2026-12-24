# Webapp codecs for the Lab

The Lab uses the transaction codecs and payload helpers from [structs-webapp at b7ef5c5d](https://github.com/playstructs/structs-webapp/tree/b7ef5c5d72f8fd247f3134c9bfed52b47fb56b86/src/js), under the [Apache License 2.0](../../../assets/sui/LICENSE).

- `structs.structs/` contains the message schema and the imported subset of `src/js/ts/structs.structs/`. The webapp generates the codecs with `tools/proto/generate.cjs` and ts-proto 2.6.1 for structsd v0.24.0 (`0cc3a0b9ec0974dcfd668ab862f9ab562ec0575d`).
- `ExactInteger.js` and `MessagePayload.js` come from `src/js/util/`. The schema import in `MessagePayload.js` points to `./structs.structs/message-schemas.json`.

To refresh, use the revision in `.structs-webapp-version`. Copy the listed inputs, adjust the schema import and run `npm run build` and `npm test` in `scripts/lab/`.
