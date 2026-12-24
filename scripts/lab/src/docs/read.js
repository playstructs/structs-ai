// Turn a documented read (a structsd query, or a curl GET of the public API) into the REST path a
// browser can fetch. Reads only: anything else gives null and gets no Run button. No dependencies;
// tested in test/docs.test.mjs.

export const LCD = "https://public.testnet.structs.network";
const GUILD = "https://beta.playstructs.com/api";
const PAGE = "?pagination.limit=20";

// One argument per read. Keep the paths in sync with the chain's query service.
const ONE = {
  "owner-reactor-diversity": "owner", production: "production/struct", "production-by-player": "production/player",
  "build-work": "work/build", "raid-work": "work/raid",
  "fleet-depot": "fleet-depot", "fleet-depot-sell-work": "fleet-depot/sell-work",
  "fleet-depots-by-substation": "fleet-depot/by-substation",
  "sweep-preview": "sweep-preview", "provider-recovery": "provider-recovery",
  player: "player", planet: "planet", struct: "struct", fleet: "fleet", guild: "guild", reactor: "reactor", substation: "substation", provider: "provider", agreement: "agreement", allocation: "allocation", vault: "vault", address: "address", "struct-type": "struct_type" };
const LIST = { "fleet-depot-all": "fleet-depot", "guild-all": "guild", "provider-all": "provider", "reactor-all": "reactor", "struct-type-all": "struct_type", "planet-all": "planet", "permission-all": "permission", "guild-membership-application-all": "guild_membership_application" };

/** What each placeholder means for this visitor; `me` is { playerId, planetId, fleetId, … }. */
export const PLACEHOLDERS = {
  "player-id": "playerId", "your-player-id": "playerId", "your-id": "playerId", "your-address": "address", "your-planet-id": "planetId",
  "planet-id": "planetId", "fleet-id": "fleetId", "guild-id": "guildId", "substation-id": "substationId", "struct-id": "structId", "depot-id": "depotId", "extractor-id": "extractorId", "refinery-id": "refineryId", "rig-id": "rigId", address: "address",
};
/** A bare [id] means whatever the query is about: a planet's ID for `planet [id]`. */
const bareId = (kind) => (kind === "address" ? "address" : `${kind === "vault" ? "player" : kind}Id`);
/** The ones that always mean the reader, so the page can show their own value in place. */
export const ALWAYS_MINE = ["player-id", "your-player-id", "your-id", "your-address", "your-planet-id", "fleet-id"];

