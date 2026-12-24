// Player activity uses an exclusive height cursor. The ledger is newest first and
// may gain rows between pages, so count each ledger ID once within a fixed window.
export const ledgerPath = (id, page, limit) => `/ledger/list/player/${id}/page/${page}?limit=${limit}`;
export const raidsOnPlayer = (id, limit) => `/planet-activity/player/${id}/page/1?category=raid_status&role=planet_owner&limit=${limit}`;

export function ledgerAmount(row) {
  if (!/^\d+$/.test(row.amount_p)) return "Unknown";
  const n = BigInt(row.amount_p);
  if (row.denom !== "ualpha") return `${n.toLocaleString("en-US")} ${row.denom}`;
  if (n > 0n && n < 1000n) return `${n} µg`;
  const fraction = (n % 1000000n).toString().padStart(6, "0").replace(/0+$/, "");
  return `${(n / 1000000n).toLocaleString("en-US")}${fraction && "." + fraction} g`;
}

const PAGE = 200;
const heightOf = (value) => {
  const h = Number(value);
  if (!Number.isSafeInteger(h) || h <= 0) throw new Error("Missing indexed block");
  return h;
};

export async function visitHistory(read, id, since) {
  async function page(path) {
    const r = await read(path + "&include_meta=1", { ttl: 0 });
    if (!r?.success || !Array.isArray(r.data) || heightOf(r.meta?.height) < (since || 0)) throw new Error("Incomplete history");
    return r;
  }
  // The ledger response and its height share a database snapshot. Read this
  // before activity so the latter can be drained through the same height.
  const first = await page(ledgerPath(id, 1, since ? PAGE : 1));
  const height = heightOf(first.meta.height);
  if (!since) return { height };
  const rowsAt = async (path) => {
    const r = await page(path);
    if (heightOf(r.meta.height) < height) throw new Error("Guild is behind");
    return r.data;
  };

  async function ledger() {
    const counted = new Set();
    const totals = { mined: 0, forfeited: 0, refined: 0n };
    for (let n = 1; ; n++) {
      const rows = n === 1 ? first.data : await rowsAt(ledgerPath(id, n, PAGE));
      const size = counted.size;
      for (const row of rows) {
        const block = row.action === "genesis" && String(row.block_height) === "0" ? 0 : heightOf(row.block_height);
        if (block <= since) return totals;
        if (!row.id || !/^\d+$/.test(row.amount_p)) throw new Error("Incomplete ledger row");
        if (block > height || counted.has(row.id)) continue;
        counted.add(row.id);
        if (row.action === "refined" && row.direction === "credit" && row.denom === "ualpha") totals.refined += BigInt(row.amount_p);
        if (row.denom === "ore" && ((row.action === "mined" && row.direction === "credit") || (row.action === "forfeited" && row.direction === "debit"))) totals[row.action] += Number(row.amount_p);
      }
      if (rows.length < PAGE) return totals;
      if (size === counted.size) throw new Error("Ledger page did not advance");
    }
  }

  async function activity() {
    // Keep only the newest events the board can show. Finish whole blocks
    // even if one straddles two pages. New blocks sort after this window.
    const events = [];
    let count = 0, previous;
    for (let n = 1; ; n++) {
      const rows = await rowsAt(`/planet-activity/player/${id}/page/${n}?since_height=${since}&order=asc&limit=${PAGE}`);
      const last = rows.at(-1);
      const key = last && [last.block_height, last.time, last.planet_id, last.seq].join("/");
      if (key && key === previous) throw new Error("Activity page did not advance");
      previous = key;
      for (const row of rows) {
        const block = heightOf(row.block_height);
        if (block > height) return { events, count };
        if (!row.category || row.category === "block") continue;
        count++;
        events.push(row);
        if (events.length > 15) events.shift();
      }
      if (rows.length < PAGE) return { events, count };
    }
  }
  const [movement, activityRows, raids] = await Promise.all([
    ledger(), activity(), rowsAt(`${raidsOnPlayer(id, 1)}&order=asc&since_height=${since}`),
  ]);
  return { height, ...movement, ...activityRows, raided: raids.some((r) => heightOf(r.block_height) <= height) };
}
