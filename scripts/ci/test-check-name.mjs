// node --test scripts/ci/test-check-name.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkName, checkPfp, checkAttributes, sameName } from "../check-name.mjs";

const takes = (f, ...a) => assert.doesNotThrow(() => f(...a), JSON.stringify(a));
const refuses = (f, ...a) => assert.throws(() => f(...a), JSON.stringify(a));

test("names", () => {
  for (const n of ["Andromeda7", "星のさだめ", "chaos_bot-9", "e\u0301clair"]) takes(checkName, "player", n);
  for (const n of ["ab", "Name With Spaces", "1-2", "Za\u0335\u0336lgo", "evil\u202Eorder", "zero\u200Bwidth", "x".repeat(21), "tab\tbed", "abc\n"]) refuses(checkName, "player", n);
  for (const n of ["Iron Veil", "O'Connor's Crew"]) { takes(checkName, "guild", n); takes(checkName, "substation", n); }
  for (const n of [" leading", "trailing ", "double  space", "x".repeat(21)]) refuses(checkName, "guild", n);
  takes(checkName, "planet", "x".repeat(25)); refuses(checkName, "planet", "x".repeat(26));
  assert.equal(sameName(" MyGuild "), sameName("myguild"));
});
test("pictures", () => {
  for (const p of ["", "bafybeigdyrzt", "ipfs://bafy", "ipfs:bafy", "ipfs:/bafy", "ar://x", "HTTPS://cdn.example.org/a.png"]) takes(checkPfp, p);
  for (const p of ["data:image/png;base64,AA", "javascript:alert(1)", "https://", "https:/x", "ipfs://", "https://a.org/a b", "https://a.org/<b>", "x".repeat(257), ":x", "a\u200Bb"]) refuses(checkPfp, p);
});
test("avatar recipe", () => {
  for (const a of ["", "{}", '{"head":38}']) takes(checkAttributes, a);
  for (const a of ["[1,2]", '"hi"', "{", JSON.stringify({ a: "x".repeat(600) })]) refuses(checkAttributes, a);
});
