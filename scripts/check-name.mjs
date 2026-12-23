#!/usr/bin/env node
// Would the chain take this name or picture? Reads nothing, sends nothing.
//   node scripts/check-name.mjs player "Andromeda7"
//   node scripts/check-name.mjs guild "Iron Veil"
// Kinds: player, guild, substation, planet, pfp, attributes.
// The rules are x/structs/types/ugc.go in structsd. Import the functions to check a form as someone types.

const KINDS = {
  player: { max: 20, chars: /^[\p{L}0-9\-_]+$/u, says: "letters, digits, - and _" },
  guild: { max: 20, chars: /^[\p{L}0-9\-_' ]+$/u, says: "letters, digits, -, _, ' and spaces" },
  planet: { max: 25, chars: /^[\p{L}0-9\-_' ]+$/u, says: "letters, digits, -, _, ' and spaces" },
};
KINDS.substation = KINDS.guild;
const SCHEMES = ["https", "http", "ipfs", "ipns", "ar"];
const no = (why) => { throw new Error(why); };
const wellFormed = (s) => !/\p{Cs}/u.test(s);

/** The name as the chain compares it, or an Error saying why it is refused. */
export function checkName(kind, name) {
  const rule = KINDS[kind] || no(`no such kind: ${kind}`);
  if (!wellFormed(name)) no("not valid text");
  const s = name.normalize("NFC"), n = [...s].length;
  if (/[\p{Mn}\p{Me}]/u.test(s)) no("it has stacked accent marks");
  if (/\p{Cf}/u.test(s)) no("it has invisible or direction-changing characters");
  if (/^[0-9]+-[0-9]+$/.test(s)) no("it looks like an object ID");
  if (/^ | $/.test(s)) no("it starts or ends with a space");
  if (s.includes("  ")) no("it has two spaces together");
  if (n < 3 || n > rule.max) no(`it is ${n} characters; use 3 to ${rule.max}`);
  if (!rule.chars.test(s)) no(`use only ${rule.says}`);
  return s;
}

/** Two guild names are the same name when these match. */
export const sameName = (name) => name.normalize("NFC").toLowerCase().trim();

/** A picture reference: empty, a plain ID with no colon, or a URL in five schemes. */
export function checkPfp(pfp) {
  if (pfp === "") return pfp;
  if (!wellFormed(pfp)) no("not valid text");
  if ([...pfp].length > 256) no("it is over 256 characters");
  if (/[\u0000-\u001f\u007f]/.test(pfp)) no("it has a control character");
  if (/\p{Cf}/u.test(pfp)) no("it has invisible characters");
  if (/[<>`"\\ ]/.test(pfp)) no("it has a space, <, >, a quote, a backtick or a backslash");
  if (!pfp.includes(":")) return /^[A-Za-z0-9._/-]+$/.test(pfp) ? pfp : no("a picture ID uses only letters, digits, . _ / and -");
  const scheme = pfp.slice(0, pfp.indexOf(":")).toLowerCase(), rest = pfp.slice(pfp.indexOf(":") + 1);
  if (!SCHEMES.includes(scheme)) no(`the scheme must be ${SCHEMES.join(", ")}`);
  if (/^https?$/.test(scheme) ? !/^\/\/[^/?#]/.test(rest) : !rest.replace(/^\/\//, "").replace(/[?#].*$/, "")) no("the address has nothing after the scheme");
  return pfp;
}

/** The avatar recipe: empty, or a JSON object of at most 512 bytes. */
export function checkAttributes(text) {
  if (text === "") return text;
  if (new TextEncoder().encode(text).length > 512) no("it is over 512 bytes");
  let v;
  try { v = JSON.parse(text); } catch { no("it is not JSON"); }
  if (v === null) return text; // the chain's decoder lets a bare null through
  if (typeof v !== "object" || Array.isArray(v)) no("it must be a JSON object");
  return text;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [kind, value] = process.argv.slice(2);
  if (value === undefined || !(kind in KINDS || kind === "pfp" || kind === "attributes")) {
    console.error('Usage: node scripts/check-name.mjs player|guild|substation|planet|pfp|attributes "the value"');
    process.exit(2);
  }
  try {
    kind === "pfp" ? checkPfp(value) : kind === "attributes" ? checkAttributes(value) : checkName(kind, value);
    console.log("The chain takes it.");
  } catch (e) { console.log(`Refused: ${e.message}.`); process.exit(1); }
}
