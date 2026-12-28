// Public LCD reads. The browser cannot set x-cosmos-block-height, so discard
// every page of a multi-query result if a new block arrives during the read.
import { CONFIG, lcd } from "../core.js";

export function uint(value) {
  if ((typeof value !== "string" && !Number.isSafeInteger(value)) || !/^\d+$/.test(value)) throw new Error("Missing or invalid integer.");
  return BigInt(value);
}

export async function snapshot(read, get = lcd) {
  const height = async () => {
    const { window } = await get("/structs/production/window");
    const n = Number(uint(window?.height));
    if (window.chainId !== CONFIG.chainId || !Number.isSafeInteger(n) || !n) throw new Error("Could not verify the block.");
    return n;
  };
  let start = await height();
  for (let i = 0; i < 3; i++) {
    const data = await read(), end = await height();
    if (start === end) return { height: end, data };
    start = end;
  }
  throw new Error("Readings crossed a block. Try again.");
}

export async function pages(path, field, get = lcd) {
  const base = path + (path.includes("?") ? "&" : "?") + "pagination.limit=1000";
  const rows = [], seen = new Set();
  let key;
  do {
    const page = await get(base + (key ? "&pagination.key=" + encodeURIComponent(key) : ""));
    if (!Array.isArray(page?.[field])) throw new Error("Missing page of " + field);
    rows.push(...page[field]);
    key = page.pagination?.next_key ?? page.pagination?.nextKey;
    if (key != null && (typeof key !== "string" || seen.has(key))) throw new Error("Invalid page key.");
    seen.add(key);
  } while (key);
  return rows;
}

/** Supply or spendable balance, in base units. A missing coin is an unreadable answer. */
export async function coinOf(denom, address = "") {
  const query = address ? "spendable_balances/" + address : "supply";
  const result = await lcd(`/cosmos/bank/v1beta1/${query}/by_denom?denom=${encodeURIComponent(denom)}`);
  const coin = address ? result.balance : result.amount;
  if (coin?.denom !== denom) throw new Error("Could not verify the denomination.");
  return uint(coin.amount);
}
