// The guest player: a visitor with no player gets one, made in the background with no question
// asked, by the docs pages and by the Lab. No dependencies, so Node can test it (test/guest.test.mjs).
//
// What it promises:
// - one player per browser: a key already here is always used, and two tabs never make two
// - an interrupted join is finished, not replaced: the key is saved before anything is sent
// - nothing is made for crawlers, for a browser that keeps no storage, or after the visitor
//   said to forget their player or opened a page with ?player=off
// - after a failure it waits ten minutes before trying again, so a page reload is not a retry storm

export const ACCOUNT_KEY = "structs-lab-account-v1"; // shared by the docs and the Lab
export const OFF_KEY = "structs-guest-off-v1";
export const RETRY_KEY = "structs-guest-retry-v1";
export const RETRY_AFTER = 10 * 60 * 1000;

/** Crawlers and link previews, which run scripts but play nothing. Headless browsers driven by agents are welcome. */
export const isCrawler = (ua) => /bot\b|crawl|spider|slurp|facebookexternalhit|embedly|link ?preview|lighthouse|pagespeed|chrome-lighthouse|gtmetrix/i.test(String(ua || ""));

/**
 * What to do on this page load, from plain values.
 *   keep    a player is here: use it
 *   resume  a key is here but its join was not finished
 *   make    nothing here: make one
 *   off / none  leave it alone, with the reason
 */
export function guestPlan({ account = null, off = false, storage = true, crawler = false, retryAt = 0, now = Date.now() } = {}) {
  if (account?.playerId) return { act: "keep" };
  if (!storage) return { act: "none", why: "storage" };
  if (off) return { act: "off", why: "off" };
  if (crawler) return { act: "none", why: "crawler" };
  if (retryAt > now) return { act: "none", why: "retry", retryAt };
  return { act: account ? "resume" : "make" };
}

/** A join is sent once; again if the chain still shows no player an hour later. */
export const needsJoin = (a, now = Date.now()) => !a?.playerId && (!a?.joinedAt || now - Date.parse(a.joinedAt) > 60 * 60 * 1000);

/** ?player=off on any page stops this browser from making a player; ?player=on allows it again. */
export function readSwitch(search, storage = globalThis.localStorage) {
  const v = new URLSearchParams(search || "").get("player");
  try {
    if (v === "off") storage.setItem(OFF_KEY, "1");
    if (v === "on") { storage.removeItem(OFF_KEY); storage.removeItem(RETRY_KEY); }
  } catch { /* no storage: nothing is made anyway */ }
  return v === "off" || v === "on" ? v : null;
}

/** A guest's name: Doc or Lab + Sbjct + the UTC minute + two letters, 20 characters, the most the chain takes. */
export function guestName(prefix = "Doc", d = new Date(), random = Math.random) {
  const p = (n) => String(n).padStart(2, "0");
  const letter = () => "abcdefghjkmnpqrstuvwxyz"[Math.floor(random() * 23)];
  return `${prefix}Sbjct${p(d.getUTCFullYear() % 100)}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${letter()}${letter()}`;
}

/**
 * Bring this browser to "has a player" and report each state on the way.
 *   io.load()            the account in storage, or null
 *   io.plan(account)     guestPlan with this browser's values
 *   io.lock(fn)          run fn while no other tab does
 *   io.makeKey()         make and save a key; returns the account
 *   io.join(account)     sign and send the guild's join (safe to send twice); marks joinedAt
 *   io.wait(account)     wait until the chain shows the player; returns the account
 *   io.failed(error)     remember the failure (sets the retry time)
 *   report(state, info)  "ready" | "making" | "off" | "none" | "failed"
 */
export async function ensureGuest(io, report = () => {}) {
  const first = io.plan(io.load());
  if (first.act === "keep") { const account = io.load(); report("ready", { account }); return account; }
  if (first.act === "off" || first.act === "none") { report(first.act, first); return null; }
  report("making", { resumed: first.act === "resume" });
  try {
    const account = await io.lock(async () => {
      // Another tab may have made it, or the visitor may have said no, while this one waited.
      const held = io.load();
      const again = io.plan(held);
      if (again.act === "off" || again.act === "none") return null;
      if (again.act === "keep") return held;
      const a = held || (await io.makeKey());
      if (needsJoin(a)) await io.join(a);
      return a;
    });
    if (!account) { const p = io.plan(io.load()); report(p.act === "off" ? "off" : "none", p); return null; }
    const done = account.playerId ? account : await io.wait(account);
    if (!done?.playerId) { report("making", { slow: true, account: done }); return null; }
    report("ready", { account: done, isNew: true });
    return done;
  } catch (e) {
    io.failed(e);
    report("failed", { error: e });
    return null;
  }
}

/** This browser's own answers to guestPlan. */
export function browserPlan(account, { storage = globalThis.localStorage, ua = globalThis.navigator?.userAgent } = {}) {
  let ok = true, off = false, retryAt = 0;
  try {
    storage.setItem("structs-guest-probe", "1"); storage.removeItem("structs-guest-probe");
    off = storage.getItem(OFF_KEY) === "1"; retryAt = Number(storage.getItem(RETRY_KEY)) || 0;
  } catch { ok = false; }
  return guestPlan({ account, off, storage: ok, crawler: isCrawler(ua), retryAt });
}
