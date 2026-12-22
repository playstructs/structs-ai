// The browser half of chain/guest.js: real storage, a real lock, the real chain.
import { loadAccount, makeKey, joinGuild, waitForPlayer } from "./core.js";
import { ensureGuest, browserPlan, guestName, readSwitch, OFF_KEY, RETRY_KEY, RETRY_AFTER } from "./chain/guest.js";

/** Resolves when the page is really on screen (not prerendered, not a background tab). */
const onScreen = () => new Promise((go) => {
  if (!document.prerendering && document.visibilityState === "visible") return go();
  const check = () => { if (!document.prerendering && document.visibilityState === "visible") { document.removeEventListener("visibilitychange", check); go(); } };
  document.addEventListener("visibilitychange", check);
  document.addEventListener("prerenderingchange", check, { once: true });
  return undefined;
});
const lock = (fn) => (navigator.locks ? navigator.locks.request("structs-guest", fn) : fn());

export async function startGuest({ prefix = "Doc", report = () => {}, log = () => {} } = {}) {
  readSwitch(location.search);
  if (!loadAccount()) await onScreen();
  return ensureGuest({
    load: loadAccount, plan: (a) => browserPlan(a), lock,
    makeKey: () => makeKey(log, { username: guestName(prefix) }),
    join: (a) => joinGuild(a, log),
    wait: (a) => waitForPlayer(a, log),
    failed: () => { try { localStorage.setItem(RETRY_KEY, String(Date.now() + RETRY_AFTER)); } catch { /* no storage, nothing to remember */ } },
  }, report);
}

/** Yes again after a no: clears the opt-out and any waiting time. */
export function allowGuest() { localStorage.removeItem(OFF_KEY); localStorage.removeItem(RETRY_KEY); }
