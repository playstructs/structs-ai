// Only the transaction messages the lab can sign: built from the generated tx
// codecs, so the bundle does not carry every query, event and genesis type.
import * as tx from "../vendor/structs.structs/types/structs/structs/tx";

export const msgTypes = Object.entries(tx)
  .filter(([name, codec]) => name.startsWith("Msg") && !name.endsWith("Response") && codec && typeof codec.encode === "function")
  .map(([name, codec]) => [`/structs.structs.${name}`, codec]);
