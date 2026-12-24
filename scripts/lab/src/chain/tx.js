// Transaction rules with no dependencies, so they can be tested in Node: the 40-message
// cap and how to split a batch, which codespace a Structs code belongs to, and the
// objects a transaction's events name (the IDs a second signature needs).

/** A transaction holds at most 40 messages, whoever signs (app/ante/msg_count.go, DefaultMaxMsgCount). */
export const MSG_CAP_TX = 40;

// app/ante/maps.go applies ordinary gas pricing to the entire batch if it
// contains a priced message. The Lab offers player messages only.
const PRICED = new Set(["VaultIBCTransfer", "GuildCreate", "ReactorRestart", "UpdateParams"].map((name) => "/structs.structs.Msg" + name));
export const priced = (typeUrl) => PRICED.has(typeUrl);

/** Price the simulated gas limit (1.5x), rounding the node's minimum up to whole ualpha. */
export function gasFee(prices, used) {
  const gas = Math.ceil(used * 1.5);
  const price = typeof prices === "string" && prices.split(",").map((s) => s.trim()).find((s) => s.endsWith("ualpha"));
  const match = /^(\d+)(?:\.(\d{1,18}))?ualpha$/.exec(prices === "" ? "0ualpha" : price);
  if (!match || !Number.isSafeInteger(gas) || gas <= 0) throw new Error("Cannot verify the node's gas price in ualpha or the gas estimate. Check the fee before signing.");
  const fraction = match[2] || "", scale = 10n ** BigInt(fraction.length);
  const amount = (BigInt(match[1] + fraction) * BigInt(gas) + scale - 1n) / scale;
  return { gas: String(gas), amount: [{ denom: "ualpha", amount: String(amount) }] };
}
export const feeLine = (fee) => fee
  ? `Network fee: ${fee.amount[0].amount} ualpha from your Lab key · gas limit ${fee.gas}. A failed transaction in a block can still cost this fee.`
  : "The node sets a gas price. Review the exact network fee before signing.";
/** Split messages into transactions of at most `size` (40, the chain's cap), in order. */
export function chunk(msgs, size = MSG_CAP_TX) {
  if (!(size >= 1)) throw new Error("chunk size must be at least 1");
  const out = [];
  for (let i = 0; i < msgs.length; i += size) out.push(msgs.slice(i, i + size));
  return out;
}
/**
 * The codespace a Structs code belongs to: x/structs errors (1000–1999) are "structs",
 * ante errors (2000–2059) are "structs-ante" (app/ante/errors.go). A screen pairs each
 * code with its own codespace: the message cap's refusal is code 2040, structs-ante.
 */
export function codespaceFor(code) {
  const n = Number(code);
  if (n >= 2000 && n <= 2059) return "structs-ante";
  if (n >= 1000 && n <= 1999) return "structs";
  return null;
}
/** The codespace a failure carries, or the one its Structs code implies. */
export function codespaceOf(text, code) {
  const m = String(text || "").match(/codespace[ :=]+"?([a-z][\w-]*)/i);
  if (m) return m[1];
  const n = Number(code) || Number((String(text || "").match(/\b(1\d{3}|20[0-5]\d)\b/) || [])[1]);
  return codespaceFor(n);
}
/** "code 2040, codespace structs-ante": a code said with its own codespace. */
export function codeLabel(code, codespace) {
  if (code == null || code === "") return "";
  const cs = codespaceFor(code) && (!codespace || codespace === "sdk" || codespace === "structs" || codespace === "structs-ante") ? codespaceFor(code) : codespace;
  return `code ${code}${cs ? `, codespace ${cs}` : ""}`;
}

const b64 = (s) => { try { return typeof atob === "function" ? atob(s) : Buffer.from(s, "base64").toString(); } catch { return s; } };
/**
 * Every object a transaction's events name, as [{ kind, id, event }], in event order, each
 * ID once. Typed Structs events carry the object as proto JSON under one attribute
 * (structs.structs.EventSubstation → substation: {"id":"4-12",…}). A second signature
 * reads the ID the first one created from here.
 */
export function eventObjects(res) {
  const out = [], seen = new Set();
  for (const ev of res?.events || res?.logs?.flatMap((l) => l.events || []) || []) {
    const m = /^structs\.structs\.Event([A-Za-z]+)$/.exec(ev.type || "");
    if (!m) continue;
    for (const a of ev.attributes || []) {
      let v = a.value, j = null;
      for (const cand of [v, b64(v)]) { try { j = JSON.parse(cand); break; } catch { /* next */ } }
      const id = typeof j === "string" ? j : j?.id || j?.objectId;
      if (typeof id === "string" && /^\d{1,2}-\d+$/.test(id) && !seen.has(id)) {
        seen.add(id);
        out.push({ kind: m[1].replace(/^./, (c) => c.toLowerCase()), id, event: ev.type });
      }
    }
  }
  return out;
}
/** The IDs of one kind a transaction's events name ("substation", "allocation", "struct", …). */
export const createdIds = (res, kind) => eventObjects(res).filter((o) => !kind || o.kind === kind || o.kind.startsWith(kind)).map((o) => o.id);


/** A player may send at most 40 Structs messages a block across all its keys (ante 2040). */
export const MSG_CAP_BLOCK = 40;
/**
 * Split n items into the fewest transactions of at most `cap`, as evenly as they go:
 * 48 → 24 + 24, 50 → 25 + 25 (L5 4, 4a). Even halves leave each batch the most room
 * under the 40-a-block cap.
 */
export function splitEven(items, cap = MSG_CAP_TX) {
  const n = items.length;
  if (!n) return [];
  const k = Math.ceil(n / cap), base = Math.floor(n / k), extra = n % k;
  const out = [];
  let at = 0;
  for (let i = 0; i < k; i++) { const size = base + (i < extra ? 1 : 0); out.push(items.slice(at, at + size)); at += size; }
  return out;
}
/**
 * The block cap's arithmetic (facts §0, checked r14): a transaction of `batch` counted
 * messages is refused (2040, structs-ante) when the player's other keys already sent more
 * than 40 − batch in that block. A primary key's AddressRevoke is not counted (exempt).
 * Returns { ok, counted, total, refusedFrom } — refusedFrom is the "N or more" a screen says.
 */
export function capCheck({ already = 0, batch, exempt = false, cap = MSG_CAP_BLOCK }) {
  const counted = exempt ? 0 : batch;
  const total = already + counted;
  return { ok: total <= cap, counted, total, refusedFrom: exempt ? null : cap - batch + 1 };
}