const words = (line) => (line.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((w) => w.replace(/^["']|["']$/g, ""));

/** One line → { url, shown, missing } or null. `missing` names placeholders this visitor has no value for. */
export function toRead(line, me = {}) {
  let text = String(line).trim().replace(/^\$\s+/, "");
  if (!text || text.startsWith("#")) return null;
  text = text.replace(/\s+#.*$/, "");
  if (/[;&>]|\$\(|`/.test(text)) return null; // one plain command only
  const pick = (text.match(/\|\s*jq\s+(?:-r\s+)?'?((?:\.[A-Za-z_]\w*)+)'?\s*$/) || [])[1]; // a plain path; anything cleverer shows the whole answer
  text = text.replace(/\s*\|\s*jq\b.*$/, "");
  if (text.includes("|")) return null;
  const missing = [];
  const kind = (text.match(/^structsd (?:query|q) structs ([a-z-]+)/) || text.match(/\/structs\/([a-z_]+)\//) || [])[1] || "";
  const fill = (s) => s.replace(/\[([a-z-]+)\]/g, (all, name) => {
    const rig = kind === "production" && ["id", "struct-id"].includes(name);
    const v = me[rig ? "rigId" : name === "id" ? bareId(kind) : PLACEHOLDERS[name]];
    if (!v) missing.push(name);
    return v || all;
  });
  const isQuery = /^structsd (query|q) structs /.test(text);
  if (isQuery) {
    const [, , , verb, ...rest] = words(text);
    const args = [];
    for (let i = 0; i < rest.length; i++) {
      if (rest[i] === "--") continue;
      if (["--output", "-o"].includes(rest[i]) && rest[i + 1] === "json") { i++; continue; }
      if (rest[i] === "--output=json") continue;
      if (rest[i].startsWith("-")) return null; // Never silently drop a height, endpoint or filter.
      args.push(rest[i]);
    }
    const shown = fill(text);
    if (verb === "production-window" && !args.length) return { url: `${LCD}/structs/production/window`, shown, missing };
    if (verb === "block-height") return { url: `${LCD}/cosmos/base/tendermint/v1beta1/blocks/latest`, shown, missing };
    if (LIST[verb]) return { url: `${LCD}/structs/${LIST[verb]}${PAGE}`, shown, missing };
    if (!Object.hasOwn(ONE, verb) || args.length !== 1) return null;
    const arg = missing.length ? args[0] : fill(args[0]);
    if (!missing.length && !/^[A-Za-z0-9-]+$/.test(arg)) return null;
    return { url: `${LCD}/structs/${ONE[verb]}/${arg}${verb === "owner-reactor-diversity" ? "/reactor-diversity" : ""}`, shown, missing, ...(pick ? { pick: pick.slice(1).split(".") } : {}) };
  }
  if (/^curl\s/.test(text)) {
    if (/\s(-X|--request|-d|--data\S*|-F|--form\S*|-T|-H|--header|-o|-O|--output|-\w*[OoL]\w*)(?=\s|$)/.test(text)) return null;
    const raw = words(text).find((w) => /^(\$|https?:)/.test(w));
    if (!raw) return null;
    const url = fill(raw).replace(/^\$\{?API\}?/, LCD).replace(/^\$\{?GUILD_API_BASE\}?\/api/, GUILD).replace("/blockheight", "/cosmos/base/tendermint/v1beta1/blocks/latest");
    if (!url.startsWith(`${LCD}/`) && !url.startsWith(`${GUILD}/`)) return null;
    return { url: /\/structs\/[a-z_]+$/.test(url) ? url + PAGE : url, shown: fill(text), missing, ...(pick ? { pick: pick.slice(1).split(".") } : {}) };
  }
  return null;
}

/** Every read in a code block, in order. */
export const readsIn = (code, me) => String(code).replace(/\\\n\s*/g, " ").split("\n").map((l) => toRead(l, me)).filter(Boolean);

// What an ID's prefix says it is (reference/glossary.md).
export const KINDS = { 0: ["guild", "Guild"], 1: ["player", "Player"], 2: ["planet", "Planet"], 3: ["reactor", "Reactor"], 4: ["substation", "Substation"], 5: ["struct", "Struct"], 6: ["allocation", "Allocation"], 9: ["fleet", "Fleet"], 10: ["provider", "Provider"], 11: ["agreement", "Agreement"], 12: ["fleet-depot", "Fleet Depot"] };

const STRUCT_STATE = ["materialized", "built", "online", "stored", "hidden", "destroyed", "locked", "shipped in", "shipped out"];
export const structStates = (value) => STRUCT_STATE.filter((_, i) => Number(value) & (1 << i));

export function depotFields(view) {
  const d = view.depot;
  return [
    ["Guild", view.guildId], ["Substation", d.substationId || "Disconnected"],
    ["Power supplied", `${view.supply} mW`], ["Draw", `${view.draw} mW`], ["Shortage", `${view.shortage} mW`],
    ["Treasury", `${view.balance} ${view.denom}`], ["Vault", view.vaultAddress], ["Block", view.height],
    ...(view.closing ? [["Substation status", "Closing"]] : []),
    ...(d.listings || []).map((r) => [`Type ${r.typeId}`, `${r.stock} in stock, maximum ${r.maximum}, bid ${r.bid}, ask ${r.ask} ${view.denom}`]),
  ];
}
/** An ID or address → { kind, label, url } or null. */
export function lookup(text) {
  const s = String(text || "").trim();
  if (/^structs1[a-z0-9]{20,}$/.test(s)) return { kind: "address", label: "Address", id: s, url: `${LCD}/structs/address/${s}` };
  const m = s.match(/^(\d{1,2})-(\d+)$/);
  if (!m || !KINDS[m[1]]) return null;
  const [kind, label] = KINDS[m[1]];
  return { kind, label, id: s, url: `${LCD}/structs/${kind}/${s}` };
}
/** The object's own fields, then its counters: [name, value] pairs worth showing. */
export function fieldsOf(json) {
  const out = [];
  const add = (o) => { for (const [k, v] of Object.entries(o || {})) if (v !== "" && v != null && v !== false && typeof v !== "object") out.push([k, String(v)]); };
  if (!json || typeof json !== "object") return out;
  if (json.view?.depot) return depotFields(json.view);
  for (const [k, v] of Object.entries(json)) {
    if (Array.isArray(v)) continue;
    if (v && typeof v === "object") { if (/^[A-Z]/.test(k)) out.unshift(...Object.entries(v).filter(([, x]) => x !== "" && x != null && x !== false && typeof x !== "object").map(([a, b]) => [a, String(b)])); else add(k === "playerInventory" ? { "vault (ualpha)": v.rocks?.amount } : v); }
    else if (v !== "" && v != null) out.push([k, String(v)]);
  }
  return out;
}

/** Does one more struct fit? All milliwatts. */
export function fits({ capacity, load, draw }) {
  const left = capacity - load;
  return { left, after: left - draw, ok: draw <= left };
}
