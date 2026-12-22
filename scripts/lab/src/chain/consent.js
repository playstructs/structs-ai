// L3 frames 7–9: #start/join makes a player by hand, only after a yes. (A first visit gets its guest
// without asking: chain/guest.js.) No dependencies, so Node can test it.
// A browser that already holds a Lab key (with or without a player yet) is never asked again:
// it carries on exactly as before. A browser with no key is asked first, and no key is made,
// nothing is signed and nothing is sent unless the answer is yes.

/**
 * consentGate({ account, ask, create }) → { asked, created, account }.
 *   account  what localStorage holds (null when this browser has no Lab key)
 *   ask()    resolves true only on an explicit yes
 *   create() makes the key and signs the guild's join (createAccount / ensurePlayer)
 */
export async function consentGate({ account, ask, create }) {
  if (account) return { asked: false, created: false, account, resumed: true };
  const yes = await ask();
  if (yes !== true) return { asked: true, created: false, account: null };
  const made = await create();
  return { asked: true, created: true, account: made };
}

/** A player name the chain takes: 3 to 20 letters, digits, - or _, and not shaped like an ID (knowledge/mechanics/ugc-moderation.md). */
export function nameProblem(v) {
  const s = String(v ?? "").normalize("NFC").trim();
  if (!s) return "Required: type a player name";
  if ([...s].length < 3 || [...s].length > 20) return "3 to 20 characters";
  if (/^[0-9]+-[0-9]+$/.test(s)) return "It can't look like an ID such as 1-23";
  if (!/^[\p{L}0-9\-_]+$/u.test(s)) return "Letters, digits, - and _ only; no spaces";
  return "";
}

/** The guilds a newcomer can join from the Lab: only the guild running the Guild API signs players up here. */
export function signupGuilds(directory, host) {
  if (!host?.id) return { offers: [], others: Array.isArray(directory) ? directory : [] };
  const row = (Array.isArray(directory) ? directory : []).find((g) => g.guild_id === host.id);
  return {
    offers: [{ id: host.id, name: host.name || row?.name || host.id, members: row?.members ?? null }],
    others: (Array.isArray(directory) ? directory : []).filter((g) => g.guild_id !== host.id),
  };
}
