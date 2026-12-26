#!/usr/bin/env node
// open-planets.mjs — scouts exposed ore, unvisited planets first, then richest in each group.
//
// READ-ONLY: it needs no key and signs nothing. Scout a planet again before you send a fleet.
//
// Usage:   node scripts/open-planets.mjs [your-player-id] [--quick] [--json]
//          Your ID leaves you out of the list. It takes about 15 seconds. --quick takes 2, and can miss a few.
// Env:     STRUCTS_LCD  the chain's REST address (default https://public.testnet.structs.network)
//
// Ore is exposed while the owner's fleet is away or their Command Ship is missing, unfinished or off.
// The JSON open list reports exposure. Only a front visitor can have eligible raid-work.
// --quick looks only at the 200 who use the least power, because a ship that is off draws nothing.

const API = (process.env.STRUCTS_LCD || "https://public.testnet.structs.network").replace(/\/$/, "");
const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const me = args.find((a) => !a.startsWith("-")) ?? "";
const bad = args.find((a) => a.startsWith("-") && !["--quick", "--json", "--help", "-h"].includes(a));
if (has("--help") || has("-h") || bad || (me && !/^1-\d+$/.test(me))) {
  console.log("usage: node scripts/open-planets.mjs [your-player-id] [--quick] [--json]");
  process.exit(has("--help") || has("-h") ? 0 : 2);
}

async function get(path, tries = 4) {
  for (let i = 1; ; i++) {
    const res = await fetch(API + path, { signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (res?.ok) return res.json();
    const error = res && (await res.json().catch(() => null));
    if (error?.message?.includes("code 1050")) return null; // no such object
    if (i === tries || (res && res.status < 500 && res.status !== 429)) throw new Error(error?.message ?? `no answer from ${API}`);
    await new Promise((r) => setTimeout(r, 500 * 2 ** i * (0.5 + Math.random())));
  }
}
/** A whole list, or only the records whose ID starts with `prefix`. The chain keeps them in order. */
async function list(path, key, prefix = "") {
  const rows = [];
  for (let at = btoa(prefix); ; ) {
    const page = await get(`${path}?pagination.limit=1000${at && `&pagination.key=${encodeURIComponent(at)}`}`);
    const got = page[key].filter((r) => !prefix || r.attributeId.startsWith(prefix));
    rows.push(...got);
    at = page.pagination.next_key;
    if (!at || got.length < page[key].length) return rows;
  }
}
/** Ten at a time, so the public node is not flooded. */
async function each(items, work) {
  const out = [];
  for (let i = 0; i < items.length; i += 10) out.push(...(await Promise.all(items.slice(i, i + 10).map(work))));
  return out;
}

const grid = async (kind) => new Map((await list("/structs/grid", "gridRecords", `${kind}-1-`)).map((r) => [r.attributeId.slice(2), Number(r.value)]));
const [fleets, ore, draw] = await Promise.all([list("/structs/fleet", "Fleet"), grid(0), grid(4)]); // 0: stored ore, 4: power in use
const holders = fleets.filter((f) => f.owner !== me && ore.get(f.owner) > 0).sort((a, b) => (draw.get(a.owner) ?? 0) - (draw.get(b.owner) ?? 0));
const unguarded = (f) => (f.status !== "onStation" ? "fleet away" : f.commandStruct ? "" : "no Command Ship");
const home = holders.filter((f) => !unguarded(f));
const checked = has("--quick") ? home.slice(0, 200) : home;

const found = holders.filter(unguarded).map((f) => ({ f, why: unguarded(f) }));
await each(checked, async (f) => {
  const ship = await get(`/structs/struct/${f.commandStruct}`);
  const is = ship?.structAttributes ?? {};
  const why = !ship || is.isDestroyed ? "no Command Ship" : !is.isBuilt ? "Command Ship not finished" : !is.isOnline ? "Command Ship off" : "";
  if (why) found.push({ f, why });
});

const rows = (await each(found, async ({ f, why }) => {
  const owner = await get(`/structs/player/${f.owner}`);
  const planetId = owner?.Player.planetId;
  const planet = planetId && (await get(`/structs/planet/${planetId}`));
  if (!planet) return null;
  return { planet: planetId, owner: f.owner, guild: owner.Player.guildId, ore: Number(owner.gridAttributes.ore), why,
    shield: Number(planet.planetAttributes.planetaryShield), visitor: planet.Planet.locationListStart || null };
})).filter((r) => r?.ore > 0).sort((a, b) => !!a.visitor - !!b.visitor || b.ore - a.ore || a.shield - b.shield);

const unchecked = home.length - checked.length;
if (has("--json")) console.log(JSON.stringify({ open: rows, holders: holders.length, unchecked }, null, 2));
else {
  for (const r of rows) console.log(`${String(r.ore).padStart(4)} ore  ${r.planet.padEnd(10)} owner ${r.owner.padEnd(8)} guild ${(r.guild || "none").padEnd(5)} shield ${String(r.shield).padEnd(4)} ${r.why}${r.visitor ? `, but fleet ${r.visitor} is already there` : ""}`);
  console.log(`${rows.length} exposed planets. ${holders.length} players hold ore.${unchecked ? ` ${unchecked} Command Ships were not checked: leave out --quick.` : ""}`);
  console.log("This signed nothing. Recheck with scripts/scout.sh before moving. After arrival, check your fleet's raid-work for eligibility.");
}
