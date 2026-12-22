// The guest player: made once, without a question, and never when it should not be.
import test from "node:test";
import assert from "node:assert/strict";
import { ensureGuest, guestPlan, guestName, isCrawler, needsJoin, readSwitch, browserPlan, OFF_KEY, RETRY_KEY } from "../src/chain/guest.js";
import { nameProblem } from "../src/chain/consent.js";

/** A browser (one storage, one lock) and a guild, both fake. Each tab() shares them. */
function world({ off = false, joinFails = 0, crawler = false, storage = true, account = null } = {}) {
  const w = { account, off, retryAt: 0, keys: 0, joins: 0, joinFails, chain: Promise.resolve() };
  w.tab = () => ({
    load: () => (w.account ? { ...w.account } : null),
    plan: (a) => guestPlan({ account: a, off: w.off, storage, crawler, retryAt: w.retryAt, now: 1000 }),
    lock: (fn) => { const p = w.chain.then(fn); w.chain = p.catch(() => {}); return p; },
    makeKey: async () => { w.keys++; w.account = { address: `structs1k${w.keys}`, playerId: null, joinedAt: null }; return { ...w.account }; },
    join: async (a) => { w.joins++; if (w.joinFails-- > 0) throw new Error("guild down"); a.joinedAt = new Date().toISOString(); w.account = { ...a }; },
    wait: async (a) => { a.playerId = "1-77"; w.account = { ...a }; return a; },
    failed: () => { w.retryAt = 5000; },
  });
  return w;
}
const run = async (w, tab = w.tab()) => { const states = []; const a = await ensureGuest(tab, (s) => states.push(s)); return { a, states }; };

test("a first visit makes one player and asks nothing", async () => {
  const w = world();
  const { a, states } = await run(w);
  assert.equal(a.playerId, "1-77");
  assert.deepEqual(states, ["making", "ready"]);
  assert.deepEqual([w.keys, w.joins], [1, 1]);
  assert.deepEqual((await run(w)).states, ["ready"], "the next page uses it");
  assert.deepEqual([w.keys, w.joins], [1, 1]);
});

test("two tabs opened together share one player", async () => {
  const w = world();
  const [x, y] = await Promise.all([run(w), run(w)]);
  assert.equal(w.keys, 1);
  assert.equal(w.joins, 1);
  assert.equal(x.a.address, y.a.address);
});

test("a join cut off is finished with the same key, after the wait", async () => {
  const w = world({ joinFails: 1 });
  assert.deepEqual((await run(w)).states, ["making", "failed"]);
  assert.equal(w.account.playerId, null, "the key was saved before the join was sent");
  assert.deepEqual((await run(w)).states, ["none"], "no retry storm on reload");
  w.retryAt = 0;
  assert.deepEqual((await run(w)).states, ["making", "ready"]);
  assert.deepEqual([w.keys, w.joins], [1, 2]);
});

test("nothing is made after a no, for a crawler, or without storage", async () => {
  for (const o of [{ off: true }, { crawler: true }, { storage: false }]) {
    const w = world(o);
    const { a } = await run(w);
    assert.equal(a, null);
    assert.deepEqual([w.keys, w.joins], [0, 0], JSON.stringify(o));
  }
  const kept = world({ off: true, account: { playerId: "1-5" } });
  assert.equal((await run(kept)).a.playerId, "1-5", "a player already here stays usable");
});

test("a no given in another tab stops one that was waiting", async () => {
  const w = world();
  const tab = w.tab();
  w.chain = new Promise((r) => setTimeout(r, 20)).then(() => { w.off = true; });
  const { a, states } = await run(w, tab);
  assert.equal(a, null);
  assert.deepEqual(states, ["making", "off"]);
  assert.equal(w.keys, 0);
});

test("crawlers are named; browsers and agents driving them are not", () => {
  for (const ua of ["Mozilla/5.0 (compatible; Googlebot/2.1)", "bingbot/2.0", "facebookexternalhit/1.1", "Mozilla/5.0 Chrome-Lighthouse"]) assert.ok(isCrawler(ua), ua);
  for (const ua of ["Mozilla/5.0 (Macintosh) Chrome/142.0 Safari/537.36", "Mozilla/5.0 HeadlessChrome/142.0", ""]) assert.ok(!isCrawler(ua), ua);
});

test("the name is one the chain takes, and a join is re-sent only after an hour", () => {
  const n = guestName("Doc", new Date("2026-12-22T15:07:00Z"), () => 0.999);
  assert.equal(n, "DocSbjct2612221507zz");
  assert.equal(nameProblem(n), "");
  assert.equal(nameProblem(guestName("Lab")), "");
  const now = Date.now();
  assert.equal(needsJoin({ playerId: null, joinedAt: null }, now), true);
  assert.equal(needsJoin({ playerId: null, joinedAt: new Date(now - 60000).toISOString() }, now), false);
  assert.equal(needsJoin({ playerId: null, joinedAt: new Date(now - 2 * 3600e3).toISOString() }, now), true);
  assert.equal(needsJoin({ playerId: "1-1", joinedAt: null }, now), false);
});

test("?player=off and ?player=on work on any page", () => {
  const m = new Map();
  const storage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  assert.equal(readSwitch("?player=off", storage), "off");
  assert.equal(browserPlan(null, { storage, ua: "Chrome" }).act, "off");
  m.set(RETRY_KEY, String(Date.now() + 1e6));
  assert.equal(readSwitch("?player=on", storage), "on");
  assert.equal(m.has(OFF_KEY), false);
  assert.equal(browserPlan(null, { storage, ua: "Chrome" }).act, "make");
  assert.equal(readSwitch("?q=player", storage), null);
  assert.equal(browserPlan(null, { storage: { setItem() { throw new Error("blocked"); } }, ua: "Chrome" }).why, "storage");
});
